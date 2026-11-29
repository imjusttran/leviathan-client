use std::path::{Path, PathBuf};

fn find_asar() -> PathBuf {
    let candidates = [
        PathBuf::from("assets/app.asar"),
        PathBuf::from(r"C:\Program Files\ATK HUB\resources\main\app.asar"),
        PathBuf::from(r"C:\Program Files (x86)\ATK HUB\resources\main\app.asar"),
    ];
    candidates
        .into_iter()
        .find(|p| p.is_file())
        .expect("app.asar not found in assets/ or Program Files\\ATK HUB\\resources\\main\\app.asar")
}

fn find_webview2_loader(arch: &str) -> Option<PathBuf> {
    let local = PathBuf::from("assets/WebView2Loader.dll");
    if local.is_file() {
        return Some(local);
    }
    if let Ok(out_dir) = std::env::var("OUT_DIR") {
        // OUT_DIR is target/<profile>/build/<pkg>-<hash>/out -> parent twice is build dir
        if let Some(build_dir) = Path::new(&out_dir).parent().and_then(|p| p.parent()) {
            if let Ok(entries) = std::fs::read_dir(build_dir) {
                let mut best: Option<(std::time::SystemTime, PathBuf)> = None;
                for ent in entries.flatten() {
                    let name = ent.file_name();
                    if name.to_string_lossy().starts_with("webview2-com-sys-") {
                        let dll = ent.path().join("out").join(arch).join("WebView2Loader.dll");
                        if let Ok(meta) = std::fs::metadata(&dll) {
                            let mtime = meta.modified().unwrap_or(std::time::UNIX_EPOCH);
                            if best.as_ref().map(|(t, _)| mtime > *t).unwrap_or(true) {
                                best = Some((mtime, dll));
                            }
                        }
                    }
                }
                if let Some((_, p)) = best {
                    return Some(p);
                }
            }
        }
    }
    let cargo_home = std::env::var_os("CARGO_HOME")
        .map(PathBuf::from)
        .or_else(|| std::env::var_os("USERPROFILE").map(|u| PathBuf::from(u).join(".cargo")));
    if let Some(home) = cargo_home {
        let reg_src = home.join("registry").join("src");
        if let Ok(indexes) = std::fs::read_dir(reg_src) {
            for idx in indexes.flatten() {
                if let Ok(crates) = std::fs::read_dir(idx.path()) {
                    for c in crates.flatten() {
                        if c.file_name().to_string_lossy().starts_with("webview2-com-sys-") {
                            let dll = c.path().join(arch).join("WebView2Loader.dll");
                            if dll.is_file() {
                                return Some(dll);
                            }
                        }
                    }
                }
            }
        }
    }
    None
}

fn main() {
    println!("cargo:rerun-if-changed=build.rs");
    println!("cargo:rerun-if-changed=assets/icon.ico");
    println!("cargo:rerun-if-changed=assets/WebView2Loader.dll");

    let asar_path = find_asar();
    println!("cargo:rerun-if-changed={}", asar_path.display());
    println!("cargo:rustc-env=ATK_EMBED_ASAR={}", asar_path.display());

    if std::env::var_os("CARGO_CFG_WINDOWS").is_some() {
        let mut res = winresource::WindowsResource::new();
        res.set_icon("assets/icon.ico");
        res.compile().expect("failed to embed Windows icon resource");

        let arch = match std::env::var("CARGO_CFG_TARGET_ARCH").as_deref() {
            Ok("x86_64") => "x64",
            Ok("aarch64") => "arm64",
            Ok("x86") => "x86",
            _ => "x64",
        };
        if let Some(dll) = find_webview2_loader(arch) {
            println!("cargo:rustc-env=ATK_WEBVIEW2_LOADER={}", dll.display());
            if std::env::var("CARGO_CFG_TARGET_ENV").as_deref() != Ok("msvc") {
                if let Ok(out_dir) = std::env::var("OUT_DIR") {
                    let empty_ar = b"!<arch>\n";
                    for name in ["libWebView2Loader.dll.a", "WebView2Loader.dll.lib"] {
                        let _ = std::fs::write(Path::new(&out_dir).join(name), empty_ar);
                    }
                    println!("cargo:rustc-link-search=native={out_dir}");
                }
            }
        } else if std::env::var("CARGO_CFG_TARGET_ENV").as_deref() != Ok("msvc") {
            panic!("WebView2Loader.dll not found for embedded single-exe build");
        }
    }
}
