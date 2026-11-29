use std::fs;
use std::os::windows::process::CommandExt;
use std::path::{Path, PathBuf};
use std::process::Command;

const SETTINGS_FILE: &str = "settings.json";
const CREATE_NO_WINDOW: u32 = 0x0800_0000;
const RUN_KEY: &str = r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run";
const RUN_VALUE: &str = "LeviathanClient";

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct AppSettings {
    pub open_at_login: bool,
    pub minimize_to_tray_on_close: bool,
    pub start_minimized: bool,
    pub taskbar_battery_enabled: bool,
    pub window_width: u32,
    pub window_height: u32,
    pub window_maximized: bool,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            open_at_login: false,
            minimize_to_tray_on_close: true,
            start_minimized: false,
            taskbar_battery_enabled: true,
            window_width: 1280,
            window_height: 800,
            window_maximized: false,
        }
    }
}

pub fn settings_path(data_dir: &Path) -> PathBuf {
    data_dir.join(SETTINGS_FILE)
}

pub fn serialize_settings(s: &AppSettings) -> String {
    format!(
        "{{\n  \"openAtLogin\": {},\n  \"minimizeToTrayOnClose\": {},\n  \"startMinimized\": {},\n  \"taskbarBatteryEnabled\": {},\n  \"windowWidth\": {},\n  \"windowHeight\": {},\n  \"windowMaximized\": {}\n}}\n",
        s.open_at_login,
        s.minimize_to_tray_on_close,
        s.start_minimized,
        s.taskbar_battery_enabled,
        s.window_width,
        s.window_height,
        s.window_maximized,
    )
}

fn extract_raw_field<'a>(json: &'a str, key: &str) -> Option<&'a str> {
    let needle = format!("\"{key}\"");
    let pos = json.find(&needle)?;
    let rest = &json[pos + needle.len()..];
    let colon = rest.find(':')?;
    let val = rest[colon + 1..].trim_start();
    let end = val.find([',', '}', '\n', '\r']).unwrap_or(val.len());
    Some(val[..end].trim())
}

pub fn parse_settings(json: &str) -> AppSettings {
    let mut s = AppSettings::default();
    if let Some(v) = extract_raw_field(json, "openAtLogin") {
        if let Ok(b) = v.parse() { s.open_at_login = b; }
    }
    if let Some(v) = extract_raw_field(json, "minimizeToTrayOnClose") {
        if let Ok(b) = v.parse() { s.minimize_to_tray_on_close = b; }
    }
    if let Some(v) = extract_raw_field(json, "startMinimized") {
        if let Ok(b) = v.parse() { s.start_minimized = b; }
    }
    if let Some(v) = extract_raw_field(json, "taskbarBatteryEnabled") {
        if let Ok(b) = v.parse() { s.taskbar_battery_enabled = b; }
    }
    if let Some(v) = extract_raw_field(json, "windowWidth") {
        if let Ok(n) = v.parse::<u32>() { s.window_width = n.clamp(960, 3840); }
    }
    if let Some(v) = extract_raw_field(json, "windowHeight") {
        if let Ok(n) = v.parse::<u32>() { s.window_height = n.clamp(600, 2160); }
    }
    if let Some(v) = extract_raw_field(json, "windowMaximized") {
        if let Ok(b) = v.parse() { s.window_maximized = b; }
    }
    s
}

pub fn load_settings(data_dir: &Path) -> AppSettings {
    let path = settings_path(data_dir);
    fs::read_to_string(path)
        .map(|raw| parse_settings(&raw))
        .unwrap_or_default()
}

pub fn save_settings(data_dir: &Path, s: &AppSettings) {
    let _ = fs::create_dir_all(data_dir);
    let path = settings_path(data_dir);
    let tmp = data_dir.join("settings.json.tmp");
    if fs::write(&tmp, serialize_settings(s)).is_ok() {
        let _ = fs::rename(&tmp, &path).or_else(|_| fs::write(&path, serialize_settings(s)));
    }
}

pub fn apply_open_at_login(enabled: bool, exe_path: &Path) {
    let mut cmd = Command::new("reg.exe");
    cmd.creation_flags(CREATE_NO_WINDOW);
    if enabled {
        let quoted = format!("\"{}\"", exe_path.display());
        cmd.args(["add", RUN_KEY, "/v", RUN_VALUE, "/t", "REG_SZ", "/d", &quoted, "/f"]);
    } else {
        cmd.args(["delete", RUN_KEY, "/v", RUN_VALUE, "/f"]);
    }
    let _ = cmd.status();
}
