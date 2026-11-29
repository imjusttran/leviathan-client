#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod asar;
mod drivers;
mod settings;
mod taskbar;

#[cfg(all(windows, not(target_env = "msvc")))]
mod wv2_loader {
    use std::ffi::c_void;
    use std::fs;
    use std::os::windows::ffi::OsStrExt;
    use std::sync::OnceLock;

    const E_FAIL: i32 = -2147467259i32;
    static WEBVIEW2_LOADER_DLL: &[u8] = include_bytes!(env!("ATK_WEBVIEW2_LOADER"));
    static LOADER_HMODULE: OnceLock<isize> = OnceLock::new();

    #[link(name = "kernel32")]
    unsafe extern "system" {
        fn LoadLibraryW(lp_lib_file_name: *const u16) -> isize;
        fn GetProcAddress(h_module: isize, lp_proc_name: *const u8) -> *const c_void;
    }

    pub(super) fn ensure_module() -> isize {
        *LOADER_HMODULE.get_or_init(|| {
            let local_app = std::env::var("LOCALAPPDATA").ok();
            let user_prof = std::env::var("USERPROFILE").ok();
            let bin_dir = crate::resolve_data_dir(local_app.as_deref(), user_prof.as_deref()).join("bin");
            let _ = fs::create_dir_all(&bin_dir);
            let dll_path = bin_dir.join("WebView2Loader.dll");
            let expected_len = WEBVIEW2_LOADER_DLL.len() as u64;
            if fs::metadata(&dll_path).map(|m| m.len()).ok() != Some(expected_len) {
                let tmp = bin_dir.join(format!("WebView2Loader.{}.tmp", std::process::id()));
                if fs::write(&tmp, WEBVIEW2_LOADER_DLL).is_ok() {
                    if fs::rename(&tmp, &dll_path).is_err() {
                        let _ = fs::remove_file(&tmp);
                    }
                }
            }
            if !dll_path.is_file() {
                return 0;
            }
            let wide: Vec<u16> = dll_path.as_os_str().encode_wide().chain(Some(0)).collect();
            unsafe { LoadLibraryW(wide.as_ptr()) }
        })
    }

    pub(super) fn resolve_proc(name: &[u8]) -> Option<*const c_void> {
        let hmod = ensure_module();
        if hmod == 0 {
            return None;
        }
        let ptr = unsafe { GetProcAddress(hmod, name.as_ptr()) };
        (!ptr.is_null()).then_some(ptr)
    }

    unsafe extern "system" fn create_env_shim(
        browser_exe_folder: *const u16,
        user_data_folder: *const u16,
        env_options: *mut c_void,
        handler: *mut c_void,
    ) -> i32 {
        type FnCreate = unsafe extern "system" fn(*const u16, *const u16, *mut c_void, *mut c_void) -> i32;
        let Some(ptr) = resolve_proc(b"CreateCoreWebView2EnvironmentWithOptions\0") else {
            return E_FAIL;
        };
        let f: FnCreate = unsafe { std::mem::transmute(ptr) };
        unsafe { f(browser_exe_folder, user_data_folder, env_options, handler) }
    }

    unsafe extern "system" fn get_version_shim(
        browser_exe_folder: *const u16,
        version_info: *mut *mut u16,
    ) -> i32 {
        type FnVer = unsafe extern "system" fn(*const u16, *mut *mut u16) -> i32;
        let Some(ptr) = resolve_proc(b"GetAvailableCoreWebView2BrowserVersionString\0") else {
            return E_FAIL;
        };
        let f: FnVer = unsafe { std::mem::transmute(ptr) };
        unsafe { f(browser_exe_folder, version_info) }
    }

    #[used]
    #[unsafe(no_mangle)]
    pub static __imp_CreateCoreWebView2EnvironmentWithOptions: unsafe extern "system" fn(
        *const u16,
        *const u16,
        *mut c_void,
        *mut c_void,
    ) -> i32 = create_env_shim;

    #[used]
    #[unsafe(no_mangle)]
    pub static __imp_GetAvailableCoreWebView2BrowserVersionString: unsafe extern "system" fn(
        *const u16,
        *mut *mut u16,
    ) -> i32 = get_version_shim;
}

use std::path::PathBuf;
use std::process::Command;
use std::sync::Arc;
use tao::{
    dpi::LogicalSize,
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoopBuilder},
    window::WindowBuilder,
};
use tray_icon::{
    menu::{CheckMenuItem, Menu, MenuEvent, MenuItem, PredefinedMenuItem},
    Icon as TrayIconImage, MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent,
};
use wry::{WebContext, WebViewBuilder};

const APP_URL: &str = "https://v3-hub.atkgear.com/";
const APP_TITLE: &str = "Leviathan Client";
const DATA_DIR_NAME: &str = "LeviathanClient";
const TRAY_ICON_SIZE: u32 = 32;
const MAX_WIDGET_WIDTH: u32 = 640;
const MAX_WIDGET_HEIGHT: u32 = 48;

#[derive(Debug, PartialEq, Eq)]
pub struct WidgetPayload {
    pub width: u32,
    pub height: u32,
    pub summary: Option<String>,
    pub rgba: Option<Vec<u8>>,
}

enum UserEvent {
    ShowWindow,
    Quit,
    ToggleTaskbarBattery,
    ToggleMinimizeOnClose,
    ToggleOpenAtLogin,
    ToggleStartMinimized,
    WidgetUpdate(WidgetPayload),
    SyncTaskbarPos,
}

pub fn is_safe_external_url(url: &str) -> bool {
    let trimmed = url.trim();
    if trimmed.is_empty() || trimmed.chars().any(|c| c.is_control() || c.is_whitespace()) {
        return false;
    }
    let rest = trimmed
        .strip_prefix("https://")
        .or_else(|| trimmed.strip_prefix("http://"));
    matches!(rest, Some(r) if !r.is_empty() && !r.starts_with('/'))
}

pub fn resolve_data_dir(local_app_data: Option<&str>, user_profile: Option<&str>) -> PathBuf {
    if let Some(dir) = local_app_data.filter(|s| !s.trim().is_empty()) {
        return PathBuf::from(dir).join(DATA_DIR_NAME);
    }
    if let Some(home) = user_profile.filter(|s| !s.trim().is_empty()) {
        return PathBuf::from(home).join("AppData").join("Local").join(DATA_DIR_NAME);
    }
    std::env::temp_dir().join(DATA_DIR_NAME)
}

pub fn decode_base64(input: &str) -> Option<Vec<u8>> {
    let bytes = input.trim().as_bytes();
    if bytes.is_empty() || bytes.len() % 4 != 0 {
        return None;
    }
    let mut out = Vec::with_capacity((bytes.len() / 4) * 3);
    for chunk in bytes.chunks_exact(4) {
        let mut vals = [0u8; 4];
        let mut pad = 0usize;
        for (i, &b) in chunk.iter().enumerate() {
            vals[i] = match b {
                b'A'..=b'Z' => b - b'A',
                b'a'..=b'z' => b - b'a' + 26,
                b'0'..=b'9' => b - b'0' + 52,
                b'+' => 62,
                b'/' => 63,
                b'=' if i >= 2 => {
                    pad += 1;
                    0
                }
                _ => return None,
            };
        }
        if pad > 2 || (pad == 2 && chunk[2] != b'=') {
            return None;
        }
        out.push((vals[0] << 2) | (vals[1] >> 4));
        if pad < 2 {
            out.push((vals[1] << 4) | (vals[2] >> 2));
        }
        if pad == 0 {
            out.push((vals[2] << 6) | vals[3]);
        }
    }
    Some(out)
}

pub fn parse_widget_ipc(raw: &str) -> Option<WidgetPayload> {
    let mut parts = raw.splitn(4, '|');
    let w: u32 = parts.next()?.trim().parse().ok()?;
    let h: u32 = parts.next()?.trim().parse().ok()?;
    let summary_str = parts.next()?.trim();
    let b64_str = parts.next()?.trim();

    if w > MAX_WIDGET_WIDTH || h > MAX_WIDGET_HEIGHT {
        return None;
    }
    let summary = (!summary_str.is_empty()).then(|| summary_str.to_string());
    if w == 0 || h == 0 || b64_str.is_empty() {
        return Some(WidgetPayload {
            width: 0,
            height: 0,
            summary,
            rgba: None,
        });
    }
    let expected_len = (w as usize).checked_mul(h as usize)?.checked_mul(4)?;
    let decoded = decode_base64(b64_str)?;
    (decoded.len() == expected_len).then_some(WidgetPayload {
        width: w,
        height: h,
        summary,
        rgba: Some(decoded),
    })
}

pub fn format_tooltip(summary: Option<&str>) -> String {
    match summary.filter(|s| !s.is_empty()) {
        Some(s) => format!("{APP_TITLE} — {s}"),
        None => APP_TITLE.to_string(),
    }
}

fn fallback_tray_icon() -> TrayIconImage {
    let len = (TRAY_ICON_SIZE * TRAY_ICON_SIZE * 4) as usize;
    let mut rgba = vec![0u8; len];
    for y in 0..TRAY_ICON_SIZE {
        for x in 0..TRAY_ICON_SIZE {
            let idx = ((y * TRAY_ICON_SIZE + x) * 4) as usize;
            let accent = x < 2 || x >= 30 || y < 2 || y >= 30 || ((8..24).contains(&x) && (8..24).contains(&y));
            let px = if accent { [56, 189, 248, 255] } else { [20, 20, 24, 255] };
            rgba[idx..idx + 4].copy_from_slice(&px);
        }
    }
    TrayIconImage::from_rgba(rgba, TRAY_ICON_SIZE, TRAY_ICON_SIZE).expect("32x32 RGBA valid")
}

fn load_default_tray_icon() -> TrayIconImage {
    TrayIconImage::from_resource_name("MAINICON", Some((TRAY_ICON_SIZE, TRAY_ICON_SIZE)))
        .or_else(|_| TrayIconImage::from_resource(1, Some((TRAY_ICON_SIZE, TRAY_ICON_SIZE))))
        .unwrap_or_else(|_| fallback_tray_icon())
}

fn open_external(url: &str) {
    if !is_safe_external_url(url) {
        return;
    }
    let _ = Command::new("rundll32")
        .args(["url.dll,FileProtocolHandler", url.trim()])
        .spawn();
}

const WIDGET_BRIDGE_JS: &str = r##"
(() => {
  if (window.top !== window) return;
  let lastKey = "";
  let lastGoodDevices = [];
  const cutoutCache = new Map();
  const knownImgByKey = new Map();
  const BANNER_RE = /banner|promo|advert|poster|swiper|carousel|slide|background|bg[-_]|avatar|logo|qr|activity|event|notice|guide/i;

  function isCandidateDeviceImg(im) {
    if (!im || !im.complete || im.naturalWidth < 36 || im.naturalHeight < 36) return false;
    const src = im.currentSrc || im.src || "";
    if (!src || src.endsWith(".ico") || src.endsWith(".gif")) return false;
    const meta = `${src} ${im.className || ""} ${im.alt || ""} ${im.parentElement?.className || ""}`;
    if (BANNER_RE.test(meta)) return false;
    const natRatio = im.naturalWidth / im.naturalHeight;
    if (natRatio > 2.3 || natRatio < 0.25) return false;
    const r = im.getBoundingClientRect();
    if (r.width < 20 || r.height < 20) return false;
    const renRatio = r.width / r.height;
    if (renRatio > 2.3 || renRatio < 0.25) return false;
    if (r.width > 450 && r.height > 260) return false;
    return true;
  }

  function scoreDeviceImg(im) {
    const src = (im.currentSrc || im.src || "").toLowerCase();
    const r = im.getBoundingClientRect();
    let score = Math.min(r.width * r.height, 90000);
    if (src.includes(".png") || src.includes(".webp") || src.startsWith("data:image/png")) score += 50000;
    const meta = `${src} ${im.className || ""}`;
    if (/mouse|keyboard|device|product|hub|model/i.test(meta)) score += 40000;
    return score;
  }

  function pickBestImg(imgs) {
    let best = null;
    let bestScore = -1;
    for (const im of imgs) {
      if (!isCandidateDeviceImg(im)) continue;
      const s = scoreDeviceImg(im);
      if (s > bestScore) {
        bestScore = s;
        best = im.currentSrc || im.src || "";
      }
    }
    return best;
  }

  function findDevices() {
    const out = [];
    const seen = new Set();
    const candidates = document.querySelectorAll("span,div,p,strong,b");

    for (const el of candidates) {
      if (el.children.length > 1) continue;
      const txt = (el.textContent || "").trim();
      const m = txt.match(/^(\d{1,3})\s*%$/);
      if (!m) continue;
      const bat = Number(m[1]);
      if (bat < 0 || bat > 100) continue;

      let card = el.parentElement;
      let imgSrc = null;
      let name = "";
      for (let depth = 0; depth < 6 && card; depth++, card = card.parentElement) {
        const picked = pickBestImg(card.querySelectorAll("img"));
        if (picked) {
          imgSrc = picked;
          const h = card.querySelector("h1,h2,h3,h4,[class*='name'],[class*='title']");
          if (h) name = (h.textContent || "").trim().replace(/[|\r\n]/g, " ").slice(0, 28);
          break;
        }
      }

      if (!imgSrc) {
        imgSrc = pickBestImg(document.images);
      }

      const idKey = name || "primary";
      if (imgSrc) {
        knownImgByKey.set(idKey, imgSrc);
      } else if (knownImgByKey.has(idKey)) {
        imgSrc = knownImgByKey.get(idKey);
      }

      const dedupKey = `${idKey}|${imgSrc || "none"}`;
      if (seen.has(dedupKey)) continue;
      seen.add(dedupKey);
      out.push({ bat, imgSrc, name });
      if (out.length >= 6) break;
    }
    return out;
  }

  function loadCleanCutout(src) {
    if (!src) return Promise.resolve(null);
    if (cutoutCache.has(src)) return Promise.resolve(cutoutCache.get(src));
    if (cutoutCache.size >= 24) cutoutCache.clear();

    return new Promise((resolve) => {
      const im = new Image();
      im.crossOrigin = "anonymous";
      im.onload = () => {
        try {
          const size = 28;
          const c = document.createElement("canvas");
          c.width = size;
          c.height = size;
          const ctx = c.getContext("2d");
          const scale = Math.min(size / im.naturalWidth, size / im.naturalHeight);
          const w = Math.max(1, Math.round(im.naturalWidth * scale));
          const h = Math.max(1, Math.round(im.naturalHeight * scale));
          ctx.drawImage(im, Math.round((size - w) / 2), Math.round((size - h) / 2), w, h);

          const imgData = ctx.getImageData(0, 0, size, size);
          const d = imgData.data;

          // Check if corners already transparent
          const corners = [0, (size - 1) * 4, ((size - 1) * size) * 4, (size * size - 1) * 4];
          const hasAlpha = corners.some((idx) => d[idx + 3] < 20);
          if (!hasAlpha) {
            // Flood-fill remove solid background from corners
            const bgR = d[0], bgG = d[1], bgB = d[2];
            const visited = new Uint8Array(size * size);
            const q = [0, size - 1, (size - 1) * size, size * size - 1];
            const tol = 38;
            while (q.length > 0) {
              const p = q.pop();
              if (p < 0 || p >= size * size || visited[p]) continue;
              visited[p] = 1;
              const i = p * 4;
              const dist = Math.abs(d[i] - bgR) + Math.abs(d[i + 1] - bgG) + Math.abs(d[i + 2] - bgB);
              if (dist <= tol * 3) {
                d[i + 3] = 0;
                const x = p % size, y = (p / size) | 0;
                if (x > 0) q.push(p - 1);
                if (x + 1 < size) q.push(p + 1);
                if (y > 0) q.push(p - size);
                if (y + 1 < size) q.push(p + size);
              }
            }
            ctx.putImageData(imgData, 0, 0);
          }

          const result = { canvas: c, hasAlpha };
          cutoutCache.set(src, result);
          resolve(result);
        } catch (_) {
          cutoutCache.set(src, null);
          resolve(null);
        }
      };
      im.onerror = () => { cutoutCache.set(src, null); resolve(null); };
      im.src = src;
    });
  }

  function bytesToBase64(bytes) {
    let bin = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  let hasNativeStore = false;

  async function renderDevices(devices) {
    if (!devices || devices.length === 0) return;

    const cutouts = await Promise.all(devices.map((d) => loadCleanCutout(d.imgSrc)));
    // Reject non-transparent rectangular banners if we already have a clean transparent cutout
    for (let i = 0; i < devices.length; i++) {
      const key = devices[i].name || "primary";
      const cut = cutouts[i];
      if (cut && cut.hasAlpha && devices[i].imgSrc) {
        knownImgByKey.set(`clean:${key}`, devices[i].imgSrc);
      } else if (knownImgByKey.has(`clean:${key}`)) {
        const cleanSrc = knownImgByKey.get(`clean:${key}`);
        devices[i].imgSrc = cleanSrc;
        cutouts[i] = await loadCleanCutout(cleanSrc);
      }
    }

    lastGoodDevices = devices.map((d) => ({ ...d }));

    const key = JSON.stringify(devices);
    if (key === lastKey) return;
    lastKey = key;

    const slotW = 74;
    const gap = 4;
    const totalW = Math.min(640, devices.length * slotW + (devices.length - 1) * gap);
    const totalH = 30;
    const c = document.createElement("canvas");
    c.width = totalW;
    c.height = totalH;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, totalW, totalH);

    for (let i = 0; i < devices.length; i++) {
      const x0 = i * (slotW + gap);
      if (x0 + slotW > totalW) break;
      const cut = cutouts[i];
      if (cut && cut.canvas) {
        ctx.drawImage(cut.canvas, x0 + 2, 1, 26, 26);
      }
      ctx.font = "600 13px 'Segoe UI', sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.shadowColor = "rgba(0, 0, 0, 0.8)";
      ctx.shadowBlur = 2;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 1;
      ctx.fillStyle = devices[i].charging ? "#4ade80" : "#ffffff";
      ctx.fillText(devices[i].bat + "%", x0 + 31, 15);
      ctx.shadowBlur = 0;
    }

    const summary = devices
      .map((d) => (d.name ? `${d.name} ${d.bat}%` : `${d.bat}%`))
      .join(" | ");
    const b64 = bytesToBase64(ctx.getImageData(0, 0, totalW, totalH).data);
    window.ipc.postMessage(`${totalW}|${totalH}|${summary}|${b64}`);
  }

  window.__atkOnDevices = (list) => {
    try {
      if (!Array.isArray(list)) return;
      hasNativeStore = true;
      const mapped = [];
      for (const item of list) {
        const lvl = typeof item?.batteryLevel === "number" && Number.isFinite(item.batteryLevel)
          ? Math.round(Math.max(0, Math.min(100, item.batteryLevel)))
          : null;
        if (lvl === null || lvl <= 0) continue;
        const name = String(item.label || "").replace(/[|\r\n]/g, " ").trim().slice(0, 28);
        const imgSrc = typeof item.imageSource === "string" && item.imageSource ? item.imageSource : null;
        mapped.push({ bat: lvl, imgSrc, name, charging: !!item.isCharging });
        if (mapped.length >= 6) break;
      }
      if (mapped.length > 0) {
        renderDevices(mapped);
      }
    } catch (_) {}
  };

  async function syncWidget() {
    try {
      if (typeof window.__atkEmitIpc === "function") {
        window.__atkEmitIpc(hasNativeStore ? "tray-tooltip:refresh" : "featch-tary-menu");
      }
      if (hasNativeStore) return;
      const found = findDevices();
      const devices = found.length > 0 ? found : lastGoodDevices;
      await renderDevices(devices);
    } catch (_) {}
  }

  let timer = null;
  const schedule = () => {
    if (timer) return;
    timer = setTimeout(() => { timer = null; syncWidget(); }, 1500);
  };
  window.addEventListener("load", () => {
    setTimeout(syncWidget, 1000);
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    setInterval(syncWidget, 5000);
  });
})();
"##;

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let local_app_data = std::env::var("LOCALAPPDATA").ok();
    let user_profile = std::env::var("USERPROFILE").ok();
    let data_dir = resolve_data_dir(local_app_data.as_deref(), user_profile.as_deref());
    let _ = std::fs::create_dir_all(&data_dir);
    let exe_path = std::env::current_exe().ok();
    let exe_dir = exe_path.as_deref().and_then(|p| p.parent()).map(|d| d.to_path_buf());

    if std::env::args().any(|a| a == "--serve-only") {
        let arc = asar::AsarArchive::open_default(exe_dir.as_deref(), &data_dir)?;
        let url = asar::start_local_server(Arc::new(arc))?;
        println!("SERVING {url}");
        loop {
            std::thread::sleep(std::time::Duration::from_secs(60));
        }
    }

    let Some(_instance_guard) = taskbar::acquire_single_instance(APP_TITLE) else {
        return Ok(());
    };

    let mut app_settings = settings::load_settings(&data_dir);

    let event_loop = EventLoopBuilder::<UserEvent>::with_user_event().build();
    let proxy = event_loop.create_proxy();

    let window = WindowBuilder::new()
        .with_title(APP_TITLE)
        .with_inner_size(LogicalSize::new(
            app_settings.window_width as f64,
            app_settings.window_height as f64,
        ))
        .with_min_inner_size(LogicalSize::new(960.0, 600.0))
        .with_maximized(app_settings.window_maximized)
        .with_visible(!app_settings.start_minimized)
        .build(&event_loop)?;

    // App tray icon stays strictly as the ATK logo (user can keep it in hidden tray overflow ^)
    let menu = Menu::new();
    let show_item = MenuItem::new("Mở Leviathan Client", true, None);
    let sep1 = PredefinedMenuItem::separator();
    let bat_item = CheckMenuItem::new(
        "Hiển thị pin trên Taskbar",
        true,
        app_settings.taskbar_battery_enabled,
        None,
    );
    let close_tray_item = CheckMenuItem::new(
        "Thu nhỏ vào khay khi đóng",
        true,
        app_settings.minimize_to_tray_on_close,
        None,
    );
    let login_item = CheckMenuItem::new(
        "Khởi động cùng Windows",
        true,
        app_settings.open_at_login,
        None,
    );
    let start_min_item = CheckMenuItem::new(
        "Khởi động thu nhỏ",
        true,
        app_settings.start_minimized,
        None,
    );
    let sep2 = PredefinedMenuItem::separator();
    let quit_item = MenuItem::new("Thoát", true, None);

    let show_id = show_item.id().clone();
    let bat_id = bat_item.id().clone();
    let close_tray_id = close_tray_item.id().clone();
    let login_id = login_item.id().clone();
    let start_min_id = start_min_item.id().clone();
    let quit_id = quit_item.id().clone();

    menu.append_items(&[
        &show_item,
        &sep1,
        &bat_item,
        &close_tray_item,
        &login_item,
        &start_min_item,
        &sep2,
        &quit_item,
    ])?;

    let tray_icon = TrayIconBuilder::new()
        .with_menu(Box::new(menu))
        .with_tooltip(APP_TITLE)
        .with_icon(load_default_tray_icon())
        .with_menu_on_left_click(false)
        .build()
        .ok();

    if tray_icon.is_none() && app_settings.start_minimized {
        window.set_visible(true);
    }

    let proxy_widget_click = proxy.clone();
    let mut taskbar_widget = taskbar::TaskbarWidget::new(move || {
        let _ = proxy_widget_click.send_event(UserEvent::ShowWindow);
    });

    let proxy_tray = proxy.clone();
    TrayIconEvent::set_event_handler(Some(move |event| {
        if let TrayIconEvent::Click {
            button: MouseButton::Left,
            button_state: MouseButtonState::Up,
            ..
        }
        | TrayIconEvent::DoubleClick {
            button: MouseButton::Left,
            ..
        } = event
        {
            let _ = proxy_tray.send_event(UserEvent::ShowWindow);
        }
    }));

    let proxy_menu = proxy.clone();
    MenuEvent::set_event_handler(Some(move |event: MenuEvent| {
        if event.id == show_id {
            let _ = proxy_menu.send_event(UserEvent::ShowWindow);
        } else if event.id == bat_id {
            let _ = proxy_menu.send_event(UserEvent::ToggleTaskbarBattery);
        } else if event.id == close_tray_id {
            let _ = proxy_menu.send_event(UserEvent::ToggleMinimizeOnClose);
        } else if event.id == login_id {
            let _ = proxy_menu.send_event(UserEvent::ToggleOpenAtLogin);
        } else if event.id == start_min_id {
            let _ = proxy_menu.send_event(UserEvent::ToggleStartMinimized);
        } else if event.id == quit_id {
            let _ = proxy_menu.send_event(UserEvent::Quit);
        }
    }));

    let proxy_pos = proxy.clone();
    std::thread::spawn(move || loop {
        std::thread::sleep(std::time::Duration::from_millis(500));
        if proxy_pos.send_event(UserEvent::SyncTaskbarPos).is_err() {
            break;
        }
    });

    let launch_url = asar::AsarArchive::open_default(exe_dir.as_deref(), &data_dir)
        .ok()
        .and_then(|arc| asar::start_local_server(Arc::new(arc)).ok())
        .unwrap_or_else(|| APP_URL.to_string());

    let mut web_context = WebContext::new(Some(data_dir.clone()));
    let _webview = WebViewBuilder::with_web_context(&mut web_context)
        .with_url(&launch_url)
        .with_background_color((18, 18, 22, 255))
        .with_devtools(cfg!(debug_assertions))
        .with_initialization_script(WIDGET_BRIDGE_JS)
        .with_ipc_handler(move |req| {
            if let Some(payload) = parse_widget_ipc(req.body()) {
                let _ = proxy.send_event(UserEvent::WidgetUpdate(payload));
            }
        })
        .with_new_window_req_handler(|url| {
            open_external(&url);
            false
        })
        .build(&window)?;

    let mut last_payload: Option<WidgetPayload> = None;

    event_loop.run(move |event, _, control_flow| {
        *control_flow = ControlFlow::Wait;
        match event {
            Event::WindowEvent {
                event: WindowEvent::Resized(size),
                ..
            } => {
                if !window.is_maximized() && size.width >= 960 && size.height >= 600 {
                    let scale = window.scale_factor();
                    let logical: LogicalSize<u32> = size.to_logical(scale);
                    app_settings.window_width = logical.width.clamp(960, 3840);
                    app_settings.window_height = logical.height.clamp(600, 2160);
                }
                app_settings.window_maximized = window.is_maximized();
            }
            Event::WindowEvent {
                event: WindowEvent::CloseRequested,
                ..
            } => {
                app_settings.window_maximized = window.is_maximized();
                settings::save_settings(&data_dir, &app_settings);
                if tray_icon.is_some() && app_settings.minimize_to_tray_on_close {
                    window.set_visible(false);
                } else {
                    *control_flow = ControlFlow::Exit;
                }
            }
            Event::UserEvent(UserEvent::ShowWindow) => {
                window.set_minimized(false);
                window.set_visible(true);
                window.set_focus();
            }
            Event::UserEvent(UserEvent::ToggleTaskbarBattery) => {
                app_settings.taskbar_battery_enabled = !app_settings.taskbar_battery_enabled;
                bat_item.set_checked(app_settings.taskbar_battery_enabled);
                settings::save_settings(&data_dir, &app_settings);
                if let Some(ref mut widget) = taskbar_widget {
                    if app_settings.taskbar_battery_enabled {
                        if let Some(ref p) = last_payload {
                            if let Some(ref rgba) = p.rgba {
                                widget.update(p.width, p.height, rgba);
                            }
                        }
                    } else {
                        widget.hide();
                    }
                }
            }
            Event::UserEvent(UserEvent::ToggleMinimizeOnClose) => {
                app_settings.minimize_to_tray_on_close = !app_settings.minimize_to_tray_on_close;
                close_tray_item.set_checked(app_settings.minimize_to_tray_on_close);
                settings::save_settings(&data_dir, &app_settings);
            }
            Event::UserEvent(UserEvent::ToggleOpenAtLogin) => {
                app_settings.open_at_login = !app_settings.open_at_login;
                login_item.set_checked(app_settings.open_at_login);
                if let Some(ref exe) = exe_path {
                    settings::apply_open_at_login(app_settings.open_at_login, exe);
                }
                settings::save_settings(&data_dir, &app_settings);
            }
            Event::UserEvent(UserEvent::ToggleStartMinimized) => {
                app_settings.start_minimized = !app_settings.start_minimized;
                start_min_item.set_checked(app_settings.start_minimized);
                settings::save_settings(&data_dir, &app_settings);
            }
            Event::UserEvent(UserEvent::Quit) => {
                app_settings.window_maximized = window.is_maximized();
                settings::save_settings(&data_dir, &app_settings);
                *control_flow = ControlFlow::Exit;
            }
            Event::UserEvent(UserEvent::WidgetUpdate(payload)) => {
                if let Some(ref tray) = tray_icon {
                    let tip = format_tooltip(payload.summary.as_deref());
                    let _ = tray.set_tooltip(Some(&tip));
                }
                if let Some(ref mut widget) = taskbar_widget {
                    if app_settings.taskbar_battery_enabled {
                        if let Some(ref rgba) = payload.rgba {
                            widget.update(payload.width, payload.height, rgba);
                        } else {
                            widget.hide();
                        }
                    } else {
                        widget.hide();
                    }
                }
                last_payload = Some(payload);
            }
            Event::UserEvent(UserEvent::SyncTaskbarPos) => {
                if app_settings.taskbar_battery_enabled {
                    if let Some(ref mut widget) = taskbar_widget {
                        widget.sync_position();
                    }
                }
            }
            _ => {}
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_safe_external_url() {
        assert!(is_safe_external_url("https://atkgear.com/help"));
        assert!(is_safe_external_url("http://example.com"));
        assert!(!is_safe_external_url("file:///C:/Windows/System32/cmd.exe"));
        assert!(!is_safe_external_url("javascript:alert(1)"));
        assert!(!is_safe_external_url("https://atkgear.com/a b"));
        assert!(!is_safe_external_url("https://atkgear.com/\nfoo"));
        assert!(!is_safe_external_url("https://"));
        assert!(!is_safe_external_url("https:///path"));
        assert!(!is_safe_external_url(""));
    }

    #[test]
    fn test_resolve_data_dir() {
        assert_eq!(
            resolve_data_dir(Some(r"C:\Users\A\AppData\Local"), None),
            PathBuf::from(r"C:\Users\A\AppData\Local\LeviathanClient")
        );
        assert_eq!(
            resolve_data_dir(Some(""), Some(r"C:\Users\A")),
            PathBuf::from(r"C:\Users\A\AppData\Local\LeviathanClient")
        );
        assert_eq!(
            resolve_data_dir(None, None),
            std::env::temp_dir().join(DATA_DIR_NAME)
        );
    }

    #[test]
    fn test_widget_ipc_and_taskbar_math() {
        assert_eq!(decode_base64("SGVsbG8=").as_deref(), Some(b"Hello".as_slice()));
        assert_eq!(decode_base64("bad!"), None);

        // 1x1 pixel = 4 bytes -> "AAAAAA=="
        let p = parse_widget_ipc("1|1|ATK F1 70%|AAAAAA==").unwrap();
        assert_eq!(p.width, 1);
        assert_eq!(p.height, 1);
        assert_eq!(p.summary.as_deref(), Some("ATK F1 70%"));
        assert_eq!(p.rgba, Some(vec![0, 0, 0, 0]));

        // Clear/hide payload
        let clear = parse_widget_ipc("0|0||").unwrap();
        assert_eq!(clear.width, 0);
        assert_eq!(clear.rgba, None);

        // Bounds & mismatched byte length
        assert_eq!(parse_widget_ipc("999|30|x|AAAA"), None);
        assert_eq!(parse_widget_ipc("2|2|x|AAAA"), None);

        // Premultiplied BGRA conversion
        assert_eq!(
            taskbar::rgba_to_premul_bgra(&[255, 100, 0, 128]),
            vec![0, 50, 128, 128]
        );

        // Dock position left of TrayNotifyWnd
        let rect = taskbar::Rect {
            left: 1600,
            top: 1032,
            right: 1920,
            bottom: 1080,
        };
        assert_eq!(taskbar::compute_dock_pos(rect, 72, 30), (1522, 1041));
        assert_eq!(taskbar::compute_zorder_flags(true), 0x0013);
        assert_eq!(taskbar::compute_zorder_flags(false), 0x0011);
    }

    #[test]
    fn test_asar_parser_and_offline_helpers() {
        let mut map = std::collections::HashMap::new();
        let sample = r#"{"files":{"index.html":{"size":12,"offset":"0"},"static":{"files":{"app.js":{"size":34,"offset":"12"},"skip.bin":{"size":5,"offset":"46","unpacked":true}}}}}"#;
        assert!(asar::parse_asar_tree(sample, 100, &mut map).is_some());
        assert_eq!(map.get("index.html"), Some(&(100, 12)));
        assert_eq!(map.get("static/app.js"), Some(&(112, 34)));
        assert_eq!(map.get("static/skip.bin"), None);

        assert_eq!(asar::normalize_req_path("/static/app.js?v=1"), Some("static/app.js"));
        assert_eq!(asar::normalize_req_path("/../secret"), None);

        let cleaned = asar::patch_index_html(b"<head><script>var _hmt=[];hm.baidu.com/hm.js</script><title>OK</title></head>");
        let cleaned_str = std::str::from_utf8(&cleaned).unwrap();
        assert!(!cleaned_str.contains("hm.baidu.com"));
        assert!(cleaned_str.contains("name=\"referrer\" content=\"no-referrer\""));

        assert_eq!(asar::sanitize_wallpaper_id("wp-yinling_1/../x").as_deref(), Some("wp-yinling_1x"));
        assert!(asar::is_allowed_wallpaper_url("https://wallpaper.atkgear.com/download/video/a/wallpaper.jpg"));
        assert!(asar::is_allowed_wallpaper_url("https://cdn.atk.pro/device/ossAssets/theme-background/yinling.png"));
        assert!(asar::is_allowed_wallpaper_url("https://cdn.vxe.com/vxe-admin/upload/1782112829746_j5ixnn9.jpg"));
        assert!(!asar::is_allowed_wallpaper_url("http://127.0.0.1/secret"));
        assert_eq!(
            asar::resolve_wallpaper_url("/api/wp-asset/download/video/a/preview.png").as_deref(),
            Some("https://wallpaper.atkgear.com/download/video/a/preview.png")
        );
        assert_eq!(asar::resolve_wallpaper_url("/api/wp-asset/../etc/passwd"), None);

        // Verify embedded ASAR works completely standalone without any external app.asar on disk
        let tmp = std::env::temp_dir().join("atk-hub-test-embedded");
        let _ = std::fs::remove_dir_all(&tmp);
        let _ = std::fs::create_dir_all(&tmp);
        assert!(asar::AsarArchive::open_embedded(b"bad", &tmp).is_err());
        assert!(asar::AsarArchive::open_embedded(&[0u8; 32], &tmp).is_err());
        let arc = asar::AsarArchive::open_default(Some(&tmp), &tmp).expect("open embedded app.asar");
        assert!(arc.entry_count() > 100);
        let (html, mime) = arc.read_entry("/").expect("read index.html");
        assert!(mime.starts_with("text/html"));
        let html_str = std::str::from_utf8(&html).unwrap();
        assert!(html_str.contains("Leviathan Client"));
        assert!(!html_str.contains("hm.baidu.com"));
        assert!(html_str.contains("no-referrer"));
        assert!(html_str.contains("/everglide.js"));

        let (ev_js, ev_mime) = arc.read_entry("/everglide.js").expect("read everglide.js");
        assert!(ev_mime.starts_with("application/javascript"));
        assert!(std::str::from_utf8(&ev_js).unwrap().contains("EverglideController"));

        let (wl_js, wl_mime) = arc.read_entry("/wlmouse.js").expect("read wlmouse.js");
        assert!(wl_mime.starts_with("application/javascript"));
        assert!(std::str::from_utf8(&wl_js).unwrap().contains("WlmouseController"));

        let (shim, js_mime) = arc
            .read_entry("/static/ipcrenderer-util-Cgmiwaia.js")
            .expect("read patched ipc shim");
        assert!(js_mime.starts_with("application/javascript"));
        assert!(std::str::from_utf8(&shim).unwrap().contains("__atkOnDevices"));

        let (ud, ud_mime) = arc
            .read_entry("/static/useDevice-B_rXwMUa.js")
            .expect("read patched useDevice");
        assert!(ud_mime.starts_with("application/javascript"));
        let ud_tail = std::str::from_utf8(&ud[ud.len().saturating_sub(256)..]).unwrap();
        assert!(ud_tail.contains("__atkInternals"));

        #[cfg(all(windows, not(target_env = "msvc")))]
        {
            assert!(wv2_loader::ensure_module() != 0, "embedded WebView2Loader.dll failed to load");
            assert!(
                wv2_loader::resolve_proc(b"CreateCoreWebView2EnvironmentWithOptions\0").is_some(),
                "CreateCoreWebView2EnvironmentWithOptions missing in extracted WebView2Loader.dll"
            );
        }
        let _ = std::fs::remove_dir_all(&tmp);
    }

    #[test]
    fn test_settings_roundtrip_and_clamp() {
        let mut s = settings::AppSettings::default();
        s.open_at_login = true;
        s.minimize_to_tray_on_close = false;
        s.start_minimized = true;
        s.taskbar_battery_enabled = false;
        s.window_width = 1600;
        s.window_height = 900;
        s.window_maximized = true;

        let serialized = settings::serialize_settings(&s);
        let parsed = settings::parse_settings(&serialized);
        assert_eq!(parsed, s);

        let clamped = settings::parse_settings(r#"{"windowWidth": 100, "windowHeight": 99999}"#);
        assert_eq!(clamped.window_width, 960);
        assert_eq!(clamped.window_height, 2160);
    }

    #[test]
    fn test_everglide_and_wlmouse_driver_modules() {
        let js = drivers::EVERGLIDE_NATIVE_JS;
        assert!(js.contains("0x1ca6"));
        assert!(js.contains("AE64_SPEC"));
        assert!(js.contains("SU66_SPEC"));
        assert!(js.contains("_hidQueue"));
        assert!(js.contains("_resolveListPos"));
        assert!(js.contains("_hwPerfCache"));
        assert!(js.contains("_supportsIntervalRt"));
        assert!(drivers::LOGITECH_NATIVE_JS.contains("0x046d"));
        assert!(drivers::LOGITECH_NATIVE_JS.contains("0x1b0c"));
        assert!(drivers::LOGITECH_NATIVE_JS.contains("PRO X 3 SUPERSTRIKE"));
        assert!(drivers::RAZER_NATIVE_JS.contains("0x1532"));
        assert!(drivers::RAZER_NATIVE_JS.contains("Razer Viper V3 Pro"));
        assert!(drivers::BRANDS_NATIVE_JS.contains("0x3837"));
        assert!(drivers::BRANDS_NATIVE_JS.contains("0x258a"));
        assert!(drivers::BRANDS_NATIVE_JS.contains("0x373e"));
        assert!(drivers::BRANDS_NATIVE_JS.contains("0x3710"));
        assert!(drivers::BRANDS_NATIVE_JS.contains("0x33e4"));
        assert!(drivers::BRANDS_NATIVE_JS.contains("0x361d"));
        assert!(drivers::BRANDS_NATIVE_JS.contains("Ninjutso Sora V3"));
        assert!(drivers::BRANDS_NATIVE_JS.contains("Ninjutso Sora V2"));
        assert!(drivers::REBRAND_NATIVE_JS.contains("Leviathan Client"));
        assert!(js.contains("setShakeOptimization"));
        assert!(js.contains("setSystemMode"));
        assert!(js.contains("setStripLight"));
        assert!(js.contains("[8000, 4000, 2000, 1000, 500, 250]"));
        assert!(js.contains("__isHidFactory = true"));
        assert!(js.contains("EverglideController extends cse"));
        assert!(js.contains("setDeviceByDeviceHid"));
        assert!(!js.contains("#atk-ev-page"));

        let wl = drivers::WLMOUSE_NATIVE_JS;
        assert!(wl.contains("0x36a7"));
        assert!(wl.contains("WlmouseController extends XV"));
        assert!(wl.contains("BEAST X PRO"));
        assert!(wl.contains("[Ar.FarDistance]: false"));
        assert!(wl.contains("[Ar.BottomButton]: false"));
    }
}
