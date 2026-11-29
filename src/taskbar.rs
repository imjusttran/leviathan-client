use std::ffi::c_void;
use std::ptr::{null, null_mut};
use std::sync::OnceLock;

type Hwnd = isize;
type Hdc = isize;
type Hgdiobj = isize;
type Hinstance = isize;

#[repr(C)]
#[derive(Copy, Clone, Default, PartialEq, Eq)]
pub struct Rect {
    pub left: i32,
    pub top: i32,
    pub right: i32,
    pub bottom: i32,
}

#[repr(C)]
struct Point {
    x: i32,
    y: i32,
}

#[repr(C)]
struct Size {
    cx: i32,
    cy: i32,
}

#[repr(C)]
struct BlendFunction {
    blend_op: u8,
    blend_flags: u8,
    source_constant_alpha: u8,
    alpha_format: u8,
}

#[repr(C)]
struct BitmapInfoHeader {
    bi_size: u32,
    bi_width: i32,
    bi_height: i32,
    bi_planes: u16,
    bi_bit_count: u16,
    bi_compression: u32,
    bi_size_image: u32,
    bi_x_pels_per_meter: i32,
    bi_y_pels_per_meter: i32,
    bi_clr_used: u32,
    bi_clr_important: u32,
}

#[repr(C)]
struct BitmapInfo {
    bmi_header: BitmapInfoHeader,
    bmi_colors: [u32; 1],
}

#[repr(C)]
struct WndClassExW {
    cb_size: u32,
    style: u32,
    lpfn_wnd_proc: unsafe extern "system" fn(Hwnd, u32, usize, isize) -> isize,
    cb_cls_extra: i32,
    cb_wnd_extra: i32,
    h_instance: Hinstance,
    h_icon: isize,
    h_cursor: isize,
    hbr_background: isize,
    lpsz_menu_name: *const u16,
    lpsz_class_name: *const u16,
    h_icon_sm: isize,
}

const WM_LBUTTONUP: u32 = 0x0202;
const WS_POPUP: u32 = 0x8000_0000;
const WS_EX_TOPMOST: u32 = 0x0000_0008;
const WS_EX_TOOLWINDOW: u32 = 0x0000_0080;
const WS_EX_LAYERED: u32 = 0x0008_0000;
const WS_EX_NOACTIVATE: u32 = 0x0800_0000;
const SW_SHOWNOACTIVATE: i32 = 4;
const SW_RESTORE: i32 = 9;
const SW_HIDE: i32 = 0;
const ERROR_ALREADY_EXISTS: u32 = 183;
const SPI_SETDESKWALLPAPER: u32 = 0x0014;
const SPIF_UPDATE_SEND: u32 = 0x0001 | 0x0002;
const HWND_TOPMOST: Hwnd = -1;
const SWP_NOSIZE: u32 = 0x0001;
const SWP_NOMOVE: u32 = 0x0002;
const SWP_NOACTIVATE: u32 = 0x0010;
const ULW_ALPHA: u32 = 2;
const IDC_HAND: usize = 32649;

#[link(name = "user32")]
unsafe extern "system" {
    fn RegisterClassExW(lpwcx: *const WndClassExW) -> u16;
    fn CreateWindowExW(
        dw_ex_style: u32,
        lp_class_name: *const u16,
        lp_window_name: *const u16,
        dw_style: u32,
        x: i32,
        y: i32,
        n_width: i32,
        n_height: i32,
        h_wnd_parent: Hwnd,
        h_menu: isize,
        h_instance: Hinstance,
        lp_param: *mut c_void,
    ) -> Hwnd;
    fn DefWindowProcW(hwnd: Hwnd, msg: u32, wparam: usize, lparam: isize) -> isize;
    fn ShowWindow(hwnd: Hwnd, n_cmd_show: i32) -> i32;
    fn SetWindowPos(hwnd: Hwnd, after: Hwnd, x: i32, y: i32, cx: i32, cy: i32, flags: u32) -> i32;
    fn FindWindowW(lp_class_name: *const u16, lp_window_name: *const u16) -> Hwnd;
    fn FindWindowExW(parent: Hwnd, after: Hwnd, class_name: *const u16, win_name: *const u16) -> Hwnd;
    fn GetWindowRect(hwnd: Hwnd, lp_rect: *mut Rect) -> i32;
    fn UpdateLayeredWindow(
        hwnd: Hwnd,
        hdc_dst: Hdc,
        ppt_dst: *const Point,
        psize: *const Size,
        hdc_src: Hdc,
        ppt_src: *const Point,
        cr_key: u32,
        pblend: *const BlendFunction,
        dw_flags: u32,
    ) -> i32;
    fn GetDC(hwnd: Hwnd) -> Hdc;
    fn ReleaseDC(hwnd: Hwnd, hdc: Hdc) -> i32;
    fn LoadCursorW(h_instance: Hinstance, lp_cursor_name: usize) -> isize;
    fn DestroyWindow(hwnd: Hwnd) -> i32;
    fn SetForegroundWindow(hwnd: Hwnd) -> i32;
    fn SystemParametersInfoW(ui_action: u32, ui_param: u32, pv_param: *const c_void, f_win_ini: u32) -> i32;
}

pub fn set_desktop_wallpaper(path: &std::path::Path) -> bool {
    let Some(s) = path.to_str() else { return false; };
    let w = wide(s);
    unsafe {
        SystemParametersInfoW(
            SPI_SETDESKWALLPAPER,
            0,
            w.as_ptr() as *const c_void,
            SPIF_UPDATE_SEND,
        ) != 0
    }
}

#[link(name = "gdi32")]
unsafe extern "system" {
    fn CreateCompatibleDC(hdc: Hdc) -> Hdc;
    fn DeleteDC(hdc: Hdc) -> i32;
    fn CreateDIBSection(
        hdc: Hdc,
        pbmi: *const BitmapInfo,
        usage: u32,
        ppv_bits: *mut *mut c_void,
        h_section: isize,
        offset: u32,
    ) -> Hgdiobj;
    fn SelectObject(hdc: Hdc, h: Hgdiobj) -> Hgdiobj;
    fn DeleteObject(ho: Hgdiobj) -> i32;
}

#[link(name = "kernel32")]
unsafe extern "system" {
    fn GetModuleHandleW(lp_module_name: *const u16) -> Hinstance;
    fn CreateMutexW(attrs: *mut c_void, initial_owner: i32, name: *const u16) -> isize;
    fn GetLastError() -> u32;
}

#[allow(dead_code)]
pub struct SingleInstanceGuard(isize);

pub fn acquire_single_instance(window_title: &str) -> Option<SingleInstanceGuard> {
    let mutex_name = wide("Local\\LeviathanClientDesktopAppMutex");
    unsafe {
        let handle = CreateMutexW(null_mut(), 0, mutex_name.as_ptr());
        if handle != 0 && GetLastError() == ERROR_ALREADY_EXISTS {
            let title = wide(window_title);
            let existing = FindWindowW(null(), title.as_ptr());
            if existing != 0 {
                ShowWindow(existing, SW_RESTORE);
                SetForegroundWindow(existing);
            }
            return None;
        }
        Some(SingleInstanceGuard(handle))
    }
}

static CLICK_CB: OnceLock<Box<dyn Fn() + Send + Sync>> = OnceLock::new();

unsafe extern "system" fn wnd_proc(hwnd: Hwnd, msg: u32, wparam: usize, lparam: isize) -> isize {
    if msg == WM_LBUTTONUP {
        if let Some(cb) = CLICK_CB.get() {
            cb();
        }
        return 0;
    }
    unsafe { DefWindowProcW(hwnd, msg, wparam, lparam) }
}

fn wide(s: &str) -> Vec<u16> {
    s.encode_utf16().chain(std::iter::once(0)).collect()
}

pub fn rgba_to_premul_bgra(rgba: &[u8]) -> Vec<u8> {
    let mut out = Vec::with_capacity(rgba.len());
    for px in rgba.chunks_exact(4) {
        let a = px[3] as u16;
        let r = ((px[0] as u16 * a) / 255) as u8;
        let g = ((px[1] as u16 * a) / 255) as u8;
        let b = ((px[2] as u16 * a) / 255) as u8;
        out.extend_from_slice(&[b, g, r, px[3]]);
    }
    out
}

pub fn compute_zorder_flags(same_rect: bool) -> u32 {
    if same_rect {
        SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE
    } else {
        SWP_NOSIZE | SWP_NOACTIVATE
    }
}

pub fn compute_dock_pos(tray_rect: Rect, width: i32, height: i32) -> (i32, i32) {
    let x = (tray_rect.left - width - 6).max(0);
    let tray_h = (tray_rect.bottom - tray_rect.top).max(height);
    let y = tray_rect.top + (tray_h - height) / 2;
    (x, y)
}

fn get_tray_notify_rect() -> Option<Rect> {
    let shell_cls = wide("Shell_TrayWnd");
    let notify_cls = wide("TrayNotifyWnd");
    unsafe {
        let shell = FindWindowW(shell_cls.as_ptr(), null());
        if shell == 0 {
            return None;
        }
        let notify = FindWindowExW(shell, 0, notify_cls.as_ptr(), null());
        if notify == 0 {
            return None;
        }
        let mut rect = Rect::default();
        if GetWindowRect(notify, &mut rect) != 0 && rect.right > rect.left {
            Some(rect)
        } else {
            None
        }
    }
}

pub struct TaskbarWidget {
    hwnd: Hwnd,
    width: i32,
    height: i32,
    last_rect: Option<Rect>,
    visible: bool,
}

impl TaskbarWidget {
    pub fn new(on_click: impl Fn() + Send + Sync + 'static) -> Option<Self> {
        let _ = CLICK_CB.set(Box::new(on_click));
        let cls_name = wide("LeviathanTaskbarWidget");
        unsafe {
            let h_inst = GetModuleHandleW(null());
            let wc = WndClassExW {
                cb_size: std::mem::size_of::<WndClassExW>() as u32,
                style: 0,
                lpfn_wnd_proc: wnd_proc,
                cb_cls_extra: 0,
                cb_wnd_extra: 0,
                h_instance: h_inst,
                h_icon: 0,
                h_cursor: LoadCursorW(0, IDC_HAND),
                hbr_background: 0,
                lpsz_menu_name: null(),
                lpsz_class_name: cls_name.as_ptr(),
                h_icon_sm: 0,
            };
            RegisterClassExW(&wc);
            let hwnd = CreateWindowExW(
                WS_EX_LAYERED | WS_EX_TOPMOST | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE,
                cls_name.as_ptr(),
                null(),
                WS_POPUP,
                0,
                0,
                1,
                1,
                0,
                0,
                h_inst,
                null_mut(),
            );
            if hwnd == 0 {
                return None;
            }
            Some(Self {
                hwnd,
                width: 0,
                height: 0,
                last_rect: None,
                visible: false,
            })
        }
    }

    pub fn update(&mut self, width: u32, height: u32, rgba: &[u8]) {
        if width == 0 || height == 0 || rgba.len() != (width * height * 4) as usize {
            self.hide();
            return;
        }
        let Some(tray_rect) = get_tray_notify_rect() else {
            self.hide();
            return;
        };

        let w = width as i32;
        let h = height as i32;
        let (x, y) = compute_dock_pos(tray_rect, w, h);
        let bgra = rgba_to_premul_bgra(rgba);

        unsafe {
            let hdc_screen = GetDC(0);
            let hdc_mem = CreateCompatibleDC(hdc_screen);
            let bmi = BitmapInfo {
                bmi_header: BitmapInfoHeader {
                    bi_size: std::mem::size_of::<BitmapInfoHeader>() as u32,
                    bi_width: w,
                    bi_height: -h,
                    bi_planes: 1,
                    bi_bit_count: 32,
                    bi_compression: 0,
                    bi_size_image: 0,
                    bi_x_pels_per_meter: 0,
                    bi_y_pels_per_meter: 0,
                    bi_clr_used: 0,
                    bi_clr_important: 0,
                },
                bmi_colors: [0],
            };
            let mut bits: *mut c_void = null_mut();
            let hbm = CreateDIBSection(hdc_screen, &bmi, 0, &mut bits, 0, 0);
            if hbm != 0 && !bits.is_null() {
                std::ptr::copy_nonoverlapping(bgra.as_ptr(), bits as *mut u8, bgra.len());
                let old = SelectObject(hdc_mem, hbm);
                let pt_dst = Point { x, y };
                let sz = Size { cx: w, cy: h };
                let pt_src = Point { x: 0, y: 0 };
                let blend = BlendFunction {
                    blend_op: 0,
                    blend_flags: 0,
                    source_constant_alpha: 255,
                    alpha_format: 1,
                };
                UpdateLayeredWindow(
                    self.hwnd,
                    hdc_screen,
                    &pt_dst,
                    &sz,
                    hdc_mem,
                    &pt_src,
                    0,
                    &blend,
                    ULW_ALPHA,
                );
                SelectObject(hdc_mem, old);
                DeleteObject(hbm);
            }
            DeleteDC(hdc_mem);
            ReleaseDC(0, hdc_screen);

            if !self.visible {
                ShowWindow(self.hwnd, SW_SHOWNOACTIVATE);
                self.visible = true;
            }
            SetWindowPos(self.hwnd, HWND_TOPMOST, x, y, 0, 0, SWP_NOSIZE | SWP_NOACTIVATE);
        }

        self.width = w;
        self.height = h;
        self.last_rect = Some(tray_rect);
    }

    pub fn sync_position(&mut self) {
        if !self.visible || self.width == 0 || self.height == 0 {
            return;
        }
        let Some(tray_rect) = get_tray_notify_rect() else {
            return;
        };
        let same_rect = self.last_rect == Some(tray_rect);
        let flags = compute_zorder_flags(same_rect);
        let (x, y) = if same_rect {
            (0, 0)
        } else {
            self.last_rect = Some(tray_rect);
            compute_dock_pos(tray_rect, self.width, self.height)
        };
        unsafe {
            SetWindowPos(self.hwnd, HWND_TOPMOST, x, y, 0, 0, flags);
        }
    }

    pub fn hide(&mut self) {
        if self.visible {
            unsafe {
                ShowWindow(self.hwnd, SW_HIDE);
            }
            self.visible = false;
        }
    }
}

impl Drop for TaskbarWidget {
    fn drop(&mut self) {
        if self.hwnd != 0 {
            unsafe {
                DestroyWindow(self.hwnd);
            }
        }
    }
}
