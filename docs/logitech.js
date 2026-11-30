// Native Logitech HID++ 2.0 & Superstrike HITS Driver for Leviathan Client
// Integrates directly into the universal XV mouse driver architecture.
// Protocol references: OpenMouse-Project/mouse-protocol (src/logitech & src/drivers/logitech).
(function () {
  if (typeof window === "undefined") return;

  const LOGITECH_VID = 0x046d;
  const HIDPP_USAGE_PAGE = 0xff00;
  const HIDPP_BT_USAGE_PAGE = 0x0043;
  const HIDPP_BT_VENDOR_PAGE = 0xff43;
  const SW_ID = 0x05;
  const REPORT_SHORT = 0x10;
  const REPORT_LONG = 0x11;
  const REPORT_RATES_HZ = [125, 250, 500, 1000, 2000, 4000, 8000];

  const FEAT = {
    ROOT: 0x0000,
    FIRMWARE: 0x0003,
    DEVICE_NAME: 0x0005,
    BATTERY_STATUS: 0x1000,
    UNIFIED_BATTERY: 0x1004,
    ANALOG_BUTTONS: 0x1b0c,
    EXTENDED_DPI: 0x2202,
    ADJUSTABLE_DPI: 0x2201,
    EXTENDED_RATE: 0x8061,
    REPORT_RATE: 0x8060,
    ONBOARD_PROFILES: 0x8100,
  };

  const LOGITECH_MODELS = {
    0xc0a9: { name: "PRO X 3 SUPERSTRIKE", maxRate: 8000, wiredMaxRate: 8000, maxDpi: 48000, hasHits: true, hasDpiButton: false },
    0xc0a8: { name: "PRO X 2 SUPERSTRIKE", maxRate: 8000, wiredMaxRate: 1000, maxDpi: 44000, hasHits: true, hasDpiButton: false },
    0xc09b: { name: "PRO X SUPERLIGHT 2", maxRate: 8000, wiredMaxRate: 1000, maxDpi: 44000, hasHits: false, hasDpiButton: false },
    0xc0a0: { name: "PRO X SUPERLIGHT 2 DEX", maxRate: 8000, wiredMaxRate: 1000, maxDpi: 44000, hasHits: false, hasDpiButton: false },
    0xc09a: { name: "G PRO 2 LIGHTSPEED", maxRate: 8000, wiredMaxRate: 1000, maxDpi: 44000, hasHits: false, hasDpiButton: true },
    0xc094: { name: "PRO X SUPERLIGHT", maxRate: 1000, wiredMaxRate: 1000, maxDpi: 25600, hasHits: false, hasDpiButton: false },
    0xc095: { name: "G502 X", maxRate: 1000, wiredMaxRate: 1000, maxDpi: 25600, hasHits: false, hasDpiButton: true },
    0xc098: { name: "G502 X LIGHTSPEED", maxRate: 1000, wiredMaxRate: 1000, maxDpi: 25600, hasHits: false, hasDpiButton: true },
    0xc099: { name: "G502 X PLUS", maxRate: 1000, wiredMaxRate: 1000, maxDpi: 25600, hasHits: false, hasDpiButton: true },
    0xc08b: { name: "G502 HERO", maxRate: 1000, wiredMaxRate: 1000, maxDpi: 25600, hasHits: false, hasDpiButton: true },
    0xc08d: { name: "G502 LIGHTSPEED", maxRate: 1000, wiredMaxRate: 1000, maxDpi: 25600, hasHits: false, hasDpiButton: true },
    0xc088: { name: "G PRO WIRELESS", maxRate: 1000, wiredMaxRate: 1000, maxDpi: 25600, hasHits: false, hasDpiButton: true },
    0xc092: { name: "G203 / G102 LIGHTSYNC", maxRate: 1000, wiredMaxRate: 1000, maxDpi: 8000, hasHits: false, hasDpiButton: true },
    0xc090: { name: "G703 LIGHTSPEED", maxRate: 1000, wiredMaxRate: 1000, maxDpi: 25600, hasHits: false, hasDpiButton: true },
    0xc093: { name: "G903 LIGHTSPEED", maxRate: 1000, wiredMaxRate: 1000, maxDpi: 25600, hasHits: false, hasDpiButton: true },
  };

  const RECEIVER_PIDS = new Set([0xc52b, 0xc539, 0xc53f, 0xc545, 0xc547, 0xc548]);
  const DIRECT_PIDS = new Set(Object.keys(LOGITECH_MODELS).map(Number));

  function getModelMeta(pid) {
    return (
      LOGITECH_MODELS[pid] || {
        name: RECEIVER_PIDS.has(pid) ? "Logitech Lightspeed Mouse" : "Logitech G Mouse",
        maxRate: pid === 0xc548 ? 8000 : 1000,
        wiredMaxRate: 1000,
        maxDpi: pid === 0xc548 ? 44000 : 25600,
        hasHits: false,
      }
    );
  }

  function hasHidppCollection(device) {
    const cols = device?.collections || [];
    return cols.some(
      (c) =>
        c.usagePage === HIDPP_USAGE_PAGE ||
        c.usagePage === HIDPP_BT_VENDOR_PAGE ||
        c.usagePage === HIDPP_BT_USAGE_PAGE
    );
  }

  function profileCrc16(bytes) {
    let crc = 0xffff;
    for (let i = 0; i < bytes.length - 2; i++) {
      crc ^= (bytes[i] || 0) << 8;
      for (let b = 0; b < 8; b++) {
        crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
      }
    }
    return crc;
  }

  function rateToCode(hz) {
    if (hz >= 8000) return 6;
    if (hz >= 4000) return 5;
    if (hz >= 2000) return 4;
    if (hz >= 1000) return 3;
    if (hz >= 500) return 2;
    if (hz >= 250) return 1;
    return 0;
  }

  function codeToRate(code) {
    return REPORT_RATES_HZ[code] || 1000;
  }

  function rateToAtkByte(hz) {
    switch (hz) {
      case 8000: return 10;
      case 4000: return 9;
      case 2000: return 8;
      case 1000: return 1;
      case 500: return 2;
      case 250: return 4;
      default: return 1;
    }
  }

  function atkByteToRate(b) {
    switch (b) {
      case 10: return 8000;
      case 9: return 4000;
      case 8: return 2000;
      case 1: return 1000;
      case 2: return 500;
      case 4: return 250;
      case 0: return 125;
      default: return 1000;
    }
  }

  function buildFeatures(Ar, meta = {}) {
    return {
      [Ar.XyDpi]: true,
      [Ar.SensorAngle]: false,
      [Ar.AthleticsMax]: false,
      [Ar.DpiRgb]: false,
      [Ar.FarDistance]: false,
      [Ar.BottomButton]: !!meta.hasDpiButton,
      [Ar.MouseBhop]: false,
      [Ar.ScrollReverse]: false,
      [Ar.FastTrigger]: false,
      sensorCenterPoint: false,
      dynamicSensitivity: false,
    };
  }

  const DEFAULT_COLORS = [
    { r: 239, g: 68, b: 68 },
    { r: 34, g: 197, b: 94 },
    { r: 56, g: 189, b: 248 },
    { r: 234, g: 179, b: 8 },
    { r: 168, g: 85, b: 247 },
  ];

  function buildLogitechControllerClass(I) {
    const { XV, Xo } = I;

    return class LogitechController extends XV {
      constructor(deviceHid, opts = {}) {
        super(deviceHid);
        this.__isLogitech = true;
        this.deviceHid = deviceHid;
        this.device = deviceHid?.device || deviceHid;
        this.pid = opts.pid ?? this.device?.productId ?? deviceHid?.productId ?? 0xc0a9;
        this.isDemo = !!(opts.isDemo || this.device?.__isDemoMock || deviceHid?.custom?.isDemo);
        this.meta = getModelMeta(this.pid);
        this.deviceIndex = RECEIVER_PIDS.has(this.pid) ? 0x01 : 0xff;
        this._features = new Map();
        this._connected = true;
        this._listeners = [];
        this._pending = [];
        this._queue = Promise.resolve();

        const supports8k = this.meta.maxRate >= 8000;
        const isWiredOnly = this.pid === 0xc08b || this.pid === 0xc092;
        this._state = {
          name: opts.name || deviceHid?.custom?.deviceName || this.meta.name,
          connectType: isWiredOnly ? Xo.wired : (supports8k ? Xo.dongle8K : Xo.dongle1K),
          version: this.isDemo ? "Demo 1.0.0" : "HID++ 2.0",
          battery: { battery: 0, power: this.isDemo ? 96 : 0 },
          mouseConfig: {
            reportRate: supports8k ? 4000 : 1000,
            moveSync: 1,
            lineCorrection: 0,
            rippleCorrection: 0,
            keyDebounceTime: 2,
            sensorModel: 0,
            silentHeight: 2,
            sleepTime: 300,
            sensorAngleEnable: false,
            sensorAngle: 0,
            dpiLevel: 2,
            dpiTotal: 5,
            dpiList: [400, 800, 1600, 3200, 6400].map((v, i) => ({
              dpi: { xDpi: v, yDpi: v },
              color: { ...DEFAULT_COLORS[i % DEFAULT_COLORS.length] },
            })),
            receiveVersion: "HID++ 2.0",
          },
          hits: {
            supported: !!this.meta.hasHits,
            maxActuation: 10,
            maxRapidTrigger: 10,
            maxHaptics: 6,
            buttons: [
              { actuation: 5, rapidTrigger: 2, rapidTriggerEnabled: false, haptics: 3 },
              { actuation: 5, rapidTrigger: 2, rapidTriggerEnabled: false, haptics: 3 },
            ],
          },
          buttons: (() => {
            const list = [
              { label: "left", defaultLabel: "left", defaultKey: [0, 1, 1, 0, 0], changeKey: [0, 1, 1, 0, 0] },
              { label: "right", defaultLabel: "right", defaultKey: [0, 2, 1, 1, 0], changeKey: [0, 2, 1, 1, 0] },
              { label: "center", defaultLabel: "center", defaultKey: [0, 3, 1, 2, 0], changeKey: [0, 3, 1, 2, 0] },
              { label: "side1", defaultLabel: "side1", defaultKey: [0, 4, 1, 3, 0], changeKey: [0, 4, 1, 3, 0] },
              { label: "side2", defaultLabel: "side2", defaultKey: [0, 5, 1, 4, 0], changeKey: [0, 5, 1, 4, 0] },
            ];
            if (this.meta.hasDpiButton) {
              list.push({ label: "dpi", defaultLabel: "dpi", defaultKey: [0, 6, 1, 5, 0], changeKey: [0, 6, 1, 5, 0] });
            }
            return list;
          })(),
        };
      }

      isConnected() {
        return this._connected && (this.isDemo || !!this.device?.opened);
      }

      addListener(fn) {
        if (typeof fn === "function" && !this._listeners.includes(fn)) {
          this._listeners.push(fn);
        }
      }

      removeListener(fn) {
        this._listeners = this._listeners.filter((f) => f !== fn);
      }

      async destroy() {
        this._connected = false;
        this._pending.forEach((p) => p.reject(new Error("Disconnected")));
        this._pending = [];
        try {
          if (this._onInputReport && this.device?.removeEventListener) {
            this.device.removeEventListener("inputreport", this._onInputReport);
          }
          if (!this.isDemo && this.device?.opened) {
            await this.device.close();
          }
        } catch (_) {}
      }

      _enqueue(task) {
        const next = this._queue.then(task, task);
        this._queue = next.catch(() => {});
        return next;
      }

      _bindInput() {
        if (this.isDemo || this._boundInput || !this.device?.addEventListener) return;
        this._boundInput = true;
        this._onInputReport = (e) => {
          const data = new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength);
          if (data.length < 4) return;
          const devIdx = data[0];
          const featIdx = data[1];
          const fnSw = data[2];
          for (let i = 0; i < this._pending.length; i++) {
            const req = this._pending[i];
            if (req.devIdx === devIdx && featIdx === 0xff && data[2] === req.featIdx && (data[3] & 0xf0) === (req.fnId & 0xf0)) {
              this._pending.splice(i, 1);
              clearTimeout(req.timer);
              req.reject(new Error(`HID++ error 0x${(data[4] || 0).toString(16)}`));
              return;
            }
            if (req.devIdx === devIdx && featIdx === req.featIdx && (fnSw & 0x0f) === SW_ID) {
              this._pending.splice(i, 1);
              clearTimeout(req.timer);
              req.resolve(data);
              return;
            }
          }
        };
        this.device.addEventListener("inputreport", this._onInputReport);
      }

      async _hidppRequest(featureIndex, functionId, params = [], forceLong = false) {
        if (this.isDemo || !this.device?.opened) return null;
        this._bindInput();
        return this._enqueue(async () => {
          const useLong = forceLong || params.length > 3 || this.pid === 0xc548;
          const reportId = useLong ? REPORT_LONG : REPORT_SHORT;
          const len = useLong ? 19 : 6;
          const payload = new Uint8Array(len);
          payload[0] = this.deviceIndex;
          payload[1] = featureIndex & 0xff;
          payload[2] = (functionId & 0xf0) | SW_ID;
          for (let i = 0; i < Math.min(params.length, len - 3); i++) {
            payload[3 + i] = params[i] & 0xff;
          }
          return new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
              const idx = this._pending.findIndex((p) => p.resolve === resolve);
              if (idx >= 0) this._pending.splice(idx, 1);
              reject(new Error("HID++ timeout"));
            }, 1500);
            this._pending.push({
              devIdx: this.deviceIndex,
              featIdx: featureIndex & 0xff,
              fnId: functionId & 0xf0,
              resolve,
              reject,
              timer,
            });
            this.device.sendReport(reportId, payload).catch((err) => {
              const idx = this._pending.findIndex((p) => p.resolve === resolve);
              if (idx >= 0) this._pending.splice(idx, 1);
              clearTimeout(timer);
              reject(err);
            });
          });
        });
      }

      async _getFeatureIndex(featureId) {
        if (this._features.has(featureId)) return this._features.get(featureId);
        if (this.isDemo) return 0;
        try {
          const res = await this._hidppRequest(0x00, 0x00, [(featureId >> 8) & 0xff, featureId & 0xff, 0x00]);
          const idx = res ? res[3] || 0 : 0;
          this._features.set(featureId, idx);
          return idx;
        } catch (_) {
          this._features.set(featureId, 0);
          return 0;
        }
      }

      async _syncFromHardware() {
        if (this.isDemo) return;
        try {
          if (!this.device.opened) await this.device.open();

          let rootOk = false;
          for (const idx of RECEIVER_PIDS.has(this.pid) ? [0x01, 0x02, 0xff] : [0xff, 0x01]) {
            this.deviceIndex = idx;
            this._features.clear();
            const fDpi = await this._getFeatureIndex(FEAT.EXTENDED_DPI);
            const fLegacyDpi = fDpi || (await this._getFeatureIndex(FEAT.ADJUSTABLE_DPI));
            if (fDpi || fLegacyDpi) {
              rootOk = true;
              break;
            }
          }
          if (!rootOk) return;

          const fName = await this._getFeatureIndex(FEAT.DEVICE_NAME);
          if (fName) {
            try {
              const lenReply = await this._hidppRequest(fName, 0x00);
              const nameLen = Math.min(lenReply?.[3] || 0, 48);
              if (nameLen > 0) {
                let raw = "";
                for (let off = 0; off < nameLen; off += 16) {
                  const chunk = await this._hidppRequest(fName, 0x10, [off]);
                  if (!chunk) break;
                  for (let j = 3; j < chunk.length && raw.length < nameLen; j++) {
                    if (chunk[j] === 0) break;
                    raw += String.fromCharCode(chunk[j]);
                  }
                }
                if (raw.trim()) this._state.name = raw.trim();
              }
            } catch (_) {}
          }

          const fBatU = await this._getFeatureIndex(FEAT.UNIFIED_BATTERY);
          if (fBatU) {
            try {
              const b = await this._hidppRequest(fBatU, 0x10);
              if (b && b[3] <= 100) {
                this._state.battery = { battery: (b[5] === 1 || b[5] === 2) ? 1 : 0, power: b[3] };
              }
            } catch (_) {}
          } else {
            const fBatL = await this._getFeatureIndex(FEAT.BATTERY_STATUS);
            if (fBatL) {
              try {
                const b = await this._hidppRequest(fBatL, 0x00);
                if (b && b[3] <= 100) this._state.battery = { battery: 0, power: b[3] };
              } catch (_) {}
            }
          }

          const fExtDpi = await this._getFeatureIndex(FEAT.EXTENDED_DPI);
          if (fExtDpi) {
            try {
              const d = await this._hidppRequest(fExtDpi, 0x50);
              if (d) {
                const x = ((d[4] || 0) << 8) | (d[5] || 0);
                const idx = this._state.mouseConfig.dpiLevel;
                if (x >= 100 && x <= 48000 && this._state.mouseConfig.dpiList[idx]) {
                  this._state.mouseConfig.dpiList[idx].dpi = { xDpi: x, yDpi: x };
                }
                if (d[12] >= 1 && d[12] <= 3) this._state.mouseConfig.silentHeight = d[12];
              }
            } catch (_) {}
          } else {
            const fAdjDpi = await this._getFeatureIndex(FEAT.ADJUSTABLE_DPI);
            if (fAdjDpi) {
              try {
                const d = await this._hidppRequest(fAdjDpi, 0x20, [0x00]);
                if (d) {
                  const x = ((d[4] || 0) << 8) | (d[5] || 0);
                  const idx = this._state.mouseConfig.dpiLevel;
                  if (x >= 100 && x <= 48000 && this._state.mouseConfig.dpiList[idx]) {
                    this._state.mouseConfig.dpiList[idx].dpi = { xDpi: x, yDpi: x };
                  }
                }
              } catch (_) {}
            }
          }

          const fExtRate = await this._getFeatureIndex(FEAT.EXTENDED_RATE);
          if (fExtRate) {
            this.meta = { ...this.meta, maxRate: 8000, maxDpi: Math.max(this.meta.maxDpi || 25600, 44000) };
            this._state.connectType = Xo.dongle8K;
            try {
              const r = await this._hidppRequest(fExtRate, 0x20);
              if (r && r[3] < REPORT_RATES_HZ.length) this._state.mouseConfig.reportRate = codeToRate(r[3]);
            } catch (_) {}
          } else {
            const fRate = await this._getFeatureIndex(FEAT.REPORT_RATE);
            if (fRate) {
              try {
                const r = await this._hidppRequest(fRate, 0x10);
                if (r && r[3] > 0) this._state.mouseConfig.reportRate = Math.round(1000 / r[3]);
              } catch (_) {}
            }
          }

          const fAnalog = await this._getFeatureIndex(FEAT.ANALOG_BUTTONS);
          if (fAnalog) {
            try {
              const cap = await this._hidppRequest(fAnalog, 0x00);
              if (cap && (cap[4] || 0) >= 1) {
                const count = Math.min(cap[4] || 0, 2);
                this._state.hits.supported = true;
                this._state.hits.maxActuation = Math.max(1, (cap[5] || 40) >> 2);
                this._state.hits.maxRapidTrigger = Math.max(1, (cap[6] || 40) >> 2);
                this._state.hits.maxHaptics = Math.max(1, (cap[7] || 24) >> 2);
                for (let b = 0; b < count; b++) {
                  const br = await this._hidppRequest(fAnalog, 0x20, [b]);
                  if (br) {
                    this._state.hits.buttons[b] = {
                      actuation: (br[4] || 0) >> 2,
                      rapidTrigger: (br[5] || 0) >> 2,
                      rapidTriggerEnabled: ((br[5] || 0) & 0x01) === 1,
                      haptics: (br[6] || 0) >> 2,
                    };
                  }
                }
              }
            } catch (_) {}
          }
        } catch (_) {}
      }

      async getMouseInfo() {
        return this.result(true, {
          connectType: this._state.connectType,
          battery: this._state.battery,
        });
      }

      async getWirelessMouseOnline() {
        return this.result(true, { status: true });
      }

      async getMouseCidMid() {
        return this.result(true, { cid: 0, mid: 0 });
      }

      async getDongleVersion() {
        return this.result(true, this._state.version);
      }

      async getVersion() {
        return this.result(true, this._state.version);
      }

      async getPowerInfo() {
        return this.result(true, this._state.battery);
      }

      async getProfile() {
        return this.result(true, 0);
      }

      async getCurrentKeyMatrix() {
        return this.result(true, [[this._state.buttons.map((b) => ({ ...b }))]]);
      }

      async getMouseFunction() {
        return this.result(true, { ...this._state.mouseConfig });
      }

      async transferForResult() {
        return this.result(true, new ArrayBuffer(64));
      }

      async fetchControlData() { return {}; }
      async fetchControlPerformance() { return {}; }
      async fetchControlDpi() { return {}; }

      async getDeviceData(onProgress) {
        if (typeof onProgress === "function") onProgress(20);
        await this._syncFromHardware();
        if (typeof onProgress === "function") onProgress(100);
        return this.result(true, {
          keyActions: [[this._state.buttons.map((b) => ({ ...b }))]],
          deviceConfig: {
            connectType: this._state.connectType,
            onboard: 0,
            version: this._state.version,
            device_name: this._state.name,
            mouseConfig: { ...this._state.mouseConfig },
          },
        });
      }

      async setMouseDpiValues(cfg) {
        const arr = Array.isArray(cfg) ? cfg : cfg?.dpiList;
        if (Array.isArray(arr) && arr.length) {
          this._state.mouseConfig.dpiList = arr.map((v, i) => {
            const x = Math.max(100, Math.min(this.meta.maxDpi, Number(v?.dpi?.xDpi ?? v) || 800));
            const y = Math.max(100, Math.min(this.meta.maxDpi, Number(v?.dpi?.yDpi ?? x) || x));
            return { dpi: { xDpi: x, yDpi: y }, color: v?.color || { ...DEFAULT_COLORS[i % DEFAULT_COLORS.length] } };
          });
        }
        const active = this._state.mouseConfig.dpiList[this._state.mouseConfig.dpiLevel]?.dpi?.xDpi || 1600;
        if (!this.isDemo) {
          const fExtDpi = await this._getFeatureIndex(FEAT.EXTENDED_DPI);
          if (fExtDpi) {
            await this._hidppRequest(
              fExtDpi,
              0x60,
              [0x00, (active >> 8) & 0xff, active & 0xff, (active >> 8) & 0xff, active & 0xff, this._state.mouseConfig.silentHeight || 2],
              true
            ).catch(() => {});
          } else {
            const fAdjDpi = await this._getFeatureIndex(FEAT.ADJUSTABLE_DPI);
            if (fAdjDpi) {
              await this._hidppRequest(fAdjDpi, 0x30, [0x00, (active >> 8) & 0xff, active & 0xff]).catch(() => {});
            }
          }
        }
        return this.result(true, true);
      }

      async setMouseDpiColors(cfg) {
        const arr = Array.isArray(cfg) ? cfg : cfg?.dpiList;
        if (Array.isArray(arr)) {
          this._state.mouseConfig.dpiList.forEach((d, i) => {
            const c = arr[i]?.color ?? arr[i];
            if (c) d.color = { ...c };
          });
        }
        return this.result(true, true);
      }

      async setMouseDpiConfig(cfg = {}) {
        const levelChanged = typeof cfg.dpiLevel === "number" && cfg.dpiLevel !== this._state.mouseConfig.dpiLevel;
        if (typeof cfg.dpiLevel === "number") this._state.mouseConfig.dpiLevel = cfg.dpiLevel;
        if (typeof cfg.dpiTotal === "number") this._state.mouseConfig.dpiTotal = cfg.dpiTotal;
        if (Array.isArray(cfg.dpiList) || levelChanged) await this.setMouseDpiValues(cfg);
        return this.result(true, true);
      }

      async setMouseReportRate(cfgOrVal) {
        const raw = Number(typeof cfgOrVal === "object" ? cfgOrVal?.reportRate : cfgOrVal);
        if (!raw) return this.result(true, true);
        const hz = raw >= 125 ? raw : atkByteToRate(raw);
        const clamped = Math.min(hz, this.meta.maxRate || 1000);
        this._state.mouseConfig.reportRate = clamped;
        if (!this.isDemo) {
          const fExtRate = await this._getFeatureIndex(FEAT.EXTENDED_RATE);
          if (fExtRate) {
            await this._hidppRequest(fExtRate, 0x30, [rateToCode(clamped)]).catch(() => {});
          } else {
            const fRate = await this._getFeatureIndex(FEAT.REPORT_RATE);
            if (fRate) {
              await this._hidppRequest(fRate, 0x20, [Math.max(1, Math.round(1000 / clamped))]).catch(() => {});
            }
          }
        }
        return this.result(true, true);
      }

      async setMouseSilentHeight(cfgOrLevel) {
        const lv = Number(typeof cfgOrLevel === "object" ? cfgOrLevel?.silentHeight : cfgOrLevel);
        if (!lv) return this.result(true, true);
        this._state.mouseConfig.silentHeight = Math.max(1, Math.min(3, lv));
        await this.setMouseDpiValues(this._state.mouseConfig.dpiList);
        return this.result(true, true);
      }

      async setMouseLodHeight(level) {
        return this.setMouseSilentHeight(level);
      }

      async setKeyDebounceTime(cfg) {
        if (typeof cfg?.keyDebounceTime === "number") this._state.mouseConfig.keyDebounceTime = cfg.keyDebounceTime;
        return this.result(true, true);
      }

      async setMouseMoveSync(cfg) {
        if (cfg?.moveSync !== undefined) this._state.mouseConfig.moveSync = cfg.moveSync ? 1 : 0;
        return this.result(true, true);
      }

      async setMouseRippleCorrection(cfg) {
        if (cfg?.rippleCorrection !== undefined) this._state.mouseConfig.rippleCorrection = cfg.rippleCorrection ? 1 : 0;
        return this.result(true, true);
      }

      async setMouseLineCorrection(cfg) {
        if (cfg?.lineCorrection !== undefined) this._state.mouseConfig.lineCorrection = cfg.lineCorrection ? 1 : 0;
        return this.result(true, true);
      }

      async setMousePerformance(cfg) {
        if (typeof cfg?.sensorModel === "number") this._state.mouseConfig.sensorModel = cfg.sensorModel;
        return this.result(true, true);
      }

      async setSensorAngle(cfg) {
        if (typeof cfg?.sensorAngle === "number") this._state.mouseConfig.sensorAngle = cfg.sensorAngle;
        return this.result(true, true);
      }

      async setMouseSleepTime(cfg) {
        if (typeof cfg?.sleepTime === "number") this._state.mouseConfig.sleepTime = cfg.sleepTime;
        return this.result(true, true);
      }

      async setLightConfig() { return this.result(true, true); }

      async setKey(e) {
        const btnIdx = e?.defKey?.[1];
        if (btnIdx >= 1 && btnIdx <= this._state.buttons.length && Array.isArray(e?.changeKey)) {
          this._state.buttons[btnIdx - 1].changeKey = [...e.changeKey];
        }
        return this.result(true, true);
      }

      async setHitsConfig(btnIdx, patch) {
        const b = this._state.hits.buttons[btnIdx];
        if (!b) return false;
        if (typeof patch.actuation === "number") {
          b.actuation = Math.max(1, Math.min(this._state.hits.maxActuation, Math.round(patch.actuation)));
        }
        if (typeof patch.rapidTrigger === "number") {
          b.rapidTrigger = Math.max(1, Math.min(this._state.hits.maxRapidTrigger, Math.round(patch.rapidTrigger)));
        }
        if (typeof patch.rapidTriggerEnabled === "boolean") {
          b.rapidTriggerEnabled = patch.rapidTriggerEnabled;
        }
        if (typeof patch.haptics === "number") {
          b.haptics = Math.max(0, Math.min(this._state.hits.maxHaptics, Math.round(patch.haptics)));
        }
        if (!this.isDemo) {
          const fAnalog = await this._getFeatureIndex(FEAT.ANALOG_BUTTONS);
          if (fAnalog) {
            await this._hidppRequest(
              fAnalog,
              0x10,
              [
                btnIdx,
                b.actuation << 2,
                (b.rapidTrigger << 2) | (b.rapidTriggerEnabled ? 1 : 0),
                b.haptics << 2,
              ],
              true
            ).catch(() => {});
          }
          await this._persistFormat8Hits().catch(() => {});
        }
        return true;
      }

      async _persistFormat8Hits() {
        const fProf = await this._getFeatureIndex(FEAT.ONBOARD_PROFILES);
        if (!fProf) return;
        const info = await this._hidppRequest(fProf, 0x00);
        const fmt = info?.[4] || 0;
        const sectorSize = ((info?.[10] || 0) << 8) | (info?.[11] || 255);
        if (fmt < 8 || sectorSize < 64) return;
        const cur = await this._hidppRequest(fProf, 0x40);
        const sector = ((cur?.[3] || 0) << 8) | (cur?.[4] || 1);
        const buf = new Uint8Array(sectorSize);
        for (let off = 0; off < sectorSize; off += 16) {
          const rd = await this._hidppRequest(fProf, 0x50, [(sector >> 8) & 0xff, sector & 0xff, (off >> 8) & 0xff, off & 0xff], true);
          if (!rd) return;
          for (let j = 0; j < 16 && off + j < sectorSize; j++) {
            buf[off + j] = rd[3 + j] || 0;
          }
        }
        for (let idx = 0; idx < 2; idx++) {
          const btn = this._state.hits.buttons[idx];
          const base = 0x26 + idx * 3;
          buf[base] = btn.actuation << 2;
          buf[base + 1] = (btn.rapidTrigger << 2) | (btn.rapidTriggerEnabled ? 1 : 0);
          buf[base + 2] = btn.haptics << 2;
        }
        const crc = profileCrc16(buf);
        buf[buf.length - 2] = (crc >> 8) & 0xff;
        buf[buf.length - 1] = crc & 0xff;
        await this._hidppRequest(fProf, 0x60, [(sector >> 8) & 0xff, sector & 0xff, 0x00, 0x00, (sectorSize >> 8) & 0xff, sectorSize & 0xff], true);
        for (let off = 0; off < sectorSize; off += 16) {
          const chunk = [];
          for (let j = 0; j < 16; j++) chunk.push(buf[off + j] || 0);
          await this._hidppRequest(fProf, 0x70, chunk, true);
        }
        await this._hidppRequest(fProf, 0x80, [], true);
      }

      async resetDevice() {
        this._state.hits.buttons = [
          { actuation: 5, rapidTrigger: 2, rapidTriggerEnabled: false, haptics: 3 },
          { actuation: 5, rapidTrigger: 2, rapidTriggerEnabled: false, haptics: 3 },
        ];
        syncLogitechCards();
        return true;
      }
    };
  }

  function makeLogitechFilter(I, pid, isDemo = false) {
    const LogitechController = buildLogitechControllerClass(I);
    const { qo, No, Ar, MW } = I;
    const meta = getModelMeta(pid);
    const label = isDemo ? `${meta.name} (Demo)` : meta.name;
    return {
      controller: LogitechController,
      meta: { deviceType: qo.MOUSE, solutionProvider: No.WAIZOWL },
      filters: [
        {
          vendorId: LOGITECH_VID,
          productId: pid,
          custom: {
            name: label,
            deviceName: label,
            title: label,
            sensor: meta.hasHits ? "HERO 2 (HITS)" : "HERO 2",
            mouseCidMid: `LOGITECH,${pid.toString(16)}`,
            deviceFeatures: buildFeatures(Ar, meta),
            skin: [MW(qo.MOUSE)],
            firmwareMark: `logitech-${pid.toString(16)}`,
            isDemo: !!isDemo,
          },
        },
      ],
    };
  }

  window.__atkRegisterLogitech = () => {
    const I = window.__atkInternals;
    if (!I || window.__atkLgRegistered) return;
    window.__atkLgRegistered = true;

    const { qo, No, Ar, MW } = I;
    const LogitechController = buildLogitechControllerClass(I);
    const allFilters = [];

    for (const [pidStr, meta] of Object.entries(LOGITECH_MODELS)) {
      const pid = Number(pidStr);
      allFilters.push({
        vendorId: LOGITECH_VID,
        productId: pid,
        usagePage: HIDPP_USAGE_PAGE,
        custom: {
          name: meta.name,
          deviceName: meta.name,
          title: meta.name,
          sensor: meta.hasHits ? "HERO 2 (HITS)" : "HERO 2",
          mouseCidMid: `LOGITECH,${pid.toString(16)}`,
          deviceFeatures: buildFeatures(Ar, meta),
          skin: [MW(qo.MOUSE)],
          firmwareMark: `logitech-${pid.toString(16)}`,
        },
      });
    }
    for (const rpid of RECEIVER_PIDS) {
      allFilters.push({
        vendorId: LOGITECH_VID,
        productId: rpid,
        usagePage: HIDPP_USAGE_PAGE,
        custom: {
          name: "Logitech Lightspeed Mouse",
          deviceName: "Logitech Lightspeed Mouse",
          title: "Logitech Lightspeed Mouse",
          sensor: "HERO 2",
          mouseCidMid: `LOGITECH,${rpid.toString(16)}`,
          deviceFeatures: buildFeatures(Ar),
          skin: [MW(qo.MOUSE)],
          firmwareMark: `logitech-${rpid.toString(16)}`,
        },
      });
    }

    const lgGroup = {
      controller: LogitechController,
      meta: { deviceType: qo.MOUSE, solutionProvider: No.WAIZOWL },
      filters: allFilters,
    };
    I.pge.push(lgGroup);

    const origGetFilter = I.gm.getFilter.bind(I.gm);
    I.gm.getFilter = (dev) => {
      const hit = origGetFilter(dev);
      if (hit) return hit;
      if (dev && dev.vendorId === LOGITECH_VID && (hasHidppCollection(dev) || DIRECT_PIDS.has(dev.productId) || RECEIVER_PIDS.has(dev.productId))) {
        return lgGroup;
      }
      return undefined;
    };
  };

  let lgDemoEndpoint = null;
  window.__atkToggleLogitechDemo = async (pid = 0xc0a9) => {
    const I = window.__atkInternals;
    if (!I) return false;
    const store = I.ERa();
    if (lgDemoEndpoint) {
      try { store.removeDevice(lgDemoEndpoint); } catch (_) {}
      const idx = I.gm.deviceHidList.findIndex((d) => d.endpointPath === lgDemoEndpoint);
      if (idx !== -1) I.gm.deviceHidList.splice(idx, 1);
      lgDemoEndpoint = null;
      return false;
    }
    const meta = getModelMeta(pid);
    const mockDev = {
      __isDemoMock: true,
      vendorId: LOGITECH_VID,
      productId: pid,
      productName: `${meta.name} (Demo)`,
      opened: true,
      collections: [{ usagePage: HIDPP_USAGE_PAGE, usage: 2 }],
      async open() {},
      async close() {},
      async sendReport() {},
      addEventListener() {},
      removeEventListener() {},
    };
    const filter = makeLogitechFilter(I, pid, true);
    const pmInst = new I.pm(mockDev, filter);
    lgDemoEndpoint = pmInst.endpointPath;
    I.gm.deviceHidList.push(pmInst);
    try {
      await store.setDeviceByDeviceHid(pmInst);
    } catch (err) {
      console.error("[Logitech Demo]", err);
    }
    setTimeout(syncLogitechCards, 250);
    return true;
  };

  function buildHitsCard(api) {
    const card = document.createElement("div");
    card.id = "lg-hits-card";
    card.className = "atk-card lg-extra-card";
    card.style.cssText =
      "background:var(--color-background-card,rgba(255,255,255,0.06));backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:18px 20px;color:var(--color-text-primary-85,#fff);display:flex;flex-direction:column;gap:14px;width:100%;box-sizing:border-box;";

    const render = () => {
      const hits = api._state.hits;
      const rows = [0, 1]
        .map((idx) => {
          const b = hits.buttons[idx];
          const label = idx === 0 ? "Left Click (M1)" : "Right Click (M2)";
          return `
            <div style="flex:1 1 240px;padding:13px;border-radius:10px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);display:flex;flex-direction:column;gap:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span style="font-size:13px;font-weight:600;">${label}</span>
                <button type="button" data-lg-rt-toggle="${idx}" style="cursor:pointer;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:600;border:1px solid rgba(255,255,255,0.14);background:${b.rapidTriggerEnabled ? "#ffffff" : "rgba(255,255,255,0.07)"};color:${b.rapidTriggerEnabled ? "#111111" : "var(--color-text-primary-85,#e5e5e5)"};font-family:inherit;">
                  RT: ${b.rapidTriggerEnabled ? "ON" : "OFF"}
                </button>
              </div>
              <label style="display:flex;flex-direction:column;gap:4px;font-size:12px;">
                <div style="display:flex;justify-content:space-between;opacity:0.85;">
                  <span>HITS Actuation</span>
                  <span style="font-weight:600;">Lv ${b.actuation} / ${hits.maxActuation}</span>
                </div>
                <input type="range" min="1" max="${hits.maxActuation}" value="${b.actuation}" data-lg-act="${idx}" style="width:100%;accent-color:#ffffff;cursor:pointer;" />
              </label>
              <label style="display:flex;flex-direction:column;gap:4px;font-size:12px;opacity:${b.rapidTriggerEnabled ? "1" : "0.5"};">
                <div style="display:flex;justify-content:space-between;opacity:0.85;">
                  <span>Rapid Trigger Sensitivity</span>
                  <span style="font-weight:600;">Lv ${b.rapidTrigger} / ${hits.maxRapidTrigger}</span>
                </div>
                <input type="range" min="1" max="${hits.maxRapidTrigger}" value="${b.rapidTrigger}" data-lg-rt="${idx}" style="width:100%;accent-color:#ffffff;cursor:pointer;" />
              </label>
              <label style="display:flex;flex-direction:column;gap:4px;font-size:12px;">
                <div style="display:flex;justify-content:space-between;opacity:0.85;">
                  <span>Click Haptic Intensity</span>
                  <span style="font-weight:600;">${b.haptics === 0 ? "Off" : `Lv ${b.haptics} / ${hits.maxHaptics}`}</span>
                </div>
                <input type="range" min="0" max="${hits.maxHaptics}" value="${b.haptics}" data-lg-hap="${idx}" style="width:100%;accent-color:#ffffff;cursor:pointer;" />
              </label>
            </div>
          `;
        })
        .join("");

      card.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <span style="font-size:14px;font-weight:600;">HITS Inductive Analog &amp; Haptics</span>
          <span style="font-size:11px;opacity:0.7;">0x1B0C + Format 8</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:10px;">${rows}</div>
      `;

      card.querySelectorAll("[data-lg-rt-toggle]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const idx = Number(btn.getAttribute("data-lg-rt-toggle"));
          const cur = api._state.hits.buttons[idx].rapidTriggerEnabled;
          await api.setHitsConfig(idx, { rapidTriggerEnabled: !cur });
          render();
        });
      });
      card.querySelectorAll("[data-lg-act]").forEach((inp) => {
        inp.addEventListener("input", async () => {
          const idx = Number(inp.getAttribute("data-lg-act"));
          await api.setHitsConfig(idx, { actuation: Number(inp.value) });
          render();
        });
      });
      card.querySelectorAll("[data-lg-rt]").forEach((inp) => {
        inp.addEventListener("input", async () => {
          const idx = Number(inp.getAttribute("data-lg-rt"));
          await api.setHitsConfig(idx, { rapidTrigger: Number(inp.value) });
          render();
        });
      });
      card.querySelectorAll("[data-lg-hap]").forEach((inp) => {
        inp.addEventListener("input", async () => {
          const idx = Number(inp.getAttribute("data-lg-hap"));
          await api.setHitsConfig(idx, { haptics: Number(inp.value) });
          render();
        });
      });
    };

    render();
    return card;
  }

  function syncLogitechCards() {
    const ctrl = window.__atkInternals?.gm?.getCurrentApi?.();
    if (!ctrl || !ctrl.__isLogitech) {
      document.querySelectorAll(".lg-extra-card").forEach((el) => el.remove());
      return;
    }
    ["params-setting-debounce-delay", "params-setting-dongle-light", "params-setting-bhop", "params-setting-speed-click"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.style.display = "none";
    });
    const perfRate = document.getElementById("performance-setting-polling-rate");
    if (perfRate && ctrl._state?.hits?.supported && !document.getElementById("lg-hits-card")) {
      const rightCol = perfRate.parentElement?.parentElement?.nextElementSibling;
      if (rightCol) {
        rightCol.appendChild(buildHitsCard(ctrl));
      }
    }
  }

  window.addEventListener("load", () => {
    let timer = null;
    const obs = new MutationObserver(() => {
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        try {
          syncLogitechCards();
        } catch (_) {}
      }, 250);
    });
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();
