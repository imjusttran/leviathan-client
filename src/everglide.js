(() => {
  if (window.top !== window || window.__atkEverglideNative) return;
  window.__atkEverglideNative = true;

  // Route wallpaper catalog & asset requests through local proxy so Referer/CORS never block them
  if (typeof window.fetch === "function") {
    const origFetch = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = typeof input === "string" ? input : input?.url;
      if (typeof url === "string") {
        if (url.startsWith("https://wallpaper.atkgear.com/list-v3.json")) {
          const res = await origFetch("/api/wp-list", init);
          if (!res.ok) return res;
          try {
            const data = await res.json();
            if (Array.isArray(data?.wallpaper)) {
              const ATK_BRAND_RE = /\b(atk|vgn|vxe|mad|rs7|f1|x1|z1|a9|blazing|dragonfly|fierce|shard|gear)\b/i;
              const nonAtk = data.wallpaper.filter((w) => {
                const hay = [w.name, w.title, w.desc, w.description, w.tag, w.tags, w.imageUrl, w.previewUrl]
                  .flat()
                  .filter(Boolean)
                  .join(" ");
                return !ATK_BRAND_RE.test(hay);
              });
              if (nonAtk.length >= 3) {
                data.wallpaper = nonAtk;
              }
              let fastIdx = 0;
              for (const w of data.wallpaper) {
                const fastUrl = Array.isArray(w.legacyImageUrls) &&
                  w.legacyImageUrls.find((u) =>
                    typeof u === "string" &&
                    /^https:\/\/(?:cdn\.atk\.pro|bpcdn\.atkgear\.com|cdn\.vxe\.com)\//i.test(u)
                  );
                if (fastUrl) {
                  w.previewUrl = fastUrl;
                  w.thumbnailUrl = fastUrl;
                  w.imageUrl = fastUrl;
                  w.urlPath = fastUrl;
                  w.downloadUrl = fastUrl;
                  w.sortOrder = -1000 + fastIdx++;
                }
              }
            }
            return new Response(JSON.stringify(data), {
              status: res.status,
              statusText: res.statusText,
              headers: { "Content-Type": "application/json; charset=utf-8" },
            });
          } catch (_) {
            return origFetch("/api/wp-list", init);
          }
        }
        if (url.startsWith("https://wallpaper.atkgear.com/")) {
          const proxied = "/api/wp-asset/" + url.slice("https://wallpaper.atkgear.com/".length);
          return origFetch(proxied, init);
        }
      }
      return origFetch(input, init);
    };
  }

  const VID = 0x1ca6;
  const POLLING_RATES = [8000, 4000, 2000, 1000, 500, 250];
  const EV_MODELS = [
    { pid: 0x300b, name: "Everglide AE64",     layout: "ae64", row: 5, col: 15 },
    { pid: 0x300a, name: "Everglide AE64 Pro", layout: "ae64", row: 5, col: 15 },
    { pid: 0x300d, name: "Everglide AE64 Max", layout: "ae64", row: 5, col: 15 },
    { pid: 0x3009, name: "Everglide SU66",     layout: "su66", row: 5, col: 15 },
    { pid: 0x300c, name: "Everglide AE64",     layout: "ae64", row: 5, col: 15 },
  ];

  // Demo-only presets for Everglide series (real hardware connects via 0x1ca6/0xffb0 + productName + 03 05 layout discovery)
  const EV_DEMO_MODELS = [
    { pid: 0x30f1, id: "ae61",     label: "AE61",     name: "Everglide AE61",     layout: "ae61", row: 5, col: 15 },
    { pid: 0x30f2, id: "ae61-pro", label: "AE61 Pro", name: "Everglide AE61 Pro", layout: "ae61", row: 5, col: 15 },
    { pid: 0x300b, id: "ae64",     label: "AE64",     name: "Everglide AE64",     layout: "ae64", row: 5, col: 15 },
    { pid: 0x300a, id: "ae64-pro", label: "AE64 Pro", name: "Everglide AE64 Pro", layout: "ae64", row: 5, col: 15 },
    { pid: 0x300d, id: "ae64-max", label: "AE64 Max", name: "Everglide AE64 Max", layout: "ae64", row: 5, col: 15 },
    { pid: 0x30f8, id: "ae68",     label: "AE68",     name: "Everglide AE68",     layout: "ae68", row: 5, col: 15 },
    { pid: 0x30f9, id: "ae68-pro", label: "AE68 Pro", name: "Everglide AE68 Pro", layout: "ae68", row: 5, col: 15 },
    { pid: 0x3009, id: "su66",     label: "SU66",     name: "Everglide SU66",     layout: "su66", row: 5, col: 15 },
    { pid: 0x30fa, id: "su66-max", label: "SU66 Max", name: "Everglide SU66 Max", layout: "su66", row: 5, col: 15 },
  ];

  // Physical rows verified from:
  // - AE61 (61 keys, standard 60% ANSI)
  // - NovaSeele/ae64-driver (AE64: 64 keys)
  // - inferno0230/everglide-ae68-pro-driver (AE68 Pro: 68 keys, 15/15/14/14/10)
  // - EVERGLIDE_HTML.html (SU66: 66 keys, split spacebar 1.5+2.75+1.5)
  const AE61_SPEC = [
    [["Esc",1,0],["!1",1,1],["@2",1,2],["#3",1,3],["$4",1,4],["%5",1,5],["^6",1,6],["&7",1,7],["*8",1,8],["(9",1,9],[")0",1,10],["-_",1,11],["+=",1,12],["Back Space",2,13]],
    [["Tab",1.5,0],["Q",1,1],["W",1,2],["E",1,3],["R",1,4],["T",1,5],["Y",1,6],["U",1,7],["I",1,8],["O",1,9],["P",1,10],["{[",1,11],["}]",1,12],["|\\",1.5,13]],
    [["Caps Lock",1.75,0],["A",1,1],["S",1,2],["D",1,3],["F",1,4],["G",1,5],["H",1,6],["J",1,7],["K",1,8],["L",1,9],[":;",1,10],["\"'",1,11],["Enter",2.25,13]],
    [["Left Shift",2.25,0],["Z",1,2],["X",1,3],["C",1,4],["V",1,5],["B",1,6],["N",1,7],["M",1,8],["<,",1,9],[">.",1,10],["?/",1,11],["Right Shift",2.75,12]],
    [["Left\nCtrl",1.25,0],["Left\nWin",1.25,1],["Left\nAlt",1.25,2],["Space",6.25,6],["Right\nAlt",1.25,9],["Win Fn",1.25,10],["Menu",1.25,11],["Right\nCtrl",1.25,12]],
  ];

  const AE64_SPEC = [
    [["Esc",1,0],["!1",1,1],["@2",1,2],["#3",1,3],["$4",1,4],["%5",1,5],["^6",1,6],["&7",1,7],["*8",1,8],["(9",1,9],[")0",1,10],["-_",1,11],["+=",1,12],["Back Space",2,13]],
    [["Tab",1.5,0],["Q",1,1],["W",1,2],["E",1,3],["R",1,4],["T",1,5],["Y",1,6],["U",1,7],["I",1,8],["O",1,9],["P",1,10],["{[",1,11],["}]",1,12],["|\\",1.5,13]],
    [["Caps Lock",1.75,0],["A",1,1],["S",1,2],["D",1,3],["F",1,4],["G",1,5],["H",1,6],["J",1,7],["K",1,8],["L",1,9],[":;",1,10],["\"'",1,11],["Enter",2.25,13]],
    [["Left Shift",2,0],["Z",1,2],["X",1,3],["C",1,4],["V",1,5],["B",1,6],["N",1,7],["M",1,8],["<,",1,9],[">.",1,10],["?/",1,11],["Right Shift",1,12],["↑",1,13],["Delete",1,14]],
    [["Left\nCtrl",1.25,0],["Left\nWin",1.25,1],["Left\nAlt",1.25,2],["Space",6.25,6],["Right\nAlt",1,9],["Win Fn",1,10],["←",1,12],["↓",1,13],["→",1,14]],
  ];

  const AE68_SPEC = [
    [["Esc",1,0],["!1",1,1],["@2",1,2],["#3",1,3],["$4",1,4],["%5",1,5],["^6",1,6],["&7",1,7],["*8",1,8],["(9",1,9],[")0",1,10],["-_",1,11],["+=",1,12],["Back Space",2,13],["~`",1,14]],
    [["Tab",1.5,0],["Q",1,1],["W",1,2],["E",1,3],["R",1,4],["T",1,5],["Y",1,6],["U",1,7],["I",1,8],["O",1,9],["P",1,10],["{[",1,11],["}]",1,12],["|\\",1.5,13],["Delete",1,14]],
    [["Caps Lock",1.75,0],["A",1,1],["S",1,2],["D",1,3],["F",1,4],["G",1,5],["H",1,6],["J",1,7],["K",1,8],["L",1,9],[":;",1,10],["\"'",1,11],["Enter",2.25,13],["PgUp",1,14]],
    [["Left Shift",2.25,0],["Z",1,2],["X",1,3],["C",1,4],["V",1,5],["B",1,6],["N",1,7],["M",1,8],["<,",1,9],[">.",1,10],["?/",1,11],["Right Shift",1.75,12],["↑",1,13],["PgDn",1,14]],
    [["Left\nCtrl",1.25,0],["Left\nWin",1.25,1],["Left\nAlt",1.25,2],["Space",6.25,6],["Right\nAlt",1,9],["Win Fn",1,10],["Right\nCtrl",1,11],["←",1,12],["↓",1,13],["→",1,14]],
  ];

  const SU66_SPEC = [
    ...AE64_SPEC.slice(0, 4),
    [["Left\nCtrl",1.25,0],["Left\nWin",1,1],["Left\nAlt",1.5,2],["Space",1.5,4,0.5],["Space",2.75,6],["Space",1.5,8],["Right\nAlt",1,9],["Win Fn",1,10],["←",1,12],["↓",1,13],["→",1,14]],
  ];

  function inferLayoutKind(name, pid) {
    const hay = String(name || "").toLowerCase();
    if (hay.includes("ae61")) return "ae61";
    if (hay.includes("ae68")) return "ae68";
    if (hay.includes("su66")) return "su66";
    if (hay.includes("ae64")) return "ae64";
    const found = EV_DEMO_MODELS.find((m) => m.pid === pid) || EV_MODELS.find((m) => m.pid === pid);
    return found ? found.layout : "ae64";
  }

  function buildEverglideKeyActions(rs6Summary, layoutKind) {
    const spec =
      layoutKind === "ae61" ? AE61_SPEC
      : layoutKind === "ae68" ? AE68_SPEC
      : layoutKind === "su66" ? SU66_SPEC
      : AE64_SPEC;
    const baseLayers = rs6Summary?.keyActions || [];
    const lookupByLabel = new Map();
    const layer0 = baseLayers[0] || [];
    for (let r = 0; r < layer0.length; r++) {
      for (let c = 0; c < (layer0[r]?.length || 0); c++) {
        const cell = layer0[r][c];
        if (cell?.label && !lookupByLabel.has(cell.label)) lookupByLabel.set(cell.label, cell);
      }
    }
    const EV_FALLBACK_KEYS = {
      "~`": [0, 53],
      "PgUp": [0, 75],
      "PgDn": [0, 78],
      "Menu": [0, 101],
    };
    const fallbackCell = (label, rowIdx, colIdx) => {
      const hit = lookupByLabel.get(label);
      if (hit) return { ...hit, label, defaultLabel: label };
      const code = EV_FALLBACK_KEYS[label] || [0, 0];
      return {
        label, defaultLabel: label, keyType: 0, functionIndex: 0, icon: "", defaultIcon: "",
        changeKey: [...code], defaultKey: [...code], switchType: 7, color: [0, 0, 0],
        keyTravel: { point: 1.5 }, keyRt: { on: 1, pressRt: 0.5, releaseRt: 0.5 },
      };
    };
    return [0, 1, 2, 3].map((layerIdx) =>
      spec.map((rowSpec, r) =>
        rowSpec.map(([label, w, evCol, ml], c) => {
          const base = fallbackCell(label, r, c);
          const cell = {
            ...base,
            layer: layerIdx,
            position: [r, evCol],
            actualPosition: [r, c],
            w,
          };
          if (ml) cell.ml = ml;
          else delete cell.ml;
          return cell;
        })
      )
    );
  }

  function toEvPos(atkRow, atkCol) {
    return [atkRow + 1, atkCol];
  }

  const le16 = (b, i) => b[i] | (b[i + 1] << 8);
  const putLe16 = (b, i, v) => { b[i] = v & 255; b[i + 1] = (v >> 8) & 255; };

  function buildEverglideControllerClass(I) {
    if (window.__AtkEverglideController) return window.__AtkEverglideController;
    const { cse, Xo } = I;

    class EverglideController extends cse {
      static __isHidFactory = true;

      constructor(device, endpointOrCustom) {
        super(device, typeof endpointOrCustom === "object" ? endpointOrCustom : undefined);
        this.__isEverglide = true;
        this._hidDevice = device;
        this._isReal = !!(device && !device.__isDemoMock && typeof device.sendReport === "function");
        this._hidQueue = Promise.resolve();
        this._hwPerfCache = new Map();
        this._validPos = new Set();
        this._supportsIntervalRt = false;
        this._evExtras = { shakeOpt: 0, sysMode: 0, rtMode: 1, stripMode: 1, reportRate: 8000 };
        this._calibrating = false;
        this._calRows = this._makeEmptyCalRows();
      }

      _makeEmptyCalRows() {
        return Array.from({ length: 5 }, () =>
          Array.from({ length: 15 }, () => ({
            adc: 0, currentValue: 0, isSuccess: false, isAutomaticCalibration: false
          }))
        );
      }

      isConnected() {
        return !!(this._hidDevice && (this._hidDevice.opened || this._hidDevice.__isDemoMock)) || !!this._custom?.isDemo;
      }

      async destroy() {
        try {
          if (this._isReal && this._hidDevice.opened) await this._hidDevice.close();
        } catch (_) {}
      }

      _exchange(q, write = false) {
        if (!this._isReal) return Promise.resolve(new Uint8Array(64));
        const run = async () => {
          if (!this._hidDevice.opened) await this._hidDevice.open();
          const pkt = new Uint8Array(64);
          pkt.set(q);
          let cleanup = () => {};
          try {
            const reply = new Promise((resolve, reject) => {
              const onReport = (e) => {
                const b = new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength);
                if (e.reportId !== 0 || b.length !== 64 || b[0] !== q[0]) return;
                if (b[1] === 255) { cleanup(); reject(new Error("Unsupported Everglide command")); return; }
                if (b[1] !== q[1] || (!write && !q.slice(2).every((v, i) => b[i + 2] === v))) return;
                cleanup();
                resolve(Uint8Array.from(b));
              };
              const timer = setTimeout(() => { cleanup(); reject(new Error("Everglide HID timeout")); }, 1600);
              cleanup = () => { clearTimeout(timer); this._hidDevice.removeEventListener("inputreport", onReport); };
              this._hidDevice.addEventListener("inputreport", onReport);
            });
            const [, rx] = await Promise.all([this._hidDevice.sendReport(0, pkt), reply]);
            return rx;
          } finally { cleanup(); }
        };
        const p = this._hidQueue.then(run, run);
        this._hidQueue = p.catch(() => {});
        return p;
      }

      async connect() {
        if (this._isReal && !this._hidDevice.opened) {
          await this._hidDevice.open();
        }
        // Seed ATK HUB's real 65% RS6 keyActions visual layout into sessionStorage
        const key = `__demo_kb_summary_${this.device.productId}`;
        let summary = null;
        try {
          const r = await fetch("./demo/rs6.json");
          if (r.ok) summary = await r.json();
        } catch (_) {}

        if (summary && summary.deviceConfig) {
          const pid = this.device?.productId ?? 0x300a;
          const model = EV_DEMO_MODELS.find((m) => m.pid === pid) || EV_MODELS.find((m) => m.pid === pid) || EV_MODELS[0];
          const devName = this._custom?.name || this.device?.productName || model.name;
          const layoutKind = inferLayoutKind(devName, pid);
          summary.keyActions = buildEverglideKeyActions(summary, layoutKind);
          this._validPos.clear();
          for (const row of summary.keyActions[0] || []) {
            for (const cell of row) {
              if (cell?.position) this._validPos.add(`${cell.position[0]},${cell.position[1]}`);
            }
          }
          summary.deviceConfig.device_name = devName;
          summary.deviceConfig.version = this._isReal ? "1.3.50" : "Demo 1.3.50";
          summary.deviceConfig.connectType = Xo.wired1K;
          summary.deviceConfig.travelInfo = {
            travelMin: 0.1, travelMax: 3.8, travelStep: 0.05,
            rtMin: 0.02, rtMax: 2.0, rtStep: 0.02
          };
          summary.deviceConfig.keyboardConfig = {
            ...summary.deviceConfig.keyboardConfig,
            reportRate: 8000,
            sleepTime: 10
          };

          if (this._isReal) {
            await this._syncFromHardware(summary);
          }
          try { sessionStorage.setItem(key, JSON.stringify(summary)); } catch (_) {}
          syncEverglideCards();
        }
      }

      async _syncFromHardware(summary) {
        try {
          const pv = await this._exchange([1, 1]);
          this._supportsIntervalRt = pv[2] > 1 || (pv[2] === 1 && pv[3] >= 3);
          this._evExtras.rtMode = this._supportsIntervalRt ? 2 : 1;
          if (pv[2] > 0 || pv[3] > 0 || pv[4] > 0) {
            summary.deviceConfig.version = `${pv[2]}.${pv[3]}.${pv[4] ?? 0}`;
          }
        } catch (_) {}
        try { const sh = await this._exchange([2, 16, 1]); this._evExtras.shakeOpt = sh[3] === 1 ? 1 : 0; } catch (_) {}
        try {
          const sm = await this._exchange([2, 4, 1]);
          this._evExtras.sysMode = sm[3] === 1 ? 1 : 0;
          summary.deviceConfig.keyboardConfig.macSwitch = this._evExtras.sysMode;
        } catch (_) {}
        try { const st = await this._exchange([5, 1, 1, 0]); this._evExtras.stripMode = st[4] ? st[5] : 0; } catch (_) {}
        try { const pr = await this._exchange([2, 3, 1]); summary.deviceConfig.profile = pr[3] || 0; } catch (_) {}
        try {
          const pl = await this._exchange([2, 5, 1]);
          if (pl[3] < POLLING_RATES.length) {
            summary.deviceConfig.keyboardConfig.reportRate = POLLING_RATES[pl[3]];
            this._evExtras.reportRate = POLLING_RATES[pl[3]];
          }
        } catch (_) {}
        try {
          const sl = await this._exchange([2, 13, 1]);
          summary.deviceConfig.keyboardConfig.sleepTime = le16(sl, 3);
        } catch (_) {}
        try {
          const lg = await this._exchange([5, 1, 0, 0]);
          summary.deviceConfig.lightConfig = {
            ...summary.deviceConfig.lightConfig,
            enabled: lg[4] !== 0,
            mode: lg[5],
            brightness: lg[6],
            speed: lg[7],
          };
        } catch (_) {}

        const layer0 = summary.keyActions?.[0];
        if (!Array.isArray(layer0)) return;
        const kt = summary.deviceConfig.keysTravel;
        const kr = summary.deviceConfig.keysRt;
        let dzTop = 0.15, dzBot = 0.15;
        let gotDeadZone = false;
        let observedRtMode = 0;
        for (let r = 0; r < layer0.length; r++) {
          for (let c = 0; c < layer0[r].length; c++) {
            const cell = layer0[r][c];
            if (!cell?.position) continue;
            const [pr, pc] = cell.position;
            const [er, ec] = toEvPos(pr, pc);
            try {
              const b = await this._exchange([4, 1, er, ec]);
              this._hwPerfCache.set(`${er},${ec}`, Uint8Array.from(b.slice(0, 27)));
              if (b[4] <= 2) {
                const act = Number((le16(b, b[4] ? 9 : 5) / 1000).toFixed(2));
                const rtp = Number((le16(b, 11) / 1000).toFixed(2));
                const rtr = Number((le16(b, 13) / 1000).toFixed(2));
                dzTop = le16(b, 15) / 1000;
                dzBot = le16(b, 17) / 1000;
                gotDeadZone = true;
                const on = b[4] ? 1 : 0;
                if (b[4] === 2 && this._supportsIntervalRt) observedRtMode = 2;
                else if (b[4] === 1 && observedRtMode === 0) observedRtMode = 1;
                cell.keyTravel = { point: act };
                cell.keyRt = { on, pressRt: rtp, releaseRt: rtr };
                if (kt?.[pr]?.[pc]) kt[pr][pc] = { point: act };
                if (kr?.[pr]?.[pc]) kr[pr][pc] = { on, pressRt: rtp, releaseRt: rtr };
              }
            } catch (_) {}
          }
        }
        if (observedRtMode) this._evExtras.rtMode = observedRtMode;
        if (gotDeadZone) {
          summary.deviceConfig.deadZoneConfig = { top: Number(dzTop.toFixed(2)), bottom: Number(dzBot.toFixed(2)) };
        }
      }

      // Wired keyboard: omit wireless battery so ATK HUB treats it as wired USB
      async getPowerInfo() {
        return { result: true, data: {} };
      }

      _resolveListPos(item, idx) {
        const r = item?.position?.[0] ?? item?.row ?? Math.floor(idx / 15);
        const c = item?.position?.[1] ?? item?.col ?? (idx % 15);
        if (this._validPos.size > 0 && !this._validPos.has(`${r},${c}`)) return null;
        return [r, c];
      }

      async setAllKeysTravel(list) {
        await super.setAllKeysTravel(list);
        if (!this._isReal || !Array.isArray(list)) return { result: true };
        let changed = 0;
        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          const pos = this._resolveListPos(item, i);
          const pt = item?.point ?? item?.keyTravel?.point;
          if (!pos || pt === undefined) continue;
          if (await this._writePerfCell(pos[0], pos[1], { actMm: pt })) changed++;
        }
        if (changed > 0) await this._exchange([2, 2, 1], true).catch(() => {});
        return { result: true };
      }

      async setAllKeysRt(list) {
        await super.setAllKeysRt(list);
        if (!this._isReal || !Array.isArray(list)) return { result: true };
        const rtMode = this._evExtras.rtMode === 2 && this._supportsIntervalRt ? 2 : 1;
        let changed = 0;
        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          if (!item) continue;
          const pos = this._resolveListPos(item, i);
          if (!pos) continue;
          if (await this._writePerfCell(pos[0], pos[1], {
            mode: item.on === undefined ? undefined : (item.on ? rtMode : 0),
            rtPressMm: item.pressRt,
            rtRelMm: item.releaseRt
          })) changed++;
        }
        if (changed > 0) await this._exchange([2, 2, 1], true).catch(() => {});
        return { result: true };
      }

      async setDeadZone(dz) {
        await super.setDeadZone(dz);
        if (!this._isReal || !dz) return { result: true };
        let changed = 0;
        for (const key of this._validPos) {
          const [r, c] = key.split(",").map(Number);
          if (await this._writePerfCell(r, c, { topDeadMm: dz.top, botDeadMm: dz.bottom })) changed++;
        }
        if (changed > 0) await this._exchange([2, 2, 1], true).catch(() => {});
        return { result: true };
      }

      async _writePerfCell(atkRow, atkCol, patch) {
        const [er, ec] = toEvPos(atkRow, atkCol);
        const cacheKey = `${er},${ec}`;
        try {
          let cur = this._hwPerfCache.get(cacheKey);
          if (!cur) {
            cur = Uint8Array.from((await this._exchange([4, 1, er, ec])).slice(0, 27));
            this._hwPerfCache.set(cacheKey, cur);
          }
          const q = Array.from(cur);
          q[1] = 2;
          if (patch.mode !== undefined) q[4] = patch.mode;
          const isValidMm = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0;
          if (isValidMm(patch.actMm)) {
            const um = Math.round(patch.actMm * 1000);
            putLe16(q, 5, um); putLe16(q, 9, um);
          }
          if (isValidMm(patch.rtPressMm)) putLe16(q, 11, Math.round(patch.rtPressMm * 1000));
          if (isValidMm(patch.rtRelMm)) putLe16(q, 13, Math.round(patch.rtRelMm * 1000));
          if (isValidMm(patch.topDeadMm)) putLe16(q, 15, Math.round(patch.topDeadMm * 1000));
          if (isValidMm(patch.botDeadMm)) putLe16(q, 17, Math.round(patch.botDeadMm * 1000));
          if (cur.every((v, idx) => idx === 1 || v === q[idx])) return false;
          await this._exchange(q, true);
          q[1] = 1;
          this._hwPerfCache.set(cacheKey, Uint8Array.from(q));
          return true;
        } catch (_) { return false; }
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
        if (r !== undefined && c !== undefined && code !== undefined) {
          const [er, ec] = toEvPos(r, c);
          await this._exchange([3, 4, layer, er, ec, code & 255, code >> 8], true).catch(() => {});
          await this._exchange([2, 2, 2], true).catch(() => {});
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
        if (!this._isReal) return { result: true };
        const sw = cfg.enabled === false ? 0 : 1;
        const mode = Math.max(0, Math.min(19, Number(cfg.mode ?? 1)));
        const bri = Math.max(0, Math.min(100, Number(cfg.brightness ?? 80)));
        const spd = Math.max(0, Math.min(100, Number(cfg.speed ?? 50)));
        await this._exchange([5, 2, 0, 0, sw, mode, bri, spd, 0, 0], true).catch(() => {});
        await this._exchange([2, 2, 4], true).catch(() => {});
        return { result: true };
      }

      async setReportRate(cfg) {
        await this.setKeyboardFunction(cfg);
        if (!cfg) return { result: true };
        const hz = Number(cfg.reportRate);
        if (hz) this._evExtras.reportRate = hz;
        if (!this._isReal) return { result: true };
        const idx = POLLING_RATES.indexOf(hz);
        if (idx >= 0) await this._exchange([2, 5, 2, idx], true).catch(() => {});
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
        if (!this._isReal) return { result: true };
        if (typeof patch.sleepTime === "number" && Number.isFinite(patch.sleepTime)) {
          const mins = Math.max(0, Math.round(patch.sleepTime));
          await this._exchange([2, 13, 0, mins & 255, mins >> 8], true).catch(() => {});
        }
        return { result: true };
      }

      async startCalibration() {
        this._calibrating = true;
        this._calRows = this._makeEmptyCalRows();
        if (this._isReal) await this._exchange([2, 6, 0], true).catch(() => {});
        return { result: true };
      }

      async finishCalibration() {
        this._calibrating = false;
        if (this._isReal) await this._exchange([2, 6, 1], true).catch(() => {});
        return { result: true };
      }

      async resetCalibration() {
        return { result: true };
      }

      async getAutoCalibration() {
        return { result: true, data: false };
      }

      async setAutoCalibration() {
        return { result: true };
      }

      async getInitCalibrationStatus() {
        return { result: true, data: this._calRows.map((row) => row.map((c) => (c.isSuccess ? 1 : 0))) };
      }

      async getCalibrationStatus() {
        if (this._isReal && this._calibrating) {
          for (let r = 0; r < 5; r++) {
            try {
              const b = await this._exchange([4, 3, 1, r + 1]);
              for (let c = 0; c < 15; c++) {
                const mm = le16(b, 4 + c * 2) / 1000;
                this._calRows[r][c] = {
                  adc: Math.round(mm * 1000),
                  currentValue: Number(mm.toFixed(2)),
                  isSuccess: mm >= 2.8 || this._calRows[r][c].isSuccess,
                  isAutomaticCalibration: false
                };
              }
            } catch (_) {}
          }
        }
        return { result: true, data: this._calRows };
      }

      async setShakeOptimization(on) {
        const v = on ? 1 : 0;
        this._evExtras.shakeOpt = v;
        if (this._isReal) {
          await this._exchange([2, 16, 0, v], true).catch(() => {});
          await this._exchange([2, 2, 1], true).catch(() => {});
        }
        return { result: true };
      }

      async setSystemMode(mode) {
        const v = mode ? 1 : 0;
        this._evExtras.sysMode = v;
        const sum = this.getSummary();
        if (sum) {
          sum.deviceConfig = sum.deviceConfig || {};
          sum.deviceConfig.keyboardConfig = { ...(sum.deviceConfig.keyboardConfig || {}), macSwitch: v };
          this.saveSummary(sum);
        }
        if (this._isReal) {
          await this._exchange([2, 4, 2, v], true).catch(() => {});
        }
        return { result: true };
      }

      async setEvRtMode(mode) {
        this._evExtras.rtMode = mode === 2 && (!this._isReal || this._supportsIntervalRt) ? 2 : 1;
        if (this._isReal) {
          const sum = this.getSummary();
          const kt = sum?.deviceConfig?.keysRt;
          if (Array.isArray(kt)) await this.setAllKeysRt(kt.flat());
        }
        return { result: true };
      }

      async setStripLight(mode) {
        const m = Number(mode) || 0;
        this._evExtras.stripMode = m;
        if (this._isReal) {
          await this._exchange([5, 2, 1, 0, m ? 1 : 0, m, 80, 50, 0, 0], true).catch(() => {});
          await this._exchange([2, 2, 4], true).catch(() => {});
        }
        return { result: true };
      }
    }

    window.__AtkEverglideController = EverglideController;
    return EverglideController;
  }

  function makeEverglideFilter(I, model, isDemo) {
    const EverglideController = buildEverglideControllerClass(I);
    const { qo, No, Xo, MW } = I;
    const title = isDemo ? `${model.name} (Demo)` : model.name;
    const baseCustom = {
      name: title,
      title,
      productName: title,
      firmwareMark: "rs6",
      row: model.row,
      col: model.col,
      layer: 4,
      connectType: Xo.wired1K,
      profilesCount: 4,
      skin: [MW(qo.KEYBOARD)],
      travelInfo: { travelMin: 0.1, travelMax: 3.8, travelStep: 0.05, rtMin: 0.02, rtMax: 2.0, rtStep: 0.02 },
      deviceFeatures: {},
      isDemo: !!isDemo
    };
    return {
      controller: EverglideController,
      meta: { deviceType: qo.KEYBOARD, solutionProvider: No.COMPX },
      filters: [{
        vendorId: VID,
        productId: model.pid,
        usagePage: 0xffb0,
        usage: 1,
        custom: { ...baseCustom }
      }]
    };
  }

  window.__atkRegisterEverglide = () => {
    const I = window.__atkInternals;
    if (!I || window.__atkEvRegistered) return;
    window.__atkEvRegistered = true;

    const EverglideController = buildEverglideControllerClass(I);
    const { qo, No, Xo, MW } = I;
    const evFilters = [
      ...EV_MODELS.map((m) => makeEverglideFilter(I, m, false).filters[0]),
      {
        vendorId: VID,
        usagePage: 0xffb0,
        usage: 1,
        custom: {
          name: "Everglide Magnetic Keyboard",
          title: "Everglide Magnetic Keyboard",
          productName: "Everglide Magnetic Keyboard",
          firmwareMark: "rs6",
          row: 5,
          col: 15,
          layer: 4,
          connectType: Xo.wired1K,
          profilesCount: 4,
          skin: [MW(qo.KEYBOARD)],
          travelInfo: { travelMin: 0.1, travelMax: 3.8, travelStep: 0.05, rtMin: 0.02, rtMax: 2.0, rtStep: 0.02 },
          deviceFeatures: {},
          isDemo: false,
        },
      },
    ];
    const evGroup = { controller: EverglideController, meta: { deviceType: qo.KEYBOARD, solutionProvider: No.COMPX }, filters: evFilters };
    I.pge.push(evGroup);

    // Wildcard fallback in gm.getFilter so ANY Everglide VID 0x1CA6 board (AE61/AE64/AE68/SU66) works even with new PIDs
    const origGetFilter = I.gm.getFilter.bind(I.gm);
    I.gm.getFilter = (dev) => {
      const hit = origGetFilter(dev);
      if (hit) return hit;
      if (dev && dev.vendorId === VID) {
        const hasFfb0 = Array.isArray(dev.collections) && dev.collections.some((c) => c.usagePage === 0xffb0);
        if (hasFfb0) return evGroup;
      }
      return undefined;
    };
  };

  // Compact multi-device Demo drawer: Everglide AE61, AE64, AE68, SU66 series
  window.addEventListener("load", () => {
    if (document.getElementById("atk-demo-dock")) return;
    const dock = document.createElement("div");
    dock.id = "atk-demo-dock";
    dock.style.cssText = "position:fixed;right:16px;bottom:14px;z-index:2147483610;display:flex;flex-direction:column;align-items:flex-end;gap:6px;font-family:inherit;";

    const menu = document.createElement("div");
    menu.id = "atk-demo-menu";
    menu.style.cssText = "display:none;flex-wrap:wrap;gap:6px;padding:8px;border-radius:10px;border:1px solid rgba(255,255,255,0.14);background:rgba(24,24,28,0.95);backdrop-filter:blur(8px);box-shadow:0 8px 24px rgba(0,0,0,0.45);max-width:340px;";

    const toggleBtn = document.createElement("button");
    toggleBtn.id = "atk-ev-demo-btn";
    toggleBtn.type = "button";
    toggleBtn.textContent = "Demo Studio";
    toggleBtn.style.cssText = "padding:6px 13px;border-radius:9px;border:1px solid rgba(255,255,255,0.14);background:#1e1e1e;color:#e5e5e5;font-size:12px;font-weight:600;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,0.4);font-family:inherit;";
    toggleBtn.addEventListener("click", () => {
      menu.style.display = menu.style.display === "none" ? "flex" : "none";
    });

    const activeEndpoints = new Map();
    const demoTargets = EV_DEMO_MODELS.map((m) => ({ id: m.id, label: m.label, model: m }));

    for (const item of demoTargets) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.demoId = item.id;
      b.textContent = item.label;
      b.style.cssText = "padding:5px 10px;border-radius:7px;border:1px solid rgba(255,255,255,0.14);background:#2a2a30;color:#e5e5e5;font-size:11.5px;font-weight:600;cursor:pointer;";
      b.addEventListener("click", async () => {
        const I = window.__atkInternals;
        if (!I) return;
        const store = I.ERa();
        const existing = activeEndpoints.get(item.id);
        if (existing) {
          try { store.removeDevice(existing); } catch (_) {}
          const idx = I.gm.deviceHidList.findIndex((d) => d.endpointPath === existing);
          if (idx !== -1) I.gm.deviceHidList.splice(idx, 1);
          activeEndpoints.delete(item.id);
          b.style.borderColor = "var(--lv-hairline, rgba(255,255,255,0.2))";
          b.style.background = "transparent";
          b.style.color = "var(--lv-ink, #fafafa)";
          return;
        }
        const mockDev = {
          __isDemoMock: true,
          vendorId: VID,
          productId: item.model.pid,
          productName: `${item.model.name} (Demo)`,
          opened: true,
          collections: [{ usagePage: 0xffb0, usage: 1 }],
          async open() {},
          async close() {},
          addEventListener() {},
          removeEventListener() {},
        };
        const filter = makeEverglideFilter(I, item.model, true);
        const pmInst = new I.pm(mockDev, filter);
        activeEndpoints.set(item.id, pmInst.endpointPath);
        I.gm.deviceHidList.push(pmInst);
        b.style.borderColor = "var(--lv-ink, #fafafa)";
        b.style.background = "var(--lv-inv-bg, #fafafa)";
        b.style.color = "var(--lv-inv-fg, #09090b)";
        try {
          await store.setDeviceByDeviceHid(pmInst);
        } catch (err) {
          console.error("[Everglide Demo]", err);
        }
      });
      menu.appendChild(b);
    }

    dock.appendChild(menu);
    dock.appendChild(toggleBtn);
    document.body.appendChild(dock);

    const obs = new MutationObserver(() => syncEverglideCards());
    obs.observe(document.getElementById("app") || document.body, { childList: true, subtree: true });
    syncEverglideCards();
  });

  function createEvOptionCard({ id, title, desc, options, activeVal, onSelect }) {
    const card = document.createElement("div");
    card.id = id;
    card.className = "atk-card ev-extra-card";
    card.style.cssText = "background:var(--lv-surface,#141417);border:1px solid var(--lv-border,rgba(255,255,255,0.11));border-radius:6px;padding:14px 16px;color:var(--lv-ink,#f4f4f5);display:flex;flex-direction:column;gap:10px;width:100%;box-sizing:border-box;margin-top:12px;";

    const hdr = document.createElement("div");
    hdr.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:14px;font-weight:600;";
    hdr.textContent = title;
    card.appendChild(hdr);

    const row = document.createElement("div");
    row.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;width:100%;";
    const btns = [];
    const paint = (cur) => {
      btns.forEach(({ el, val }) => {
        const active = val === cur;
        el.setAttribute("aria-pressed", active ? "true" : "false");
        el.style.background = active ? "var(--lv-accent, #e8a33a)" : "transparent";
        el.style.color = active ? "var(--lv-accent-fg, #111214)" : "var(--lv-ink, #f0eee9)";
        el.style.borderColor = active ? "var(--lv-accent, #e8a33a)" : "var(--lv-border-strong, rgba(240,238,233,0.2))";
      });
    };
    for (const opt of options) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = opt.label;
      btn.style.cssText = "flex:1 1 auto;min-width:64px;padding:8px 12px;border-radius:2px;border:1px solid var(--lv-hairline,rgba(255,255,255,0.16));font-size:12px;font-weight:700;letter-spacing:0.04em;cursor:pointer;transition:background-color .15s ease,color .15s ease,border-color .15s ease;font-family:inherit;";
      btn.addEventListener("click", async () => {
        paint(opt.value);
        await onSelect(opt.value);
        syncEverglideCards();
      });
      btns.push({ el: btn, val: opt.value });
      row.appendChild(btn);
    }
    paint(activeVal);
    card._paint = paint;
    card.appendChild(row);
    if (desc) {
      const d = document.createElement("div");
      d.style.cssText = "font-size:12px;line-height:1.45;color:var(--lv-muted,#92969f);";
      d.textContent = desc;
      card.appendChild(d);
    }
    return card;
  }

  function syncEverglideCards() {
    const ctrl = window.__atkInternals?.gm?.getCurrentApi?.();
    if (!ctrl || !ctrl.__isEverglide) {
      document.querySelectorAll(".ev-extra-card").forEach((el) => el.remove());
      return;
    }
    const ex = ctrl._evExtras || { shakeOpt: 0, sysMode: 0, rtMode: 1, stripMode: 1 };

    // 1. Trigger Settings: Continuous vs Interval RT
    const rtEl = document.getElementById("trigger-setting-rapid-trigger");
    const rtCard = document.getElementById("ev-trig-rt-mode");
    if (rtCard?._paint) rtCard._paint(ex.rtMode === 2 ? 2 : 1);
    else if (rtEl && !rtCard) {
      const wrap = rtEl.parentElement || rtEl;
      wrap.appendChild(createEvOptionCard({
        id: "ev-trig-rt-mode",
        title: "Everglide RT Mode",
        desc: "Continuous RT resets on full release; Interval RT (fw >= 1.3.0) keeps independent release.",
        options: [{ label: "Continuous RT", value: 1 }, { label: "Interval RT", value: 2 }],
        activeVal: ex.rtMode === 2 ? 2 : 1,
        onSelect: (v) => ctrl.setEvRtMode(v),
      }));
    }

    // 2. Performance Settings: Polling Rate + Shake Optimization + System Mode
    const perfAnchor = document.getElementById("performance-setting-win-lock") || document.getElementById("performance-setting-mac-switch");
    const prCard = document.getElementById("ev-perf-polling-rate");
    const shCard = document.getElementById("ev-perf-shake-opt");
    const smCard = document.getElementById("ev-perf-sys-mode");
    if (prCard?._paint) prCard._paint(ex.reportRate || 8000);
    if (shCard?._paint) shCard._paint(ex.shakeOpt ? 1 : 0);
    if (smCard?._paint) smCard._paint(ex.sysMode ? 1 : 0);
    if (perfAnchor && !prCard) {
      const col = perfAnchor.closest(".atk-card")?.parentElement || perfAnchor.parentElement?.parentElement;
      if (col) {
        col.appendChild(createEvOptionCard({
          id: "ev-perf-polling-rate",
          title: "Polling Rate (USB Report Rate)",
          desc: "Set Everglide USB polling rate (250 Hz – 8000 Hz).",
          options: POLLING_RATES.map((hz) => ({ label: hz >= 1000 ? `${hz / 1000}K` : `${hz}`, value: hz })),
          activeVal: ex.reportRate || 8000,
          onSelect: (v) => ctrl.setReportRate({ reportRate: v }),
        }));
        col.appendChild(createEvOptionCard({
          id: "ev-perf-shake-opt",
          title: "Shake Optimization (Anti-Shake)",
          desc: "Everglide Hall-sensor jitter & micro-shake suppression filter.",
          options: [{ label: "Off", value: 0 }, { label: "On", value: 1 }],
          activeVal: ex.shakeOpt ? 1 : 0,
          onSelect: (v) => ctrl.setShakeOptimization(v),
        }));
        col.appendChild(createEvOptionCard({
          id: "ev-perf-sys-mode",
          title: "System Mode",
          desc: "Switch native Everglide OS layout mode (Windows / macOS).",
          options: [{ label: "Windows", value: 0 }, { label: "macOS", value: 1 }],
          activeVal: ex.sysMode ? 1 : 0,
          onSelect: (v) => ctrl.setSystemMode(v),
        }));
      }
    }

    // 3. Light Setting: Side Light Strip (Area 1, 38 LEDs)
    const lightHost = document.getElementById("light-setting-card-left") || document.getElementById("light-setting-card-right");
    const stripCard = document.getElementById("ev-light-strip");
    if (stripCard?._paint) stripCard._paint(ex.stripMode ?? 1);
    else if (lightHost && !stripCard) {
      lightHost.appendChild(createEvOptionCard({
        id: "ev-light-strip",
        title: "Side Light Strip (Area 1)",
        desc: "Everglide independent 38-LED ambient light strip control.",
        options: [
          { label: "Off", value: 0 },
          { label: "Static", value: 1 },
          { label: "Breath", value: 2 },
          { label: "Wave", value: 3 },
        ],
        activeVal: ex.stripMode ?? 1,
        onSelect: (v) => ctrl.setStripLight(v),
      }));
    }
  }
})();
