(() => {
  if (window.top !== window || window.__lvMadGNative) return;
  window.__lvMadGNative = true;

  const VID = 0x373b;
  const SUPPORTED_PIDS = [0x100d, 0x10c6, 0x100f, 0x1010];
  const USAGE_PAGE = 0xff10;
  const USAGE = 0x0001;

  const PID_NAMES = {
    0x100d: "MAD G",
    0x10c6: "MAD G Pro",
    0x100f: "MAD G Dongle",
    0x1010: "MAD G Dongle",
  };

  // Verified Holtek/PixArt opcodes (MI_02 Feature Report = 9B w/ ReportID => 8B WebHID payload)
  const CMD = {
    GET_FW_VER: 0x80,
    GET_MOUSE_INFO: 0x81,
    GET_CONFIG: 0x82,
    SET_RATE: 0x20,
    SET_DPI_STAGE: 0x21,
    SET_DPI_CONFIG: 0x25,
    GET_DPI_CONFIG: 0xa5,
    SET_DPI_VALUE: 0x26,
    GET_DPI_VALUE: 0xa6,
    SET_DPI_COLOR: 0x27,
    GET_DPI_COLOR: 0xa7,
    SET_LIFT: 0x28,
    GET_LIFT: 0xa8,
    SET_SPECIAL: 0x2a,
    GET_SPECIAL: 0xaa,
    SET_SLEEP: 0x2b,
    GET_SLEEP: 0xab,
    SET_DEBOUNCE: 0x2c,
    GET_DEBOUNCE: 0xac,
    RESET_DEFAULT: 0x0a,
  };

  const OPT = {
    MOTION_SYNC: 0x01,
    ANGLE_SNAP: 0x02,
    RIPPLE: 0x04,
    CORDED_MODE: 0x08,
    DPI_RGB: 0x10,
    LONG_DISTANCE: 0x20,
  };

  const OPT_ITEMS = [
    { bit: OPT.MOTION_SYNC, label: "Motion Sync" },
    { bit: OPT.ANGLE_SNAP, label: "Angle Snapping" },
    { bit: OPT.RIPPLE, label: "Ripple Control" },
    { bit: OPT.CORDED_MODE, label: "Corded Mode" },
    { bit: OPT.DPI_RGB, label: "DPI LED" },
    { bit: OPT.LONG_DISTANCE, label: "Long-Distance RF" },
  ];

  const RATES = [
    { code: 0x08, hz: 125, label: "125" },
    { code: 0x04, hz: 250, label: "250" },
    { code: 0x02, hz: 500, label: "500" },
    { code: 0x01, hz: 1000, label: "1K" },
    { code: 0x21, hz: 2000, label: "2K" },
    { code: 0x41, hz: 4000, label: "4K" },
    { code: 0x81, hz: 8000, label: "8K" },
  ];

  const DEVICE_TYPE_LABEL = {
    0: "1K Dongle",
    1: "8K Dongle",
    2: "Wired USB",
  };

  const delay = (ms) => new Promise((r) => setTimeout(r, ms));
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const rgbToHex = (r, g, b) =>
    "#" + [r, g, b].map((x) => clamp(Math.round(x) || 0, 0, 255).toString(16).padStart(2, "0")).join("");
  const hexToRgb = (hex) => {
    const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex || ""));
    return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [255, 255, 255];
  };

  function getFeaturePayloadLen(device) {
    const col = Array.isArray(device?.collections)
      ? device.collections.find((c) => c.usagePage === USAGE_PAGE && c.usage === USAGE)
      : null;
    const items = col?.featureReports?.[0]?.items;
    if (Array.isArray(items) && items.length > 0) {
      const bits = items.reduce((sum, it) => sum + (it.reportSize || 0) * (it.reportCount || 0), 0);
      const bytes = Math.ceil(bits / 8);
      if (bytes >= 8 && bytes <= 64) return bytes;
    }
    return 8;
  }

  function buildFeaturePayload(cmd, payload = [], len = 8) {
    const tx = new Uint8Array(Math.max(8, len));
    tx[0] = cmd & 0xff;
    for (let i = 0; i < payload.length && i + 1 < tx.length; i++) {
      tx[i + 1] = payload[i] & 0xff;
    }
    return tx;
  }

  function normalizeReport(dv, expectedCmd) {
    const raw = new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength);
    if (raw.length >= 2 && raw[0] === 0 && raw[1] === expectedCmd) return raw.subarray(1);
    return raw;
  }

  function makeDemoState() {
    return {
      isDemo: true,
      pid: 0x100d,
      name: "MAD G (Demo)",
      firmwareVersion: "1.08",
      deviceType: 2,
      profile: 0,
      cid: 1,
      mid: 1,
      reportRate: 0x01,
      currentDpiStage: 1,
      batteryPercent: 95,
      isCharging: true,
      dpiCount: 4,
      dpiValues: [400, 800, 1600, 3200, 6400, 12800, 16000, 26000],
      dpiColors: [
        [255, 64, 64],
        [64, 224, 255],
        [64, 255, 128],
        [255, 208, 64],
        [180, 96, 255],
        [255, 128, 192],
        [255, 255, 255],
        [160, 160, 160],
      ],
      sensorLift: 1,
      specialOption: OPT.MOTION_SYNC | OPT.DPI_RGB,
      sleepTime: 6,
      keyDebounce: 2,
    };
  }

  function parseReadAll(fw, info, cfg, dpiCfg, dpiVal, dpiCol, lift, special, sleep, debounce, meta = {}) {
    const dpiValues = [];
    const dpiColors = [];
    for (let i = 0; i < 8; i++) {
      dpiValues.push(dpiVal[1 + i * 2] | (dpiVal[2 + i * 2] << 8));
      dpiColors.push([dpiCol[1 + i * 3], dpiCol[2 + i * 3], dpiCol[3 + i * 3]]);
    }
    const batRaw = cfg[8] ?? 0;
    const pid = meta.pid ?? 0x100d;
    return {
      isDemo: false,
      pid,
      name: PID_NAMES[pid] || meta.productName || "MAD G",
      firmwareVersion: `${fw[2].toString(16).toUpperCase()}.${fw[1].toString(16).padStart(2, "0").toUpperCase()}`,
      deviceType: fw[3] ?? 2,
      profile: info[3] ?? 0,
      cid: info[4] ?? 0,
      mid: info[5] ?? 0,
      reportRate: cfg[1] ?? 0x01,
      currentDpiStage: clamp(cfg[2] ?? 0, 0, 7),
      batteryPercent: batRaw & 0x7f,
      isCharging: (batRaw & 0x80) !== 0,
      dpiCount: clamp(dpiCfg[1] ?? 4, 1, 8),
      dpiValues,
      dpiColors,
      sensorLift: lift[1] ?? 1,
      specialOption: special[1] ?? 0,
      sleepTime: sleep[1] ?? 6,
      keyDebounce: debounce[1] ?? 2,
    };
  }

  class MadGHidClient {
    constructor(device) {
      this.device = device;
      this.featLen = getFeaturePayloadLen(device);
      this._queue = Promise.resolve();
    }

    async open() {
      if (!this.device.opened) await this.device.open();
    }

    async close() {
      if (this.device?.opened) {
        try { await this.device.close(); } catch (_) {}
      }
    }

    _enqueue(fn) {
      const p = this._queue.then(fn, fn);
      this._queue = p.catch(() => {});
      return p;
    }

    sendSync(cmd, payload = []) {
      return this._enqueue(async () => {
        await this.open();
        const tx = buildFeaturePayload(cmd, payload, this.featLen);
        await this.device.sendFeatureReport(0, tx);
        await delay(22);
        const dv = await this.device.receiveFeatureReport(0);
        return Uint8Array.from(normalizeReport(dv, cmd));
      });
    }

    sendAsync(cmd, payload = []) {
      return this._enqueue(async () => {
        await this.open();
        const tx = buildFeaturePayload(cmd, payload, this.featLen);
        let cleanup = () => {};
        try {
          const reply = new Promise((resolve, reject) => {
            const onReport = (e) => {
              if (e.reportId !== 0) return;
              const b = normalizeReport(e.data, cmd);
              if (b.length > 0 && b[0] === cmd) {
                cleanup();
                resolve(Uint8Array.from(b));
              }
            };
            const timer = setTimeout(() => {
              cleanup();
              reject(new Error(`Timeout chờ phản hồi 0x${cmd.toString(16).toUpperCase().padStart(2, "0")}`));
            }, 900);
            cleanup = () => {
              clearTimeout(timer);
              this.device.removeEventListener("inputreport", onReport);
            };
            this.device.addEventListener("inputreport", onReport);
          });
          await this.device.sendFeatureReport(0, tx);
          const rx = await reply;
          await delay(16);
          return rx;
        } finally {
          cleanup();
        }
      });
    }

    async readAll() {
      const fw = await this.sendSync(CMD.GET_FW_VER);
      const info = await this.sendAsync(CMD.GET_MOUSE_INFO);
      const cfg = await this.sendAsync(CMD.GET_CONFIG);
      const dpiCfg = await this.sendAsync(CMD.GET_DPI_CONFIG);
      const dpiVal = await this.sendAsync(CMD.GET_DPI_VALUE, [0x00, 0xff]);
      const dpiCol = await this.sendAsync(CMD.GET_DPI_COLOR, [0x00, 0xff]);
      const lift = await this.sendAsync(CMD.GET_LIFT);
      const special = await this.sendAsync(CMD.GET_SPECIAL);
      const sleep = await this.sendAsync(CMD.GET_SLEEP);
      const debounce = await this.sendAsync(CMD.GET_DEBOUNCE);
      return parseReadAll(fw, info, cfg, dpiCfg, dpiVal, dpiCol, lift, special, sleep, debounce, {
        pid: this.device.productId,
        productName: this.device.productName,
      });
    }

    setReportRate(code) { return this.sendSync(CMD.SET_RATE, [0x00, 0x00, code]); }
    setDpiStage(stage) { return this.sendSync(CMD.SET_DPI_STAGE, [0x00, 0x00, clamp(stage, 0, 7)]); }
    setDpiConfig(count, mask = 0xff) { return this.sendSync(CMD.SET_DPI_CONFIG, [0x00, 0x00, clamp(count, 1, 8), mask]); }
    setDpiValue(idx, dpi) {
      const v = clamp(Math.round(dpi / 50) * 50, 50, 26000);
      return this.sendSync(CMD.SET_DPI_VALUE, [0x00, clamp(idx, 0, 7), v & 0xff, v >> 8]);
    }
    setDpiColor(idx, [r, g, b]) {
      return this.sendSync(CMD.SET_DPI_COLOR, [0x00, clamp(idx, 0, 7), r, g, b]);
    }
    setSensorLift(mm) { return this.sendSync(CMD.SET_LIFT, [0x00, 0x00, mm === 2 ? 2 : 1]); }
    setSpecialOption(mask) { return this.sendSync(CMD.SET_SPECIAL, [0x00, 0x00, mask & 0xff]); }
    setSleepTime(val) { return this.sendSync(CMD.SET_SLEEP, [0x00, 0x00, clamp(Math.round(val), 0, 255)]); }
    setKeyDebounce(ms) { return this.sendSync(CMD.SET_DEBOUNCE, [0x00, 0x00, clamp(Math.round(ms), 0, 30)]); }
    resetDefault() { return this.sendSync(CMD.RESET_DEFAULT, [0xff]); }
  }

  window.__MadG = {
    VID,
    SUPPORTED_PIDS,
    USAGE_PAGE,
    USAGE,
    CMD,
    OPT,
    RATES,
    DEVICE_TYPE_LABEL,
    getFeaturePayloadLen,
    buildFeaturePayload,
    normalizeReport,
    parseReadAll,
    makeDemoState,
    MadGHidClient,
  };

  function el(tag, css, text) {
    const node = document.createElement(tag);
    if (css) node.style.cssText = css;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function mountMadGUi() {
    if (document.getElementById("lv-madg-btn")) return;

    const btnCss = "padding:6px 13px;border-radius:var(--lv-radius-sm,4px);border:1px solid var(--lv-border-strong,rgba(240,238,233,0.24));background:var(--lv-surface,#121418);color:var(--lv-ink,#f0eee9);font-size:12px;font-weight:700;letter-spacing:0.03em;cursor:pointer;font-family:inherit;";
    const openBtn = el("button", btnCss, "MAD G");
    openBtn.id = "lv-madg-btn";
    openBtn.type = "button";

    const existingDock = document.getElementById("atk-demo-dock");
    if (existingDock) {
      const bar = existingDock.querySelector("#lv-dock-bar") || el("div", "display:flex;gap:6px;align-items:center;");
      if (!bar.id) {
        bar.id = "lv-dock-bar";
        const demoBtn = existingDock.querySelector("#atk-ev-demo-btn");
        if (demoBtn) bar.appendChild(demoBtn);
        existingDock.appendChild(bar);
      }
      bar.appendChild(openBtn);
    } else {
      const wrap = el("div", "position:fixed;right:16px;bottom:14px;z-index:2147483611;display:flex;gap:6px;font-family:inherit;");
      wrap.appendChild(openBtn);
      document.body.appendChild(wrap);
    }

    const overlay = el("div", "position:fixed;inset:0;z-index:2147483620;display:none;align-items:center;justify-content:center;background:rgba(5,6,8,0.78);padding:14px;box-sizing:border-box;font-family:inherit;");
    const panel = el("div", "width:min(700px,100%);max-height:92vh;overflow:auto;background:var(--lv-surface,#121418);border:1px solid var(--lv-border-strong,rgba(240,238,233,0.22));border-radius:8px;color:var(--lv-ink,#f0eee9);padding:20px;box-shadow:0 24px 64px rgba(0,0,0,0.65);display:flex;flex-direction:column;gap:14px;font-variant-numeric:tabular-nums;");
    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    let client = null;
    let state = makeDemoState();
    let statusText = "Chưa kết nối chuột thật — đang xem chế độ Demo.";
    let statusKind = "idle";
    let isBusy = false;

    const btnStyle = (active, disabled = false) =>
      `padding:6px 11px;border-radius:var(--lv-radius-sm,4px);border:1px solid ${active ? "var(--lv-accent,#e8a33a)" : "var(--lv-border-strong,rgba(240,238,233,0.2))"};background:${active ? "var(--lv-accent,#e8a33a)" : "var(--lv-surface-2,#191c22)"};color:${active ? "var(--lv-accent-fg,#111214)" : "var(--lv-ink,#f0eee9)"};font-size:12px;font-weight:700;cursor:${disabled ? "not-allowed" : "pointer"};opacity:${disabled ? "0.35" : "1"};font-family:inherit;`;

    const setStatus = (msg, kind = "idle") => {
      statusText = msg;
      statusKind = kind;
      const st = panel.querySelector("#lv-madg-status");
      if (st) {
        st.textContent = msg;
        st.style.borderColor = kind === "err" ? "var(--lv-err,#e05a5a)" : kind === "ok" ? "var(--lv-ok,#3fbf7f)" : "var(--lv-border,rgba(240,238,233,0.09))";
      }
    };

    const runAction = async (label, fn) => {
      if (isBusy) return;
      isBusy = true;
      try {
        await fn();
        setStatus(label, "ok");
      } catch (err) {
        setStatus(`Lỗi: ${err?.message || err}`, "err");
      } finally {
        isBusy = false;
        render();
      }
    };

    async function connectDevice(dev) {
      await runAction("Đã kết nối MAD G.", async () => {
        if (client) await client.close();
        client = new MadGHidClient(dev);
        state = await client.readAll();
        statusText = `Đã kết nối ${state.name} (${DEVICE_TYPE_LABEL[state.deviceType] || "HID"}) · FW ${state.firmwareVersion}`;
      });
    }

    async function requestReal() {
      if (!navigator.hid) {
        setStatus("Trình duyệt không hỗ trợ WebHID (hãy dùng Chrome/Edge).");
        return;
      }
      try {
        const filters = SUPPORTED_PIDS.map((pid) => ({
          vendorId: VID,
          productId: pid,
          usagePage: USAGE_PAGE,
          usage: USAGE,
        }));
        const devices = await navigator.hid.requestDevice({ filters });
        if (!devices.length) return;
        await connectDevice(devices[0]);
      } catch (err) {
        setStatus(`Không mở được WebHID: ${err?.message || err}`);
      }
    }

    async function autoDetect() {
      if (!navigator.hid || client) return;
      try {
        const list = await navigator.hid.getDevices();
        const found = list.find(
          (d) =>
            d.vendorId === VID &&
            SUPPORTED_PIDS.includes(d.productId) &&
            d.collections?.some((c) => c.usagePage === USAGE_PAGE && c.usage === USAGE)
        );
        if (found) await connectDevice(found);
      } catch (_) {}
    }

    function render() {
      panel.innerHTML = "";
      const is8k = state.deviceType === 1 || state.isDemo;

      // Header
      const hdr = el("div", "display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;border-bottom:1px solid rgba(255,255,255,0.1);padding-bottom:12px;");
      const titleBox = el("div", "display:flex;flex-direction:column;gap:2px;");
      titleBox.appendChild(el("div", "font-size:16px;font-weight:700;letter-spacing:0.02em;", state.name));
      const meta = `${DEVICE_TYPE_LABEL[state.deviceType] || "Unknown"} · FW ${state.firmwareVersion} · Pin ${state.batteryPercent}%${state.isCharging ? " (Sạc)" : ""} · PID 0x${state.pid.toString(16).toUpperCase()}`;
      titleBox.appendChild(el("div", "font-size:11.5px;color:rgba(255,255,255,0.6);", meta));
      hdr.appendChild(titleBox);

      const actBox = el("div", "display:flex;flex-wrap:wrap;gap:6px;");
      const connectBtn = el("button", btnStyle(false), "Kết nối USB/Dongle");
      connectBtn.type = "button";
      connectBtn.addEventListener("click", requestReal);
      actBox.appendChild(connectBtn);

      if (!state.isDemo) {
        const refreshBtn = el("button", btnStyle(false), "Đọc lại");
        refreshBtn.type = "button";
        refreshBtn.addEventListener("click", () => runAction("Đã đồng bộ từ chuột.", async () => { state = await client.readAll(); }));
        actBox.appendChild(refreshBtn);
      }

      const resetBtn = el("button", btnStyle(false), "Reset gốc");
      resetBtn.type = "button";
      resetBtn.addEventListener("click", () =>
        runAction(state.isDemo ? "Đã reset cấu hình Demo." : "Đã reset chuột về mặc định.", async () => {
          if (client) {
            await client.resetDefault();
            await delay(200);
            state = await client.readAll();
          } else {
            state = makeDemoState();
          }
        })
      );
      actBox.appendChild(resetBtn);

      const closeBtn = el("button", btnStyle(false), "Đóng");
      closeBtn.type = "button";
      closeBtn.addEventListener("click", () => { overlay.style.display = "none"; });
      actBox.appendChild(closeBtn);
      hdr.appendChild(actBox);
      panel.appendChild(hdr);

      // Status line
      const statusBorder = statusKind === "err" ? "var(--lv-err,#e05a5a)" : statusKind === "ok" ? "var(--lv-ok,#3fbf7f)" : "var(--lv-border,rgba(240,238,233,0.09))";
      const statusEl = el("div", `font-size:12px;color:var(--lv-ink,#f0eee9);background:var(--lv-surface-2,#191c22);border:1px solid ${statusBorder};border-radius:5px;padding:7px 11px;`, statusText);
      statusEl.id = "lv-madg-status";
      panel.appendChild(statusEl);

      // Polling Rate
      const rateSec = el("div", "display:flex;flex-direction:column;gap:7px;");
      rateSec.appendChild(el("div", "font-size:12.5px;font-weight:700;color:rgba(255,255,255,0.85);", "Polling Rate (Hz)"));
      const rateRow = el("div", "display:flex;flex-wrap:wrap;gap:6px;");
      for (const r of RATES) {
        const disabled = !is8k && r.hz > 1000;
        const b = el("button", btnStyle(state.reportRate === r.code, disabled), r.label);
        b.type = "button";
        b.disabled = disabled;
        if (disabled) b.title = "Cần MAD 8K Dongle để dùng 2K–8K Hz";
        b.addEventListener("click", () =>
          runAction(`Polling Rate -> ${r.hz} Hz`, async () => {
            if (client) await client.setReportRate(r.code);
            state.reportRate = r.code;
          })
        );
        rateRow.appendChild(b);
      }
      rateSec.appendChild(rateRow);
      panel.appendChild(rateSec);

      // DPI Stages
      const dpiSec = el("div", "display:flex;flex-direction:column;gap:8px;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:12px;");
      const dpiHdr = el("div", "display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;");
      dpiHdr.appendChild(el("div", "font-size:12.5px;font-weight:700;", "DPI Stages (50 – 26000)"));
      const cntBox = el("label", "font-size:12px;display:flex;align-items:center;gap:6px;color:rgba(255,255,255,0.75);", "Số mức: ");
      const cntSel = el("select", "background:#1e1e22;color:#f4f4f5;border:1px solid rgba(255,255,255,0.2);border-radius:4px;padding:3px 6px;font-family:inherit;");
      for (let i = 1; i <= 8; i++) {
        const opt = el("option", "", String(i));
        opt.value = String(i);
        if (i === state.dpiCount) opt.selected = true;
        cntSel.appendChild(opt);
      }
      cntSel.addEventListener("change", () => {
        const count = clamp(Number(cntSel.value), 1, 8);
        const mask = (1 << count) - 1;
        runAction(`Số mức DPI -> ${count}`, async () => {
          if (client) await client.setDpiConfig(count, mask);
          state.dpiCount = count;
          if (state.currentDpiStage >= count) state.currentDpiStage = count - 1;
        });
      });
      cntBox.appendChild(cntSel);
      dpiHdr.appendChild(cntBox);
      dpiSec.appendChild(dpiHdr);

      const dpiGrid = el("div", "display:grid;grid-template-columns:repeat(auto-fill,minmax(145px,1fr));gap:8px;");
      for (let i = 0; i < state.dpiCount; i++) {
        const active = state.currentDpiStage === i;
        const card = el("div", `display:flex;flex-direction:column;gap:6px;padding:8px;border-radius:5px;border:1px solid ${active ? "#fafafa" : "rgba(255,255,255,0.12)"};background:${active ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.02)"};`);
        const top = el("div", "display:flex;justify-content:space-between;align-items:center;");
        const pick = el("button", `background:none;border:none;color:${active ? "#fafafa" : "rgba(255,255,255,0.7)"};font-size:11.5px;font-weight:700;cursor:pointer;padding:0;font-family:inherit;`, active ? `● Mức ${i + 1}` : `○ Mức ${i + 1}`);
        pick.type = "button";
        pick.addEventListener("click", () =>
          runAction(`Đang dùng DPI mức ${i + 1} (${state.dpiValues[i]})`, async () => {
            if (client) await client.setDpiStage(i);
            state.currentDpiStage = i;
          })
        );
        top.appendChild(pick);
        const colIn = el("input", "width:24px;height:20px;border:none;background:none;cursor:pointer;padding:0;");
        colIn.type = "color";
        colIn.value = rgbToHex(...state.dpiColors[i]);
        colIn.addEventListener("change", () => {
          const rgb = hexToRgb(colIn.value);
          runAction(`Màu LED DPI ${i + 1} -> ${colIn.value}`, async () => {
            if (client) await client.setDpiColor(i, rgb);
            state.dpiColors[i] = rgb;
          });
        });
        top.appendChild(colIn);
        card.appendChild(top);

        const num = el("input", "width:100%;box-sizing:border-box;background:#1e1e22;color:#f4f4f5;border:1px solid rgba(255,255,255,0.18);border-radius:4px;padding:4px 6px;font-size:12.5px;font-weight:700;font-family:inherit;");
        num.type = "number";
        num.min = "50";
        num.max = "26000";
        num.step = "50";
        num.value = String(state.dpiValues[i]);
        num.addEventListener("change", () => {
          const val = clamp(Math.round(Number(num.value) / 50) * 50 || 800, 50, 26000);
          runAction(`DPI mức ${i + 1} -> ${val}`, async () => {
            if (client) await client.setDpiValue(i, val);
            state.dpiValues[i] = val;
          });
        });
        card.appendChild(num);
        dpiGrid.appendChild(card);
      }
      dpiSec.appendChild(dpiGrid);
      panel.appendChild(dpiSec);

      // LOD + Debounce + Sleep
      const perfGrid = el("div", "display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;");

      const lodBox = el("div", "display:flex;flex-direction:column;gap:6px;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:10px;");
      lodBox.appendChild(el("div", "font-size:12px;font-weight:700;", "Lift-Off Distance (LOD)"));
      const lodRow = el("div", "display:flex;gap:6px;");
      for (const mm of [1, 2]) {
        const b = el("button", btnStyle(state.sensorLift === mm) + "flex:1;", `${mm} mm`);
        b.type = "button";
        b.addEventListener("click", () =>
          runAction(`LOD -> ${mm} mm`, async () => {
            if (client) await client.setSensorLift(mm);
            state.sensorLift = mm;
          })
        );
        lodRow.appendChild(b);
      }
      lodBox.appendChild(lodRow);
      perfGrid.appendChild(lodBox);

      const debBox = el("div", "display:flex;flex-direction:column;gap:6px;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:10px;");
      const debLbl = el("div", "font-size:12px;font-weight:700;", `Key Debounce: ${state.keyDebounce} ms`);
      debBox.appendChild(debLbl);
      const debRange = el("input", "width:100%;accent-color:#fafafa;cursor:pointer;");
      debRange.type = "range";
      debRange.min = "0";
      debRange.max = "30";
      debRange.value = String(state.keyDebounce);
      debRange.addEventListener("input", () => { debLbl.textContent = `Key Debounce: ${debRange.value} ms`; });
      debRange.addEventListener("change", () => {
        const ms = clamp(Number(debRange.value), 0, 30);
        runAction(`Key Debounce -> ${ms} ms`, async () => {
          if (client) await client.setKeyDebounce(ms);
          state.keyDebounce = ms;
        });
      });
      debBox.appendChild(debRange);
      perfGrid.appendChild(debBox);

      const slpBox = el("div", "display:flex;flex-direction:column;gap:6px;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:10px;");
      slpBox.appendChild(el("div", "font-size:12px;font-weight:700;", "Sleep Timeout (phút)"));
      const slpIn = el("input", "width:100%;box-sizing:border-box;background:#1e1e22;color:#f4f4f5;border:1px solid rgba(255,255,255,0.18);border-radius:4px;padding:4px 6px;font-size:12.5px;font-family:inherit;");
      slpIn.type = "number";
      slpIn.min = "0";
      slpIn.max = "60";
      slpIn.value = String(state.sleepTime);
      slpIn.addEventListener("change", () => {
        const v = clamp(Number(slpIn.value) || 0, 0, 60);
        runAction(`Sleep Timeout -> ${v}`, async () => {
          if (client) await client.setSleepTime(v);
          state.sleepTime = v;
        });
      });
      slpBox.appendChild(slpIn);
      perfGrid.appendChild(slpBox);
      panel.appendChild(perfGrid);

      // Special Options + Low-Latency Preset
      const optSec = el("div", "display:flex;flex-direction:column;gap:8px;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:12px;");
      const optHdr = el("div", "display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;");
      optHdr.appendChild(el("div", "font-size:12.5px;font-weight:700;", "Special Options"));
      const lowLatBtn = el("button", btnStyle(false), "Preset Độ trễ thấp");
      lowLatBtn.type = "button";
      lowLatBtn.addEventListener("click", () =>
        runAction("Đã bật Preset độ trễ thấp (Debounce 0ms, MotionSync OFF, Corded ON).", async () => {
          const nextOpt = (state.specialOption & ~OPT.MOTION_SYNC) | OPT.CORDED_MODE;
          if (client) {
            await client.setKeyDebounce(0);
            await client.setSpecialOption(nextOpt);
          }
          state.keyDebounce = 0;
          state.specialOption = nextOpt;
        })
      );
      optHdr.appendChild(lowLatBtn);
      optSec.appendChild(optHdr);

      const optGrid = el("div", "display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:6px;");
      for (const item of OPT_ITEMS) {
        const on = (state.specialOption & item.bit) !== 0;
        const b = el("button", btnStyle(on), `${on ? "ON" : "OFF"} · ${item.label}`);
        b.type = "button";
        b.addEventListener("click", () => {
          const nextMask = state.specialOption ^ item.bit;
          runAction(`${item.label} -> ${(nextMask & item.bit) ? "ON" : "OFF"}`, async () => {
            if (client) await client.setSpecialOption(nextMask);
            state.specialOption = nextMask;
          });
        });
        optGrid.appendChild(b);
      }
      optSec.appendChild(optGrid);
      panel.appendChild(optSec);
    }

    const openModal = () => {
      overlay.style.display = "flex";
      render();
      autoDetect();
    };
    window.__lvOpenMadG = openModal;
    openBtn.addEventListener("click", openModal);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) overlay.style.display = "none";
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && overlay.style.display === "flex") overlay.style.display = "none";
    });
    render();
  }

  window.addEventListener("load", () => {
    setTimeout(mountMadGUi, 120);
  });
})();
