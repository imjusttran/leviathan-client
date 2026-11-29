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
    const imgUrl = /\.(mp4|webm)(?:[?#]|$)/i.test(rawUrl)
      ? rawUrl.replace(/video\.(mp4|webm)/i, "wallpaper.jpg")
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