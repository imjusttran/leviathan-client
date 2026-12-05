// Leviathan — Lightweight Functional Hardware Studio UI (Zero-Slop, Fast, Monochrome)
(function () {
  if (typeof window === "undefined") return;

  const BRAND_NAME = "Leviathan";
  const LEVIATHAN_ICON_HTML =
    '<img src="./assets/leviathan-icon.png" alt="Leviathan" width="20" height="20" style="border-radius:3px;flex-shrink:0;display:block;object-fit:contain;" />';

  // 1. Short-circuit dead telemetry/China APIs immediately (0ms, no 401s or hangs)
  (function installFastNetworkShim() {
    if (window.__lvNetShimmed) return;
    window.__lvNetShimmed = true;
    const BLOCK_HOSTS = /:\/\/(?:analysis\.atkgear\.com|api\.vxe\.com|api-hub(?:-dev)?\.vxe\.com|bbs\.atkgear\.com|m1\.openfpcdn\.io|hm\.baidu\.com|gips\d\.baidu\.com)\b/i;
    const origFetch = window.fetch;
    if (typeof origFetch === "function") {
      window.fetch = function (input, init) {
        const url = typeof input === "string" ? input : input?.url || "";
        if (BLOCK_HOSTS.test(url)) {
          return Promise.resolve(new Response('{"code":0,"data":{}}', { status: 200, headers: { "Content-Type": "application/json" } }));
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
        setTimeout(() => { this.onreadystatechange?.(); this.onload?.(); }, 0);
        return;
      }
      return origSend.apply(this, args);
    };
  })();

  // 2. Auto-refresh Web build on GitHub Pages when a newer version.json is deployed
  (function checkWebUpdate() {
    if (typeof window.__LV_BUILD_VER !== "string" || !location.protocol.startsWith("http")) return;
    if (location.hostname === "127.0.0.1" || location.hostname === "localhost") return;
    const guardKey = "lv_reloaded_for";
    fetch(`./version.json?_=${Date.now()}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((info) => {
        if (!info?.v || info.v === window.__LV_BUILD_VER || sessionStorage.getItem(guardKey) === info.v) return;
        sessionStorage.setItem(guardKey, info.v);
        if ("caches" in window) caches.keys().then((ks) => ks.forEach((k) => caches.delete(k))).catch(() => {});
        location.reload();
      })
      .catch(() => {});
  })();

  // 3. Per-device WebHID write queue so rapid clicks never race or wedge the pipe
  (function installWebHidQueue() {
    if (window.__lvHidQueued || typeof HIDDevice === "undefined") return;
    window.__lvHidQueued = true;
    const queues = new WeakMap();
    const wrap = (orig) => function (...args) {
      const next = (queues.get(this) || Promise.resolve()).catch(() => {}).then(() => orig.apply(this, args));
      queues.set(this, next);
      return next;
    };
    if (HIDDevice.prototype.sendReport) HIDDevice.prototype.sendReport = wrap(HIDDevice.prototype.sendReport);
    if (HIDDevice.prototype.sendFeatureReport) HIDDevice.prototype.sendFeatureReport = wrap(HIDDevice.prototype.sendFeatureReport);
    window.addEventListener("unhandledrejection", (e) => {
      if (/HID|NotAllowedError|InvalidStateError|NetworkError/i.test(String(e?.reason?.message || e?.reason || ""))) {
        e.preventDefault();
      }
    });
  })();

  // 4. Zero-duration WAAPI shim: kills FLIP/scale animations on category switch while keeping .finished Promises valid
  (function disableWaapiAnimations() {
    if (window.__lvWaapiPatched || typeof Element === "undefined" || !Element.prototype.animate) return;
    window.__lvWaapiPatched = true;
    const origAnimate = Element.prototype.animate;
    Element.prototype.animate = function (keyframes, options) {
      const opts = typeof options === "number" ? { duration: 0 } : Object.assign({}, options || {}, { duration: 0, delay: 0 });
      return origAnimate.call(this, keyframes, opts);
    };
  })();

  function injectStyle() {
    if (document.getElementById("leviathan-rebrand-style")) return;
    const style = document.createElement("style");
    style.id = "leviathan-rebrand-style";
    style.textContent = `
      :root, html.dark {
        --el-color-primary: #f4f4f5 !important;
        --el-color-primary-light-3: #d4d4d8 !important;
        --el-color-primary-light-5: #a1a1aa !important;
        --el-color-primary-dark-2: #ffffff !important;
        --color-primary: #f4f4f5 !important;
        --lv-bg: #0c0c0e;
        --lv-surface: #141417;
        --lv-surface-2: #1c1c21;
        --lv-ink: #f4f4f5;
        --lv-muted: #8e8e98;
        --lv-border: rgba(255, 255, 255, 0.11);
        --lv-border-strong: rgba(255, 255, 255, 0.28);
        --lv-inv-bg: #f4f4f5;
        --lv-inv-fg: #0c0c0e;
      }
      html:not(.dark) {
        --el-color-primary: #18181b !important;
        --el-color-primary-light-3: #3f3f46 !important;
        --el-color-primary-light-5: #71717a !important;
        --el-color-primary-dark-2: #09090b !important;
        --color-primary: #18181b !important;
        --lv-bg: #f4f4f2;
        --lv-surface: #ffffff;
        --lv-surface-2: #ecece9;
        --lv-ink: #18181b;
        --lv-muted: #71717a;
        --lv-border: rgba(0, 0, 0, 0.1);
        --lv-border-strong: rgba(0, 0, 0, 0.28);
        --lv-inv-bg: #18181b;
        --lv-inv-fg: #ffffff;
      }

      body {
        background: var(--lv-bg) !important;
        color: var(--lv-ink) !important;
      }

      /* Hide ATK-only clutter & promo banners */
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
      .home-device > :not(#lv-home),
      .home-device .empty-page,
      .empty-page,
      #hub-easter-egg-background,
      body:has(aside) #atk-demo-dock {
        display: none !important;
      }

      /* Compact Top Header */
      header,
      [class*="layout-header"] {
        background: var(--lv-surface) !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        border-bottom: 1px solid var(--lv-border) !important;
        height: 48px !important;
        padding: 0 18px !important;
      }

      .lv-brand {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding-right: 12px;
        border-right: 1px solid var(--lv-border);
        font-size: 13px;
        font-weight: 700;
        letter-spacing: 0.08em;
        color: var(--lv-ink);
        user-select: none;
      }

      #lv-quick-connect {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        margin: 0 10px;
        padding: 4px 10px;
        border-radius: 4px;
        border: 1px solid var(--lv-border-strong);
        background: var(--lv-inv-bg);
        color: var(--lv-inv-fg);
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
        flex-shrink: 0;
        transition: opacity 0.12s ease;
      }
      #lv-quick-connect:hover { opacity: 0.86; }

      /* Horizontal Studio Sub-Nav (replaces vertical ATK sidebar) */
      .hub-route-transition-host,
      div:has(> aside),
      div:has(> .side-layout) {
        display: flex !important;
        flex-direction: column !important;
        height: 100% !important;
      }
      .side-layout,
      div:has(> aside) > :first-child:has(aside) {
        width: 100% !important;
        max-width: 100% !important;
        height: auto !important;
        min-height: 0 !important;
        flex: 0 0 auto !important;
      }
      .hub-route-transition-host > .flex-1,
      .hub-feature-outlet,
      div:has(> aside) > .flex-1,
      div:has(> .side-layout) > .flex-1,
      div:has(> aside) > main {
        width: 100% !important;
        height: 100% !important;
        min-height: 0 !important;
        flex: 1 1 0% !important;
        overflow-y: auto !important;
      }
      .hub-route-transition-host > .flex-1 > div {
        justify-content: flex-start !important;
        align-items: stretch !important;
      }
      aside {
        width: 100% !important;
        max-width: 100% !important;
        min-width: 100% !important;
        height: auto !important;
        min-height: 0 !important;
        flex: 0 0 auto !important;
        display: flex !important;
        flex-direction: row !important;
        flex-wrap: wrap !important;
        align-items: center !important;
        gap: 8px !important;
        background: var(--lv-surface) !important;
        border-radius: 0 !important;
        border: none !important;
        border-bottom: 1px solid var(--lv-border) !important;
        margin: 0 !important;
        padding: 6px 18px !important;
        backdrop-filter: none !important;
      }
      aside .sidebar-toggle { display: none !important; }
      aside > div,
      #layout-sidebar-device,
      #layout-sidebar-config,
      #layout-sidebar-nav {
        display: flex !important;
        flex-direction: row !important;
        flex-wrap: wrap !important;
        align-items: center !important;
        gap: 4px !important;
        width: auto !important;
        height: auto !important;
        margin: 0 !important;
        padding: 0 !important;
      }
      aside ul,
      aside .el-menu {
        display: flex !important;
        flex-direction: row !important;
        flex-wrap: wrap !important;
        align-items: center !important;
        gap: 2px !important;
        border: none !important;
        background: transparent !important;
        width: auto !important;
      }
      aside .menu-link {
        width: auto !important;
        height: 100% !important;
        min-height: 0 !important;
        padding: 0 !important;
        margin: 0 !important;
        transform: none !important;
        background: transparent !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
      }
      aside [class*="menu-item"],
      aside .el-menu-item {
        height: 32px !important;
        line-height: 32px !important;
        padding: 0 10px !important;
        border-radius: 4px !important;
        border: 1px solid transparent !important;
        width: auto !important;
        color: var(--lv-muted) !important;
        background: transparent !important;
        transition: background-color 0.1s ease, color 0.1s ease !important;
      }
      aside [class*="menu-item"]:hover,
      aside .el-menu-item:hover {
        background: var(--lv-surface-2) !important;
        color: var(--lv-ink) !important;
      }
      aside [class*="menu-item"].active,
      aside [class*="menu-item"].is-active,
      aside .el-menu-item.is-active {
        background: var(--lv-surface-2) !important;
        border-color: var(--lv-border-strong) !important;
        color: var(--lv-ink) !important;
      }
      aside [class*="menu-item"].active *,
      aside [class*="menu-item"].is-active *,
      aside .el-menu-item.is-active * {
        background: transparent !important;
        color: var(--lv-ink) !important;
      }

      /* Streamlined Functional Home Screen */
      #lv-home {
        width: 100%;
        max-width: 1120px;
        margin: 0 auto;
        padding: 28px 24px 48px;
        display: flex;
        flex-direction: column;
        gap: 22px;
      }
      .lv-home-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding-bottom: 14px;
        border-bottom: 1px solid var(--lv-border);
      }
      .lv-home-title {
        font-size: 18px;
        font-weight: 700;
        margin: 0;
        letter-spacing: -0.01em;
      }
      .lv-home-sub {
        font-size: 12px;
        color: var(--lv-muted);
        margin-left: 10px;
      }
      .lv-btn {
        padding: 7px 14px;
        border-radius: 4px;
        border: 1px solid var(--lv-border-strong);
        background: var(--lv-inv-bg);
        color: var(--lv-inv-fg);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: opacity 0.12s ease;
      }
      .lv-btn:hover { opacity: 0.86; }
      .lv-cards {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
        gap: 12px;
      }
      .lv-card {
        background: var(--lv-surface);
        border: 1px solid var(--lv-border);
        border-radius: 6px;
        padding: 14px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        cursor: pointer;
        transition: border-color 0.12s ease, background-color 0.12s ease;
      }
      .lv-card:hover {
        border-color: var(--lv-border-strong);
        background: var(--lv-surface-2);
      }
      .lv-card-img {
        height: 104px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .lv-card-img img {
        max-height: 100%;
        max-width: 100%;
        object-fit: contain;
      }
      .lv-card-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 13px;
        font-weight: 600;
      }
      .lv-card-tag {
        font-size: 10.5px;
        color: var(--lv-muted);
        font-weight: 600;
      }
      .lv-empty {
        border: 1px dashed var(--lv-border-strong);
        border-radius: 6px;
        padding: 32px 20px;
        text-align: center;
        font-size: 12.5px;
        color: var(--lv-muted);
      }
      .lv-demo-strip {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        padding-top: 12px;
        border-top: 1px solid var(--lv-border);
      }
      .lv-demo-label {
        font-size: 11px;
        font-weight: 600;
        color: var(--lv-muted);
        margin-right: 6px;
      }
      .lv-demo-chip {
        padding: 5px 10px;
        border-radius: 4px;
        border: 1px solid var(--lv-border);
        background: var(--lv-surface);
        color: var(--lv-ink);
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
        transition: border-color 0.12s ease, background-color 0.12s ease;
      }
      .lv-demo-chip:hover {
        border-color: var(--lv-border-strong);
        background: var(--lv-surface-2);
      }

      /* Clean Flat Settings Cards & Controls */
      .atk-card,
      #performance-setting-polling-rate,
      [id^="params-setting-"],
      [id^="performance-setting-"] {
        background: var(--lv-surface) !important;
        border-radius: 6px !important;
        border: 1px solid var(--lv-border) !important;
        box-shadow: none !important;
        padding: 14px 16px !important;
      }

      .el-segmented {
        background: var(--lv-surface-2) !important;
        border: 1px solid var(--lv-border) !important;
        border-radius: 4px !important;
        padding: 2px !important;
      }
      .el-segmented__item-selected,
      #performance-setting-polling-rate .el-segmented__item-selected,
      .el-radio-button__original-radio:checked + .el-radio-button__inner,
      .el-radio-button.is-active .el-radio-button__inner,
      #performance-setting-polling-rate [class*="active"],
      #performance-setting-polling-rate .is-active,
      .el-button--primary,
      .el-switch.is-checked .el-switch__core {
        background: var(--lv-inv-bg) !important;
        border-color: var(--lv-inv-bg) !important;
        box-shadow: none !important;
        color: var(--lv-inv-fg) !important;
        border-radius: 4px !important;
      }
      .el-segmented__item.is-selected,
      .el-segmented__item.is-selected .el-segmented__item-label {
        color: var(--lv-inv-fg) !important;
        font-weight: 600 !important;
      }
      .el-switch.is-checked .el-switch__core .el-switch__action {
        background: var(--lv-inv-fg) !important;
      }

      .el-slider__runway { height: 3px !important; background: var(--lv-border-strong) !important; }
      .el-slider__bar { height: 3px !important; background: var(--lv-ink) !important; }
      .el-slider__button {
        width: 12px !important;
        height: 12px !important;
        border-radius: 50% !important;
        border: 2px solid var(--lv-ink) !important;
        background: var(--lv-surface) !important;
        box-shadow: none !important;
      }

      #atk-ev-demo-btn,
      #atk-demo-menu {
        background: var(--lv-surface) !important;
        border: 1px solid var(--lv-border-strong) !important;
        border-radius: 6px !important;
        color: var(--lv-ink) !important;
        box-shadow: none !important;
      }

      .el-segmented__group { display: flex !important; flex-wrap: wrap !important; }
      .el-segmented__item-label { overflow: visible !important; text-overflow: clip !important; }
      .el-button { max-width: 100%; border-radius: 4px !important; }

      /* Prevent black-filled inputs/forms & kill key-scaling / route-slide animations */
      .el-input__wrapper,
      .el-select__wrapper,
      .el-textarea__inner,
      .search-input-no-border .el-input__wrapper {
        background: var(--lv-surface-2) !important;
        box-shadow: 0 0 0 1px var(--lv-border) inset !important;
        color: var(--lv-ink) !important;
      }
      [class*="-enter-active"],
      [class*="-leave-active"] {
        transition: none !important;
        animation: none !important;
      }
      .hub-route-transition-host,
      .hub-route-transition-host *:not(.el-switch__action):not(.el-switch__core):not(.el-slider__button):not(.el-slider__bar),
      .hub-feature-outlet,
      .hub-feature-outlet *:not(.el-switch__action):not(.el-switch__core):not(.el-slider__button):not(.el-slider__bar),
      .keyboard-container-wrapper,
      .keyboard-container,
      .keyboard-key,
      .keyboard-key .key-content,
      .keyboard-key .key-transition-bg,
      .keyboard-key__indicator {
        transition-property: background-color, border-color, color, opacity !important;
        transition-duration: 0.08s !important;
        animation: none !important;
      }
      .keyboard-key:hover,
      .keyboard-key:active,
      .key-activate .key-content,
      .keyboard-key--multi-layer:hover .keyboard-key__indicator {
        transform: none !important;
      }
      [class*="h-[51%]"]:has(.keyboard-container) {
        flex: 0 0 308px !important;
        height: 308px !important;
      }

      /* Fast Left-to-Right Key Setting Update Sweep (Trigger Settings only) */
      @keyframes lv-trig-sweep {
        0% { opacity: 0.22; }
        100% { opacity: 1; }
      }
      body:has(#trigger-setting-rapid-trigger) .keyboard-area.lv-sweeping .keyboard-key {
        animation: lv-trig-sweep 150ms ease-out var(--lv-col-delay, 0ms) both !important;
      }

      /* Mouse Settings (.velota-*): Fix clipped layouts & broken dark-only color blocks */
      .velota-card,
      .velota-mouse-key-change-panel,
      .velota-dpi-row,
      .velota-dongle-light-card,
      .velota-dialog.el-dialog,
      .velota-keyboard-tooltip-popper {
        background: var(--lv-surface) !important;
        color: var(--lv-ink) !important;
        border: 1px solid var(--lv-border) !important;
        border-radius: 6px !important;
        box-shadow: none !important;
      }
      .velota-card::before,
      .velota-keyboard-tooltip-popper::before,
      .velota-mouse-key-change-panel::before,
      .velota-mouse-key-list__item.is-active::before {
        display: none !important;
      }
      .velota-segmented {
        background: var(--lv-surface-2) !important;
        border: 1px solid var(--lv-border) !important;
        border-radius: 4px !important;
      }
      .velota-mouse-key-list__item,
      .velota-chip-btn,
      .velota-mouse-key__label,
      .velota-keyboard-tooltip__mouse-key,
      .velota-drawer__close {
        background: var(--lv-surface-2) !important;
        color: var(--lv-ink) !important;
        border: 1px solid var(--lv-border) !important;
        box-shadow: none !important;
      }
      .velota-mouse-key-list__item.is-active,
      .velota-chip-btn--primary,
      .velota-keyboard-tooltip__switch-item.is-active,
      .velota-mouse-key__hotspot.is-active .velota-mouse-key__label {
        background: var(--lv-inv-bg) !important;
        color: var(--lv-inv-fg) !important;
        border-color: var(--lv-inv-bg) !important;
      }
      .velota-card-header-title,
      .velota-keyboard-tooltip__title,
      .velota-mouse-key__title,
      .velota-mouse-key__desc,
      .velota-dialog__title,
      .velota-dialog .el-dialog__body,
      .velota-dialog .el-input__inner,
      .velota-mouse-key-change-panel__sidebar .el-input__inner {
        color: var(--lv-ink) !important;
      }
      .velota-mouse-key__hotspot.is-active .velota-mouse-key__title,
      .velota-mouse-key__hotspot.is-active .velota-mouse-key__desc {
        color: var(--lv-inv-fg) !important;
      }
      .page-container.velota-mouse-change-key {
        height: 100% !important;
        max-width: 100% !important;
        padding: 12px 18px !important;
        overflow: visible !important;
      }
      .velota-mouse-change-key .config-main,
      .velota-mouse-change-key__layout {
        height: 100% !important;
        flex-wrap: nowrap !important;
        gap: 12px !important;
        overflow: visible !important;
      }
      .velota-mouse-change-key__preview {
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: center !important;
        flex: 1 1 auto !important;
        height: 100% !important;
        min-height: 460px !important;
        padding: 36px 16px 24px !important;
        overflow: visible !important;
      }
      .velota-mouse-change-key__mouse-wrap {
        position: relative !important;
        top: auto !important;
        transform: none !important;
        height: 100% !important;
        max-height: calc(100% - 56px) !important;
        width: 100% !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        overflow: visible !important;
      }
      .velota-mouse-key {
        width: 100% !important;
        height: 100% !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        overflow: visible !important;
      }
      .velota-mouse-change-key__bottom,
      .velota-mouse-change-key__reset {
        position: relative !important;
        bottom: auto !important;
        left: auto !important;
        transform: none !important;
        margin-top: 12px !important;
        flex-shrink: 0 !important;
      }
      .velota-mouse-change-key__panel-shell--open {
        min-width: 340px !important;
        flex: 0 0 420px !important;
        width: 420px !important;
        max-width: 44% !important;
      }

      ::-webkit-scrollbar { width: 5px; height: 5px; }
      ::-webkit-scrollbar-thumb { background: var(--lv-border-strong); border-radius: 3px; }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  let isPairing = false;
  async function triggerQuickConnect() {
    if (isPairing) return;
    const nativeBtn = Array.from(document.querySelectorAll("button")).find((b) => {
      if (b.id === "lv-quick-connect" || b.classList.contains("omni-hidden") || b.closest("#lv-home")) return false;
      return /^(Connect|Add Device|Pair|Kết nối|添加设备|连接设备)$/i.test((b.textContent || "").trim());
    });
    if (nativeBtn) { nativeBtn.click(); return; }
    if (!navigator.hid) return;
    isPairing = true;
    try {
      const filters = window.__atkInternals?.gm?.filters || [];
      const devs = await navigator.hid.requestDevice({ filters });
      if (devs?.length) window.dispatchEvent(new Event("hid-connect-refresh"));
    } catch (_) {
    } finally {
      isPairing = false;
    }
  }

  function ensureQuickConnectButton(anchor) {
    if (!anchor?.parentElement || document.getElementById("lv-quick-connect")) return;
    const btn = document.createElement("button");
    btn.id = "lv-quick-connect";
    btn.type = "button";
    btn.textContent = navigator.hid ? "+ Connect" : "Chrome / Edge";
    btn.addEventListener("click", triggerQuickConnect);
    anchor.insertAdjacentElement("afterend", btn);
  }

  function syncHome() {
    const homeHost = document.querySelector(".home-device");
    const hasAside = !!document.querySelector("aside");
    const existing = document.getElementById("lv-home");
    if (!homeHost || hasAside) {
      if (existing) existing.remove();
      return;
    }

    let home = existing;
    if (!home) {
      home = document.createElement("section");
      home.id = "lv-home";
      home.innerHTML = `
        <div class="lv-home-bar">
          <div>
            <span class="lv-home-title">Devices</span>
            <span class="lv-home-sub" id="lv-home-count">0 connected</span>
          </div>
          <button type="button" class="lv-btn" id="lv-home-connect">+ Connect USB / WebHID</button>
        </div>
        <div id="lv-home-list"></div>
        <div class="lv-demo-strip">
          <span class="lv-demo-label">Everglide Demo:</span>
          <button type="button" class="lv-demo-chip" data-lv-demo="ae61">AE61</button>
          <button type="button" class="lv-demo-chip" data-lv-demo="ae61-pro">AE61 Pro</button>
          <button type="button" class="lv-demo-chip" data-lv-demo="ae64">AE64</button>
          <button type="button" class="lv-demo-chip" data-lv-demo="ae64-pro">AE64 Pro</button>
          <button type="button" class="lv-demo-chip" data-lv-demo="ae64-max">AE64 Max</button>
          <button type="button" class="lv-demo-chip" data-lv-demo="ae68">AE68</button>
          <button type="button" class="lv-demo-chip" data-lv-demo="ae68-pro">AE68 Pro</button>
          <button type="button" class="lv-demo-chip" data-lv-demo="su66">SU66</button>
          <button type="button" class="lv-demo-chip" data-lv-demo="su66-max">SU66 Max</button>
        </div>
        <div class="lv-demo-strip">
          <span class="lv-demo-label">HE Studio Demo:</span>
          <button type="button" class="lv-demo-chip" data-lv-he="mad60-v1">MAD60 HE</button>
          <button type="button" class="lv-demo-chip" data-lv-he="mad60-v2">MAD60 HE V2</button>
          <button type="button" class="lv-demo-chip" data-lv-he="mad68-v1">MAD68 HE</button>
          <button type="button" class="lv-demo-chip" data-lv-he="mad68-v2">MAD68 HE V2</button>
          <button type="button" class="lv-demo-chip" data-lv-he="venom-60he">Venom 60HE</button>
          <button type="button" class="lv-demo-chip" data-lv-he="woot-60v1">Wooting 60HE</button>
          <button type="button" class="lv-demo-chip" data-lv-he="woot-60v2">Wooting 60HE+ / v2</button>
          <button type="button" class="lv-demo-chip" data-lv-he="woot-80he">Wooting 80HE</button>
        </div>
      `;
      homeHost.insertBefore(home, homeHost.firstChild);
      home.querySelector("#lv-home-connect")?.addEventListener("click", triggerQuickConnect);
      home.querySelectorAll("[data-lv-demo]").forEach((btn) => {
        btn.addEventListener("click", () => {
          document.querySelector(`#atk-demo-menu [data-demo-id="${btn.getAttribute("data-lv-demo")}"]`)?.click();
        });
      });
      home.querySelectorAll("[data-lv-he]").forEach((btn) => {
        btn.addEventListener("click", () => {
          window.__lvLaunchHeDemo?.(btn.getAttribute("data-lv-he"));
        });
      });
    }

    const realCards = Array.from(homeHost.querySelectorAll('[id^="home-device-card-"]')).filter((el) =>
      /^home-device-card-\d+$/.test(el.id)
    );
    const listEl = home.querySelector("#lv-home-list");
    const countEl = home.querySelector("#lv-home-count");
    if (!listEl || !countEl) return;

    const sig = realCards.map((c) => `${c.id}:${(c.textContent || "").trim()}`).join("||");
    if (listEl.dataset.sig === sig) return;
    listEl.dataset.sig = sig;

    countEl.textContent = `${realCards.length} connected`;
    listEl.innerHTML = "";

    if (realCards.length === 0) {
      listEl.className = "";
      listEl.innerHTML = `<div class="lv-empty">No device connected. Click "+ Connect USB / WebHID" or pick an Everglide Demo below.</div>`;
      return;
    }

    listEl.className = "lv-cards";
    realCards.forEach((rc, idx) => {
      const imgEl = rc.querySelector("img");
      const name = (rc.innerText || rc.textContent || "").split(/\n+/).map((s) => s.trim()).filter(Boolean)[0] || `Device ${idx + 1}`;
      const card = document.createElement("div");
      card.className = "lv-card";
      card.innerHTML = `
        <div class="lv-card-img">${imgEl ? `<img src="${imgEl.getAttribute("src")}" alt="${name}" />` : ""}</div>
        <div class="lv-card-foot">
          <span>${name}</span>
          <span class="lv-card-tag">Open →</span>
        </div>
      `;
      card.addEventListener("click", async () => {
        (rc.querySelector(".card-cover, [class*='card-cover'], img") || rc).click();
        rc.click();
        try {
          const I = window.__atkInternals;
          const dev = I?.gm?.deviceHidList?.[idx];
          if (I && dev) await I.ERa().setDeviceByDeviceHid(dev);
        } catch (_) {}
      });
      listEl.appendChild(card);
    });
  }

  function scrubTextNode(node) {
    if (!node?.nodeValue) return;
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
    if (document.title !== BRAND_NAME) document.title = BRAND_NAME;

    document.querySelectorAll("header svg, header img, [class*='header'] svg, [class*='header'] img").forEach((el) => {
      if (el.closest(".lv-brand") || el.dataset.omniReplaced) return;
      const rect = el.getBoundingClientRect();
      const src = (el.getAttribute("src") || "").toLowerCase();
      const alt = (el.getAttribute("alt") || "").toLowerCase();
      if (rect.top >= 0 && rect.top < 72 && rect.left >= 0 && rect.left < 180 && (rect.width >= 55 || src.includes("logo") || src.includes("atk") || alt.includes("atk"))) {
        el.dataset.omniReplaced = "1";
        el.classList.add("omni-hidden");
        let badge = el.parentElement?.querySelector(".lv-brand");
        if (!badge && el.parentElement) {
          badge = document.createElement("span");
          badge.className = "lv-brand";
          badge.innerHTML = `${LEVIATHAN_ICON_HTML}<span>LEVIATHAN</span>`;
          el.parentElement.insertBefore(badge, el);
        }
        ensureQuickConnectButton(badge);
      }
    });

    const themeSet = document.getElementById("layout-header-theme-set");
    if (themeSet?.parentElement) {
      let prev = themeSet.previousElementSibling;
      while (prev) {
        if (!prev.id && !prev.classList.contains("lv-brand") && (prev.tagName === "svg" || prev.classList.contains("demo-capsule") || prev.classList.contains("icon"))) {
          prev.classList.add("omni-hidden");
        }
        prev = prev.previousElementSibling;
      }
    }

    document.querySelectorAll("a, button, span, img, .close-btn, .close").forEach((el) => {
      if (el.classList.contains("omni-hidden") || el.closest(".lv-brand") || el.closest("#atk-demo-dock") || el.closest("#lv-home") || el.id === "lv-quick-connect") return;
      if (el.tagName === "IMG") {
        const src = (el.getAttribute("src") || "").toLowerCase();
        if (/discord|banner|promo|desktop-logo|black-friday/.test(src)) {
          (el.closest("a, [class*='banner'], [class*='discord'], [class*='recommend']") || el).classList.add("omni-hidden");
        }
        return;
      }
      if (el.tagName === "A") {
        const href = (el.getAttribute("href") || "").toLowerCase();
        if (/atkgear\.com|atk\.pro|discord|yuque\.com/.test(href)) {
          (el.closest("[class*='recommend'], [class*='promo']") || el).classList.add("omni-hidden");
          return;
        }
      }
      const txt = (el.textContent || "").trim();
      if (!txt || txt.length > 64) return;
      if (/^(Close\s*Recommend|关闭推荐|閉じる)$/i.test(txt) || /Black\s*Friday/i.test(txt)) {
        let card = el.closest(".ad-card-wrap, [class*='ad-card'], [class*='recommend'], [class*='promo'], .el-carousel") || el.parentElement?.parentElement || el;
        while (card.parentElement?.children.length === 1 && card.parentElement.tagName === "DIV" && !card.parentElement.id) card = card.parentElement;
        card.classList.add("omni-hidden");
        return;
      }
      if (/^(ATK|OMNI)\s*HUB(\s*Client|\s*Web)?$/i.test(txt) || /^ATK\s*(Official|Store|Shop|Website)$/i.test(txt) || /^JOIN\s+US\s+ON\s+DISCORD$/i.test(txt) || /^Bug\s+Feedback$/i.test(txt) || /Abnormal\s+mouse\s+sleep/i.test(txt)) {
        const target = el.closest("a, button, [class*='feedback']") || el.parentElement;
        if (target && target.tagName !== "ASIDE") target.classList.add("omni-hidden");
      }
    });

    if (document.body) {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walker.nextNode())) {
        if (n.parentElement && (n.parentElement.closest("#atk-demo-dock") || n.parentElement.closest("#lv-home"))) continue;
        scrubTextNode(n);
      }
    }

    syncHome();
    syncTriggerSweep();
  }

  let wasTrigActive = false;
  let trigSweepTimer = null;
  function runTriggerSweep() {
    const rtRoot = document.getElementById("trigger-setting-rapid-trigger");
    const page = rtRoot?.closest(".hub-feature-outlet__content, .hub-feature-outlet") || document;
    const area = page.querySelector(".keyboard-area");
    if (!area) return;
    const w = Math.max(1, area.clientWidth || 856);
    area.querySelectorAll(".keyboard-key").forEach((k) => {
      const delay = Math.min(130, Math.max(0, Math.round((k.offsetLeft / w) * 130)));
      k.style.setProperty("--lv-col-delay", `${delay}ms`);
    });
    area.classList.remove("lv-sweeping");
    void area.offsetWidth;
    area.classList.add("lv-sweeping");
    if (trigSweepTimer) clearTimeout(trigSweepTimer);
    trigSweepTimer = setTimeout(() => area.classList.remove("lv-sweeping"), 320);
  }

  function syncTriggerSweep() {
    const rtRoot = document.getElementById("trigger-setting-rapid-trigger");
    if (!rtRoot) {
      wasTrigActive = false;
      return;
    }
    if (!wasTrigActive) {
      wasTrigActive = true;
      requestAnimationFrame(runTriggerSweep);
    }
    const page = rtRoot.closest(".hub-feature-outlet__content, .hub-feature-outlet");
    if (page && !page.dataset.lvSweepBound) {
      page.dataset.lvSweepBound = "1";
      const onSettingChange = (e) => {
        if (e.target.closest(".keyboard-area")) return;
        if (e.target.closest("button, .el-switch, .el-slider, input, [role='switch'], [role='slider']")) {
          requestAnimationFrame(runTriggerSweep);
        }
      };
      page.addEventListener("click", onSettingChange, true);
      page.addEventListener("change", onSettingChange, true);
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
        try { applyRebrand(); } catch (_) {}
        if (document.body) obs.observe(document.body, { childList: true, subtree: true });
      }, 300);
    });
    if (document.body) obs.observe(document.body, { childList: true, subtree: true });
  });
})();
