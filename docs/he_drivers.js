(() => {
  if (window.top !== window || window.__atkHeDriversNative) return;
  window.__atkHeDriversNative = true;

  // Verified 60% ANSI (MAD60 V1/V2, Venom 60HE, Wooting 60HE v1/+/v2) - 61 keys
  const SPEC_60 = [
    [["Esc",1,0],["!1",1,1],["@2",1,2],["#3",1,3],["$4",1,4],["%5",1,5],["^6",1,6],["&7",1,7],["*8",1,8],["(9",1,9],[")0",1,10],["-_",1,11],["+=",1,12],["Back Space",2,13]],
    [["Tab",1.5,0],["Q",1,1],["W",1,2],["E",1,3],["R",1,4],["T",1,5],["Y",1,6],["U",1,7],["I",1,8],["O",1,9],["P",1,10],["{[",1,11],["}]",1,12],["|\\",1.5,13]],
    [["Caps Lock",1.75,0],["A",1,1],["S",1,2],["D",1,3],["F",1,4],["G",1,5],["H",1,6],["J",1,7],["K",1,8],["L",1,9],[":;",1,10],["\"'",1,11],["Enter",2.25,13]],
    [["Left Shift",2.25,0],["Z",1,2],["X",1,3],["C",1,4],["V",1,5],["B",1,6],["N",1,7],["M",1,8],["<,",1,9],[">.",1,10],["?/",1,11],["Right Shift",2.75,12]],
    [["Left\nCtrl",1.25,0],["Left\nWin",1.25,1],["Left\nAlt",1.25,2],["Space",6.25,6],["Right\nAlt",1.25,9],["Win Fn",1.25,10],["Menu",1.25,11],["Right\nCtrl",1.25,12]],
  ];

  // Verified 65%/68% ANSI (MAD68 V1/V2) - 68 keys, 5x15 matrix (OpenMAD)
  const SPEC_68 = [
    [["Esc",1,0],["!1",1,1],["@2",1,2],["#3",1,3],["$4",1,4],["%5",1,5],["^6",1,6],["&7",1,7],["*8",1,8],["(9",1,9],[")0",1,10],["-_",1,11],["+=",1,12],["Back Space",2,13],["~`",1,14]],
    [["Tab",1.5,0],["Q",1,1],["W",1,2],["E",1,3],["R",1,4],["T",1,5],["Y",1,6],["U",1,7],["I",1,8],["O",1,9],["P",1,10],["{[",1,11],["}]",1,12],["|\\",1.5,13],["Delete",1,14]],
    [["Caps Lock",1.75,0],["A",1,1],["S",1,2],["D",1,3],["F",1,4],["G",1,5],["H",1,6],["J",1,7],["K",1,8],["L",1,9],[":;",1,10],["\"'",1,11],["Enter",2.25,13],["PgUp",1,14]],
    [["Left Shift",2.25,0],["Z",1,2],["X",1,3],["C",1,4],["V",1,5],["B",1,6],["N",1,7],["M",1,8],["<,",1,9],[">.",1,10],["?/",1,11],["Right Shift",1.75,12],["↑",1,13],["PgDn",1,14]],
    [["Left\nCtrl",1.25,0],["Left\nWin",1.25,1],["Left\nAlt",1.25,2],["Space",6.25,6],["Right\nAlt",1,9],["Win Fn",1,10],["Right\nCtrl",1,11],["←",1,12],["↓",1,13],["→",1,14]],
  ];

  // Verified Wooting 80HE ANSI - 84 keys, 6x17 used inside 6x21 matrix (mahdi-salmanzade/keyglow)
  const SPEC_80HE = [
    [["Esc",1,0],["F1",1,1,0.25],["F2",1,2],["F3",1,3],["F4",1,4],["F5",1,5,0.25],["F6",1,6],["F7",1,7],["F8",1,8],["F9",1,10,0.25],["F10",1,11],["F11",1,12],["F12",1,13],["Mode",1,14,0.25],["PrtSc",1,15,0.25],["Pause",1,16]],
    [["~`",1,0,0,0.25],["!1",1,1,0,0.25],["@2",1,2,0,0.25],["#3",1,3,0,0.25],["$4",1,4,0,0.25],["%5",1,5,0,0.25],["^6",1,6,0,0.25],["&7",1,7,0,0.25],["*8",1,8,0,0.25],["(9",1,9,0,0.25],[")0",1,10,0,0.25],["-_",1,11,0,0.25],["+=",1,12,0,0.25],["Back Space",2,14,0,0.25],["Insert",1,15,0.25,0.25],["PgUp",1,16,0,0.25]],
    [["Tab",1.5,0],["Q",1,1],["W",1,2],["E",1,3],["R",1,4],["T",1,5],["Y",1,6],["U",1,7],["I",1,8],["O",1,9],["P",1,10],["{[",1,11],["}]",1,12],["|\\",1.5,14],["Delete",1,15,0.25],["PgDn",1,16]],
    [["Caps Lock",1.75,0],["A",1,1],["S",1,2],["D",1,3],["F",1,4],["G",1,5],["H",1,6],["J",1,7],["K",1,8],["L",1,9],[":;",1,10],["\"'",1,11],["Enter",2.25,14]],
    [["Left Shift",2.25,0],["Z",1,2],["X",1,3],["C",1,4],["V",1,5],["B",1,6],["N",1,7],["M",1,8],["<,",1,9],[">.",1,10],["?/",1,11],["Right Shift",1.75,14],["↑",1,16,1.25]],
    [["Left\nCtrl",1.25,0],["Left\nWin",1.25,1],["Left\nAlt",1.25,2],["Space",6.25,6],["Right\nAlt",1.25,10],["Win Fn",1.25,11],["Right\nCtrl",1.25,13],["←",1,15,0.25],["↓",1,16],["→",1,17]],
  ];

  // Device registries verified from GitHub repos & official web drivers
  const MAD_VID = 0x373B;
  const MAD_MODELS = [
    { pid: 0x1053, name: "MAD60 HE",         layout: "60", row: 5, col: 14 },
    { pid: 0x1054, name: "MAD60 HE RGB",     layout: "60", row: 5, col: 14 },
    { pid: 0x1055, name: "MAD60 HE Ultra",   layout: "60", row: 5, col: 14 },
    { pid: 0x1056, name: "MAD60 HE Limited", layout: "60", row: 5, col: 14 },
    { pid: 0x10AD, name: "MAD60 Pro",        layout: "60", row: 5, col: 14 },
    { pid: 0x1120, name: "MAD60 HE V2",      layout: "60", row: 5, col: 14 },
    { pid: 0x10F6, name: "MAD Light 60 HE",  layout: "60", row: 5, col: 14 },
    { pid: 0x1057, name: "MAD68 HE",         layout: "68", row: 5, col: 15 },
    { pid: 0x1058, name: "MAD68 HE RGB",     layout: "68", row: 5, col: 15 },
    { pid: 0x1059, name: "MAD68 HE Ultra",   layout: "68", row: 5, col: 15 },
    { pid: 0x105A, name: "MAD68 HE Limited", layout: "68", row: 5, col: 15 },
    { pid: 0x10A7, name: "MAD68 R",          layout: "68", row: 5, col: 15 },
    { pid: 0x10D6, name: "MAD68 Pro",        layout: "68", row: 5, col: 15 },
    { pid: 0x1123, name: "MAD68 HE V2",      layout: "68", row: 5, col: 15 },
    { pid: 0x1144, name: "MAD Light 68 HE",  layout: "68", row: 5, col: 15 },
  ];

  const VENOM_VID = 0x534B;
  const VENOM_PIDS = [
    0x2001, 0x3104, 0x3106, 0x3201, 0x3301, 0x3302, 0x4000, 0x4001,
    0x4100, 0x4101, 0x4102, 0x4200, 0x4201, 0x4301, 0x6081, 0x8001, 0x8002, 0xCA00,
  ];

  const WOOTING_VID = 0x31E3;
  const MELGEEK_VID = 0x0416;
  const MELGEEK_MODELS = [
    { pid: 0x0110, name: "MelGeek MADE68 Pro", layout: "68", row: 5, col: 15 },
  ];
  const WOOTING_MODELS = [
    { pid: 0x1310, name: "Wooting 60HE",      layout: "60",   row: 5, col: 14, arm: false },
    { pid: 0x1311, name: "Wooting 60HE",      layout: "60",   row: 5, col: 14, arm: false },
    { pid: 0x1312, name: "Wooting 60HE",      layout: "60",   row: 5, col: 14, arm: false },
    { pid: 0x1320, name: "Wooting 60HE+",     layout: "60",   row: 5, col: 14, arm: true },
    { pid: 0x1321, name: "Wooting 60HE+",     layout: "60",   row: 5, col: 14, arm: true },
    { pid: 0x1322, name: "Wooting 60HE+",     layout: "60",   row: 5, col: 14, arm: true },
    { pid: 0x1330, name: "Wooting 60HE v2",   layout: "60",   row: 5, col: 14, arm: true },
    { pid: 0x1331, name: "Wooting 60HE v2",   layout: "60",   row: 5, col: 14, arm: true },
    { pid: 0x1332, name: "Wooting 60HE v2",   layout: "60",   row: 5, col: 14, arm: true },
    { pid: 0x1400, name: "Wooting 80HE",      layout: "80he", row: 6, col: 21, arm: true },
    { pid: 0x1401, name: "Wooting 80HE",      layout: "80he", row: 6, col: 21, arm: true },
    { pid: 0x1402, name: "Wooting 80HE",      layout: "80he", row: 6, col: 21, arm: true },
  ];

  const HE_DEMO_MODELS = [
    { id: "mad60-v1",   brand: "mad",     vid: MAD_VID,     pid: 0x1053, label: "MAD60 HE",      name: "MAD60 HE",      layout: "60",   row: 5, col: 14, usagePage: 0xff60, usage: 0x61 },
    { id: "mad60-v2",   brand: "mad",     vid: MAD_VID,     pid: 0x1120, label: "MAD60 HE V2",   name: "MAD60 HE V2",   layout: "60",   row: 5, col: 14, usagePage: 0xff60, usage: 0x61 },
    { id: "mad68-v1",   brand: "mad",     vid: MAD_VID,     pid: 0x1058, label: "MAD68 HE",      name: "MAD68 HE RGB",  layout: "68",   row: 5, col: 15, usagePage: 0xff60, usage: 0x61 },
    { id: "mad68-v2",   brand: "mad",     vid: MAD_VID,     pid: 0x1123, label: "MAD68 HE V2",   name: "MAD68 HE V2",   layout: "68",   row: 5, col: 15, usagePage: 0xff60, usage: 0x61 },
    { id: "venom-60he", brand: "venom",   vid: VENOM_VID,   pid: 0x4100, label: "Venom 60HE",    name: "Venom 60HE",    layout: "60",   row: 5, col: 14, usagePage: 0xff53, usage: 0x61 },
    { id: "woot-60v1",  brand: "wooting", vid: WOOTING_VID, pid: 0x1312, label: "Wooting 60HE",  name: "Wooting 60HE",  layout: "60",   row: 5, col: 14, usagePage: 0x1337, usage: 0x01 },
    { id: "woot-60v2",  brand: "wooting", vid: WOOTING_VID, pid: 0x1330, label: "Wooting 60HE+ / v2", name: "Wooting 60HE v2", layout: "60", row: 5, col: 14, usagePage: 0xff55, usage: 0x01 },
    { id: "woot-80he",  brand: "wooting", vid: WOOTING_VID, pid: 0x1402, label: "Wooting 80HE",  name: "Wooting 80HE",  layout: "80he", row: 6, col: 21, usagePage: 0xff55, usage: 0x01 },
    { id: "made68-pro", brand: "melgeek", vid: MELGEEK_VID, pid: 0x0110, label: "MADE68 Pro",    name: "MelGeek MADE68 Pro", layout: "68", row: 5, col: 15, usagePage: 0xff60, usage: 0x61 },
  ];

  function inferHeLayout(name, pid, custom) {
    const hay = String(name || custom?.name || "").toLowerCase();
    if (hay.includes("80he") || hay.includes("80 he") || [0x1400, 0x1401, 0x1402].includes(pid)) return "80he";
    if (hay.includes("68") || hay.includes("made68") || [0x1057, 0x1058, 0x1059, 0x105a, 0x10a7, 0x10d6, 0x1123, 0x1144, 0x0110].includes(pid)) return "68";
    if (hay.includes("60") || hay.includes("venom")) return "60";
    return custom?.layout || "60";
  }

  const HE_FALLBACK_KEYS = {
    "~`": [0, 53],
    "PgUp": [0, 75],
    "PgDn": [0, 78],
    "Menu": [0, 101],
    "PrtSc": [0, 70],
    "Pause": [0, 72],
    "Mode": [0, 0],
  };

  function buildKeyActions(rs6Summary, layoutKind) {
    const spec = layoutKind === "80he" ? SPEC_80HE : layoutKind === "68" ? SPEC_68 : SPEC_60;
    const lookup = new Map();
    const layer0 = rs6Summary?.keyActions?.[0] || [];
    for (let r = 0; r < layer0.length; r++) {
      for (let c = 0; c < (layer0[r]?.length || 0); c++) {
        const cell = layer0[r][c];
        if (cell?.label && !lookup.has(cell.label)) lookup.set(cell.label, cell);
      }
    }
    return [0, 1, 2, 3].map((layerIdx) =>
      spec.map((rowSpec, r) =>
        rowSpec.map(([label, w, col, ml, mt], c) => {
          const hit = lookup.get(label);
          const code = HE_FALLBACK_KEYS[label] || [0, 0];
          const tpl = hit || {
            label, defaultLabel: label, keyType: 0, functionIndex: 0, icon: "", defaultIcon: "",
            changeKey: [...code], defaultKey: [...code], switchType: 7, color: [0, 0, 0],
            keyTravel: { point: 1.5 }, keyRt: { on: 1, pressRt: 0.5, releaseRt: 0.5 },
          };
          const cell = { ...tpl, label, defaultLabel: label, layer: layerIdx, position: [r, col], actualPosition: [r, c], w };
          if (ml) cell.ml = ml; else delete cell.ml;
          if (mt) cell.mt = mt; else delete cell.mt;
          return cell;
        })
      )
    );
  }

  function getOutputReportMeta(device, fallbackSize = 32, fallbackReportId = 0) {
    const cols = Array.isArray(device?.collections) ? device.collections : [];
    const col = cols.find((c) => Array.isArray(c.outputReports) && c.outputReports.length > 0);
    const rep = col?.outputReports?.[0];
    if (!rep) return { size: fallbackSize, reportId: fallbackReportId };
    const bits = (rep.items || []).reduce((sum, it) => sum + (it.reportSize || 0) * (it.reportCount || 0), 0);
    const bytes = Math.ceil(bits / 8);
    return {
      size: bytes >= 8 && bytes <= 128 ? bytes : fallbackSize,
      reportId: typeof rep.reportId === "number" ? rep.reportId : fallbackReportId,
    };
  }

  const isValidMm = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0;
  const clampMm = (v, min = 0, max = 4.0) => (isValidMm(v) ? Math.min(max, Math.max(min, v)) : null);

  function applyMatrixToKeyActions(summary, rows, cols) {
    const kt = summary?.deviceConfig?.keysTravel;
    const kr = summary?.deviceConfig?.keysRt;
    const layer0 = summary?.keyActions?.[0];
    if (!Array.isArray(layer0)) return;
    for (const row of layer0) {
      if (!Array.isArray(row)) continue;
      for (const cell of row) {
        const r = cell?.position?.[0];
        const c = cell?.position?.[1];
        if (typeof r !== "number" || typeof c !== "number" || r < 0 || r >= rows || c < 0 || c >= cols) continue;
        if (kt?.[r]?.[c] && isValidMm(kt[r][c].point)) {
          cell.keyTravel = { ...(cell.keyTravel || {}), point: kt[r][c].point };
        }
        if (kr?.[r]?.[c]) {
          cell.keyRt = {
            on: kr[r][c].on ? 1 : 0,
            pressRt: isValidMm(kr[r][c].pressRt) ? kr[r][c].pressRt : 0.5,
            releaseRt: isValidMm(kr[r][c].releaseRt) ? kr[r][c].releaseRt : 0.5,
          };
        }
      }
    }
  }

  function formatSyncStatus(status, label) {
    switch (status) {
      case "synced":
        return { title: `${label} — Synced`, desc: "Current settings were read directly from keyboard hardware." };
      case "partial":
        return { title: `${label} — Partial Sync`, desc: "Some hardware reports timed out; unread fields kept defaults." };
      case "timeout":
        return { title: `${label} — Sync Timeout`, desc: "Keyboard did not reply to read requests; showing default values." };
      case "unsupported_protocol":
        return { title: `${label} — Sync Unavailable`, desc: "Read protocol is unverified for this device; no read commands were sent." };
      case "demo":
        return { title: `${label} — Demo Mode`, desc: "Simulated device state." };
      default:
        return { title: `${label} — Pending Sync`, desc: "Waiting to read settings from keyboard hardware." };
    }
  }

  function getHeCapabilities(brand, pid, name) {
    const n = String(name || "").toLowerCase();
    if (brand === "wooting") {
      const is80 = n.includes("80he") || n.includes("80 he") || [0x1400, 0x1401, 0x1402].includes(pid);
      const isV2 = n.includes("v2") || [0x1330, 0x1331, 0x1332].includes(pid);
      const isArm = is80 || isV2 || n.includes("60he+") || [0x1320, 0x1321, 0x1322].includes(pid);
      return {
        brand: "wooting",
        hasRgb: true,
        hasLightBar: is80,
        hasTachyon: true,
        hasDynamicLight: false,
        isArm,
        pollingRates: is80 || isV2 ? [1000, 2000, 4000, 8000] : [1000],
        maxPollingRate: is80 || isV2 ? 8000 : 1000,
        label: is80 ? "Wooting 80HE" : isV2 ? "Wooting 60HE v2" : isArm ? "Wooting 60HE+" : "Wooting 60HE",
      };
    }
    if (brand === "venom") {
      return {
        brand: "venom",
        hasRgb: true,
        hasLightBar: false,
        hasTachyon: false,
        hasDynamicLight: true,
        isArm: true,
        pollingRates: [1000, 2000, 4000, 8000],
        maxPollingRate: 8000,
        label: "Venom 60HE",
      };
    }
    if (brand === "melgeek") {
      const isUltra = n.includes("ultra");
      const isPro = n.includes("pro") || pid === 0x0110;
      return {
        brand: "melgeek",
        hasRgb: true,
        hasLightBar: true,
        hasTachyon: false,
        hasDynamicLight: false,
        isArm: true,
        pollingRates: [1000, 2000, 4000, 8000],
        maxPollingRate: 8000,
        label: isUltra ? "MADE68 Ultra" : isPro ? "MADE68 Pro" : "MADE68",
      };
    }
    // MAD60 / MAD68 HE: 0x1053 (MAD60 HE) and 0x1057 (MAD68 HE) are non-RGB base revisions
    const nonRgb = pid === 0x1053 || pid === 0x1057;
    return {
      brand: "mad",
      hasRgb: !nonRgb,
      hasLightBar: false,
      hasTachyon: false,
      hasDynamicLight: false,
      isArm: true,
      pollingRates: [1000, 2000, 4000, 8000],
      maxPollingRate: 8000,
      label: n.includes("68") ? "MAD68 HE" : "MAD60 HE",
    };
  }

  function getFeatureReportSize(device, reportId, fallbackSize) {
    const cols = Array.isArray(device?.collections) ? device.collections : [];
    for (const c of cols) {
      const rep = Array.isArray(c.featureReports) ? c.featureReports.find((r) => r.reportId === reportId) || c.featureReports[0] : null;
      if (!rep) continue;
      const bits = (rep.items || []).reduce((sum, it) => sum + (it.reportSize || 0) * (it.reportCount || 0), 0);
      const bytes = Math.ceil(bits / 8);
      if (bytes >= 1 && bytes <= 128) return bytes;
    }
    return fallbackSize;
  }

  function buildHeControllerClass(I, brand) {
    const cacheKey = `__AtkHeCtrl_${brand}`;
    if (window[cacheKey]) return window[cacheKey];
    const { cse } = I;

    class HeController extends cse {
      static __isHidFactory = true;

      constructor(device, endpointOrCustom) {
        super(device, typeof endpointOrCustom === "object" ? endpointOrCustom : undefined);
        this.__heBrand = brand;
        this._hidDevice = device;
        this._isReal = !!(device && !device.__isDemoMock && (typeof device.sendReport === "function" || typeof device.sendFeatureReport === "function"));
        this._hidQueue = Promise.resolve();
        this._calibrating = false;
        this._rows = this._custom?.row || 5;
        this._cols = this._custom?.col || 14;
        const pid = device?.productId ?? 0;
        const name = this._custom?.name || device?.productName || "";
        this._caps = getHeCapabilities(brand, pid, name);
        this._syncStatus = this._isReal ? (brand === "melgeek" ? "unsupported_protocol" : "pending") : "demo";
        this._heExtras = {
          tachyon: false,
          dynamicLight: false,
          lightBarMode: 1,
          reportRate: this._caps.maxPollingRate,
          syncStatus: this._syncStatus,
        };
      }

      isConnected() {
        return !!(this._hidDevice && (this._hidDevice.opened || this._hidDevice.__isDemoMock)) || !!this._custom?.isDemo;
      }

      async destroy() {
        try { if (this._isReal && this._hidDevice.opened) await this._hidDevice.close(); } catch (_) {}
      }

      _sendReport(bytes, size = 32, reportId = 0) {
        if (!this._isReal) return Promise.resolve();
        const run = async () => {
          if (!this._hidDevice.opened) await this._hidDevice.open();
          const meta = getOutputReportMeta(this._hidDevice, size, reportId);
          const pkt = new Uint8Array(meta.size);
          pkt.set(bytes.slice(0, meta.size));
          await this._hidDevice.sendReport(meta.reportId, pkt);
        };
        const p = this._hidQueue.then(run, run);
        this._hidQueue = p.catch(() => {});
        return p;
      }

      _sendFeature(reportId, payload) {
        if (!this._isReal || typeof this._hidDevice.sendFeatureReport !== "function") return Promise.resolve();
        const run = async () => {
          if (!this._hidDevice.opened) await this._hidDevice.open();
          const sz = getFeatureReportSize(this._hidDevice, reportId, payload.length);
          const pkt = new Uint8Array(Math.max(sz, payload.length));
          pkt.set(payload.slice(0, pkt.length));
          await this._hidDevice.sendFeatureReport(reportId, pkt.subarray(0, sz));
        };
        const p = this._hidQueue.then(run, run);
        this._hidQueue = p.catch(() => {});
        return p;
      }

      _exchangeReport(bytes, matchFn, timeoutMs = 400, opts = {}) {
        if (!this._isReal || typeof this._hidDevice.addEventListener !== "function") {
          return Promise.resolve(null);
        }
        const dev = this._hidDevice;
        const size = opts.size ?? 32;
        const reportId = opts.reportId ?? 0;
        const useFeature = !!opts.feature;
        return new Promise((resolve) => {
          let settled = false;
          let timer = null;
          const cleanup = () => {
            if (timer !== null) {
              clearTimeout(timer);
              timer = null;
            }
            if (typeof dev.removeEventListener === "function") {
              try { dev.removeEventListener("inputreport", onInput); } catch (_) {}
            }
          };
          const done = (val) => {
            if (settled) return;
            settled = true;
            cleanup();
            resolve(val);
          };
          const onInput = (ev) => {
            try {
              const d = ev?.data;
              const u8 = d instanceof Uint8Array
                ? d
                : d?.buffer
                  ? new Uint8Array(d.buffer, d.byteOffset || 0, d.byteLength ?? d.buffer.byteLength)
                  : new Uint8Array(0);
              if (!matchFn || matchFn(u8, ev?.reportId ?? 0)) done(u8);
            } catch (_) {}
          };
          try { dev.addEventListener("inputreport", onInput); } catch (_) { done(null); return; }
          timer = setTimeout(() => done(null), timeoutMs);
          const tx = useFeature
            ? this._sendFeature(reportId, bytes)
            : this._sendReport(bytes, size, reportId);
          tx.catch(() => done(null));
        });
      }

      async _syncFromHardware(summary) {
        const setStatus = (s) => {
          this._syncStatus = s;
          this._heExtras.syncStatus = s;
          if (summary?.deviceConfig) summary.deviceConfig.syncStatus = s;
          return s;
        };
        if (!this._isReal) return { status: setStatus("demo"), synced: false, hits: 0, attempts: 0 };
        if (brand === "melgeek") {
          return { status: setStatus("unsupported_protocol"), synced: false, hits: 0, attempts: 0 };
        }
        if (typeof setTimeout !== "function") {
          if (brand === "wooting") {
            const isArm = this._isWootingArm();
            await this._sendFeature(isArm ? 1 : 0, [isArm ? 0xd1 : 0xd0, 0xda, 33, 0, 0, 0, 0]).catch(() => {});
          }
          return { status: setStatus("timeout"), synced: false, hits: 0, attempts: 0 };
        }
        if (!summary?.deviceConfig) return { status: setStatus("timeout"), synced: false, hits: 0, attempts: 0 };

        const rows = this._rows;
        const cols = this._cols;
        const total = rows * cols;
        const dc = summary.deviceConfig;
        if (!Array.isArray(dc.keysTravel)) {
          dc.keysTravel = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ point: 1.5 })));
        }
        if (!Array.isArray(dc.keysRt)) {
          dc.keysRt = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ on: 1, pressRt: 0.5, releaseRt: 0.5 })));
        }
        let attempts = 0;
        let hits = 0;
        let matrixDirty = false;
        const timeoutMs = 300;

        if (brand === "mad") {
          // OpenMAD read: BUFFER_TOG_TH (0x0D), FlashOp.NORMAL (0x00)
          for (let off = 0; off < total; off += 11) {
            const count = Math.min(11, total - off);
            attempts++;
            const reply = await this._exchangeReport(
              [0x03, 0x96, 0x0d, 0, 0, (off >> 8) & 0xff, off & 0xff, count, 0x00],
              (u8) => u8.length >= 9 + count * 2 && u8[0] === 0x03 && u8[2] === 0x0d && ((u8[5] << 8) | u8[6]) === off,
              timeoutMs,
              { size: 32, reportId: 0 }
            );
            if (!reply) continue;
            hits++;
            matrixDirty = true;
            for (let k = 0; k < count; k++) {
              const idx = off + k;
              const r = Math.floor(idx / cols);
              const c = idx % cols;
              const raw = (reply[9 + k * 2] << 8) | reply[9 + k * 2 + 1];
              const mm = clampMm(raw / 1000, 0, 4.0);
              if (mm !== null && dc.keysTravel[r]?.[c]) dc.keysTravel[r][c] = { point: mm };
            }
          }
          // OpenMAD read: BUFFER_RT (0x0E), 4 keys/pkt (5 bytes each)
          for (let off = 0; off < total; off += 4) {
            const count = Math.min(4, total - off);
            attempts++;
            const reply = await this._exchangeReport(
              [0x03, 0x96, 0x0e, 0, 0, (off >> 8) & 0xff, off & 0xff, count, 0x00],
              (u8) => u8.length >= 9 + count * 5 && u8[0] === 0x03 && u8[2] === 0x0e && ((u8[5] << 8) | u8[6]) === off,
              timeoutMs,
              { size: 32, reportId: 0 }
            );
            if (!reply) continue;
            hits++;
            matrixDirty = true;
            for (let k = 0; k < count; k++) {
              const idx = off + k;
              const r = Math.floor(idx / cols);
              const c = idx % cols;
              const base = 9 + k * 5;
              const on = reply[base] ? 1 : 0;
              const rel = clampMm(((reply[base + 1] << 8) | reply[base + 2]) / 1000, 0, 4.0);
              const prs = clampMm(((reply[base + 3] << 8) | reply[base + 4]) / 1000, 0, 4.0);
              if (dc.keysRt[r]?.[c]) {
                dc.keysRt[r][c] = { on, pressRt: prs ?? 0.5, releaseRt: rel ?? 0.5 };
              }
            }
          }
          if (this._caps.hasRgb) {
            attempts++;
            const lReply = await this._exchangeReport(
              [0x07, 0x41, 0x00],
              (u8) => u8.length >= 6 && u8[0] === 0x07 && u8[1] === 0x41,
              timeoutMs,
              { size: 32, reportId: 0 }
            );
            if (lReply) {
              hits++;
              dc.lightConfig = {
                ...(dc.lightConfig || {}),
                enabled: lReply[2] !== 0,
                mode: lReply[3],
                brightness: Math.round(lReply[4] / 2.55),
                speed: Math.round(lReply[5] / 2.55),
              };
            }
          }
        } else if (brand === "venom") {
          for (let chunk = 0; chunk < 16 && chunk * 8 < total; chunk++) {
            attempts++;
            const reply = await this._exchangeReport(
              [0xa0, 0x01, chunk, 0x08],
              (u8) => u8.length >= 12 && u8[0] === 0xa0 && u8[2] === chunk,
              timeoutMs,
              { size: 64, reportId: 0 }
            );
            if (reply) {
              hits++;
              matrixDirty = true;
              for (let k = 0; k < 8; k++) {
                const idx = chunk * 8 + k;
                if (idx >= total) break;
                const r = Math.floor(idx / cols);
                const c = idx % cols;
                const mm = clampMm(reply[4 + k] / 100, 0, 4.0);
                if (mm !== null && dc.keysTravel[r]?.[c]) dc.keysTravel[r][c] = { point: mm };
              }
            }
          }
          for (let chunk = 0; chunk < 16 && chunk * 8 < total; chunk++) {
            attempts++;
            const pReply = await this._exchangeReport(
              [0xa1, 0x01, chunk, 0x08],
              (u8) => u8.length >= 12 && u8[0] === 0xa1 && u8[2] === chunk,
              timeoutMs,
              { size: 64, reportId: 0 }
            );
            attempts++;
            const rReply = await this._exchangeReport(
              [0xa2, 0x01, chunk, 0x08],
              (u8) => u8.length >= 12 && u8[0] === 0xa2 && u8[2] === chunk,
              timeoutMs,
              { size: 64, reportId: 0 }
            );
            if (pReply || rReply) {
              if (pReply) hits++;
              if (rReply) hits++;
              matrixDirty = true;
              for (let k = 0; k < 8; k++) {
                const idx = chunk * 8 + k;
                if (idx >= total) break;
                const r = Math.floor(idx / cols);
                const c = idx % cols;
                const prev = dc.keysRt[r]?.[c] || { on: 1, pressRt: 0.5, releaseRt: 0.5 };
                const prs = pReply ? clampMm(pReply[4 + k] / 100, 0, 4.0) : prev.pressRt;
                const rel = rReply ? clampMm(rReply[4 + k] / 100, 0, 4.0) : prev.releaseRt;
                if (dc.keysRt[r]?.[c]) {
                  dc.keysRt[r][c] = { on: (prs ?? 0) > 0 || (rel ?? 0) > 0 ? 1 : 0, pressRt: prs ?? prev.pressRt, releaseRt: rel ?? prev.releaseRt };
                }
              }
            }
          }
          attempts++;
          const rgbReply = await this._exchangeReport(
            [0x23, 0x02],
            (u8) => u8.length >= 10 && u8[0] === 0x23,
            timeoutMs,
            { size: 64, reportId: 0 }
          );
          if (rgbReply) {
            hits++;
            dc.lightConfig = {
              ...(dc.lightConfig || {}),
              enabled: rgbReply[1] !== 0,
              color: [rgbReply[3], rgbReply[4], rgbReply[5]],
              mode: rgbReply[7],
              speed: Math.max(0, Math.min(100, rgbReply[8])),
              brightness: Math.max(0, Math.min(100, rgbReply[9])),
            };
          }
          attempts++;
          const dynReply = await this._exchangeReport(
            [0x24, 0x02],
            (u8) => u8.length >= 2 && u8[0] === 0x24,
            timeoutMs,
            { size: 64, reportId: 0 }
          );
          if (dynReply) {
            hits++;
            this._heExtras.dynamicLight = dynReply[1] !== 0;
          }
        } else if (brand === "wooting") {
          const isArm = this._isWootingArm();
          const hdr = isArm ? 0xd1 : 0xd0;
          const rid = isArm ? 1 : 0;
          attempts++;
          const cfgReply = await this._exchangeReport(
            [hdr, 0xda, 33, 0, 0, 0, 0],
            (u8) => u8.length >= 4 && (u8[0] === hdr || u8[0] === 0xd0 || u8[0] === 0xd1) && u8[2] === 33,
            timeoutMs,
            { feature: true, reportId: rid }
          );
          if (cfgReply) {
            hits++;
            const rateIdx = cfgReply[4];
            if (typeof rateIdx === "number" && this._caps.pollingRates[rateIdx]) {
              const hz = this._caps.pollingRates[rateIdx];
              this._heExtras.reportRate = hz;
              dc.keyboardConfig = { ...(dc.keyboardConfig || {}), reportRate: hz };
            }
          }
          attempts++;
          const tachReply = await this._exchangeReport(
            [hdr, 0xda, 0x20, 0, 0, 0, 0],
            (u8) => u8.length >= 4 && (u8[0] === hdr || u8[0] === 0xd0 || u8[0] === 0xd1) && u8[2] === 0x20,
            timeoutMs,
            { feature: true, reportId: rid }
          );
          if (tachReply) {
            hits++;
            this._heExtras.tachyon = tachReply[3] !== 0;
          }
          if (this._caps.hasLightBar) {
            attempts++;
            const lbReply = await this._exchangeReport(
              [hdr, 0xda, 0x26, 0, 0, 0, 0],
              (u8) => u8.length >= 4 && (u8[0] === hdr || u8[0] === 0xd0 || u8[0] === 0xd1) && u8[2] === 0x26,
              timeoutMs,
              { feature: true, reportId: rid }
            );
            if (lbReply) {
              hits++;
              this._heExtras.lightBarMode = Math.max(0, Math.min(3, lbReply[3]));
            }
          }
        }

        if (matrixDirty) applyMatrixToKeyActions(summary, rows, cols);
        const status = hits === 0 ? "timeout" : hits < attempts ? "partial" : "synced";
        setStatus(status);
        this.saveSummary(summary);
        return { status, synced: hits > 0, hits, attempts };
      }

      async connect() {
        if (this._isReal && !this._hidDevice.opened) await this._hidDevice.open();
        const key = `__demo_kb_summary_${this.device.productId}`;
        let summary = null;
        try {
          const r = await fetch("./demo/rs6.json");
          if (r.ok) summary = await r.json();
        } catch (_) {}

        if (summary?.deviceConfig) {
          const custom = this.getCustomData();
          const devName = custom?.name || this._hidDevice?.productName || "HE Keyboard";
          const pid = this._hidDevice?.productId ?? this.device?.productId;
          const layout = inferHeLayout(devName, pid, custom);
          this._caps = getHeCapabilities(brand, pid, devName);
          this._heExtras.reportRate = this._caps.maxPollingRate;
          const keyActions = buildKeyActions(summary, layout);
          const rows = keyActions[0].length;
          const cols = layout === "80he" ? 21 : layout === "68" ? 15 : 14;
          this._rows = rows;
          this._cols = cols;
          summary.keyActions = keyActions;
          summary.deviceConfig.device_name = devName;
          summary.deviceConfig.row = rows;
          summary.deviceConfig.col = cols;
          summary.deviceConfig.layer = 4;
          summary.deviceConfig.keyboardConfig = {
            ...(summary.deviceConfig.keyboardConfig || {}),
            reportRate: this._caps.maxPollingRate,
          };
          if (!this._caps.hasRgb && summary.deviceConfig.lightConfig) {
            summary.deviceConfig.lightConfig = { ...summary.deviceConfig.lightConfig, enabled: false, mode: 0, brightness: 0 };
          }
          summary.deviceConfig.keysTravel = Array.from({ length: rows }, () =>
            Array.from({ length: cols }, () => ({ point: 1.5 }))
          );
          summary.deviceConfig.keysRt = Array.from({ length: rows }, () =>
            Array.from({ length: cols }, () => ({ on: 1, pressRt: 0.5, releaseRt: 0.5 }))
          );
          if (summary.deviceConfig.travelInfo && custom.travelInfo) {
            Object.assign(summary.deviceConfig.travelInfo, custom.travelInfo);
          }
          try { sessionStorage.setItem(key, JSON.stringify(summary)); } catch (_) {}
          if (this._isReal) {
            await this._syncFromHardware(summary).catch(() => {});
          } else {
            this._syncStatus = "demo";
            this._heExtras.syncStatus = "demo";
          }
          try { sessionStorage.setItem(key, JSON.stringify(summary)); } catch (_) {}
          syncHeCards();
        } else if (this._isReal && brand === "wooting") {
          const isArm = this._isWootingArm();
          await this._sendFeature(isArm ? 1 : 0, [isArm ? 0xd1 : 0xd0, 0xda, 33, 0, 0, 0, 0]).catch(() => {});
        }
        return true;
      }

      _isWootingArm() {
        const pid = this._hidDevice?.productId || 0;
        const hasFf55 = Array.isArray(this._hidDevice?.collections) && this._hidDevice.collections.some((c) => c.usagePage === 0xff55);
        return hasFf55 || pid >= 0x1320;
      }

      async getDeviceData(opts) {
        if (!this.getSummary()) await this.connect();
        const data = await super.getDeviceData(opts);
        const dc = data?.deviceConfig;
        const custom = this.getCustomData();
        if (dc) {
          dc.row = data.keyActions?.[0]?.length || this._rows;
          dc.col = this._cols;
          dc.layer = 4;
          if (custom.travelInfo) dc.travelInfo = { ...(dc.travelInfo || {}), ...custom.travelInfo };
        }
        return data;
      }

      async setAllKeysTravel(list) {
        await super.setAllKeysTravel(list);
        if (!this._isReal || !Array.isArray(list)) return { result: true };
        if (brand === "mad") {
          // OpenMAD Vendor.BUFFER_TOG_TH (0x0D), FlashOp.ERASE_AND_WRITE (0x03)
          const total = this._rows * this._cols;
          for (let off = 0; off < total; off += 11) {
            const count = Math.min(11, total - off);
            const pkt = [0x03, 0x96, 0x0d, 0, 0, off >> 8, off & 0xff, count, 0x03];
            let hasValid = false;
            for (let k = 0; k < count; k++) {
              const item = list[off + k];
              const pt = item?.point ?? item?.keyTravel?.point;
              const mm = isValidMm(pt) ? pt : 1.5;
              if (isValidMm(pt)) hasValid = true;
              const um = Math.round(mm * 1000);
              pkt.push((um >> 8) & 0xff, um & 0xff);
            }
            if (hasValid) await this._sendReport(pkt, 32, 0).catch(() => {});
          }
        } else if (brand === "venom") {
          // venom.how bulk actuation (0xA0) + commit (0xAA)
          for (let chunk = 0; chunk < 16; chunk++) {
            const pkt = [0xa0, 0x00, 0x96, 0x08];
            for (let k = 0; k < 8; k++) {
              const item = list[chunk * 8 + k];
              const pt = item?.point ?? item?.keyTravel?.point;
              const um = Math.round((isValidMm(pt) ? pt : 1.5) * 100);
              pkt.push(um & 0xff);
            }
            await this._sendReport(pkt, 64, 0).catch(() => {});
          }
          await this._sendReport([0xaa, 0x00, 0x01, 0x08], 64, 0).catch(() => {});
        } else if (brand === "wooting") {
          const isArm = this._isWootingArm();
          await this._sendFeature(isArm ? 1 : 0, [isArm ? 0xd1 : 0xd0, 0xda, 42, 0, 0, 0, 0]).catch(() => {});
        }
        return { result: true };
      }

      async setAllKeysRt(list) {
        await super.setAllKeysRt(list);
        if (!this._isReal || !Array.isArray(list)) return { result: true };
        if (brand === "mad") {
          // OpenMAD Vendor.BUFFER_RT (0x0E), 4 keys/pkt (5 bytes each)
          const total = this._rows * this._cols;
          for (let off = 0; off < total; off += 4) {
            const count = Math.min(4, total - off);
            const pkt = [0x03, 0x96, 0x0e, 0, 0, off >> 8, off & 0xff, count, 0x03];
            let hasValid = false;
            for (let k = 0; k < count; k++) {
              const item = list[off + k];
              if (item) hasValid = true;
              const rel = Math.round((isValidMm(item?.releaseRt) ? item.releaseRt : 0.5) * 1000);
              const prs = Math.round((isValidMm(item?.pressRt) ? item.pressRt : 0.5) * 1000);
              pkt.push(item?.on ? 1 : 0, (rel >> 8) & 0xff, rel & 0xff, (prs >> 8) & 0xff, prs & 0xff);
            }
            if (hasValid) await this._sendReport(pkt, 32, 0).catch(() => {});
          }
        } else if (brand === "venom") {
          for (let chunk = 0; chunk < 16; chunk++) {
            const pktP = [0xa1, 0x00, 0x32, 0x08];
            const pktR = [0xa2, 0x00, 0x32, 0x08];
            for (let k = 0; k < 8; k++) {
              const item = list[chunk * 8 + k] || {};
              pktP.push(Math.round((isValidMm(item.pressRt) ? item.pressRt : 0.5) * 100) & 0xff);
              pktR.push(Math.round((isValidMm(item.releaseRt) ? item.releaseRt : 0.5) * 100) & 0xff);
            }
            await this._sendReport(pktP, 64, 0).catch(() => {});
            await this._sendReport(pktR, 64, 0).catch(() => {});
          }
          await this._sendReport([0xaa, 0x00, 0x01, 0x08], 64, 0).catch(() => {});
        } else if (brand === "wooting") {
          const isArm = this._isWootingArm();
          await this._sendFeature(isArm ? 1 : 0, [isArm ? 0xd1 : 0xd0, 0xda, 42, 0, 0, 0, 0]).catch(() => {});
        }
        return { result: true };
      }

      async setKey(e) {
        if (!e) return { result: true };
        const r = e.position?.[0] ?? e.row;
        const c = e.position?.[1] ?? e.col;
        const layer = e.layer ?? 0;
        const sum = this.getSummary();
        const layerRows = sum?.keyActions?.[layer];
        if (Array.isArray(layerRows) && r !== undefined && c !== undefined) {
          for (let ri = 0; ri < layerRows.length; ri++) {
            const row = layerRows[ri];
            if (!Array.isArray(row)) continue;
            const ci = row.findIndex((cell) => cell?.position?.[0] === r && cell?.position?.[1] === c);
            if (ci !== -1) {
              row[ci] = { ...row[ci], ...e, layer, position: [r, c] };
              delete row[ci].row;
              delete row[ci].col;
              this.saveSummary(sum);
              break;
            }
          }
        }
        if (!this._isReal) return { result: true };
        const code = Array.isArray(e.changeKey) ? e.changeKey[1] : undefined;
        if (brand === "mad" && r !== undefined && c !== undefined && code !== undefined) {
          await this._sendReport([0x05, layer, r, c, (code >> 8) & 0xff, code & 0xff], 32, 0).catch(() => {});
        }
        return { result: true };
      }

      async setLightConfig(cfg, logo) {
        if (!cfg) return { result: true };
        const sum = this.getSummary();
        if (sum) {
          sum.deviceConfig = sum.deviceConfig || {};
          sum.deviceConfig.lightConfig = { ...(sum.deviceConfig.lightConfig || {}), ...cfg };
          this.saveSummary(sum);
        }
        if (!this._isReal || !this._caps.hasRgb) return { result: true };
        if (brand === "mad") {
          const mode = Math.max(0, Math.min(20, Number(cfg.mode ?? 1)));
          const bri = Math.max(0, Math.min(255, Math.round((cfg.brightness ?? 80) * 2.55)));
          const spd = Math.max(0, Math.min(255, Math.round((cfg.speed ?? 50) * 2.55)));
          await this._sendReport([0x07, 0x41, cfg.enabled === false ? 0 : 1, mode, bri, spd], 32, 0).catch(() => {});
        } else if (brand === "venom") {
          const mode = Math.max(0, Math.min(20, Number(cfg.mode ?? 1)));
          const bri = Math.max(0, Math.min(100, Number(cfg.brightness ?? 80)));
          const spd = Math.max(0, Math.min(100, Number(cfg.speed ?? 50)));
          const [cr, cg, cb] = Array.isArray(cfg.color) ? cfg.color.map((x) => Math.max(0, Math.min(255, Number(x) || 0))) : [255, 255, 255];
          const en = cfg.enabled === false ? 0 : 1;
          await this._sendReport([0x23, en, 0x00, cr, cg, cb, 0, mode, spd, bri, 0], 64, 0).catch(() => {});
        }
        return { result: true };
      }

      async setTachyonMode(on) {
        this._heExtras.tachyon = !!on;
        if (this._isReal && brand === "wooting") {
          const isArm = this._isWootingArm();
          await this._sendFeature(isArm ? 1 : 0, [isArm ? 0xd1 : 0xd0, 0xda, 0x20, on ? 1 : 0, 0, 0, 0]).catch(() => {});
        }
        return { result: true };
      }

      async setDynamicLighting(on) {
        this._heExtras.dynamicLight = !!on;
        if (this._isReal && brand === "venom") {
          await this._sendReport([0x24, on ? 1 : 0, 0x00], 64, 0).catch(() => {});
        }
        return { result: true };
      }

      async setLightBarMode(mode) {
        const m = Math.max(0, Math.min(3, Number(mode) || 0));
        this._heExtras.lightBarMode = m;
        if (this._isReal && brand === "wooting" && this._caps.hasLightBar) {
          await this._sendFeature(1, [0xd1, 0xda, 0x26, m, 0, 0, 0]).catch(() => {});
        }
        return { result: true };
      }

      async setKeyboardFunction(cfg) {
        if (!cfg) return { result: true };
        const patch = cfg.keyboardConfig && typeof cfg.keyboardConfig === "object" ? cfg.keyboardConfig : cfg;
        const sum = this.getSummary();
        if (sum) {
          sum.deviceConfig = sum.deviceConfig || {};
          sum.deviceConfig.keyboardConfig = { ...(sum.deviceConfig.keyboardConfig || {}), ...patch };
          this.saveSummary(sum);
        }
        return { result: true };
      }

      async setReportRate(cfg) {
        await this.setKeyboardFunction(cfg);
        return { result: true };
      }

      async startCalibration() {
        this._calibrating = true;
        if (this._isReal && brand === "mad") await this._sendReport([0x03, 0x96, 0x18], 32, 0).catch(() => {});
        if (this._isReal && brand === "venom") await this._sendReport([0xd2, 0x00, 0x00], 64, 0).catch(() => {});
        return { result: true };
      }

      async finishCalibration() {
        this._calibrating = false;
        if (this._isReal && brand === "mad") await this._sendReport([0x03, 0x96, 0x19], 32, 0).catch(() => {});
        if (this._isReal && brand === "venom") await this._sendReport([0xd1], 64, 0).catch(() => {});
        return { result: true };
      }

      async getInitCalibrationStatus() {
        return { result: true, data: Array.from({ length: this._rows }, () => Array.from({ length: this._cols }, () => 0)) };
      }

      async getCalibrationStatus() {
        return { result: true, data: Array.from({ length: this._rows }, () => Array.from({ length: this._cols }, () => ({ adc: 0, currentValue: 0, isSuccess: false, isAutomaticCalibration: false }))) };
      }
    }

    window[cacheKey] = HeController;
    return HeController;
  }

  function makeFilterEntry(I, spec, isDemo) {
    const { qo, No, Xo, MW } = I;
    const Ctrl = buildHeControllerClass(I, spec.brand);
    const title = isDemo ? `${spec.name} (Demo)` : spec.name;
    const travelInfo =
      spec.brand === "mad" ? { travelMin: 0.02, travelMax: 4.0, travelStep: 0.02, rtMin: 0.02, rtMax: 3.3, rtStep: 0.02 }
      : spec.brand === "melgeek" ? { travelMin: 0.1, travelMax: 4.0, travelStep: 0.05, rtMin: 0.01, rtMax: 2.0, rtStep: 0.01 }
      : spec.brand === "wooting" ? { travelMin: 0.1, travelMax: 4.0, travelStep: 0.1, rtMin: 0.15, rtMax: 2.35, rtStep: 0.05 }
      : { travelMin: 0.1, travelMax: 4.0, travelStep: 0.05, rtMin: 0.02, rtMax: 2.0, rtStep: 0.02 };
    return {
      controller: Ctrl,
      meta: { deviceType: qo.KEYBOARD, solutionProvider: No.COMPX },
      filters: [{
        vendorId: spec.vid,
        productId: spec.pid,
        usagePage: spec.usagePage,
        usage: spec.usage,
        custom: {
          name: title,
          title,
          productName: title,
          firmwareMark: "rs6",
          layout: spec.layout,
          row: spec.row,
          col: spec.col,
          layer: 4,
          connectType: Xo.wired1K,
          profilesCount: 4,
          skin: [MW(qo.KEYBOARD)],
          travelInfo,
          deviceFeatures: {},
          isDemo: !!isDemo,
        },
      }],
    };
  }

  window.__atkRegisterHeDrivers = () => {
    const I = window.__atkInternals;
    if (!I || window.__atkHeDriversRegistered) return;
    window.__atkHeDriversRegistered = true;
    const { qo, No } = I;

    const madFilters = MAD_MODELS.map((m) => makeFilterEntry(I, { ...m, brand: "mad", vid: MAD_VID, usagePage: 0xff60, usage: 0x61 }, false).filters[0]);
    const venomFilters = VENOM_PIDS.map((pid) => makeFilterEntry(I, { brand: "venom", vid: VENOM_VID, pid, name: "Venom 60HE", layout: "60", row: 5, col: 14, usagePage: 0xff53, usage: 0x61 }, false).filters[0]);
    const wootingFilters = WOOTING_MODELS.map((m) => makeFilterEntry(I, { ...m, brand: "wooting", vid: WOOTING_VID, usagePage: m.arm ? 0xff55 : 0x1337, usage: 0x01 }, false).filters[0]);
    const melgeekFilters = MELGEEK_MODELS.map((m) => makeFilterEntry(I, { ...m, brand: "melgeek", vid: MELGEEK_VID, usagePage: 0xff60, usage: 0x61 }, false).filters[0]);

    const madGroup = { controller: buildHeControllerClass(I, "mad"), meta: { deviceType: qo.KEYBOARD, solutionProvider: No.COMPX }, filters: madFilters };
    const venomGroup = { controller: buildHeControllerClass(I, "venom"), meta: { deviceType: qo.KEYBOARD, solutionProvider: No.COMPX }, filters: venomFilters };
    const wootingGroup = { controller: buildHeControllerClass(I, "wooting"), meta: { deviceType: qo.KEYBOARD, solutionProvider: No.COMPX }, filters: wootingFilters };
    const melgeekGroup = { controller: buildHeControllerClass(I, "melgeek"), meta: { deviceType: qo.KEYBOARD, solutionProvider: No.COMPX }, filters: melgeekFilters };

    I.pge.push(madGroup, venomGroup, wootingGroup, melgeekGroup);

    const prevGetFilter = I.gm.getFilter.bind(I.gm);
    I.gm.getFilter = (dev) => {
      const hit = prevGetFilter(dev);
      if (hit) return hit;
      if (!dev) return undefined;
      const cols = Array.isArray(dev.collections) ? dev.collections : [];
      const synth = (brand, usagePage, usage, defaultName, layout) => {
        const name = dev.productName || defaultName;
        const row = layout === "80he" ? 6 : 5;
        const col = layout === "80he" ? 21 : layout === "68" ? 15 : 14;
        return makeFilterEntry(I, { brand, vid: dev.vendorId, pid: dev.productId, name, layout, row, col, usagePage, usage }, false);
      };
      const madCol = cols.find((c) => c.usagePage === 0xff60);
      if (dev.vendorId === MAD_VID && madCol) {
        return synth("mad", madCol.usagePage, madCol.usage ?? 0x61, "MAD60/68 HE", inferHeLayout(dev.productName, dev.productId));
      }
      if (dev.vendorId === MELGEEK_VID && madCol) {
        return synth("melgeek", madCol.usagePage, madCol.usage ?? 0x61, "MelGeek MADE68 Pro", inferHeLayout(dev.productName, dev.productId));
      }
      const venomCol = cols.find((c) => c.usagePage === 0xff53);
      if (dev.vendorId === VENOM_VID && venomCol) {
        return synth("venom", venomCol.usagePage, venomCol.usage ?? 0x61, "Venom 60HE", "60");
      }
      const wootCol = cols.find((c) => c.usagePage === 0xff55 || c.usagePage === 0x1337);
      if (dev.vendorId === WOOTING_VID && wootCol) {
        return synth("wooting", wootCol.usagePage, wootCol.usage ?? 0x01, "Wooting HE", inferHeLayout(dev.productName, dev.productId));
      }
      return undefined;
    };
  };

  // Export pure capability helper for inspection & tests
  window.__HeCaps = { getHeCapabilities, getOutputReportMeta, getFeatureReportSize, applyMatrixToKeyActions, syncHeCards };

  function createHeCard({ id, title, desc, options, activeVal, onSelect }) {
    const card = document.createElement("div");
    card.id = id;
    card.className = "atk-card he-extra-card";
    card.style.cssText = "background:var(--lv-surface,#121418);border:1px solid var(--lv-border,rgba(240,238,233,0.09));border-radius:6px;padding:14px 16px;color:var(--lv-ink,#f0eee9);display:flex;flex-direction:column;gap:10px;width:100%;box-sizing:border-box;margin-top:12px;";
    const hdr = document.createElement("div");
    hdr.style.cssText = "font-size:13.5px;font-weight:700;";
    hdr.textContent = title;
    card._setTitle = (t) => { hdr.textContent = t; };
    card.appendChild(hdr);
    const btns = [];
    const paint = (cur) => {
      btns.forEach(({ el, val }) => {
        const active = val === cur;
        el.setAttribute("aria-pressed", active ? "true" : "false");
        el.style.background = active ? "var(--lv-accent,#e8a33a)" : "transparent";
        el.style.color = active ? "var(--lv-accent-fg,#111214)" : "var(--lv-ink,#f0eee9)";
        el.style.borderColor = active ? "var(--lv-accent,#e8a33a)" : "var(--lv-border-strong,rgba(240,238,233,0.2))";
      });
    };
    if (Array.isArray(options) && options.length > 0) {
      const row = document.createElement("div");
      row.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;width:100%;";
      for (const opt of options) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = opt.label;
        btn.style.cssText = "flex:1 1 auto;min-width:64px;padding:7px 11px;border-radius:4px;border:1px solid var(--lv-border-strong,rgba(240,238,233,0.2));font-size:12px;font-weight:700;cursor:pointer;font-family:inherit;";
        btn.addEventListener("click", async () => { paint(opt.value); await onSelect(opt.value); });
        btns.push({ el: btn, val: opt.value });
        row.appendChild(btn);
      }
      paint(activeVal);
      card._paint = paint;
      card.appendChild(row);
    }
    if (desc) {
      const d = document.createElement("div");
      d.style.cssText = "font-size:12px;line-height:1.45;color:var(--lv-muted,#92969f);";
      d.textContent = desc;
      card._setDesc = (t) => { d.textContent = t; };
      card.appendChild(d);
    }
    return card;
  }

  let lastHeKey = "";
  function syncHeCards() {
    if (typeof document === "undefined") return;
    const ctrl = window.__atkInternals?.gm?.getCurrentApi?.();
    if (!ctrl || !ctrl.__heBrand || !ctrl._caps) {
      if (lastHeKey) {
        document.querySelectorAll(".he-extra-card").forEach((el) => el.remove());
        lastHeKey = "";
      }
      return;
    }
    const caps = ctrl._caps;
    const ex = ctrl._heExtras || {};
    const key = `${caps.brand}:${caps.label}:${caps.hasRgb}:${caps.hasLightBar}:${caps.maxPollingRate}`;
    if (key !== lastHeKey) {
      document.querySelectorAll(".he-extra-card").forEach((el) => el.remove());
      lastHeKey = key;
    }

    // 1. Performance Settings: Sync Status + Polling Rate + Wooting Tachyon Mode
    const perfAnchor = document.getElementById("performance-setting-win-lock") || document.getElementById("performance-setting-mac-switch");
    const perfCol = perfAnchor?.closest(".atk-card")?.parentElement || perfAnchor?.parentElement?.parentElement;
    if (perfCol) {
      const syncInfo = formatSyncStatus(ctrl._syncStatus || ex.syncStatus, caps.label);
      const stCard = document.getElementById("he-sync-status");
      if (stCard) {
        stCard._setTitle?.(syncInfo.title);
        stCard._setDesc?.(syncInfo.desc);
        stCard.setAttribute?.("data-sync-status", ctrl._syncStatus || ex.syncStatus || "pending");
      } else {
        const el = createHeCard({ id: "he-sync-status", title: syncInfo.title, desc: syncInfo.desc });
        el.setAttribute?.("data-sync-status", ctrl._syncStatus || ex.syncStatus || "pending");
        perfCol.appendChild(el);
      }
      const prCard = document.getElementById("he-perf-polling");
      if (prCard?._paint) prCard._paint(ex.reportRate || caps.maxPollingRate);
      else if (!prCard) {
        perfCol.appendChild(createHeCard({
          id: "he-perf-polling",
          title: `${caps.label} Polling Rate`,
          desc: caps.maxPollingRate === 1000
            ? "Hardware supports up to 1000 Hz USB polling."
            : "Supported USB polling rates (1K – 8K Hz).",
          options: caps.pollingRates.map((hz) => ({ label: hz >= 1000 ? `${hz / 1000}K` : `${hz}`, value: hz })),
          activeVal: ex.reportRate || caps.maxPollingRate,
          onSelect: async (v) => { ex.reportRate = v; await ctrl.setReportRate({ reportRate: v }); },
        }));
      }
      if (caps.hasTachyon) {
        const tcCard = document.getElementById("he-perf-tachyon");
        if (tcCard?._paint) tcCard._paint(ex.tachyon ? 1 : 0);
        else if (!tcCard) {
          perfCol.appendChild(createHeCard({
            id: "he-perf-tachyon",
            title: "Tachyon Mode",
            desc: "Prioritizes switch scanning over LED loops for minimum input latency.",
            options: [{ label: "Off", value: 0 }, { label: "On", value: 1 }],
            activeVal: ex.tachyon ? 1 : 0,
            onSelect: (v) => ctrl.setTachyonMode(v === 1),
          }));
        }
      }
    }

    // 2. Light Settings: Adapt strictly per keyboard capability
    const lightHost = document.getElementById("light-setting-card-left") || document.getElementById("light-setting-card-right");
    if (lightHost) {
      if (!caps.hasRgb && !document.getElementById("he-light-norgb")) {
        lightHost.prepend(createHeCard({
          id: "he-light-norgb",
          title: `${caps.label} — No RGB Hardware`,
          desc: "This base hardware revision does not include per-key RGB LEDs. Lighting controls are disabled.",
        }));
      }
      if (caps.hasDynamicLight) {
        const dlCard = document.getElementById("he-light-dynamic");
        if (dlCard?._paint) dlCard._paint(ex.dynamicLight ? 1 : 0);
        else if (!dlCard) {
          lightHost.appendChild(createHeCard({
            id: "he-light-dynamic",
            title: "Venom Dynamic Lighting",
            desc: "Enables OS-synced dynamic RGB lighting (Windows Dynamic Lighting).",
            options: [{ label: "Off", value: 0 }, { label: "On", value: 1 }],
            activeVal: ex.dynamicLight ? 1 : 0,
            onSelect: (v) => ctrl.setDynamicLighting(v === 1),
          }));
        }
      }
      if (caps.hasLightBar) {
        const lbCard = document.getElementById("he-light-bar");
        if (lbCard?._paint) lbCard._paint(ex.lightBarMode ?? 1);
        else if (!lbCard) {
          const isMelGeek = caps.brand === "melgeek";
          lightHost.appendChild(createHeCard({
            id: "he-light-bar",
            title: isMelGeek ? `${caps.label} Light Box` : "Wooting 80HE LED Bar",
            desc: isMelGeek
              ? "Controls the rear Light Box ambient zone independently from key backlighting."
              : "Controls the front LED indicator bar independently from key backlighting.",
            options: [{ label: "Off", value: 0 }, { label: "Static", value: 1 }, { label: isMelGeek ? "Breath" : "Status", value: 2 }, { label: "Rainbow", value: 3 }],
            activeVal: ex.lightBarMode ?? 1,
            onSelect: (v) => ctrl.setLightBarMode(v),
          }));
        }
      }
    }
  }

  window.addEventListener("load", () => {
    const obs = new MutationObserver(() => syncHeCards());
    obs.observe(document.getElementById("app") || document.body, { childList: true, subtree: true });
    syncHeCards();
  });

  // Expose Demo launcher for #lv-home chips
  const activeHeEndpoints = new Map();
  window.__lvLaunchHeDemo = async (demoId) => {
    const I = window.__atkInternals;
    const spec = HE_DEMO_MODELS.find((m) => m.id === demoId);
    if (!I || !spec) return false;
    const store = I.ERa();
    const existing = activeHeEndpoints.get(demoId);
    if (existing) {
      try { store.removeDevice(existing); } catch (_) {}
      const idx = I.gm.deviceHidList.findIndex((d) => d.endpointPath === existing);
      if (idx !== -1) I.gm.deviceHidList.splice(idx, 1);
      activeHeEndpoints.delete(demoId);
      return false;
    }
    const mockDev = {
      __isDemoMock: true,
      vendorId: spec.vid,
      productId: spec.pid,
      productName: `${spec.name} (Demo)`,
      opened: true,
      collections: [{ usagePage: spec.usagePage, usage: spec.usage }],
      async open() {},
      async close() {},
      addEventListener() {},
      removeEventListener() {},
    };
    const filter = makeFilterEntry(I, spec, true);
    const pmInst = new I.pm(mockDev, filter);
    activeHeEndpoints.set(demoId, pmInst.endpointPath);
    I.gm.deviceHidList.push(pmInst);
    await store.setDeviceByDeviceHid(pmInst);
    return true;
  };
})();
