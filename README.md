# Leviathan Client

Universal Peripheral Hub — Desktop (Rust + WebView2) & Static Web (WebHID / GitHub Pages).

## Desktop App (Windows)
- `cargo build --release`
- Output: `target/release/atk-hub.exe`

## Web Version (GitHub Pages)
Static web files are generated into `docs/` so you can host directly on GitHub Pages (`Settings -> Pages -> Deploy from a branch -> main /docs`):

1. Rebuild `docs/` anytime after updating `src/*.js` or `assets/`:
   ```powershell
   python scripts/build_web.py
   ```
2. Push to GitHub and enable **GitHub Pages** from `/docs`.
3. Open the hosted HTTPS URL in Chrome or Edge to connect supported mice & keyboards directly via **WebHID** (or test in Demo Mode).
