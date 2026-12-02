// Leviathan Client — Monochrome Editorial / Noir & Ivory Artistic UI
// Zero-Lag DOM/GPU Optimization, Safe WebHID Write Queue, Auto-Update Cache Bust, and Ink-Wipe Transitions.
(function () {
  if (typeof window === "undefined") return;

  const BRAND_NAME = "Leviathan Client";
  const LEVIATHAN_ICON_HTML =
    '<img src="./assets/leviathan-icon.png" alt="Leviathan Client" width="22" height="22" style="border-radius:3px;flex-shrink:0;display:block;object-fit:contain;filter:grayscale(1) contrast(1.15);" />';

  // Fast-circuit dead China/telemetry APIs on Web & Desktop so initial load never stalls or logs 401s
  (function installFastNetworkShim() {
    if (window.__lvNetShimmed) return;
    window.__lvNetShimmed = true;
    const BLOCK_HOSTS = /:\/\/(?:analysis\.atkgear\.com|api\.vxe\.com|api-hub(?:-dev)?\.vxe\.com|bbs\.atkgear\.com|m1\.openfpcdn\.io|hm\.baidu\.com|gips\d\.baidu\.com)\b/i;
    const origFetch = window.fetch;
    if (typeof origFetch === "function") {
      window.fetch = function (input, init) {
        const url = typeof input === "string" ? input : input?.url || "";
        if (BLOCK_HOSTS.test(url)) {
          return Promise.resolve(
            new Response('{"code":0,"data":{}}', {
              status: 200,
              headers: { "Content-Type": "application/json" },
            })
          );
        }
        return origFetch.call(this, input, init);
      };
    }
    const origOpen = XMLHttpRequest.prototype.open;
    const origSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (method, url, ...rest) {
      this.__lvBlocked = typeof url === "string" && BLOCK_HOSTS.test(url);
      if (this.__lvBlocked) return;
      return origOpen.call(this, method, url, ...rest);
    };
    XMLHttpRequest.prototype.send = function (...args) {
      if (this.__lvBlocked) {
        Object.defineProperty(this, "readyState", { value: 4, configurable: true });
        Object.defineProperty(this, "status", { value: 200, configurable: true });
        Object.defineProperty(this, "responseText", { value: '{"code":0,"data":{}}', configurable: true });
        setTimeout(() => {
          this.onreadystatechange?.();
          this.onload?.();
        }, 0);
        return;
      }
      return origSend.apply(this, args);
    };
  })();

  // Auto-refresh Web build when GitHub Pages deploys a newer version (no Ctrl+F5 needed)
  (function checkWebUpdate() {
    if (typeof window.__LV_BUILD_VER !== "string" || !location.protocol.startsWith("http")) return;
    const isLocal = location.hostname === "127.0.0.1" || location.hostname === "localhost";
    if (isLocal) return;
    const guardKey = "lv_reloaded_for";
    fetch(`./version.json?_=${Date.now()}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((info) => {
        if (!info || !info.v || info.v === window.__LV_BUILD_VER) return;
        if (sessionStorage.getItem(guardKey) === info.v) return;
        sessionStorage.setItem(guardKey, info.v);
        if ("caches" in window) {
          caches.keys().then((ks) => ks.forEach((k) => caches.delete(k))).catch(() => {});
        }
        location.reload();
      })
      .catch(() => {});
  })();

  // Serialize concurrent WebHID writes per device so rapid clicking never wedges or crashes the HID pipe
  function installWebHidQueue() {
    if (window.__lvHidQueued || typeof HIDDevice === "undefined") return;
    window.__lvHidQueued = true;
    const queues = new WeakMap();
    const wrap = (orig) => function (...args) {
      const prev = queues.get(this) || Promise.resolve();
      const next = prev
        .catch(() => {})
        .then(() => orig.apply(this, args));
      queues.set(this, next);
      return next;
    };
    if (HIDDevice.prototype.sendReport) {
      HIDDevice.prototype.sendReport = wrap(HIDDevice.prototype.sendReport);
    }
    if (HIDDevice.prototype.sendFeatureReport) {
      HIDDevice.prototype.sendFeatureReport = wrap(HIDDevice.prototype.sendFeatureReport);
    }
    window.addEventListener("unhandledrejection", (e) => {
      const msg = String(e?.reason?.message || e?.reason || "");
      if (/HID|NotAllowedError|InvalidStateError|NetworkError/i.test(msg)) {
        e.preventDefault();
      }
    });
  }
  installWebHidQueue();

  function injectStyle() {
    if (document.getElementById("leviathan-rebrand-style")) return;
    const style = document.createElement("style");
    style.id = "leviathan-rebrand-style";
    style.textContent = `
      /* === LEVIATHAN MONOCHROME NOIR & IVORY DESIGN SYSTEM === */
      :root, html.dark {
        --el-color-primary: #fafafa !important;
        --el-color-primary-light-3: #d4d4d8 !important;
        --el-color-primary-light-5: #a1a1aa !important;
        --el-color-primary-dark-2: #ffffff !important;
        --color-primary: #fafafa !important;
        --lv-ink: #fafafa;
        --lv-paper: #09090b;
        --lv-surface: #111114;
        --lv-surface-elevated: #18181c;
        --lv-hairline: rgba(255, 255, 255, 0.16);
        --lv-hairline-strong: rgba(255, 255, 255, 0.42);
        --lv-muted: rgba(255, 255, 255, 0.56);
        --lv-inv-bg: #fafafa;
        --lv-inv-fg: #09090b;
        --lv-grid-line: rgba(255, 255, 255, 0.032);
      }
      html:not(.dark) {
        --el-color-primary: #111113 !important;
        --el-color-primary-light-3: #3f3f46 !important;
        --el-color-primary-light-5: #71717a !important;
        --el-color-primary-dark-2: #000000 !important;
        --color-primary: #111113 !important;
        --lv-ink: #111113;
        --lv-paper: #f6f5f1;
        --lv-surface: #ffffff;
        --lv-surface-elevated: #efede8;
        --lv-hairline: rgba(17, 17, 19, 0.16);
        --lv-hairline-strong: rgba(17, 17, 19, 0.48);
        --lv-muted: rgba(17, 17, 19, 0.58);
        --lv-inv-bg: #111113;
        --lv-inv-fg: #f6f5f1;
        --lv-grid-line: rgba(17, 17, 19, 0.038);
      }

      /* Architectural Drafting Grid Backdrop */
      body {
        background-color: var(--lv-paper) !important;
        background-image:
          linear-gradient(to right, var(--lv-grid-line) 1px, transparent 1px),
          linear-gradient(to bottom, var(--lv-grid-line) 1px, transparent 1px) !important;
        background-size: 40px 40px !important;
        color: var(--lv-ink) !important;
        letter-spacing: -0.005em;
      }

      /* Artistic Non-AI Keyframes: Editorial Ink-Wipe Curtain & Hairline Trace */
      @keyframes lvInkCurtain {
        0%   { opacity: 0; clip-path: inset(0 0 8% 0); transform: translateY(14px); }
        100% { opacity: 1; clip-path: inset(0 0 0 0); transform: translateY(0); }
      }
      @keyframes lvHeroReveal {
        0%   { opacity: 0; clip-path: inset(0 12% 0 12%); transform: translateY(8px); }
        100% { opacity: 1; clip-path: inset(0 0 0 0); transform: translateY(0); }
      }
      @keyframes lvInkFlash {
        0%   { border-color: var(--lv-ink); }
        100% { border-color: var(--lv-hairline); }
      }
      .omni-view-enter {
        animation: lvInkCurtain 0.36s cubic-bezier(0.16, 1, 0.3, 1) both !important;
      }
      .omni-hero-enter {
        animation: lvHeroReveal 0.42s cubic-bezier(0.16, 1, 0.3, 1) both !important;
      }
      .omni-card-pulse {
        animation: lvInkFlash 0.5s cubic-bezier(0.16, 1, 0.3, 1) !important;
      }

      /* Gallery Plaque Toast (sharp monochrome, zero pill glow) */
      #lv-toast {
        position: fixed;
        top: 62px;
        left: 50%;
        transform: translateX(-50%) translateY(-8px);
        opacity: 0;
        pointer-events: none;
        z-index: 99999;
        display: inline-flex;
        align-items: center;
        gap: 9px;
        padding: 7px 16px;
        border-radius: 2px;
        background: var(--lv-inv-bg);
        color: var(--lv-inv-fg);
        border: 1px solid var(--lv-ink);
        box-shadow: 4px 4px 0 rgba(0, 0, 0, 0.28);
        font-size: 11.5px;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        transition: opacity 0.2s ease, transform 0.28s cubic-bezier(0.16, 1, 0.3, 1);
      }
      #lv-toast.show {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
      #lv-toast .lv-toast-dot {
        width: 6px;
        height: 6px;
        background: currentColor;
      }

      /* Hide ATK-only header, promo banners, and Close Recommend cards */
      #layout-header-user,
      button.message-trigger,
      #hub-message-center,
      .demo-capsule,
      .omni-hidden,
      .ad-card-wrap,
      [class*="ad-card"],
      div:has(> .ad-card-wrap),
      div:has(> [class*="ad-card"]),
      [class*="recommend"]:has(.close-btn),
      [class*="recommend"]:has(.close),
      div:has(> div > .close-btn),
      div:has(> div > div > .close-btn),
      div:has(> div > .close):has(a, button),
      div:has(> div > div > .close):has(a, button) {
        display: none !important;
      }

      /* Editorial Masthead Badge (strictly monochrome ink & hairline) */
      .omni-brand-badge {
        display: inline-flex;
        align-items: center;
        gap: 9px;
        font-weight: 800;
        font-size: 12.5px;
        letter-spacing: 0.16em;
        text-transform: uppercase;
        padding: 4px 12px 4px 6px;
        border-radius: 2px;
        background: transparent;
        border: 1px solid var(--lv-hairline-strong);
        color: var(--lv-ink);
        user-select: none;
        line-height: 1;
      }
      .omni-brand-badge .omni-word-2 {
        opacity: 0.55;
        font-weight: 600;
      }

      /* Quick-Connect WebHID Architectural Button */
      #lv-quick-connect {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        margin-left: 10px;
        padding: 5px 13px;
        border-radius: 2px;
        border: 1px solid var(--lv-ink);
        background: var(--lv-inv-bg);
        color: var(--lv-inv-fg);
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        cursor: pointer;
        transition: transform 0.18s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.18s ease, box-shadow 0.18s ease;
        white-space: nowrap;
      }
      #lv-quick-connect:hover {
        transform: translate(-1px, -1px);
        box-shadow: 3px 3px 0 var(--lv-hairline-strong);
      }
      #lv-quick-connect:active {
        transform: translate(0, 0);
        box-shadow: none;
      }
      #lv-quick-connect .lv-qc-dot {
        width: 5px;
        height: 5px;
        background: currentColor;
      }

      /* Top Header & Left Architectural Rail */
      header,
      [class*="layout-header"] {
        background: var(--lv-surface) !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        border-bottom: 1px solid var(--lv-hairline) !important;
      }

      aside,
      [class*="aside"],
      [class*="left-menu"],
      [class*="sidebar"] {
        background: var(--lv-surface) !important;
        border-radius: 0 !important;
        border-right: 1px solid var(--lv-hairline) !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }

      /* Gallery Device Cards with Architectural Corner Registration */
      [class*="card-cover"],
      [class*="device-card"] {
        position: relative;
        background: var(--lv-surface) !important;
        border-radius: 2px !important;
        border: 1px solid var(--lv-hairline) !important;
        box-shadow: none !important;
        transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.22s ease, box-shadow 0.28s cubic-bezier(0.16, 1, 0.3, 1) !important;
      }
      [class*="card-cover"]:hover,
      [class*="device-card"]:hover {
        transform: translate(-2px, -3px) !important;
        border-color: var(--lv-ink) !important;
        box-shadow: 5px 5px 0 var(--lv-hairline-strong) !important;
      }
      [class*="card-cover"]:active,
      [class*="device-card"]:active {
        transform: translate(0, 0) !important;
        box-shadow: none !important;
      }

      /* Sidebar Navigation Items */
      [class*="menu-item"],
      .el-menu-item {
        border-radius: 2px !important;
        border-left: 2px solid transparent !important;
        transition: background-color 0.18s ease, border-color 0.18s ease, transform 0.2s cubic-bezier(0.16, 1, 0.3, 1) !important;
      }
      [class*="menu-item"]:hover,
      .el-menu-item:hover {
        transform: translateX(2px);
      }
      [class*="menu-item"].active,
      [class*="menu-item"].is-active,
      [class*="nav-item"].active,
      .el-menu-item.is-active {
        background: var(--lv-surface-elevated) !important;
        border-left: 2px solid var(--lv-ink) !important;
        color: var(--lv-ink) !important;
      }

      /* Monochrome Inverted Active States (Polling Rate, Segmented, Radio, Switches, Primary Buttons) */
      .el-segmented__item-selected,
      #performance-setting-polling-rate .el-segmented__item-selected,
      .el-radio-button__original-radio:checked + .el-radio-button__inner,
      .el-radio-button.is-active .el-radio-button__inner,
      #performance-setting-polling-rate [class*="active"],
      #performance-setting-polling-rate .is-active,
      .el-button--primary,
      .el-switch.is-checked .el-switch__core {
        background: var(--lv-inv-bg) !important;
        border-color: var(--lv-ink) !important;
        box-shadow: none !important;
        color: var(--lv-inv-fg) !important;
        border-radius: 2px !important;
        transition: background-color 0.18s ease, color 0.18s ease !important;
      }
      .el-segmented__item.is-selected,
      .el-segmented__item.is-selected .el-segmented__item-label {
        color: var(--lv-inv-fg) !important;
        font-weight: 700 !important;
      }
      .el-switch.is-checked .el-switch__core .el-switch__action {
        background: var(--lv-inv-fg) !important;
      }

      /* Ultra-thin Ink Slider */
      .el-slider__runway {
        height: 2px !important;
        background: var(--lv-hairline) !important;
      }
      .el-slider__bar {
        height: 2px !important;
        background: var(--lv-ink) !important;
      }
      .el-slider__button {
        width: 12px !important;
        height: 12px !important;
        border-radius: 2px !important;
        border: 2px solid var(--lv-ink) !important;
        background: var(--lv-paper) !important;
        box-shadow: none !important;
      }

      /* Ink-Framed Specification Cards */
      .atk-card,
      #performance-setting-polling-rate,
      [id^="params-setting-"],
      [id^="performance-setting-"] {
        background: var(--lv-surface) !important;
        border-radius: 2px !important;
        border: 1px solid var(--lv-hairline) !important;
        box-shadow: none !important;
        transition: border-color 0.2s ease !important;
      }
      .atk-card:hover,
      #performance-setting-polling-rate:hover {
        border-color: var(--lv-hairline-strong) !important;
      }

      /* Keyboard Keycaps Monochrome Architectural Polish */
      [class*="key-item"],
      [class*="keycap"] {
        border-radius: 3px !important;
        transition: transform 0.16s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.16s ease !important;
      }

      /* Demo Dock Monochrome Gallery Trigger */
      #atk-ev-demo-btn {
        background: var(--lv-inv-bg) !important;
        border: 1px solid var(--lv-ink) !important;
        border-radius: 2px !important;
        color: var(--lv-inv-fg) !important;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        font-size: 11px !important;
        font-weight: 700 !important;
        box-shadow: 3px 3px 0 var(--lv-hairline-strong) !important;
      }
      #atk-demo-menu {
        background: var(--lv-surface) !important;
        border: 1px solid var(--lv-hairline-strong) !important;
        border-radius: 2px !important;
        box-shadow: 6px 6px 0 rgba(0, 0, 0, 0.35) !important;
      }

      #layout-header-theme-set,
      #layout-header-theme-change,
      #layout-header-language,
      #layout-header-setting {
        border-radius: 2px !important;
        padding: 5px !important;
        transition: background-color 0.15s ease !important;
      }
      #layout-header-theme-set:hover,
      #layout-header-theme-change:hover,
      #layout-header-language:hover,
      #layout-header-setting:hover {
        background: var(--lv-surface-elevated) !important;
      }

      ::-webkit-scrollbar {
        width: 5px;
        height: 5px;
      }
      ::-webkit-scrollbar-thumb {
        background: var(--lv-hairline-strong);
        border-radius: 0;
      }

      /* Prevent clipped labels on segmented controls & long firmware buttons */
      .el-segmented__group {
        display: flex !important;
        flex-wrap: wrap !important;
      }
      .el-segmented__item-label {
        overflow: visible !important;
        text-overflow: clip !important;
      }
      .el-button {
        max-width: 100%;
        border-radius: 2px !important;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  let toastTimer = null;
  function showToast(label) {
    if (!document.body) return;
    let el = document.getElementById("lv-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "lv-toast";
      el.innerHTML = '<span class="lv-toast-dot"></span><span class="lv-toast-text"></span>';
      document.body.appendChild(el);
    }
    el.querySelector(".lv-toast-text").textContent = label || "APPLIED";
    el.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 1100);
  }

  const rafPending = new WeakSet();
  function pulseElement(el, cls) {
    if (!el || rafPending.has(el)) return;
    rafPending.add(el);
    el.classList.remove(cls);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        rafPending.delete(el);
        if (el.isConnected) el.classList.add(cls);
      });
    });
  }

  let isPairing = false;
  async function triggerQuickConnect() {
    if (isPairing) return;
    const nativeBtn = Array.from(document.querySelectorAll("button")).find((b) => {
      if (b.id === "lv-quick-connect" || b.classList.contains("omni-hidden")) return false;
      const t = (b.textContent || "").trim();
      return /^(Connect|Add Device|Pair|Kết nối|添加设备|连接设备)$/i.test(t);
    });
    if (nativeBtn) {
      nativeBtn.click();
      return;
    }

    if (!navigator.hid) {
      showToast("WEBHID REQUIRES CHROME / EDGE");
      return;
    }
    isPairing = true;
    try {
      const gm = window.__atkInternals?.gm;
      const filters = gm && Array.isArray(gm.filters) ? gm.filters : [];
      const devs = await navigator.hid.requestDevice({ filters });
      if (devs && devs.length > 0) {
        showToast(`PAIRED · ${devs[0].productName || "HID"}`);
        window.dispatchEvent(new Event("hid-connect-refresh"));
      }
    } catch (err) {
      if (err && err.name !== "NotFoundError") {
        showToast("PAIRING CANCELLED");
      }
    } finally {
      isPairing = false;
    }
  }

  function ensureQuickConnectButton(anchor) {
    if (!anchor || !anchor.parentElement) return;
    if (document.getElementById("lv-quick-connect")) return;
    const btn = document.createElement("button");
    btn.id = "lv-quick-connect";
    btn.type = "button";
    btn.title = navigator.hid ? "Connect Device via WebHID" : "WebHID requires Chrome / Edge";
    btn.innerHTML = `<span class="lv-qc-dot"></span><span>${navigator.hid ? "+ PAIR HID" : "CHROME / EDGE"}</span>`;
    btn.addEventListener("click", triggerQuickConnect);
    anchor.insertAdjacentElement("afterend", btn);
  }

  function bindMicroAnimations() {
    if (window.__omniAnimBound) return;
    window.__omniAnimBound = true;

    let lastClickAnim = 0;
    document.addEventListener("click", (e) => {
      const target = e.target;
      if (!target || target.closest("#atk-demo-dock") || target.closest("#lv-quick-connect")) return;

      const navItem = target.closest("[class*='menu-item'], .el-menu-item, [class*='card-cover'], [class*='device-card']");
      if (navItem) {
        setTimeout(() => {
          const main = document.querySelector("main, [class*='config-content'], [class*='right-content'], [class*='mouse-config']") || document.getElementById("performance-setting-polling-rate")?.parentElement?.parentElement;
          if (main) pulseElement(main, "omni-view-enter");
          document.querySelectorAll("main img, [class*='keyboard'] img, [class*='mouse'] img").forEach((img) => {
            if (img.clientWidth >= 140) pulseElement(img, "omni-hero-enter");
          });
        }, 35);
      }

      const settingHit = target.closest(
        ".el-segmented__item, .el-radio-button, .el-switch, .ev-extra-card button, [id^='params-setting-'] button, [id^='performance-setting-'] button"
      );
      if (settingHit) {
        const now = performance.now();
        if (now - lastClickAnim >= 120) {
          lastClickAnim = now;
          const card = settingHit.closest(".atk-card, #performance-setting-polling-rate, [id^='params-setting-'], [id^='performance-setting-']");
          if (card) pulseElement(card, "omni-card-pulse");
        }
        const txt = (settingHit.textContent || "").trim();
        showToast(txt && txt.length <= 24 ? `APPLIED · ${txt}` : "APPLIED");
      }
    }, { capture: true, passive: true });

    document.addEventListener("change", (e) => {
      const inp = e.target;
      if (!inp || inp.tagName !== "INPUT" || inp.type !== "range") return;
      const card = inp.closest(".atk-card");
      if (card) pulseElement(card, "omni-card-pulse");
      showToast("APPLIED");
    }, { capture: true, passive: true });
  }

  function buildBrandBadge() {
    const span = document.createElement("span");
    span.className = "omni-brand-badge";
    span.innerHTML = `${LEVIATHAN_ICON_HTML}<span class="omni-word-1">LEVIATHAN</span><span class="omni-word-2">CLIENT</span>`;
    return span;
  }

  function scrubTextNode(node) {
    if (!node || !node.nodeValue) return;
    const v = node.nodeValue;
    if (!/(ATK\s*(HUB|GEAR|PRO|Cloud|Official|Store|Account|Desktop)|OMNI\s*HUB|desktop\.atk|atkgear\.com)/i.test(v)) return;
    const next = v
      .replace(/ATK\s*HUB\s*(Client|Web|Desktop|Pro)?/gi, BRAND_NAME)
      .replace(/ATK\s*GEAR/gi, BRAND_NAME)
      .replace(/ATKPRO/gi, BRAND_NAME)
      .replace(/OMNI\s*HUB(\s*Client)?/gi, BRAND_NAME)
      .replace(/https?:\/\/[^\s]*atkgear\.com[^\s]*/gi, "");
    if (next !== v) node.nodeValue = next;
  }

  function applyRebrand() {
    injectStyle();
    bindMicroAnimations();
    if (document.title !== BRAND_NAME) document.title = BRAND_NAME;

    // 1. Replace top-left ATK logo with Leviathan emblem + Pair HID button
    document.querySelectorAll("header svg, header img, [class*='header'] svg, [class*='header'] img, [class*='logo'] svg, [class*='logo'] img").forEach((el) => {
      if (el.closest(".omni-brand-badge") || el.dataset.omniReplaced) return;
      const rect = el.getBoundingClientRect();
      const src = (el.getAttribute("src") || "").toLowerCase();
      const alt = (el.getAttribute("alt") || "").toLowerCase();
      const isTopLeft = rect.top >= 0 && rect.top < 72 && rect.left >= 0 && rect.left < 180;
      const isLogo = isTopLeft && (rect.width >= 55 || src.includes("logo") || src.includes("atk") || alt.includes("atk"));
      if (isLogo && el.parentElement) {
        el.dataset.omniReplaced = "1";
        el.classList.add("omni-hidden");
        let badge = el.parentElement.querySelector(".omni-brand-badge");
        if (!badge) {
          badge = buildBrandBadge();
          el.parentElement.insertBefore(badge, el);
        }
        ensureQuickConnectButton(badge);
      }
    });

    // 2. Hide ATK Demo Mode monitor-play icon
    const themeSet = document.getElementById("layout-header-theme-set");
    if (themeSet && themeSet.parentElement) {
      let prev = themeSet.previousElementSibling;
      while (prev) {
        if (!prev.id && !prev.classList.contains("omni-brand-badge") && (prev.tagName.toLowerCase() === "svg" || prev.classList.contains("demo-capsule") || prev.classList.contains("icon"))) {
          prev.classList.add("omni-hidden");
        }
        prev = prev.previousElementSibling;
      }
    }

    // 3. Hide Recommend/Promo cards ("Close Recommend", "Black Friday", "Learn More") & ATK-only links
    document.querySelectorAll("a, button, img, .close-btn, .close").forEach((el) => {
      if (el.classList.contains("omni-hidden") || el.closest(".omni-brand-badge") || el.closest("#atk-demo-dock") || el.id === "lv-quick-connect") return;
      const tag = el.tagName;
      if (tag === "IMG") {
        const src = (el.getAttribute("src") || "").toLowerCase();
        if (src.includes("discord") || src.includes("banner") || src.includes("promo") || src.includes("desktop-logo") || src.includes("black-friday")) {
          const box = el.closest("a, [class*='banner'], [class*='discord'], [class*='recommend']") || el;
          box.classList.add("omni-hidden");
        }
        return;
      }
      if (tag === "A") {
        const href = (el.getAttribute("href") || "").toLowerCase();
        if (href.includes("atkgear.com") || href.includes("atk.pro") || href.includes("discord")) {
          const box = el.closest("[class*='recommend'], [class*='promo']") || el;
          box.classList.add("omni-hidden");
          return;
        }
      }
      const txt = (el.textContent || "").trim();
      if (!txt || txt.length > 64) return;
      if (
        /^(Close\s*Recommend|关闭推荐|閉じる)$/i.test(txt) ||
        /Black\s*Friday|Shop\s*Black\s*Friday/i.test(txt)
      ) {
        let card = el.closest(".ad-card-wrap, [class*='ad-card'], [class*='recommend'], [class*='promo'], .el-carousel") || el.parentElement?.parentElement || el;
        while (card.parentElement && card.parentElement.children.length === 1 && card.parentElement.tagName === "DIV" && !card.parentElement.id) {
          card = card.parentElement;
        }
        card.classList.add("omni-hidden");
        return;
      }
      if (
        /^(ATK|OMNI)\s*HUB(\s*Client|\s*Web)?$/i.test(txt) ||
        /^ATK\s*HUB\s*客户端$/i.test(txt) ||
        /^ATK\s*(Official|Store|Shop|Website)$/i.test(txt) ||
        /^JOIN\s+US\s+ON\s+DISCORD$/i.test(txt) ||
        /^Bug\s+Feedback$/i.test(txt) ||
        /^问题反馈$/i.test(txt)
      ) {
        const target = el.closest("a, button") || el;
        target.classList.add("omni-hidden");
      }
    });

    // 4. Scrub remaining ATK HUB / ATK GEAR strings (preserving real ATK device names)
    if (document.body) {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walker.nextNode())) {
        if (n.parentElement && n.parentElement.closest("#atk-demo-dock")) continue;
        scrubTextNode(n);
      }
    }
  }

  window.addEventListener("DOMContentLoaded", applyRebrand);
  window.addEventListener("load", () => {
    applyRebrand();
    let timer = null;
    const obs = new MutationObserver(() => {
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        obs.disconnect();
        try {
          applyRebrand();
        } catch (_) {}
        if (document.body) {
          obs.observe(document.body, { childList: true, subtree: true });
        }
      }, 320);
    });
    if (document.body) {
      obs.observe(document.body, { childList: true, subtree: true });
    }
  });
})();
