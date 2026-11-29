use std::collections::HashMap;
use std::fs::{self, File};
use std::io::{self, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::os::windows::fs::FileExt;
use std::os::windows::process::CommandExt;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::{Arc, Condvar, Mutex};
use std::time::Duration;

const MAX_HEADER_JSON: usize = 16 * 1024 * 1024;
const PREFERRED_PORT: u16 = 47291;
const CREATE_NO_WINDOW: u32 = 0x0800_0000;
const MAX_CONCURRENT_FETCHES: usize = 12;

struct FetchLimiter {
    active: Mutex<usize>,
    cv: Condvar,
}

impl FetchLimiter {
    fn new() -> Self {
        Self {
            active: Mutex::new(0),
            cv: Condvar::new(),
        }
    }

    fn acquire(&self) -> FetchGuard<'_> {
        let mut count = self.active.lock().unwrap();
        while *count >= MAX_CONCURRENT_FETCHES {
            count = self.cv.wait(count).unwrap();
        }
        *count += 1;
        FetchGuard { limiter: self }
    }
}

struct FetchGuard<'a> {
    limiter: &'a FetchLimiter,
}

impl Drop for FetchGuard<'_> {
    fn drop(&mut self) {
        let mut count = self.limiter.active.lock().unwrap();
        *count = count.saturating_sub(1);
        self.limiter.cv.notify_one();
    }
}

pub static EMBEDDED_ASAR: &[u8] = include_bytes!(env!("ATK_EMBED_ASAR"));

enum AsarBacking {
    File(File),
    Embedded(&'static [u8]),
}

pub struct AsarArchive {
    backing: AsarBacking,
    entries: HashMap<String, (u64, usize)>,
    wallpaper_dir: PathBuf,
    limiter: FetchLimiter,
}

fn parse_asar_entries(hdr_16: &[u8; 16], json_bytes: &[u8]) -> io::Result<HashMap<String, (u64, usize)>> {
    let header_size = u32::from_le_bytes(hdr_16[4..8].try_into().unwrap()) as u64;
    let json_str = std::str::from_utf8(json_bytes)
        .map_err(|_| io::Error::new(io::ErrorKind::InvalidData, "invalid asar utf8"))?;
    let data_base = 8u64
        .checked_add(header_size)
        .ok_or_else(|| io::Error::new(io::ErrorKind::InvalidData, "offset overflow"))?;
    let mut entries = HashMap::new();
    parse_asar_tree(json_str, data_base, &mut entries)
        .ok_or_else(|| io::Error::new(io::ErrorKind::InvalidData, "malformed asar json"))?;
    Ok(entries)
}

impl AsarArchive {
    fn from_backing(
        backing: AsarBacking,
        entries: HashMap<String, (u64, usize)>,
        data_dir: &Path,
    ) -> Self {
        let wallpaper_dir = data_dir.join("wallpapers");
        let _ = fs::create_dir_all(wallpaper_dir.join("cache"));
        Self {
            backing,
            entries,
            wallpaper_dir,
            limiter: FetchLimiter::new(),
        }
    }

    pub fn open(path: &Path, data_dir: &Path) -> io::Result<Self> {
        let mut file = File::open(path)?;
        let mut hdr = [0u8; 16];
        file.read_exact(&mut hdr)?;
        let json_len = u32::from_le_bytes(hdr[12..16].try_into().unwrap()) as usize;
        if json_len == 0 || json_len > MAX_HEADER_JSON {
            return Err(io::Error::new(io::ErrorKind::InvalidData, "invalid asar header size"));
        }
        let mut json_buf = vec![0u8; json_len];
        file.read_exact(&mut json_buf)?;
        let entries = parse_asar_entries(&hdr, &json_buf)?;
        Ok(Self::from_backing(AsarBacking::File(file), entries, data_dir))
    }

    pub fn open_embedded(bytes: &'static [u8], data_dir: &Path) -> io::Result<Self> {
        if bytes.len() < 16 {
            return Err(io::Error::new(io::ErrorKind::InvalidData, "truncated embedded asar"));
        }
        let hdr: [u8; 16] = bytes[..16].try_into().unwrap();
        let json_len = u32::from_le_bytes(hdr[12..16].try_into().unwrap()) as usize;
        if json_len == 0 || json_len > MAX_HEADER_JSON {
            return Err(io::Error::new(io::ErrorKind::InvalidData, "invalid asar header size"));
        }
        let json_end = 16usize
            .checked_add(json_len)
            .ok_or_else(|| io::Error::new(io::ErrorKind::InvalidData, "asar header overflow"))?;
        let json_buf = bytes
            .get(16..json_end)
            .ok_or_else(|| io::Error::new(io::ErrorKind::UnexpectedEof, "truncated embedded asar header"))?;
        let entries = parse_asar_entries(&hdr, json_buf)?;
        Ok(Self::from_backing(AsarBacking::Embedded(bytes), entries, data_dir))
    }

    /// Loads an explicit `app.asar` beside the binary if present, otherwise uses the embedded bundle.
    pub fn open_default(exe_dir: Option<&Path>, data_dir: &Path) -> io::Result<Self> {
        if let Some(dir) = exe_dir {
            for rel in [Path::new("app.asar"), Path::new(r"resources\main\app.asar")] {
                let candidate = dir.join(rel);
                if candidate.is_file() {
                    if let Ok(arc) = Self::open(&candidate, data_dir) {
                        return Ok(arc);
                    }
                }
            }
        }
        Self::open_embedded(EMBEDDED_ASAR, data_dir)
    }

    fn read_exact_at(&self, offset: u64, buf: &mut [u8]) -> Option<()> {
        match &self.backing {
            AsarBacking::File(file) => {
                let mut read_total = 0;
                while read_total < buf.len() {
                    let n = file.seek_read(&mut buf[read_total..], offset + read_total as u64).ok()?;
                    if n == 0 {
                        return None;
                    }
                    read_total += n;
                }
                Some(())
            }
            AsarBacking::Embedded(bytes) => {
                let start = usize::try_from(offset).ok()?;
                let end = start.checked_add(buf.len())?;
                buf.copy_from_slice(bytes.get(start..end)?);
                Some(())
            }
        }
    }

    #[cfg(test)]
    pub fn entry_count(&self) -> usize {
        self.entries.len()
    }

    pub fn read_entry(&self, req_path: &str) -> Option<(Vec<u8>, &'static str)> {
        let clean = normalize_req_path(req_path)?;
        if clean == "everglide.js" {
            return Some((
                crate::drivers::EVERGLIDE_NATIVE_JS.as_bytes().to_vec(),
                "application/javascript; charset=utf-8",
            ));
        }
        if clean == "wlmouse.js" {
            return Some((
                crate::drivers::WLMOUSE_NATIVE_JS.as_bytes().to_vec(),
                "application/javascript; charset=utf-8",
            ));
        }
        if clean == "logitech.js" {
            return Some((
                crate::drivers::LOGITECH_NATIVE_JS.as_bytes().to_vec(),
                "application/javascript; charset=utf-8",
            ));
        }
        if clean == "razer.js" {
            return Some((
                crate::drivers::RAZER_NATIVE_JS.as_bytes().to_vec(),
                "application/javascript; charset=utf-8",
            ));
        }
        if clean == "brands.js" {
            return Some((
                crate::drivers::BRANDS_NATIVE_JS.as_bytes().to_vec(),
                "application/javascript; charset=utf-8",
            ));
        }
        if clean == "rebrand.js" {
            return Some((
                crate::drivers::REBRAND_NATIVE_JS.as_bytes().to_vec(),
                "application/javascript; charset=utf-8",
            ));
        }
        if clean == "assets/leviathan-icon.png" || clean == "desktop-logo.png" {
            return Some((crate::drivers::LEVIATHAN_ICON_PNG.to_vec(), "image/png"));
        }
        if clean == "favicon.ico" {
            return Some((crate::drivers::LEVIATHAN_ICON_ICO.to_vec(), "image/x-icon"));
        }
        let target = if clean.is_empty() {
            "index.html"
        } else if self.entries.contains_key(clean) {
            clean
        } else if !clean.contains('.') {
            "index.html"
        } else {
            return None;
        };

        let &(offset, size) = self.entries.get(target)?;
        let mut buf = vec![0u8; size];
        self.read_exact_at(offset, &mut buf)?;

        if target == "index.html" {
            buf = patch_index_html(&buf);
        } else if is_ipc_util_module(target) {
            buf = IPC_SHIM_JS.as_bytes().to_vec();
        } else if is_use_device_module(target) {
            buf = patch_use_device_module(&buf);
        }
        Some((buf, mime_type(target)))
    }

    pub fn wallpaper_file_for(&self, id: &str) -> Option<PathBuf> {
        let safe = sanitize_wallpaper_id(id)?;
        for ext in ["jpg", "png", "webp", "jpeg"] {
            let p = self.wallpaper_dir.join(format!("{safe}.{ext}"));
            if p.is_file() {
                return Some(p);
            }
        }
        None
    }

    pub fn download_and_apply_wallpaper(&self, id: &str, url: &str) -> bool {
        let Some(safe) = sanitize_wallpaper_id(id) else { return false; };
        if let Some(existing) = self.wallpaper_file_for(&safe) {
            return crate::taskbar::set_desktop_wallpaper(&existing);
        }
        let resolved = resolve_wallpaper_url(url);
        let Some(remote_url) = resolved.as_deref().filter(|u| is_allowed_wallpaper_url(u)) else {
            return false;
        };
        let ext = remote_url
            .split('?')
            .next()
            .unwrap_or(remote_url)
            .rsplit('.')
            .next()
            .filter(|e| matches!(e.to_ascii_lowercase().as_str(), "jpg" | "jpeg" | "png" | "webp"))
            .unwrap_or("jpg");
        let dest = self.wallpaper_dir.join(format!("{safe}.{ext}"));
        if let Some(rel) = url.trim().strip_prefix("/api/wp-asset/") {
            let cache_key: String = rel
                .split('?')
                .next()
                .unwrap_or(rel)
                .chars()
                .map(|c| if c.is_ascii_alphanumeric() || c == '.' || c == '-' { c } else { '_' })
                .collect();
            let cached = self.wallpaper_dir.join("cache").join(&cache_key);
            if cached.is_file() && fs::copy(&cached, &dest).is_ok() {
                return crate::taskbar::set_desktop_wallpaper(&dest);
            }
        }
        let tmp = self.wallpaper_dir.join(format!("{safe}.{ext}.tmp"));
        let ok = Command::new("curl.exe")
            .creation_flags(CREATE_NO_WINDOW)
            .args(["-sSL", "--http1.1", "--compressed", "--connect-timeout", "20", "--max-time", "120", "-o"])
            .arg(&tmp)
            .arg(remote_url)
            .status()
            .map(|s| s.success())
            .unwrap_or(false);
        if !ok || fs::metadata(&tmp).map(|m| m.len() < 512).unwrap_or(true) {
            let _ = fs::remove_file(&tmp);
            return false;
        }
        if fs::rename(&tmp, &dest).is_err() {
            let _ = fs::remove_file(&tmp);
            return false;
        }
        crate::taskbar::set_desktop_wallpaper(&dest)
    }
}

pub fn sanitize_wallpaper_id(id: &str) -> Option<String> {
    let clean: String = id
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_'))
        .take(64)
        .collect();
    (!clean.is_empty()).then_some(clean)
}

pub fn resolve_wallpaper_url(raw: &str) -> Option<String> {
    let u = raw.trim();
    if let Some(rel) = u.strip_prefix("/api/wp-asset/") {
        let clean = normalize_req_path(rel)?;
        if clean.is_empty() || clean.chars().any(|c| c.is_control() || c.is_whitespace()) {
            return None;
        }
        return Some(format!("https://wallpaper.atkgear.com/{clean}"));
    }
    is_allowed_wallpaper_url(u).then(|| u.to_string())
}

pub fn is_allowed_wallpaper_url(url: &str) -> bool {
    let u = url.trim();
    if u.chars().any(|c| c.is_control() || c.is_whitespace()) {
        return false;
    }
    u.starts_with("https://wallpaper.atkgear.com/")
        || u.starts_with("https://bpcdn.atkgear.com/")
        || u.starts_with("https://cdn.atk.pro/")
        || u.starts_with("https://cdn.vxe.com/")
}

pub fn is_ipc_util_module(path: &str) -> bool {
    path.starts_with("static/ipcrenderer-util-") && path.ends_with(".js")
}

pub fn is_use_device_module(path: &str) -> bool {
    path.starts_with("static/useDevice-") && path.ends_with(".js")
}

pub fn patch_use_device_module(js: &[u8]) -> Vec<u8> {
    let Ok(s) = std::str::from_utf8(js) else {
        return js.to_vec();
    };
    let expose = "window.__atkInternals={gm,pm,cse,XV,qo,No,Xo,Ar,pge,ERa,MW};";
    let mut out = s.replacen(
        "function fge(){gm.registerFilters(pge)}",
        &format!("function fge(){{{expose}if(window.__atkRegisterEverglide)window.__atkRegisterEverglide();if(window.__atkRegisterWlmouse)window.__atkRegisterWlmouse();if(window.__atkRegisterLogitech)window.__atkRegisterLogitech();if(window.__atkRegisterRazer)window.__atkRegisterRazer();if(window.__atkRegisterBrands)window.__atkRegisterBrands();gm.registerFilters(pge)}}"),
        1,
    );
    out = out.replacen(
        "if(X()){d(0);",
        "if(x&&x.__isEverglide){const{data:e}=await x.getDeviceData(void 0,d);return r.setDeviceData(e),d(100),xM.close(),H.value=z.value?.[0]?.menus?.[0]?.component,void(Q.value=!0)}if(X()){d(0);",
        1,
    );
    out = out.replacen(
        "w(Mee,{id:\"performance-setting-sensor-rate\"",
        "(window.__atkInternals?.gm?.getCurrentApi()?.__isWlmouse||window.__atkInternals?.gm?.getCurrentApi()?.__isLogitech||window.__atkInternals?.gm?.getCurrentApi()?.__isRazer||window.__atkInternals?.gm?.getCurrentApi()?.__isVendorMouse)?Ke(\"\",!0):w(Mee,{id:\"performance-setting-sensor-rate\"",
        1,
    );
    out = out.replacen(
        "return i(a)||o(a)?[...[Vr.PAW3950,Vr.PAW3950DM].includes(h.value.sensor)?[{label:\"0.7mm\",value:3}]:[],...e]:[...e]",
        "return a?.__isWlmouse?(a._model?.[4]?.includes(.7)?[{label:\"0.7mm\",value:3},...e]:[...e]):i(a)||o(a)?[...[Vr.PAW3950,Vr.PAW3950DM].includes(h.value.sensor)?[{label:\"0.7mm\",value:3}]:[],...e]:[...e]",
        1,
    );
    out.push_str(&format!("\n;{expose}\n"));
    out.into_bytes()
}

const IPC_SHIM_JS: &str = r#"
const listeners = (window.__atkIpcListeners = window.__atkIpcListeners || new Map());
const wpMeta = (window.__atkWpMeta = window.__atkWpMeta || new Map());
window.__atkEmitIpc = (ch, ...args) => {
  const set = listeners.get(ch);
  if (!set) return;
  for (const fn of [...set]) {
    try { fn({}, ...args); } catch (_) {}
  }
};
function add(ch, fn) {
  if (!listeners.has(ch)) listeners.set(ch, new Set());
  listeners.get(ch).add(fn);
}
function rem(ch, fn) {
  const set = listeners.get(ch);
  if (set) set.delete(fn);
}
function remAll(ch) {
  listeners.delete(ch);
}
function once(ch, fn) {
  const w = (...a) => { rem(ch, w); fn(...a); };
  add(ch, w);
}
async function invoke(ch, ...args) {
  if (ch === "tray-tooltip:update" && typeof window.__atkOnDevices === "function") {
    window.__atkOnDevices(args[0]);
    return undefined;
  }
  if (ch === "wallpaper:get-displays") {
    return [{ id: 0, index: 0, name: "Display 1", primary: true, isPrimary: true, width: screen.width, height: screen.height }];
  }
  if (ch === "wallpaper:get-applied-monitors") {
    try {
      const cur = localStorage.getItem("atk_desktop_wp_id");
      return cur ? { [cur]: [0] } : {};
    } catch (_) { return {}; }
  }
  if (ch === "wallpaper:get-downloaded") {
    try {
      const r = await fetch("/api/wallpaper/list");
      return r.ok ? await r.json() : [];
    } catch (_) { return []; }
  }
  if (ch === "wallpaper:is-downloaded") {
    const id = String(args[0] || "");
    try {
      const r = await fetch(`/api/wallpaper/has?id=${encodeURIComponent(id)}`);
      return r.ok && (await r.text()) === "1";
    } catch (_) { return false; }
  }
  if (ch === "wallpaper:download") {
    const info = args[0] || {};
    const id = String(info.wallpaperId || info.id || "");
    const rawUrl = info.imageUrl || info.previewUrl || info.thumbnailUrl || info.downloadUrl || "";
    const imgUrl = /\.(mp4|webm)(?:[?#]|$)/i.test(rawUrl)
      ? rawUrl.replace(/video\.(mp4|webm)/i, "wallpaper.jpg")
      : rawUrl;
    wpMeta.set(id, { ...info, imgUrl });
    window.__atkEmitIpc("wallpaper:download-progress", { wallpaperId: id, progress: 100 });
    return { id, localPath: imgUrl };
  }
  if (ch === "wallpaper:apply") {
    const req = args[0] || {};
    const id = String(req.wallpaperId || "");
    const meta = wpMeta.get(id) || {};
    const url = meta.imgUrl || "";
    if (!id) return false;
    try {
      const r = await fetch("/api/wallpaper/apply", {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: `${id}|${url}`,
      });
      if (r.ok) {
        try { localStorage.setItem("atk_desktop_wp_id", id); } catch (_) {}
        return true;
      }
    } catch (_) {}
    return false;
  }
  if (ch === "wallpaper:get-current") {
    try { return localStorage.getItem("atk_desktop_wp_id"); } catch (_) { return null; }
  }
  return undefined;
}
function send(ch, ...args) {
  if (ch === "tray-tooltip:update" && typeof window.__atkOnDevices === "function") {
    window.__atkOnDevices(args[0]);
  }
}
export { rem as a, remAll as i, add as n, send as o, once as r, invoke as s, add as t };
"#;

pub fn normalize_req_path(raw: &str) -> Option<&str> {
    let without_query = raw.split('?').next().unwrap_or(raw);
    let trimmed = without_query.trim_start_matches('/');
    if trimmed.contains("..") || trimmed.contains('\\') || trimmed.bytes().any(|b| b < 0x20) {
        return None;
    }
    Some(trimmed)
}

pub fn patch_index_html(html: &[u8]) -> Vec<u8> {
    let stripped = strip_baidu_analytics(html);
    let Ok(s) = std::str::from_utf8(&stripped) else {
        return stripped;
    };
    let mut out = s.replace("<title>ATK HUB</title>", "<title>Leviathan Client</title>");
    // Critical: send no Referer so wallpaper.atkgear.com CDN never drops image requests from 127.0.0.1
    if !out.contains("name=\"referrer\"") {
        if let Some(pos) = out.find("<head>") {
            out.insert_str(
                pos + "<head>".len(),
                "\n  <meta name=\"referrer\" content=\"no-referrer\" />\n  <link rel=\"icon\" type=\"image/png\" href=\"./assets/leviathan-icon.png\" />\n  <script src=\"./rebrand.js\"></script>\n  <script src=\"./everglide.js\"></script>\n  <script src=\"./wlmouse.js\"></script>\n  <script src=\"./logitech.js\"></script>\n  <script src=\"./razer.js\"></script>\n  <script src=\"./brands.js\"></script>",
            );
        }
    }
    out.into_bytes()
}

pub fn strip_baidu_analytics(html: &[u8]) -> Vec<u8> {
    let Ok(s) = std::str::from_utf8(html) else {
        return html.to_vec();
    };
    if let Some(pos) = s.find("hm.baidu.com") {
        if let (Some(start), Some(rel_end)) = (s[..pos].rfind("<script"), s[pos..].find("</script>")) {
            let end = pos + rel_end + "</script>".len();
            let mut out = String::with_capacity(s.len());
            out.push_str(&s[..start]);
            out.push_str(&s[end..]);
            return out.into_bytes();
        }
    }
    html.to_vec()
}

pub fn mime_type(path: &str) -> &'static str {
    let ext = path.rsplit('.').next().unwrap_or("").to_ascii_lowercase();
    match ext.as_str() {
        "html" | "htm" => "text/html; charset=utf-8",
        "js" | "mjs" => "application/javascript; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "json" => "application/json; charset=utf-8",
        "svg" => "image/svg+xml",
        "png" => "image/png",
        "webp" => "image/webp",
        "ico" => "image/x-icon",
        "gif" => "image/gif",
        "jpg" | "jpeg" => "image/jpeg",
        "wasm" => "application/wasm",
        "woff2" => "font/woff2",
        "woff" => "font/woff",
        "ttf" => "font/ttf",
        "webm" => "video/webm",
        "mp4" => "video/mp4",
        _ => "application/octet-stream",
    }
}

pub fn start_local_server(archive: Arc<AsarArchive>) -> io::Result<String> {
    let listener = TcpListener::bind(("127.0.0.1", PREFERRED_PORT))
        .or_else(|_| TcpListener::bind(("127.0.0.1", 0)))?;
    let port = listener.local_addr()?.port();
    std::thread::spawn(move || {
        for stream in listener.incoming().flatten() {
            let arc = Arc::clone(&archive);
            std::thread::spawn(move || handle_client(stream, &arc));
        }
    });
    Ok(format!("http://127.0.0.1:{port}/?v=3"))
}

fn handle_client(mut stream: TcpStream, archive: &AsarArchive) {
    let _ = stream.set_read_timeout(Some(Duration::from_secs(2)));
    let _ = stream.set_write_timeout(Some(Duration::from_secs(10)));
    let mut req_buf = [0u8; 8192];
    let Ok(n) = stream.read(&mut req_buf) else { return };
    if n == 0 {
        return;
    }
    let req_str = std::str::from_utf8(&req_buf[..n]).unwrap_or("");
    let req_line = req_str.lines().next().unwrap_or("");
    let mut parts = req_line.split_whitespace();
    let method = parts.next().unwrap_or("");
    let path = parts.next().unwrap_or("/");

    if method == "POST" && path == "/api/wallpaper/apply" {
        let body = req_str.split("\r\n\r\n").nth(1).unwrap_or("").trim();
        let ok = body
            .split_once('|')
            .map(|(id, url)| archive.download_and_apply_wallpaper(id.trim(), url.trim()))
            .unwrap_or(false);
        let resp = if ok {
            "HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: 2\r\nConnection: close\r\n\r\nok"
        } else {
            "HTTP/1.1 400 Bad Request\r\nContent-Type: text/plain\r\nContent-Length: 3\r\nConnection: close\r\n\r\nerr"
        };
        let _ = stream.write_all(resp.as_bytes());
        return;
    }

    if method == "GET" && path.starts_with("/api/wallpaper/has?") {
        let id = path.split("id=").nth(1).unwrap_or("");
        let has = if archive.wallpaper_file_for(id).is_some() { "1" } else { "0" };
        let resp = format!("HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: 1\r\nConnection: close\r\n\r\n{has}");
        let _ = stream.write_all(resp.as_bytes());
        return;
    }

    if method == "GET" && path == "/api/wallpaper/list" {
        let resp = "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: 2\r\nConnection: close\r\n\r\n[]";
        let _ = stream.write_all(resp.as_bytes());
        return;
    }

    if (method == "GET" || method == "HEAD") && path == "/api/wp-list" {
        let cache_file = archive.wallpaper_dir.join("list-v3.json");
        let cached = fs::read(&cache_file).ok().filter(|b| b.len() > 1024);
        let body = if let Some(b) = cached {
            Some(b)
        } else {
            let out = Command::new("curl.exe")
                .creation_flags(CREATE_NO_WINDOW)
                .args(["-sSL", "--compressed", "--max-time", "20", "https://wallpaper.atkgear.com/list-v3.json"])
                .output();
            match out {
                Ok(res) if res.status.success() && res.stdout.len() > 1024 => {
                    let rewritten = String::from_utf8_lossy(&res.stdout)
                        .replace("https://wallpaper.atkgear.com/", "/api/wp-asset/")
                        .into_bytes();
                    let _ = fs::write(&cache_file, &rewritten);
                    Some(rewritten)
                }
                _ => None,
            }
        };
        match body {
            Some(rewritten) => {
                let header = format!(
                    "HTTP/1.1 200 OK\r\nContent-Type: application/json; charset=utf-8\r\nContent-Length: {}\r\nAccess-Control-Allow-Origin: *\r\nCache-Control: public, max-age=300\r\nConnection: close\r\n\r\n",
                    rewritten.len()
                );
                let _ = stream.write_all(header.as_bytes());
                if method == "GET" {
                    let _ = stream.write_all(&rewritten);
                }
            }
            None => {
                let _ = stream.write_all(b"HTTP/1.1 502 Bad Gateway\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
            }
        }
        return;
    }

    if (method == "GET" || method == "HEAD") && path.starts_with("/api/wp-asset/") {
        let Some(remote_url) = resolve_wallpaper_url(path) else {
            let _ = stream.write_all(b"HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
            return;
        };
        let cache_key: String = path
            .trim_start_matches("/api/wp-asset/")
            .chars()
            .map(|c| if c.is_ascii_alphanumeric() || c == '.' || c == '-' { c } else { '_' })
            .collect();
        let cache_path = archive.wallpaper_dir.join("cache").join(&cache_key);
        let bytes = if let Ok(b) = fs::read(&cache_path) {
            Some(b)
        } else {
            let _guard = archive.limiter.acquire();
            if let Ok(b) = fs::read(&cache_path) {
                Some(b)
            } else {
                let tmp = archive.wallpaper_dir.join("cache").join(format!("{cache_key}.tmp"));
                let ok = Command::new("curl.exe")
                    .creation_flags(CREATE_NO_WINDOW)
                    .args(["-sSL", "--http1.1", "--compressed", "--connect-timeout", "20", "--max-time", "90", "-o"])
                    .arg(&tmp)
                    .arg(&remote_url)
                    .status()
                    .map(|s| s.success())
                    .unwrap_or(false);
                if ok && fs::metadata(&tmp).map(|m| m.len() > 64).unwrap_or(false) {
                    let _ = fs::rename(&tmp, &cache_path);
                    fs::read(&cache_path).ok()
                } else {
                    let _ = fs::remove_file(&tmp);
                    None
                }
            }
        };
        match bytes {
            Some(data) => {
                let mime = mime_type(&remote_url);
                let header = format!(
                    "HTTP/1.1 200 OK\r\nContent-Type: {mime}\r\nContent-Length: {}\r\nReferrer-Policy: no-referrer\r\nAccess-Control-Allow-Origin: *\r\nCache-Control: public, max-age=86400\r\nConnection: close\r\n\r\n",
                    data.len()
                );
                let _ = stream.write_all(header.as_bytes());
                if method == "GET" {
                    let _ = stream.write_all(&data);
                }
            }
            None => {
                let _ = stream.write_all(b"HTTP/1.1 502 Bad Gateway\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
            }
        }
        return;
    }

    if method != "GET" && method != "HEAD" {
        let _ = stream.write_all(b"HTTP/1.1 405 Method Not Allowed\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
        return;
    }

    match archive.read_entry(path) {
        Some((body, mime)) => {
            let header = format!(
                "HTTP/1.1 200 OK\r\nContent-Type: {mime}\r\nContent-Length: {}\r\nReferrer-Policy: no-referrer\r\nAccess-Control-Allow-Origin: *\r\nCache-Control: no-store, no-cache, must-revalidate\r\nConnection: close\r\n\r\n",
                body.len()
            );
            let _ = stream.write_all(header.as_bytes());
            if method == "GET" {
                let _ = stream.write_all(&body);
            }
        }
        None => {
            let _ = stream.write_all(b"HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
        }
    }
}

// --- Minimal zero-dependency JSON parser tailored to ASAR header trees ---

struct JsonScanner<'a> {
    b: &'a [u8],
    i: usize,
}

impl<'a> JsonScanner<'a> {
    fn skip_ws(&mut self) {
        while self.i < self.b.len() && matches!(self.b[self.i], b' ' | b'\t' | b'\r' | b'\n') {
            self.i += 1;
        }
    }

    fn peek(&mut self) -> Option<u8> {
        self.skip_ws();
        self.b.get(self.i).copied()
    }

    fn expect(&mut self, ch: u8) -> Option<()> {
        if self.peek() == Some(ch) {
            self.i += 1;
            Some(())
        } else {
            None
        }
    }

    fn parse_string(&mut self) -> Option<String> {
        self.expect(b'"')?;
        let mut out = String::new();
        while self.i < self.b.len() {
            let c = self.b[self.i];
            self.i += 1;
            match c {
                b'"' => return Some(out),
                b'\\' => {
                    let esc = *self.b.get(self.i)?;
                    self.i += 1;
                    match esc {
                        b'"' => out.push('"'),
                        b'\\' => out.push('\\'),
                        b'/' => out.push('/'),
                        b'n' => out.push('\n'),
                        b'r' => out.push('\r'),
                        b't' => out.push('\t'),
                        b'u' => {
                            let hex = std::str::from_utf8(self.b.get(self.i..self.i + 4)?).ok()?;
                            let code = u32::from_str_radix(hex, 16).ok()?;
                            self.i += 4;
                            if let Some(ch) = char::from_u32(code) {
                                out.push(ch);
                            }
                        }
                        _ => out.push(esc as char),
                    }
                }
                _ => {
                    let start = self.i - 1;
                    while self.i < self.b.len() && self.b[self.i] != b'"' && self.b[self.i] != b'\\' {
                        self.i += 1;
                    }
                    out.push_str(std::str::from_utf8(&self.b[start..self.i]).ok()?);
                }
            }
        }
        None
    }

    fn parse_u64(&mut self) -> Option<u64> {
        self.skip_ws();
        let start = self.i;
        while self.i < self.b.len() && self.b[self.i].is_ascii_digit() {
            self.i += 1;
        }
        std::str::from_utf8(&self.b[start..self.i]).ok()?.parse().ok()
    }

    fn skip_value(&mut self) -> Option<()> {
        match self.peek()? {
            b'"' => { self.parse_string()?; Some(()) }
            b'{' => {
                self.i += 1;
                if self.peek() == Some(b'}') { self.i += 1; return Some(()); }
                loop {
                    self.parse_string()?;
                    self.expect(b':')?;
                    self.skip_value()?;
                    match self.peek()? {
                        b',' => self.i += 1,
                        b'}' => { self.i += 1; return Some(()); }
                        _ => return None,
                    }
                }
            }
            b'[' => {
                self.i += 1;
                if self.peek() == Some(b']') { self.i += 1; return Some(()); }
                loop {
                    self.skip_value()?;
                    match self.peek()? {
                        b',' => self.i += 1,
                        b']' => { self.i += 1; return Some(()); }
                        _ => return None,
                    }
                }
            }
            _ => {
                while self.i < self.b.len()
                    && !matches!(self.b[self.i], b',' | b'}' | b']' | b' ' | b'\t' | b'\r' | b'\n')
                {
                    self.i += 1;
                }
                Some(())
            }
        }
    }

    fn parse_node(&mut self, prefix: &str, base: u64, out: &mut HashMap<String, (u64, usize)>) -> Option<()> {
        self.expect(b'{')?;
        let mut size: Option<usize> = None;
        let mut offset: Option<u64> = None;
        let mut unpacked = false;

        if self.peek() == Some(b'}') {
            self.i += 1;
            return Some(());
        }
        loop {
            let key = self.parse_string()?;
            self.expect(b':')?;
            match key.as_str() {
                "files" => {
                    self.expect(b'{')?;
                    if self.peek() == Some(b'}') {
                        self.i += 1;
                    } else {
                        loop {
                            let child = self.parse_string()?;
                            self.expect(b':')?;
                            let path = if prefix.is_empty() {
                                child
                            } else {
                                format!("{prefix}/{child}")
                            };
                            self.parse_node(&path, base, out)?;
                            match self.peek()? {
                                b',' => self.i += 1,
                                b'}' => { self.i += 1; break; }
                                _ => return None,
                            }
                        }
                    }
                }
                "size" => size = self.parse_u64().map(|v| v as usize),
                "offset" => {
                    let s = self.parse_string()?;
                    offset = s.parse::<u64>().ok();
                }
                "unpacked" => {
                    if self.peek() == Some(b't') {
                        unpacked = true;
                    }
                    self.skip_value()?;
                }
                _ => self.skip_value()?,
            }
            match self.peek()? {
                b',' => self.i += 1,
                b'}' => { self.i += 1; break; }
                _ => return None,
            }
        }

        if !unpacked && !prefix.is_empty() {
            if let (Some(off), Some(sz)) = (offset, size) {
                out.insert(prefix.to_string(), (base.checked_add(off)?, sz));
            }
        }
        Some(())
    }
}

pub fn parse_asar_tree(json: &str, base: u64, out: &mut HashMap<String, (u64, usize)>) -> Option<()> {
    let mut scanner = JsonScanner { b: json.as_bytes(), i: 0 };
    scanner.parse_node("", base, out)
}
