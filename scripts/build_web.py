"""Build standalone static Web version in ./docs for GitHub Pages hosting."""
import json
import os
import re
import shutil
import struct

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(ROOT, "docs")
SRC_DIR = os.path.join(ROOT, "src")
ASSETS_DIR = os.path.join(ROOT, "assets")

ASAR_CANDIDATES = [
    os.path.join(ASSETS_DIR, "app.asar"),
    r"C:\Program Files\ATK HUB\resources\main\app.asar",
    r"C:\Program Files (x86)\ATK HUB\resources\main\app.asar",
]

SKIP_TOP = {"tray", "entitlements.mac.plist", "desktop-logo.png", "favicon.ico"}

WEB_IPC_SHIM_JS = """
const listeners = (window.__atkIpcListeners = window.__atkIpcListeners || new Map());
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
    return [{ id: 0, index: 0, name: "Web Viewport", primary: true, isPrimary: true, width: screen.width, height: screen.height }];
  }
  if (ch === "wallpaper:get-applied-monitors") {
    try {
      const cur = localStorage.getItem("lv_web_wp_id");
      return cur ? { [cur]: [0] } : {};
    } catch (_) { return {}; }
  }
  if (ch === "wallpaper:get-downloaded") {
    try {
      const raw = localStorage.getItem("lv_web_wp_list");
      return raw ? JSON.parse(raw) : [];
    } catch (_) { return []; }
  }
  if (ch === "wallpaper:is-downloaded") {
    const id = String(args[0] || "");
    try { return localStorage.getItem("lv_web_wp_id") === id; } catch (_) { return false; }
  }
  if (ch === "wallpaper:download") {
    const info = args[0] || {};
    const id = String(info.wallpaperId || info.id || "");
    const rawUrl = info.imageUrl || info.previewUrl || info.thumbnailUrl || info.downloadUrl || "";
    const imgUrl = /\\.(mp4|webm)(?:[?#]|$)/i.test(rawUrl)
      ? rawUrl.replace(/video\\.(mp4|webm)/i, "wallpaper.jpg")
      : rawUrl;
    window.__atkEmitIpc("wallpaper:download-progress", { wallpaperId: id, progress: 100 });
    return { id, localPath: imgUrl };
  }
  if (ch === "wallpaper:apply") {
    const req = args[0] || {};
    const id = String(req.wallpaperId || "");
    if (!id) return false;
    try { localStorage.setItem("lv_web_wp_id", id); } catch (_) {}
    return true;
  }
  if (ch === "wallpaper:get-current") {
    try { return localStorage.getItem("lv_web_wp_id"); } catch (_) { return null; }
  }
  return undefined;
}
function send(ch, ...args) {
  if (ch === "tray-tooltip:update" && typeof window.__atkOnDevices === "function") {
    window.__atkOnDevices(args[0]);
  }
}
export { rem as a, remAll as i, add as n, send as o, once as r, invoke as s, add as t };
""".strip()

def find_asar():
    for p in ASAR_CANDIDATES:
        if os.path.isfile(p):
            return p
    raise FileNotFoundError("app.asar not found")

def walk_asar(node, prefix=""):
    out = []
    for k, v in node.get("files", {}).items():
        rel = f"{prefix}/{k}" if prefix else k
        if "files" in v:
            out.extend(walk_asar(v, rel))
        else:
            out.append((rel, int(v["offset"]), int(v["size"])))
    return out

def patch_index_html(html: str) -> str:
    # Strip baidu analytics
    html = re.sub(r"<script[^>]*>[\s\S]*?hm\.baidu\.com[\s\S]*?</script>", "", html, flags=re.IGNORECASE)
    html = html.replace("<title>ATK HUB</title>", "<title>Leviathan Client</title>")
    html = html.replace('href="./icons/icon.ico"', 'href="./assets/leviathan-icon.png"')
    html = html.replace('type="image/x-icon"', 'type="image/png"')
    inject = (
        '\n  <meta name="referrer" content="no-referrer" />'
        '\n  <link rel="icon" type="image/png" href="./assets/leviathan-icon.png" />'
        '\n  <script src="./rebrand.js"></script>'
        '\n  <script src="./everglide.js"></script>'
        '\n  <script src="./wlmouse.js"></script>'
        '\n  <script src="./logitech.js"></script>'
        '\n  <script src="./razer.js"></script>'
        '\n  <script src="./brands.js"></script>'
    )
    if 'src="./rebrand.js"' not in html:
        html = html.replace("<head>", "<head>" + inject, 1)
    return html

def patch_use_device(js: str) -> str:
    expose = "window.__atkInternals={gm,pm,cse,XV,qo,No,Xo,Ar,pge,ERa,MW};"
    js = js.replace(
        "function fge(){gm.registerFilters(pge)}",
        f"function fge(){{{expose}if(window.__atkRegisterEverglide)window.__atkRegisterEverglide();if(window.__atkRegisterWlmouse)window.__atkRegisterWlmouse();if(window.__atkRegisterLogitech)window.__atkRegisterLogitech();if(window.__atkRegisterRazer)window.__atkRegisterRazer();if(window.__atkRegisterBrands)window.__atkRegisterBrands();gm.registerFilters(pge)}}",
        1,
    )
    js = js.replace(
        "if(X()){d(0);",
        "if(x&&x.__isEverglide){const{data:e}=await x.getDeviceData(void 0,d);return r.setDeviceData(e),d(100),xM.close(),H.value=z.value?.[0]?.menus?.[0]?.component,void(Q.value=!0)}if(X()){d(0);",
        1,
    )
    js = js.replace(
        'w(Mee,{id:"performance-setting-sensor-rate"',
        '(window.__atkInternals?.gm?.getCurrentApi()?.__isWlmouse||window.__atkInternals?.gm?.getCurrentApi()?.__isLogitech||window.__atkInternals?.gm?.getCurrentApi()?.__isRazer||window.__atkInternals?.gm?.getCurrentApi()?.__isVendorMouse)?Ke("",!0):w(Mee,{id:"performance-setting-sensor-rate"',
        1,
    )
    js = js.replace(
        'return i(a)||o(a)?[...[Vr.PAW3950,Vr.PAW3950DM].includes(h.value.sensor)?[{label:"0.7mm",value:3}]:[],...e]:[...e]',
        'return a?.__isWlmouse?(a._model?.[4]?.includes(.7)?[{label:"0.7mm",value:3},...e]:[...e]):i(a)||o(a)?[...[Vr.PAW3950,Vr.PAW3950DM].includes(h.value.sensor)?[{label:"0.7mm",value:3}]:[],...e]:[...e]',
        1,
    )
    return js + f"\n;{expose}\n"

def main():
    asar_path = find_asar()
    if os.path.exists(DOCS):
        shutil.rmtree(DOCS)
    os.makedirs(DOCS, exist_ok=True)

    with open(asar_path, "rb") as f:
        hdr = f.read(16)
        header_size = struct.unpack("<I", hdr[4:8])[0]
        jlen = struct.unpack("<I", hdr[12:16])[0]
        tree = json.loads(f.read(jlen).decode("utf-8"))
        data_base = 8 + header_size

        entries = walk_asar(tree)
        count = 0
        for rel, off, sz in entries:
            top = rel.split("/")[0]
            if top in SKIP_TOP:
                continue
            dest = os.path.join(DOCS, rel.replace("/", os.sep))
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            f.seek(data_base + off)
            data = f.read(sz)

            if rel == "index.html":
                data = patch_index_html(data.decode("utf-8")).encode("utf-8")
            elif rel.startswith("static/ipcrenderer-util-") and rel.endswith(".js"):
                data = WEB_IPC_SHIM_JS.encode("utf-8")
            elif rel.startswith("static/useDevice-") and rel.endswith(".js"):
                data = patch_use_device(data.decode("utf-8")).encode("utf-8")

            with open(dest, "wb") as out:
                out.write(data)
            count += 1

    # Copy native JS drivers & rebrand script
    for js_name in ("rebrand.js", "everglide.js", "wlmouse.js", "logitech.js", "razer.js", "brands.js"):
        shutil.copy2(os.path.join(SRC_DIR, js_name), os.path.join(DOCS, js_name))

    # Copy Leviathan icons (and replace icons/icon.ico + desktop-logo.png + favicon.ico)
    os.makedirs(os.path.join(DOCS, "assets"), exist_ok=True)
    shutil.copy2(os.path.join(ASSETS_DIR, "leviathan-icon.png"), os.path.join(DOCS, "assets", "leviathan-icon.png"))
    shutil.copy2(os.path.join(ASSETS_DIR, "leviathan-icon.png"), os.path.join(DOCS, "desktop-logo.png"))
    shutil.copy2(os.path.join(ASSETS_DIR, "icon.ico"), os.path.join(DOCS, "favicon.ico"))
    if os.path.isdir(os.path.join(DOCS, "icons")):
        shutil.copy2(os.path.join(ASSETS_DIR, "icon.ico"), os.path.join(DOCS, "icons", "icon.ico"))

    # GitHub Pages essentials: .nojekyll + 404.html SPA fallback
    with open(os.path.join(DOCS, ".nojekyll"), "w", encoding="utf-8") as nf:
        nf.write("")
    shutil.copy2(os.path.join(DOCS, "index.html"), os.path.join(DOCS, "404.html"))

    print(f"Exported {count} ASAR files + drivers + icons into {DOCS}")

if __name__ == "__main__":
    main()
