// Leviathan Client UI Remake — Clean Universal Peripheral Hub Branding,
// Zero-Lag DOM/GPU Optimization, Safe WebHID Write Queue, and Smooth Animations.
(function () {
  if (typeof window === "undefined") return;

  const BRAND_NAME = "Leviathan Client";
  const LEVIATHAN_ICON_HTML =
    '<img src="./assets/leviathan-icon.png" alt="Leviathan Client" width="24" height="24" style="border-radius:6px;flex-shrink:0;display:block;object-fit:contain;" />';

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
      :root, html.dark, html:not(.dark) {
        --el-color-primary: #0ea5e9 !important;
        --el-color-primary-light-3: #38bdf8 !important;
        --el-color-primary-light-5: #7dd3fc !important;
        --el-color-primary-dark-2: #0284c7 !important;
        --color-primary: #0ea5e9 !important;
        --lv-accent-grad: linear-gradient(135deg, #0ea5e9 0%, #38bdf8 100%);
        --lv-accent-glow: 0 4px 16px rgba(14, 165, 233, 0.32);
        --lv-glass-border: rgba(255, 255, 255, 0.12);
      }

      /* Keyframe Animations */
      @keyframes lvViewEnter {
        0%   { opacity: 0; transform: translateY(10px); }
        100% { opacity: 1; transform: translateY(0); }
      }
      @keyframes lvDeviceHeroIn {
        0%   { opacity: 0; transform: scale(0.94) translateY(6px); }
        100% { opacity: 1; transform: scale(1) translateY(0); }
      }
      @keyframes lvCardPulse {
        0%   { border-color: rgba(56, 189, 248, 0.85); box-shadow: 0 0 0 2px rgba(14, 165, 233, 0.25); }
        100% { border-color: var(--lv-glass-border); box-shadow: 0 8px 28px rgba(2, 6, 23, 0.2); }
      }
      @keyframes lvDevicePulse {
        0%   { transform: scale(1); }
        45%  { transform: scale(1.025); }
        100% { transform: scale(1); }
      }
      .omni-view-enter {
        animation: lvViewEnter 0.24s cubic-bezier(0.22, 1, 0.36, 1) both !important;
      }
      .omni-hero-enter {
        animation: lvDeviceHeroIn 0.3s cubic-bezier(0.22, 1, 0.36, 1) both !important;
      }
      .omni-card-pulse {
        animation: lvCardPulse 0.42s ease-out !important;
      }
      .omni-device-pulse {
        animation: lvDevicePulse 0.36s ease-out !important;
      }

      /* Floating Micro-Toast */
      #lv-toast {
        position: fixed;
        top: 64px;
        left: 50%;
        transform: translateX(-50%) translateY(-10px) scale(0.96);
        opacity: 0;
        pointer-events: none;
        z-index: 99999;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 7px 14px;
        border-radius: 999px;
        background: rgba(15, 23, 42, 0.92);
        border: 1px solid rgba(56, 189, 248, 0.45);
        box-shadow: 0 8px 24px rgba(2, 6, 23, 0.36);
        color: #f8fafc;
        font-size: 12.5px;
        font-weight: 600;
        transition: opacity 0.18s ease, transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
      }
      #lv-toast.show {
        opacity: 1;
        transform: translateX(-50%) translateY(0) scale(1);
      }
      #lv-toast .lv-toast-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #38bdf8;
      }

      /* Hide ATK-only header, promo banners, and Close Recommend cards (including outer blurred wrapper) */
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

      /* Leviathan Client Logo Badge (monochrome border) */
      .omni-brand-badge {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-weight: 800;
        font-size: 13.5px;
        letter-spacing: 0.9px;
        padding: 4px 11px 4px 5px;
        border-radius: 10px;
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid rgba(255, 255, 255, 0.16);
        user-select: none;
        line-height: 1;
      }
      html:not(.dark) .omni-brand-badge {
        border-color: rgba(15, 23, 42, 0.14);
        background: rgba(15, 23, 42, 0.04);
      }
      .omni-brand-badge .omni-word-1 {
        color: inherit;
      }
      .omni-brand-badge .omni-word-2 {
        color: #38bdf8;
        font-weight: 800;
      }

      /* Quick-Connect WebHID Header Pill */
      #lv-quick-connect {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        margin-left: 10px;
        padding: 5px 12px;
        border-radius: 999px;
        border: 1px solid rgba(14, 165, 233, 0.48);
        background: rgba(14, 165, 233, 0.14);
        color: #0369a1;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        transition: background-color 0.16s ease, border-color 0.16s ease, transform 0.16s ease;
        white-space: nowrap;
      }
      html.dark #lv-quick-connect {
        color: #e0f2fe;
        background: rgba(14, 165, 233, 0.2);
      }
      #lv-quick-connect:hover {
        background: rgba(14, 165, 233, 0.28);
        border-color: rgba(56, 189, 248, 0.8);
        transform: translateY(-1px);
      }
      #lv-quick-connect:active {
        transform: scale(0.97);
      }
      #lv-quick-connect .lv-qc-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #38bdf8;
      }

      /* Frosted Header & Sidebar (lightweight GPU blur only on chrome) */
      header,
      [class*="layout-header"] {
        backdrop-filter: blur(14px) !important;
        -webkit-backdrop-filter: blur(14px) !important;
        border-bottom: 1px solid rgba(255, 255, 255, 0.09) !important;
      }

      aside,
      [class*="aside"],
      [class*="left-menu"],
      [class*="sidebar"] {
        border-radius: 16px !important;
        border-right: 1px solid rgba(255, 255, 255, 0.1) !important;
        backdrop-filter: blur(14px) !important;
        -webkit-backdrop-filter: blur(14px) !important;
      }

      /* Interactive Home Device Card Hover & Press */
      [class*="card-cover"],
      [class*="device-card"] {
        border-radius: 16px !important;
        transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.2s ease, border-color 0.2s ease !important;
      }
      [class*="card-cover"]:hover,
      [class*="device-card"]:hover {
        transform: translateY(-3px) !important;
        box-shadow: 0 12px 28px rgba(14, 165, 233, 0.2) !important;
        border-color: rgba(56, 189, 248, 0.4) !important;
      }
      [class*="card-cover"]:active,
      [class*="device-card"]:active {
        transform: scale(0.985) !important;
      }

      /* Active sidebar item & tabs */
      [class*="menu-item"],
      .el-menu-item {
        border-radius: 10px !important;
        transition: background-color 0.16s ease, border-color 0.16s ease !important;
      }
      [class*="menu-item"].active,
      [class*="menu-item"].is-active,
      [class*="nav-item"].active,
      .el-menu-item.is-active {
        background: linear-gradient(90deg, rgba(14, 165, 233, 0.22) 0%, rgba(14, 165, 233, 0.05) 100%) !important;
        border-left: 3px solid #38bdf8 !important;
      }

      /* Active Polling Rate / Segmented / Radio / Primary Buttons */
      .el-segmented__item-selected,
      #performance-setting-polling-rate .el-segmented__item-selected,
      .el-radio-button__original-radio:checked + .el-radio-button__inner,
      .el-radio-button.is-active .el-radio-button__inner,
      #performance-setting-polling-rate [class*="active"],
      #performance-setting-polling-rate .is-active,
      .el-button--primary,
      .el-switch.is-checked .el-switch__core {
        background: var(--lv-accent-grad) !important;
        border-color: rgba(56, 189, 248, 0.6) !important;
        box-shadow: var(--lv-accent-glow) !important;
        color: #ffffff !important;
        transition: background-color 0.18s ease, box-shadow 0.18s ease !important;
      }
      .el-segmented__item.is-selected {
        color: #ffffff !important;
      }

      .el-slider__bar {
        background: var(--lv-accent-grad) !important;
      }
      .el-slider__button {
        border-color: #38bdf8 !important;
        box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.25) !important;
      }

      /* Refined Cards (zero heavy per-card backdrop blur for smooth 60fps clicks) */
      .atk-card,
      #performance-setting-polling-rate,
      [id^="params-setting-"],
      [id^="performance-setting-"] {
        border-radius: 16px !important;
        border: 1px solid var(--lv-glass-border) !important;
        box-shadow: 0 8px 28px rgba(2, 6, 23, 0.2) !important;
        transition: border-color 0.18s ease !important;
      }
      .atk-card:hover,
      #performance-setting-polling-rate:hover {
        border-color: rgba(56, 189, 248, 0.28) !important;
      }

      #layout-header-theme-set,
      #layout-header-theme-change,
      #layout-header-language,
      #layout-header-setting {
        border-radius: 9px !important;
        padding: 5px !important;
        transition: background-color 0.15s ease !important;
      }
      #layout-header-theme-set:hover,
      #layout-header-theme-change:hover,
      #layout-header-language:hover,
      #layout-header-setting:hover {
        background: rgba(56, 189, 248, 0.18) !important;
      }

      ::-webkit-scrollbar {
        width: 6px;
        height: 6px;
      }
      ::-webkit-scrollbar-thumb {
        background: rgba(56, 189, 248, 0.32);
        border-radius: 999px;
      }

      /* Prevent clipped labels on segmented controls & long firmware buttons */
      .el-segmented__group {
        flex-wrap: wrap !important;
      }
      .el-segmented__item-label {
        overflow: visible !important;
        text-overflow: clip !important;
      }
      .el-button {
        max-width: 100%;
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
    el.querySelector(".lv-toast-text").textContent = label || "Setting Applied";
    el.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 1100);
  }

  // Coalesced RAF animation helper (never forces synchronous layout reflow!)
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

  let lastHeroPulse = 0;
  function triggerDeviceHeroPulse() {
    const now = performance.now();
    if (now - lastHeroPulse < 220) return;
    lastHeroPulse = now;
    document.querySelectorAll("main img, [class*='mouse'] img, [class*='device'] img").forEach((img) => {
      if (img.naturalWidth >= 120 || img.clientWidth >= 140) {
        pulseElement(img, "omni-device-pulse");
      }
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
      showToast("Use Chrome / Edge for WebHID");
      return;
    }
    isPairing = true;
    try {
      const gm = window.__atkInternals?.gm;
      const filters = gm && Array.isArray(gm.filters) ? gm.filters : [];
      const devs = await navigator.hid.requestDevice({ filters });
      if (devs && devs.length > 0) {
        showToast(`Connected · ${devs[0].productName || "HID Device"}`);
        window.dispatchEvent(new Event("hid-connect-refresh"));
      }
    } catch (err) {
      if (err && err.name !== "NotFoundError") {
        showToast("WebHID pairing cancelled");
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
    btn.title = navigator.hid ? "Connect Mouse / Keyboard via WebHID" : "WebHID requires Chrome / Edge";
    btn.innerHTML = `<span class="lv-qc-dot"></span><span>${navigator.hid ? "+ Connect" : "WebHID (Chrome/Edge)"}</span>`;
    btn.addEventListener("click", triggerQuickConnect);
    anchor.insertAdjacentElement("afterend", btn);
  }

  function bindMicroAnimations() {
    if (window.__omniAnimBound) return;
    window.__omniAnimBound = true;

    let lastClickAnim = 0;
    document.addEventListener("click", (e) => {
      const target = e.target;
      if (!target || target.closest("#ev-demo-dock") || target.closest("#lv-quick-connect")) return;

      const navItem = target.closest("[class*='menu-item'], .el-menu-item, [class*='card-cover'], [class*='device-card']");
      if (navItem) {
        setTimeout(() => {
          const main = document.querySelector("main, [class*='config-content'], [class*='right-content'], [class*='mouse-config']") || document.getElementById("performance-setting-polling-rate")?.parentElement?.parentElement;
          if (main) pulseElement(main, "omni-view-enter");
        }, 40);
      }

      const settingHit = target.closest(
        ".el-segmented__item, .el-radio-button, .el-switch, .brand-extra-card button, .wl-extra-card button, .lg-extra-card button, .ev-extra-card button, [id^='params-setting-'] button, [id^='performance-setting-'] button"
      );
      if (settingHit) {
        const now = performance.now();
        if (now - lastClickAnim >= 120) {
          lastClickAnim = now;
          const card = settingHit.closest(".atk-card, #performance-setting-polling-rate, [id^='params-setting-'], [id^='performance-setting-']");
          if (card) pulseElement(card, "omni-card-pulse");
          triggerDeviceHeroPulse();
        }
        const txt = (settingHit.textContent || "").trim();
        showToast(txt && txt.length <= 24 ? `Applied · ${txt}` : "Setting Applied");
      }
    }, { capture: true, passive: true });

    document.addEventListener("change", (e) => {
      const inp = e.target;
      if (!inp || inp.tagName !== "INPUT" || inp.type !== "range") return;
      const card = inp.closest(".atk-card");
      if (card) pulseElement(card, "omni-card-pulse");
      triggerDeviceHeroPulse();
      showToast("Setting Applied");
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

    // 1. Replace top-left ATK logo with Leviathan Client emblem + Quick-Connect button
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
      if (el.classList.contains("omni-hidden") || el.closest(".omni-brand-badge") || el.closest("#ev-demo-dock") || el.id === "lv-quick-connect") return;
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

    // 4. Scrub remaining ATK HUB / ATK GEAR strings (preserving real ATK mouse model names)
    if (document.body) {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walker.nextNode())) {
        if (n.parentElement && n.parentElement.closest("#ev-demo-dock")) continue;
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
