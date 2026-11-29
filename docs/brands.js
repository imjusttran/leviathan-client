// Unified Multi-Brand Mouse Driver for ATK HUB:
// MCHOSE (M HUB), AULA (SC380 Pro), LAMZU (Aurora), PULSAR (Bibimbap),
// G-WOLVES (mouse.fit), FINALMOUSE (XPanel ULX + SLX), NINJUTSO (NinjaForce Sora/TEN).
// Protocols & web-driver UIs verified against OpenMouse-Project/mouse-protocol + official specs.
(function () {
  if (typeof window === "undefined") return;

  const BRAND_MODELS = [
    // MCHOSE (VID 0x3837 + RealTek 0x5253) — M HUB
    { brand: "mchose", vid: 0x3837, pid: 0x0001, name: "MCHOSE A7 V2 Ultra+", maxRate: 8000, minRate: 125, maxDpi: 42000, hasDpiButton: true, sensor: "PAW3950" },
    { brand: "mchose", vid: 0x5253, pid: 0x1020, name: "MCHOSE 8K Receiver", maxRate: 8000, minRate: 125, maxDpi: 42000, hasDpiButton: true, sensor: "PAW3950" },
    { brand: "mchose", vid: 0x5253, pid: 0x1011, name: "MCHOSE A7 Ultra (Wired)", maxRate: 8000, minRate: 125, maxDpi: 42000, hasDpiButton: true, sensor: "PAW3950" },

    // AULA (VID 0x258A, SC380 Pro)
    { brand: "aula", vid: 0x258a, pid: 0x0138, name: "AULA SC380 Pro", maxRate: 1000, minRate: 125, maxDpi: 12000, hasDpiButton: true, sensor: "PAW3311" },

    // LAMZU & CompX family (VID 0x373E) — Aurora
    { brand: "lamzu", vid: 0x373e, pid: 0x001e, name: "LAMZU Maya X 8K", maxRate: 8000, minRate: 500, maxDpi: 30000, hasDpiButton: false, sensor: "PAW3950", dongleLed: true },
    { brand: "lamzu", vid: 0x373e, pid: 0x001d, name: "LAMZU Maya X", maxRate: 1000, minRate: 125, maxDpi: 30000, hasDpiButton: false, sensor: "PAW3950" },
    { brand: "lamzu", vid: 0x373e, pid: 0x001c, name: "LAMZU Maya X (Wired)", maxRate: 1000, minRate: 125, maxDpi: 30000, hasDpiButton: false, sensor: "PAW3950" },
    { brand: "lamzu", vid: 0x373e, pid: 0x0067, name: "Vancer Akitsu 8K", maxRate: 8000, minRate: 500, maxDpi: 30000, hasDpiButton: false, sensor: "PAW3950" },
    { brand: "lamzu", vid: 0x373e, pid: 0x0047, name: "Attack Shark R5 Ultra 8K", maxRate: 8000, minRate: 125, maxDpi: 42000, hasDpiButton: false, sensor: "PAW3950" },
    { brand: "lamzu", vid: 0x373e, pid: 0x0099, name: "RAWM Leviathan V4 GT", maxRate: 8000, minRate: 125, maxDpi: 45000, hasDpiButton: false, sensor: "PAW3950", magnetic: true },

    // PULSAR (VID 0x3710) — Bibimbap
    { brand: "pulsar", vid: 0x3710, pid: 0x5405, name: "Pulsar X2 CrazyLight 8K", maxRate: 8000, minRate: 125, maxDpi: 32000, hasDpiButton: true, sensor: "XS-1", isProHid: true },
    { brand: "pulsar", vid: 0x3710, pid: 0x7401, name: "Pulsar ZywOo The Chosen X", maxRate: 8000, minRate: 125, maxDpi: 32000, hasDpiButton: false, sensor: "XS-1", isProHid: true },

    // G-WOLVES (VID 0x33E4) — mouse.fit
    { brand: "gwolves", vid: 0x33e4, pid: 0x3854, name: "G-Wolves HTX Ultra 8K", maxRate: 8000, minRate: 125, maxDpi: 32000, hasDpiButton: false, sensor: "PAW3950" },
    { brand: "gwolves", vid: 0x33e4, pid: 0x5618, name: "G-Wolves HTX Ultra (Wired)", maxRate: 8000, minRate: 125, maxDpi: 32000, hasDpiButton: false, sensor: "PAW3950" },
    { brand: "gwolves", vid: 0x33e4, pid: 0x5219, name: "G-Wolves HTS Plus Pro (Magnetic)", maxRate: 8000, minRate: 125, maxDpi: 32000, hasDpiButton: false, sensor: "PAW3950", magnetic: true },

    // FINALMOUSE (VID 0x361D) — XPanel
    { brand: "finalmouse", vid: 0x361d, pid: 0x0100, name: "Finalmouse ULX 8K", maxRate: 8000, minRate: 500, maxDpi: 26000, hasDpiButton: false, sensor: "PAW3395" },
    { brand: "finalmouse", vid: 0x361d, pid: 0x0102, name: "Finalmouse ULX (Wired)", maxRate: 8000, minRate: 500, maxDpi: 26000, hasDpiButton: false, sensor: "PAW3395" },
    { brand: "finalmouse", vid: 0x361d, pid: 0x0300, name: "Finalmouse Starlight X (SLX) 8K", maxRate: 8000, minRate: 8000, maxDpi: 26000, hasDpiButton: false, sensor: "PAW3950", magnetic: true, isSlx: true },
    { brand: "finalmouse", vid: 0x361d, pid: 0x0310, name: "Finalmouse Starlight X (Wired)", maxRate: 8000, minRate: 8000, maxDpi: 26000, hasDpiButton: false, sensor: "PAW3950", magnetic: true, isSlx: true },

    // NINJUTSO SORA / TEN (VID 0x093A & legacy 0x1915) — NinjaForce
    { brand: "ninjutso", vid: 0x093a, pid: 0xe010, name: "Ninjutso Sora V3", maxRate: 8000, minRate: 1000, maxDpi: 45000, hasDpiButton: false, sensor: "PAW3950" },
    { brand: "ninjutso", vid: 0x093a, pid: 0xeb02, name: "Ninjutso Sora V3 8K", maxRate: 8000, minRate: 1000, maxDpi: 45000, hasDpiButton: false, sensor: "PAW3950" },
    { brand: "ninjutso", vid: 0x093a, pid: 0xe020, name: "Ninjutso TEN / TEN AIR", maxRate: 8000, minRate: 1000, maxDpi: 45000, hasDpiButton: false, sensor: "PAW3950" },
    { brand: "ninjutso", vid: 0x093a, pid: 0xea01, name: "Ninjutso TEN / TEN AIR", maxRate: 8000, minRate: 1000, maxDpi: 45000, hasDpiButton: false, sensor: "PAW3950" },
    { brand: "ninjutso", vid: 0x093a, pid: 0xeb01, name: "Ninjutso TEN 8K", maxRate: 8000, minRate: 1000, maxDpi: 45000, hasDpiButton: false, sensor: "PAW3950" },
    { brand: "ninjutso", vid: 0x1915, pid: 0xae11, name: "Ninjutso Sora V2", maxRate: 8000, minRate: 1000, maxDpi: 26000, hasDpiButton: false, sensor: "PAW3395", legacyNinjutso: true },
    { brand: "ninjutso", vid: 0x1915, pid: 0xae1c, name: "Ninjutso Sora V2 8K", maxRate: 8000, minRate: 1000, maxDpi: 26000, hasDpiButton: false, sensor: "PAW3395", legacyNinjutso: true },
    { brand: "ninjutso", vid: 0x1915, pid: 0xae8c, name: "Ninjutso Sora V2 8K", maxRate: 8000, minRate: 1000, maxDpi: 26000, hasDpiButton: false, sensor: "PAW3395", legacyNinjutso: true },
    { brand: "ninjutso", vid: 0x1915, pid: 0xae8a, name: "Ninjutso Sora V2 8K", maxRate: 8000, minRate: 1000, maxDpi: 26000, hasDpiButton: false, sensor: "PAW3395", legacyNinjutso: true },
  ];

  // Disjoint VIDs only (0x093A & 0x1915 match strictly by (vid, pid))
  const BRAND_VIDS = new Map([
    [0x3837, "mchose"],
    [0x5253, "mchose"],
    [0x258a, "aula"],
    [0x373e, "lamzu"],
    [0x3710, "pulsar"],
    [0x33e4, "gwolves"],
    [0x361d, "finalmouse"],
  ]);

  const DEFAULT_COLORS = [
    { r: 255, g: 77, b: 36 },
    { r: 56, g: 189, b: 248 },
    { r: 34, g: 197, b: 94 },
    { r: 234, g: 179, b: 8 },
    { r: 168, g: 85, b: 247 },
  ];

  const COMPX_POLLING_MAP = { 1000: 0x01, 500: 0x02, 250: 0x04, 125: 0x08, 2000: 0x10, 4000: 0x20, 8000: 0x40 };
  const COMPX_LOD_MAP = { 1: 0x87, 2: 0x01, 3: 0x02 };

  function findBrandModel(vid, pid) {
    const exact = BRAND_MODELS.find((m) => m.vid === vid && m.pid === pid);
    if (exact) return exact;
    const brand = BRAND_VIDS.get(vid);
    if (brand) return BRAND_MODELS.find((m) => m.brand === brand) || BRAND_MODELS[0];
    return BRAND_MODELS[0];
  }

  function buildFeatures(Ar, meta) {
    return {
      [Ar.XyDpi]: meta.brand !== "finalmouse",
      [Ar.SensorAngle]: meta.brand === "mchose" || meta.brand === "pulsar" || meta.brand === "ninjutso",
      [Ar.AthleticsMax]: meta.brand === "lamzu" || meta.brand === "mchose",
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

  function pulsarChecksum(arr) {
    let sum = 0x08;
    for (let i = 0; i < arr.length - 1; i++) sum += arr[i] || 0;
    return (0x55 - (sum & 0xff)) & 0xff;
  }

  function encodeReport8Dpi(dpi) {
    let raw, dpiEx;
    if (dpi >= 30100) {
      raw = Math.round((dpi / 2 - 10050) / 50);
      dpiEx = 0x33;
    } else if (dpi >= 10050) {
      raw = Math.round((dpi - 10050) / 50);
      dpiEx = 0x22;
    } else {
      raw = Math.max(0, Math.round(dpi / 10 - 1));
      dpiEx = 0;
    }
    const high = raw >> 8;
    const b2 = (high << 2) | (high << 6) | dpiEx | (dpiEx << 4);
    const b0 = raw & 0xff;
    const cs = (0x55 - ((b0 + b0 + b2) & 0xff)) & 0xff;
    return [b0, b0, b2, cs];
  }

  function buildBrandControllerClass(I) {
    const { XV, Xo } = I;

    return class VendorMouseController extends XV {
      constructor(deviceHid, opts = {}) {
        super(deviceHid);
        this.__isVendorMouse = true;
        this.deviceHid = deviceHid;
        this.device = deviceHid?.device || deviceHid;
        this.vid = opts.vid ?? this.device?.vendorId ?? deviceHid?.vendorId ?? 0x3837;
        this.pid = opts.pid ?? this.device?.productId ?? deviceHid?.productId ?? 0x0001;
        this.meta = opts.meta || findBrandModel(this.vid, this.pid);
        this.__brand = this.meta.brand;
        this.isDemo = !!(opts.isDemo || this.device?.__isDemoMock || deviceHid?.custom?.isDemo);
        this._queue = Promise.resolve();
        this._profile = 0;

        const supports8k = this.meta.maxRate >= 8000;
        const buttons = [
          { label: "left", defaultLabel: "left", defaultKey: [0, 1, 1, 0, 0], changeKey: [0, 1, 1, 0, 0] },
          { label: "right", defaultLabel: "right", defaultKey: [0, 2, 1, 1, 0], changeKey: [0, 2, 1, 1, 0] },
          { label: "center", defaultLabel: "center", defaultKey: [0, 3, 1, 2, 0], changeKey: [0, 3, 1, 2, 0] },
          { label: "side1", defaultLabel: "side1", defaultKey: [0, 4, 1, 3, 0], changeKey: [0, 4, 1, 3, 0] },
          { label: "side2", defaultLabel: "side2", defaultKey: [0, 5, 1, 4, 0], changeKey: [0, 5, 1, 4, 0] },
        ];
        if (this.meta.hasDpiButton) {
          buttons.push({ label: "dpi", defaultLabel: "dpi", defaultKey: [0, 6, 1, 5, 0], changeKey: [0, 6, 1, 5, 0] });
        }

        this._state = {
          name: opts.name || deviceHid?.custom?.deviceName || this.meta.name,
          connectType: supports8k ? Xo.dongle8K : Xo.dongle1K,
          version: this.isDemo ? "Demo 1.0.0" : `${this.meta.brand.toUpperCase()} HID`,
          battery: { battery: 0, power: 95 },
          mouseConfig: {
            reportRate: supports8k ? 4000 : 1000,
            moveSync: 1,
            lineCorrection: 0,
            rippleCorrection: 0,
            keyDebounceTime: 2,
            sensorModel: 0,
            silentHeight: 2,
            sleepTime: 5,
            sensorAngleEnable: false,
            sensorAngle: 0,
            dpiLevel: 2,
            dpiTotal: 5,
            dpiList: [400, 800, 1600, 3200, 6400].map((v, i) => ({
              dpi: { xDpi: Math.min(v, this.meta.maxDpi), yDpi: Math.min(v, this.meta.maxDpi) },
              color: { ...DEFAULT_COLORS[i % DEFAULT_COLORS.length] },
            })),
            receiveVersion: `${this.meta.brand.toUpperCase()} HID`,
          },
          extra: {
            mchosePerfMode: 1, // 1=Performance, 2=eSports, 3=Ultra
            lamzuHyperMode: 0,
            lamzuCompMode: 1,
            lamzuDongleLed: 1,
            pulsarTurbo: 0,
            pulsarWheelAccel: 0,
            gwolvesPerfMode: 1,
            finalmouseTourneyScroll: 0, // 0=Off, 1=Mode1, 2=Mode2, 3=Mode3
            finalmouseDongleLed: 1, // 0=Off, 1=Steady, 2=Breathing
            slxPawLodMm: 1.0,
            slxClickModeL: 1, // 0=Mechanical, 1=TMR Analog
            slxClickModeR: 1,
            slxReleaseL: 0, // 0=Normal, 1=Early, 2=Late
            slxReleaseR: 0,
            slxTmrActMmL: 0.15,
            slxTmrActMmR: 0.15,
            slxTmrRtUmL: 200,
            slxTmrRtUmR: 200,
            ninjutsoSystemMode: 1, // 0=High Speed, 1=Competitive, 2=Ultra
            ninjutsoHyperClick: 0, // 0=Off, 1=On
            ninjutsoSlamClick: 1, // 0=Low, 1=Medium, 2=High
            ninjutsoOpticalEngine: 0, // 0=Standard, 1=Burst
            magnetic: {
              supported: !!this.meta.magnetic && !this.meta.isSlx,
              leftTrigger: 6,
              leftRtEnabled: true,
              leftRt: 3,
              rightTrigger: 6,
              rightRtEnabled: true,
              rightRt: 3,
            },
          },
          buttons,
        };
      }

      isConnected() {
        return !!(this.device && (this.device.opened || this.device.__isDemoMock)) || this.isDemo;
      }

      async destroy() {
        try {
          if (!this.isDemo && this.device?.opened) await this.device.close();
        } catch (_) {}
      }

      async _enqueue(fn) {
        const next = this._queue.then(fn, fn);
        this._queue = next.catch(() => {});
        return next;
      }

      // MCHOSE bit-inverted 0x11 / 0x12 feature reports
      async _mchoseXfer(reportId, cmd, args = []) {
        if (this.isDemo || !this.device) return null;
        return this._enqueue(async () => {
          if (!this.device.opened) await this.device.open();
          const len = reportId === 0x12 ? 63 : 19;
          const pkt = new Uint8Array(len);
          pkt[0] = (~cmd) & 0xff;
          for (let i = 0; i < args.length && i + 1 < len; i++) pkt[i + 1] = (~args[i]) & 0xff;
          await this.device.sendFeatureReport(reportId, pkt);
          await new Promise((r) => setTimeout(r, 30));
          const dv = await this.device.receiveFeatureReport(reportId);
          const raw = new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength);
          const dec = new Uint8Array(raw.length);
          for (let i = 0; i < raw.length; i++) dec[i] = (~raw[i]) & 0xff;
          return dec;
        });
      }

      // CompX 64-byte feature report (LAMZU)
      async _compxXfer(target, page, cmd, args = [], readBack = false) {
        if (this.isDemo || !this.device) return null;
        return this._enqueue(async () => {
          if (!this.device.opened) await this.device.open();
          const pkt = new Uint8Array(64);
          pkt[0] = 0x00;
          pkt[2] = target & 0xff;
          pkt[3] = args.length & 0xff;
          pkt[4] = page & 0xff;
          pkt[5] = cmd & 0xff;
          for (let i = 0; i < args.length && 6 + i < 64; i++) pkt[6 + i] = args[i] & 0xff;
          await this.device.sendFeatureReport(0, pkt);
          if (!readBack) return null;
          await new Promise((r) => setTimeout(r, 35));
          const dv = await this.device.receiveFeatureReport(0);
          return new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength);
        });
      }

      // 16-byte Report 0x08 (G-Wolves / standard Pulsar)
      async _report8Write(cmd, addr, payload = []) {
        if (this.isDemo || !this.device) return;
        return this._enqueue(async () => {
          if (!this.device.opened) await this.device.open();
          const pkt = new Uint8Array(16);
          pkt[0] = cmd & 0xff;
          pkt[2] = (addr >> 8) & 0xff;
          pkt[3] = addr & 0xff;
          pkt[4] = payload.length & 0xff;
          for (let i = 0; i < payload.length && 5 + i < 15; i++) pkt[5 + i] = payload[i] & 0xff;
          pkt[15] = pulsarChecksum(pkt);
          await this.device.sendReport(0x08, pkt);
        });
      }

      // Pulsar Pro 64-byte Report 0
      async _pulsarProCmd(cmd, args = []) {
        if (this.isDemo || !this.device) return;
        return this._enqueue(async () => {
          if (!this.device.opened) await this.device.open();
          const pkt = new Uint8Array(64);
          pkt[0] = cmd & 0xff;
          for (let i = 0; i < args.length && i + 1 < 64; i++) pkt[i + 1] = args[i] & 0xff;
          await this.device.sendReport(0, pkt);
        });
      }

      // Ninjutso Report 6 (Sora V3 / TEN) & Report 5 (Sora V2)
      async _ninjutsoWrite(cmd, args = []) {
        if (this.isDemo || !this.device) return;
        return this._enqueue(async () => {
          if (!this.device.opened) await this.device.open();
          if (this.meta.legacyNinjutso) {
            const pkt = new Uint8Array(31);
            pkt[0] = cmd & 0xff;
            pkt[1] = this._profile & 0xff;
            for (let i = 0; i < args.length && i + 2 < 31; i++) pkt[2 + i] = args[i] & 0xff;
            await this.device.sendFeatureReport(5, pkt);
          } else {
            const pkt = new Uint8Array(15);
            pkt.set([cmd & 0xff, 0, 0, 1, 0, args.length & 0xff, this._profile & 0xff]);
            for (let i = 0; i < args.length && i < 8; i++) pkt[7 + i] = args[i] & 0xff;
            await this.device.sendFeatureReport(6, pkt);
          }
        });
      }

      // Finalmouse 63-byte Output Report (ULX 0x02/0x04, SLX 0x01)
      async _finalmouseCmd(cmdId, args = []) {
        if (this.isDemo || !this.device) return;
        const reportId = this.meta.isSlx ? 0x01 : this.pid === 0x0100 ? 0x02 : 0x04;
        return this._enqueue(async () => {
          if (!this.device.opened) await this.device.open();
          const pkt = new Uint8Array(63);
          pkt[0] = cmdId & 0xff;
          for (let i = 0; i < args.length && i + 1 < 63; i++) pkt[i + 1] = args[i] & 0xff;
          await this.device.sendReport(reportId, pkt);
        });
      }

      // AULA SC380 Pro 520-byte Report 0x09 (519 payload bytes with byte0 sum&0xff)
      async _aulaSend(cmd, arg = 0, data = []) {
        if (this.isDemo || !this.device) return null;
        return this._enqueue(async () => {
          if (!this.device.opened) await this.device.open();
          const pkt = new Uint8Array(519);
          pkt.set([cmd & 0xff, arg & 0xff, 1, 0, data.length & 0xff, (data.length >> 8) & 0xff], 1);
          for (let i = 0; i < data.length && 7 + i < 519; i++) pkt[7 + i] = data[i] & 0xff;
          let sum = 0;
          for (let i = 1; i < pkt.length; i++) sum += pkt[i];
          pkt[0] = sum & 0xff;
          await this.device.sendFeatureReport(0x09, pkt);
          return pkt;
        });
      }

      async _syncFromHardware() {
        if (this.isDemo) return;
        try {
          if (!this.device.opened) await this.device.open();
          if (this.__brand === "mchose") {
            const bat = await this._mchoseXfer(0x11, 0x06).catch(() => null);
            if (bat && bat[3] <= 100) this._state.battery = { battery: bat[4] ? 1 : 0, power: bat[3] };
            const cfg = await this._mchoseXfer(0x12, 0x67).catch(() => null);
            if (cfg && cfg.length > 20) {
              const sensor = cfg[18] ?? cfg[17] ?? 0;
              this._state.mouseConfig.silentHeight = Math.max(1, Math.min(3, (sensor & 0x03) + 1));
              this._state.mouseConfig.rippleCorrection = (sensor & 0x04) !== 0 ? 1 : 0;
              this._state.mouseConfig.lineCorrection = (sensor & 0x08) !== 0 ? 1 : 0;
              this._state.mouseConfig.moveSync = (sensor & 0x10) !== 0 ? 1 : 0;
              const storedMode = (sensor & 0xc0) >> 6;
              this._state.extra.mchosePerfMode = storedMode === 0 ? 1 : storedMode;
            }
          } else if (this.__brand === "lamzu") {
            const bat = await this._compxXfer(0x00, 0x00, 0x83, [], true).catch(() => null);
            if (bat && bat[0] === 0xa1 && bat[6] <= 100) {
              this._state.battery = { battery: bat[7] ? 1 : 0, power: bat[6] };
            }
          } else if (this.__brand === "ninjutso" && !this.meta.legacyNinjutso) {
            await this.device.sendFeatureReport(6, new Uint8Array([18, 0, 0, 1, 0, 0, 0])).catch(() => {});
          }
        } catch (_) {}
      }

      async getMouseInfo() {
        return this.result(true, { connectType: this._state.connectType, battery: this._state.battery });
      }
      async getWirelessMouseOnline() { return this.result(true, { status: true }); }
      async getMouseCidMid() { return this.result(true, { cid: 0, mid: 0 }); }
      async getDongleVersion() { return this.result(true, this._state.version); }
      async getVersion() { return this.result(true, this._state.version); }
      async getPowerInfo() { return this.result(true, this._state.battery); }
      async getProfile() { return this.result(true, this._profile); }
      async getCurrentKeyMatrix() { return this.result(true, [[this._state.buttons.map((b) => ({ ...b }))]]); }
      async getMouseFunction() { return this.result(true, { ...this._state.mouseConfig }); }
      async transferForResult() { return this.result(true, new ArrayBuffer(64)); }
      async fetchControlData() { return {}; }
      async fetchControlPerformance() { return {}; }
      async fetchControlDpi() { return {}; }

      async getDeviceData(onProgress) {
        if (typeof onProgress === "function") onProgress(25);
        await this._syncFromHardware();
        if (typeof onProgress === "function") onProgress(100);
        return this.result(true, {
          keyActions: [[this._state.buttons.map((b) => ({ ...b }))]],
          deviceConfig: {
            connectType: this._state.connectType,
            onboard: this._profile,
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
            const x = Math.max(50, Math.min(this.meta.maxDpi, Number(v?.dpi?.xDpi ?? v) || 800));
            const y = Math.max(50, Math.min(this.meta.maxDpi, Number(v?.dpi?.yDpi ?? x) || x));
            return { dpi: { xDpi: x, yDpi: y }, color: v?.color || { ...DEFAULT_COLORS[i % DEFAULT_COLORS.length] } };
          });
        }
        const active = this._state.mouseConfig.dpiList[this._state.mouseConfig.dpiLevel]?.dpi?.xDpi || 1600;
        if (!this.isDemo) {
          if (this.__brand === "finalmouse") {
            await this._finalmouseCmd(16, [active & 0xff, (active >> 8) & 0xff]).catch(() => {});
          } else if (this.__brand === "ninjutso" && !this.meta.legacyNinjutso) {
            await this._ninjutsoWrite(3, [active & 0xff, (active >> 8) & 0xff, 0]).catch(() => {});
          } else if (this.__brand === "gwolves") {
            await this._report8Write(0x07, 0x0c, encodeReport8Dpi(active)).catch(() => {});
          } else if (this.__brand === "pulsar" && this.meta.isProHid) {
            const list = this._state.mouseConfig.dpiList;
            const payload = [list.length & 0xff, this._state.mouseConfig.dpiLevel & 0xff];
            for (const item of list) {
              const x = Math.round(item.dpi.xDpi);
              const y = Math.round(item.dpi.yDpi ?? x);
              payload.push(x & 0xff, (x >> 8) & 0xff, y & 0xff, (y >> 8) & 0xff);
            }
            await this._pulsarProCmd(0xb1, payload).catch(() => {});
          } else if (this.__brand === "pulsar") {
            await this._report8Write(0x07, 0x0c, encodeReport8Dpi(active)).catch(() => {});
          } else if (this.__brand === "lamzu") {
            const list = this._state.mouseConfig.dpiList;
            const payload = [this._profile, list.length & 0xff];
            for (const item of list) {
              const x = Math.round(item.dpi.xDpi);
              const y = Math.round(item.dpi.yDpi ?? x);
              payload.push((x >> 8) & 0xff, x & 0xff, (y >> 8) & 0xff, y & 0xff);
            }
            await this._compxXfer(0x00, 0x01, 0x01, payload).catch(() => {});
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
        if (typeof cfg.dpiLevel === "number") {
          this._state.mouseConfig.dpiLevel = cfg.dpiLevel;
          if (!this.isDemo) {
            if (this.__brand === "ninjutso" && !this.meta.legacyNinjutso) {
              await this._ninjutsoWrite(27, [cfg.dpiLevel]).catch(() => {});
            } else if (this.__brand === "lamzu") {
              await this._compxXfer(0x00, 0x01, 0x02, [this._profile, cfg.dpiLevel]).catch(() => {});
            } else if (this.__brand === "gwolves" || (this.__brand === "pulsar" && !this.meta.isProHid)) {
              await this._report8Write(0x07, 0x04, [cfg.dpiLevel, (~cfg.dpiLevel) & 0xff]).catch(() => {});
            }
          }
        }
        if (typeof cfg.dpiTotal === "number") this._state.mouseConfig.dpiTotal = cfg.dpiTotal;
        if (Array.isArray(cfg.dpiList)) await this.setMouseDpiValues(cfg);
        return this.result(true, true);
      }

      async setMouseReportRate(cfgOrHz) {
        const raw = Number(typeof cfgOrHz === "object" ? cfgOrHz?.reportRate : cfgOrHz);
        if (!raw) return this.result(true, true);
        if (this.meta.isSlx) return this.result(true, true);
        const clamped = Math.min(Math.max(this.meta.minRate || 125, raw), this.meta.maxRate || 1000);
        this._state.mouseConfig.reportRate = clamped;
        if (!this.isDemo) {
          if (this.__brand === "finalmouse") {
            await this._finalmouseCmd(17, [clamped & 0xff, (clamped >> 8) & 0xff]).catch(() => {});
          } else if (this.__brand === "gwolves" || (this.__brand === "pulsar" && !this.meta.isProHid)) {
            const enc = clamped <= 1000 ? 1000 / clamped : (clamped / 2000) * 16;
            await this._report8Write(0x07, 0x00, [enc, (~enc) & 0xff]).catch(() => {});
          } else if (this.__brand === "pulsar" && this.meta.isProHid) {
            await this._pulsarProCmd(0xb2, [clamped & 0xff, (clamped >> 8) & 0xff]).catch(() => {});
          } else if (this.__brand === "lamzu") {
            await this._compxXfer(0x00, 0x01, 0x00, [this._profile, COMPX_POLLING_MAP[clamped] || 0x01]).catch(() => {});
          } else if (this.__brand === "ninjutso" && !this.meta.legacyNinjutso) {
            const idx = [1000, 2000, 4000, 8000].indexOf(clamped);
            if (idx >= 0) await this._ninjutsoWrite(5, [idx + 1]).catch(() => {});
          }
        }
        return this.result(true, true);
      }

      async setMouseSilentHeight(cfgOrLevel) {
        const lv = Number(typeof cfgOrLevel === "object" ? cfgOrLevel?.silentHeight : cfgOrLevel);
        if (!lv) return this.result(true, true);
        const norm = Math.max(1, Math.min(3, lv));
        this._state.mouseConfig.silentHeight = norm;
        if (!this.isDemo) {
          if (this.__brand === "mchose") {
            await this._sendMchosePerf({ lodIdx: norm - 1 }).catch(() => {});
          } else if (this.__brand === "lamzu") {
            await this._compxXfer(0x00, 0x01, 0x08, [this._profile, COMPX_LOD_MAP[norm] || 0x01]).catch(() => {});
          } else if (this.__brand === "gwolves" || (this.__brand === "pulsar" && !this.meta.isProHid)) {
            await this._report8Write(0x07, 0x0a, [norm, (~norm) & 0xff]).catch(() => {});
          } else if (this.__brand === "pulsar" && this.meta.isProHid) {
            await this._pulsarProCmd(0xb3, [norm]).catch(() => {});
          } else if (this.__brand === "ninjutso" && !this.meta.legacyNinjutso) {
            await this._ninjutsoWrite(7, [norm]).catch(() => {});
          } else if (this.__brand === "finalmouse" && !this.meta.isSlx) {
            await this._finalmouseCmd(21, [norm >= 3 ? 2 : 1]).catch(() => {});
          }
        }
        return this.result(true, true);
      }

      async _sendMchosePerf(changes = {}) {
        const mc = this._state.mouseConfig;
        const lodIdx = changes.lodIdx ?? Math.max(0, Math.min(3, (mc.silentHeight || 2) - 1));
        await this._mchoseXfer(0x11, 0x42, [
          lodIdx,
          mc.rippleCorrection ? 1 : 2,
          mc.lineCorrection ? 1 : 2,
          mc.moveSync ? 1 : 2,
          0,
          0,
          this._state.extra.mchosePerfMode || 1,
          mc.sensorAngleEnable ? 1 : 0,
          (mc.sensorAngle < 0 ? mc.sensorAngle + 256 : mc.sensorAngle) & 0xff,
        ]);
      }

      async setKeyDebounceTime(cfg) {
        const ms = Number(cfg?.keyDebounceTime);
        if (Number.isNaN(ms)) return this.result(true, true);
        this._state.mouseConfig.keyDebounceTime = ms;
        if (!this.isDemo) {
          if (this.__brand === "lamzu") await this._compxXfer(0x00, 0x00, 0x08, [this._profile, ms]).catch(() => {});
          else if (this.__brand === "gwolves") await this._report8Write(0x07, 0xa9, [ms, (~ms) & 0xff]).catch(() => {});
          else if (this.__brand === "pulsar" && this.meta.isProHid) await this._pulsarProCmd(0xc5, [ms]).catch(() => {});
        }
        return this.result(true, true);
      }

      async setMouseMoveSync(cfg) {
        const on = cfg?.moveSync ? 1 : 0;
        this._state.mouseConfig.moveSync = on;
        if (!this.isDemo) {
          if (this.__brand === "mchose") await this._sendMchosePerf().catch(() => {});
          else if (this.__brand === "lamzu") await this._compxXfer(0x00, 0x01, 0x09, [this._profile, on]).catch(() => {});
          else if (this.__brand === "gwolves" || (this.__brand === "pulsar" && !this.meta.isProHid)) await this._report8Write(0x07, 0xab, [on, (~on) & 0xff]).catch(() => {});
          else if (this.__brand === "pulsar" && this.meta.isProHid) await this._pulsarProCmd(0xb5, [on]).catch(() => {});
          else if (this.__brand === "ninjutso" && !this.meta.legacyNinjutso) await this._ninjutsoWrite(13, [on]).catch(() => {});
          else if (this.__brand === "finalmouse") await this._finalmouseCmd(18, [on]).catch(() => {});
        }
        return this.result(true, true);
      }

      async setMouseRippleCorrection(cfg) {
        const on = cfg?.rippleCorrection ? 1 : 0;
        this._state.mouseConfig.rippleCorrection = on;
        if (!this.isDemo) {
          if (this.__brand === "mchose") await this._sendMchosePerf().catch(() => {});
          else if (this.__brand === "lamzu") await this._compxXfer(0x00, 0x01, 0x0a, [this._profile, on]).catch(() => {});
          else if (this.__brand === "gwolves" || (this.__brand === "pulsar" && !this.meta.isProHid)) await this._report8Write(0x07, 0xb1, [on, (~on) & 0xff]).catch(() => {});
          else if (this.__brand === "pulsar" && this.meta.isProHid) await this._pulsarProCmd(0xb6, [on]).catch(() => {});
        }
        return this.result(true, true);
      }

      async setMouseLineCorrection(cfg) {
        const on = cfg?.lineCorrection ? 1 : 0;
        this._state.mouseConfig.lineCorrection = on;
        if (!this.isDemo) {
          if (this.__brand === "mchose") await this._sendMchosePerf().catch(() => {});
          else if (this.__brand === "lamzu") await this._compxXfer(0x00, 0x01, 0x04, [this._profile, on]).catch(() => {});
          else if (this.__brand === "gwolves" || (this.__brand === "pulsar" && !this.meta.isProHid)) await this._report8Write(0x07, 0xaf, [on, (~on) & 0xff]).catch(() => {});
          else if (this.__brand === "pulsar" && this.meta.isProHid) await this._pulsarProCmd(0xb7, [on]).catch(() => {});
        }
        return this.result(true, true);
      }

      async setMousePerformance(cfg) {
        if (typeof cfg?.sensorModel === "number") this._state.mouseConfig.sensorModel = cfg.sensorModel;
        return this.result(true, true);
      }

      async setSensorAngle(cfg) {
        if (typeof cfg?.sensorAngle === "number") {
          const deg = Math.max(-30, Math.min(30, Math.round(cfg.sensorAngle)));
          this._state.mouseConfig.sensorAngle = deg;
          this._state.mouseConfig.sensorAngleEnable = deg !== 0;
          if (!this.isDemo) {
            if (this.__brand === "mchose") await this._sendMchosePerf().catch(() => {});
            else if (this.__brand === "ninjutso" && !this.meta.legacyNinjutso) await this._ninjutsoWrite(9, [(deg < 0 ? deg + 256 : deg) & 0xff]).catch(() => {});
            else if (this.__brand === "pulsar" && this.meta.isProHid) await this._pulsarProCmd(0xb8, [(deg < 0 ? deg + 256 : deg) & 0xff]).catch(() => {});
          }
        }
        return this.result(true, true);
      }

      async setMouseSleepTime(cfg) {
        if (typeof cfg?.sleepTime === "number") {
          this._state.mouseConfig.sleepTime = cfg.sleepTime;
          const mins = Math.max(1, Math.round(cfg.sleepTime));
          if (!this.isDemo) {
            if (this.__brand === "mchose") await this._mchoseXfer(0x11, 0x0a, [1, mins]).catch(() => {});
            else if (this.__brand === "lamzu") {
              const sec = mins * 60;
              await this._compxXfer(0x00, 0x00, 0x07, [this._profile, (sec >> 8) & 0xff, sec & 0xff]).catch(() => {});
            } else if (this.__brand === "gwolves") await this._report8Write(0x07, 0xad, [mins * 6, (~(mins * 6)) & 0xff]).catch(() => {});
            else if (this.__brand === "ninjutso" && !this.meta.legacyNinjutso) await this._ninjutsoWrite(24, [mins]).catch(() => {});
          }
        }
        return this.result(true, true);
      }

      async setLightConfig() { return this.result(true, true); }

      async setBrandExtra(patch) {
        Object.assign(this._state.extra, patch);
        if (!this.isDemo) {
          if (this.__brand === "mchose" && patch.mchosePerfMode !== undefined) {
            await this._sendMchosePerf().catch(() => {});
          } else if (this.__brand === "lamzu" && patch.lamzuHyperMode !== undefined) {
            await this._compxXfer(0x00, 0x01, 0x0b, [this._profile, patch.lamzuHyperMode ? 1 : 0]).catch(() => {});
          } else if (this.__brand === "lamzu" && patch.lamzuCompMode !== undefined) {
            await this._compxXfer(0x00, 0x01, 0x13, [this._profile, patch.lamzuCompMode ? 1 : 0]).catch(() => {});
          } else if (this.__brand === "lamzu" && patch.lamzuDongleLed !== undefined) {
            await this._compxXfer(0x02, 0x02, 0x04, [this._profile, patch.lamzuDongleLed ? 1 : 0]).catch(() => {});
          } else if (this.__brand === "pulsar" && this.meta.isProHid && patch.pulsarTurbo !== undefined) {
            await this._pulsarProCmd(0xc4, [patch.pulsarTurbo ? 1 : 0]).catch(() => {});
          } else if (this.__brand === "pulsar" && this.meta.isProHid && patch.pulsarWheelAccel !== undefined) {
            await this._pulsarProCmd(0xb9, [patch.pulsarWheelAccel ? 1 : 0]).catch(() => {});
          } else if (this.__brand === "finalmouse" && patch.finalmouseTourneyScroll !== undefined) {
            await this._finalmouseCmd(23, [patch.finalmouseTourneyScroll]).catch(() => {});
          } else if (this.__brand === "finalmouse" && patch.finalmouseDongleLed !== undefined) {
            await this._finalmouseCmd(20, [patch.finalmouseDongleLed]).catch(() => {});
          } else if (this.__brand === "finalmouse" && patch.slxPawLodMm !== undefined) {
            const code = Math.max(7, Math.min(17, Math.round(patch.slxPawLodMm * 10)));
            await this._finalmouseCmd(25, [code]).catch(() => {});
          } else if (this.__brand === "finalmouse" && (patch.slxClickModeL !== undefined || patch.slxClickModeR !== undefined || patch.slxReleaseL !== undefined || patch.slxReleaseR !== undefined)) {
            const ex = this._state.extra;
            await this._finalmouseCmd(31, [ex.slxClickModeR, ex.slxClickModeL, ex.slxReleaseR, ex.slxReleaseL]).catch(() => {});
          } else if (this.__brand === "finalmouse" && (patch.slxTmrActMmL !== undefined || patch.slxTmrActMmR !== undefined || patch.slxTmrRtUmL !== undefined || patch.slxTmrRtUmR !== undefined)) {
            const ex = this._state.extra;
            const thrL = Math.max(1, Math.min(40, Math.round(ex.slxTmrActMmL * 100)));
            const thrR = Math.max(1, Math.min(40, Math.round(ex.slxTmrActMmR * 100)));
            await this._finalmouseCmd(53, [thrR & 0xff, thrR >> 8, thrL & 0xff, thrL >> 8, ex.slxTmrRtUmR & 0xff, ex.slxTmrRtUmR >> 8, ex.slxTmrRtUmL & 0xff, ex.slxTmrRtUmL >> 8]).catch(() => {});
          } else if (this.__brand === "gwolves" && patch.gwolvesPerfMode !== undefined) {
            await this._report8Write(0x07, 0xb5, [patch.gwolvesPerfMode, (~patch.gwolvesPerfMode) & 0xff]).catch(() => {});
          } else if (this.__brand === "ninjutso" && !this.meta.legacyNinjutso) {
            if (patch.ninjutsoSystemMode !== undefined) await this._ninjutsoWrite(11, [patch.ninjutsoSystemMode]).catch(() => {});
            if (patch.ninjutsoHyperClick !== undefined) await this._ninjutsoWrite(22, [patch.ninjutsoHyperClick ? 1 : 0]).catch(() => {});
            if (patch.ninjutsoSlamClick !== undefined) await this._ninjutsoWrite(41, [patch.ninjutsoSlamClick]).catch(() => {});
            if (patch.ninjutsoOpticalEngine !== undefined) await this._ninjutsoWrite(49, [patch.ninjutsoOpticalEngine]).catch(() => {});
          }
        }
        return this.result(true, true);
      }

      async setMagneticConfig(patch) {
        Object.assign(this._state.extra.magnetic, patch);
        const m = this._state.extra.magnetic;
        if (!this.isDemo && this.__brand === "gwolves") {
          await this._report8Write(0x07, 0xef, [m.leftTrigger, (~m.leftTrigger) & 0xff]).catch(() => {});
          const lrt = m.leftRtEnabled ? 0x80 | m.leftRt : m.leftRt;
          await this._report8Write(0x07, 0xf1, [lrt, (~lrt) & 0xff]).catch(() => {});
          await this._report8Write(0x07, 0xf5, [m.rightTrigger, (~m.rightTrigger) & 0xff]).catch(() => {});
          const rrt = m.rightRtEnabled ? 0x80 | m.rightRt : m.rightRt;
          await this._report8Write(0x07, 0xf7, [rrt, (~rrt) & 0xff]).catch(() => {});
        }
        return this.result(true, true);
      }

      async setKey(e) {
        const btnIdx = e?.defKey?.[1];
        if (btnIdx >= 1 && btnIdx <= this._state.buttons.length && Array.isArray(e?.changeKey)) {
          this._state.buttons[btnIdx - 1].changeKey = [...e.changeKey];
          if (!this.isDemo && this.__brand === "mchose") {
            await this._mchoseXfer(0x11, 0x52, [btnIdx - 1, 0, e.changeKey[0] || 0, 0, 0, e.changeKey[1] || 0]).catch(() => {});
          }
        }
        return this.result(true, true);
      }

      async resetDevice() {
        return this.result(true, true);
      }
    };
  }

  function makeBrandFilter(I, meta, isDemo = false) {
    const VendorMouseController = buildBrandControllerClass(I);
    const { qo, No, Ar, MW } = I;
    const label = isDemo ? `${meta.name} (Demo)` : meta.name;
    return {
      controller: VendorMouseController,
      meta: { deviceType: qo.MOUSE, solutionProvider: No.WAIZOWL },
      filters: [
        {
          vendorId: meta.vid,
          productId: meta.pid,
          custom: {
            name: label,
            deviceName: label,
            title: label,
            sensor: meta.sensor,
            mouseCidMid: `${meta.brand.toUpperCase()},${meta.pid.toString(16)}`,
            deviceFeatures: buildFeatures(Ar, meta),
            skin: [MW(qo.MOUSE)],
            firmwareMark: `${meta.brand}-${meta.pid.toString(16)}`,
            isDemo: !!isDemo,
          },
        },
      ],
    };
  }

  window.__atkRegisterBrands = () => {
    const I = window.__atkInternals;
    if (!I || window.__atkBrandsRegistered) return;
    window.__atkBrandsRegistered = true;

    const { qo, No, Ar, MW } = I;
    const VendorMouseController = buildBrandControllerClass(I);
    const allFilters = BRAND_MODELS.map((m) => ({
      vendorId: m.vid,
      productId: m.pid,
      custom: {
        name: m.name,
        deviceName: m.name,
        title: m.name,
        sensor: m.sensor,
        mouseCidMid: `${m.brand.toUpperCase()},${m.pid.toString(16)}`,
        deviceFeatures: buildFeatures(Ar, m),
        skin: [MW(qo.MOUSE)],
        firmwareMark: `${m.brand}-${m.pid.toString(16)}`,
      },
    }));

    const brandGroup = {
      controller: VendorMouseController,
      meta: { deviceType: qo.MOUSE, solutionProvider: No.WAIZOWL },
      filters: allFilters,
    };
    I.pge.push(brandGroup);

    const origGetFilter = I.gm.getFilter.bind(I.gm);
    I.gm.getFilter = (dev) => {
      const hit = origGetFilter(dev);
      if (hit) return hit;
      if (dev && (BRAND_VIDS.has(dev.vendorId) || BRAND_MODELS.some((m) => m.vid === dev.vendorId && m.pid === dev.productId))) {
        return brandGroup;
      }
      return undefined;
    };
  };

  const brandDemoEndpoints = new Map();
  window.__atkToggleBrandDemo = async (brandId, pid = null) => {
    const I = window.__atkInternals;
    if (!I) return false;
    const store = I.ERa();
    const key = pid ? `${brandId}-${pid}` : brandId;
    const existing = brandDemoEndpoints.get(key);
    if (existing) {
      try { store.removeDevice(existing); } catch (_) {}
      const idx = I.gm.deviceHidList.findIndex((d) => d.endpointPath === existing);
      if (idx !== -1) I.gm.deviceHidList.splice(idx, 1);
      brandDemoEndpoints.delete(key);
      return false;
    }
    const meta =
      (pid && BRAND_MODELS.find((m) => m.brand === brandId && m.pid === pid)) ||
      BRAND_MODELS.find((m) => m.brand === brandId) ||
      BRAND_MODELS[0];
    const mockDev = {
      __isDemoMock: true,
      vendorId: meta.vid,
      productId: meta.pid,
      productName: `${meta.name} (Demo)`,
      opened: true,
      collections: [{ usagePage: 0xff01, usage: 1 }],
      async open() {},
      async close() {},
      async sendReport() {},
      async sendFeatureReport() {},
      async receiveFeatureReport() { return new DataView(new ArrayBuffer(64)); },
      addEventListener() {},
      removeEventListener() {},
    };
    const filter = makeBrandFilter(I, meta, true);
    const pmInst = new I.pm(mockDev, filter);
    brandDemoEndpoints.set(key, pmInst.endpointPath);
    I.gm.deviceHidList.push(pmInst);
    try {
      await store.setDeviceByDeviceHid(pmInst);
    } catch (err) {
      console.error(`[${brandId} Demo]`, err);
    }
    setTimeout(syncBrandCards, 250);
    return true;
  };

  function createBrandOptionCard({ id, title, desc, options, activeVal, onSelect }) {
    const card = document.createElement("div");
    card.id = id;
    card.className = "atk-card brand-extra-card";
    card.style.cssText =
      "background:var(--color-background-card,rgba(255,255,255,0.06));backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:18px 20px;color:var(--color-text-primary-85,#fff);display:flex;flex-direction:column;gap:12px;width:100%;box-sizing:border-box;";
    const hdr = document.createElement("div");
    hdr.style.cssText = "font-size:14px;font-weight:600;";
    hdr.textContent = title;
    card.appendChild(hdr);

    const row = document.createElement("div");
    row.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;width:100%;";
    const btns = [];
    const paint = (cur) => {
      btns.forEach(({ el, val }) => {
        const active = val === cur;
        el.setAttribute("aria-pressed", active ? "true" : "false");
        el.style.background = active ? "#ffffff" : "rgba(255,255,255,0.07)";
        el.style.color = active ? "#111111" : "var(--color-text-primary-85,#e5e5e5)";
      });
    };
    for (const opt of options) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = opt.label;
      btn.style.cssText =
        "flex:1 1 auto;min-width:68px;padding:9px 14px;border-radius:8px;border:1px solid rgba(255,255,255,0.08);font-size:13px;font-weight:600;cursor:pointer;transition:all .15s ease;font-family:inherit;";
      btn.addEventListener("click", async () => {
        paint(opt.value);
        await onSelect(opt.value);
      });
      btns.push({ el: btn, val: opt.value });
      row.appendChild(btn);
    }
    paint(activeVal);
    card.appendChild(row);
    if (desc) {
      const d = document.createElement("div");
      d.style.cssText = "font-size:12px;line-height:1.45;color:var(--color-text-primary-55,rgba(255,255,255,0.58));";
      d.textContent = desc;
      card.appendChild(d);
    }
    return card;
  }

  function applySupportedPollingFilter(perfRate, minHz, maxHz) {
    if (!perfRate) return;
    const rateLabelToHz = { "125": 125, "250": 250, "500": 500, "1K": 1000, "2K": 2000, "4K": 4000, "8K": 8000 };
    perfRate.querySelectorAll("div, button, span").forEach((el) => {
      const txt = el.childNodes.length === 1 ? el.textContent?.trim() : null;
      const hz = txt ? rateLabelToHz[txt] : undefined;
      if (hz && el.parentElement) {
        const box = el.closest("[class*='item'], [class*='option']") || el;
        if (hz < minHz || hz > maxHz) {
          box.style.opacity = "0.28";
          box.style.pointerEvents = "none";
        }
      }
    });
  }

  function syncBrandCards() {
    const ctrl = window.__atkInternals?.gm?.getCurrentApi?.();
    if (!ctrl || !ctrl.__isVendorMouse) {
      document.querySelectorAll(".brand-extra-card").forEach((el) => el.remove());
      const pr = document.getElementById("performance-setting-polling-rate");
      if (pr) pr.style.display = "";
      return;
    }

    // Hide Parameter Settings cards unsupported by that brand's web driver
    const hideParamIds = ["params-setting-bhop", "params-setting-speed-click"];
    if (ctrl.__brand !== "lamzu") hideParamIds.push("params-setting-dongle-light");
    if (ctrl.__brand === "aula") {
      hideParamIds.push("params-setting-silence-height", "params-setting-sensor-power-time", "params-setting-debounce-delay");
    } else if (ctrl.__brand === "finalmouse" || ctrl.__brand === "ninjutso") {
      hideParamIds.push("params-setting-debounce-delay");
      if (ctrl.__brand === "finalmouse") hideParamIds.push("params-setting-sensor-power-time");
      if (ctrl.meta?.isSlx) hideParamIds.push("params-setting-silence-height");
    }
    hideParamIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.style.display = "none";
    });

    const perfRate = document.getElementById("performance-setting-polling-rate");
    if (!perfRate) return;

    if (ctrl.meta?.isSlx) {
      perfRate.style.display = "none";
      const leftCol = perfRate.parentElement;
      if (leftCol && !document.getElementById("brand-slx-polling")) {
        const pollCard = document.createElement("div");
        pollCard.id = "brand-slx-polling";
        pollCard.className = "atk-card brand-extra-card";
        pollCard.style.cssText =
          "background:var(--color-background-card,rgba(255,255,255,0.06));backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:18px 20px;color:var(--color-text-primary-85,#fff);display:flex;justify-content:space-between;align-items:center;gap:12px;width:100%;box-sizing:border-box;";
        pollCard.innerHTML = `
          <div>
            <div style="font-size:14px;font-weight:600;">Polling Rate</div>
            <div style="font-size:12px;opacity:0.65;margin-top:2px;">Starlight X uses fixed PerfectPolling (not adjustable).</div>
          </div>
          <span style="padding:6px 12px;border-radius:8px;background:#ffffff;color:#111111;font-size:12px;font-weight:700;">8K Fixed</span>
        `;
        leftCol.appendChild(pollCard);
      }
    } else {
      applySupportedPollingFilter(perfRate, ctrl.meta?.minRate || 125, ctrl.meta?.maxRate || 8000);
    }

    if (document.querySelector(".brand-extra-card:not(#brand-slx-polling)")) return;
    const rightCol = perfRate.parentElement?.parentElement?.nextElementSibling;
    if (!rightCol) return;
    rightCol.style.justifyContent = "flex-start";
    rightCol.style.overflowY = "auto";
    rightCol.style.maxHeight = "calc(100vh - 100px)";
    rightCol.style.paddingRight = "4px";

    const ex = ctrl._state.extra;
    if (ctrl.__brand === "mchose") {
      rightCol.appendChild(
        createBrandOptionCard({
          id: "brand-mchose-perf",
          title: "MCHOSE Performance Mode",
          desc: "M HUB 3-tier sensor mode: Performance, eSports, or Ultra.",
          options: [
            { label: "Performance", value: 1 },
            { label: "eSports", value: 2 },
            { label: "Ultra", value: 3 },
          ],
          activeVal: ex.mchosePerfMode,
          onSelect: (v) => ctrl.setBrandExtra({ mchosePerfMode: v }),
        })
      );
    } else if (ctrl.__brand === "lamzu") {
      rightCol.appendChild(
        createBrandOptionCard({
          id: "brand-lamzu-comp",
          title: "LAMZU Competition / Hyper Mode",
          desc: "Aurora high-speed sensor & CompX RF competitive optimization.",
          options: [{ label: "Off", value: 0 }, { label: "On", value: 1 }],
          activeVal: ex.lamzuCompMode,
          onSelect: (v) => ctrl.setBrandExtra({ lamzuCompMode: v }),
        })
      );
      rightCol.appendChild(
        createBrandOptionCard({
          id: "brand-lamzu-led",
          title: "Dongle LED",
          desc: "Toggle LAMZU 8K receiver indicator LED.",
          options: [{ label: "Off", value: 0 }, { label: "On", value: 1 }],
          activeVal: ex.lamzuDongleLed,
          onSelect: (v) => ctrl.setBrandExtra({ lamzuDongleLed: v }),
        })
      );
    } else if (ctrl.__brand === "pulsar") {
      rightCol.appendChild(
        createBrandOptionCard({
          id: "brand-pulsar-turbo",
          title: "Pulsar Turbo Mode",
          desc: "Bibimbap XS-1 high-speed sensor & low-latency wireless mode.",
          options: [{ label: "Off", value: 0 }, { label: "On", value: 1 }],
          activeVal: ex.pulsarTurbo,
          onSelect: (v) => ctrl.setBrandExtra({ pulsarTurbo: v }),
        })
      );
      rightCol.appendChild(
        createBrandOptionCard({
          id: "brand-pulsar-wheel",
          title: "Wheel Acceleration",
          desc: "Dynamic scroll wheel acceleration curve.",
          options: [{ label: "Off", value: 0 }, { label: "On", value: 1 }],
          activeVal: ex.pulsarWheelAccel,
          onSelect: (v) => ctrl.setBrandExtra({ pulsarWheelAccel: v }),
        })
      );
    } else if (ctrl.__brand === "gwolves") {
      rightCol.appendChild(
        createBrandOptionCard({
          id: "brand-gwolves-perf",
          title: "G-Wolves Performance Mode",
          desc: "High-speed sensor & 8K RF polling stability mode (mouse.fit).",
          options: [{ label: "Low Power", value: 0 }, { label: "High Perf", value: 1 }],
          activeVal: ex.gwolvesPerfMode,
          onSelect: (v) => ctrl.setBrandExtra({ gwolvesPerfMode: v }),
        })
      );
    } else if (ctrl.__brand === "ninjutso") {
      rightCol.appendChild(
        createBrandOptionCard({
          id: "brand-ninjutso-sys",
          title: "NinjaForce System Mode",
          desc: "Sora / TEN sensor power & scan rate profile.",
          options: [
            { label: "High Speed", value: 0 },
            { label: "Competitive", value: 1 },
            { label: "Ultra", value: 2 },
          ],
          activeVal: ex.ninjutsoSystemMode,
          onSelect: (v) => ctrl.setBrandExtra({ ninjutsoSystemMode: v }),
        })
      );
      rightCol.appendChild(
        createBrandOptionCard({
          id: "brand-ninjutso-hyper",
          title: "Ninjutso Hyper Click",
          desc: "Ultra-low click latency response mode for Sora / TEN.",
          options: [{ label: "Off", value: 0 }, { label: "On", value: 1 }],
          activeVal: ex.ninjutsoHyperClick,
          onSelect: (v) => ctrl.setBrandExtra({ ninjutsoHyperClick: v }),
        })
      );
      rightCol.appendChild(
        createBrandOptionCard({
          id: "brand-ninjutso-slam",
          title: "Slam Click Prevention",
          desc: "3-step threshold filter preventing accidental slam clicks.",
          options: [
            { label: "Low", value: 0 },
            { label: "Medium", value: 1 },
            { label: "High", value: 2 },
          ],
          activeVal: ex.ninjutsoSlamClick,
          onSelect: (v) => ctrl.setBrandExtra({ ninjutsoSlamClick: v }),
        })
      );
      rightCol.appendChild(
        createBrandOptionCard({
          id: "brand-ninjutso-optical",
          title: "Optical Engine",
          desc: "NinjaForce sensor surface tracking profile (Standard / Burst).",
          options: [
            { label: "Standard", value: 0 },
            { label: "Burst", value: 1 },
          ],
          activeVal: ex.ninjutsoOpticalEngine,
          onSelect: (v) => ctrl.setBrandExtra({ ninjutsoOpticalEngine: v }),
        })
      );
    } else if (ctrl.__brand === "finalmouse") {
      rightCol.appendChild(
        createBrandOptionCard({
          id: "brand-fm-tourney",
          title: "Tournament Scroll Mode",
          desc: "XPanel anti-accidental scroll modes (Off / 1 / 2 / 3).",
          options: [
            { label: "Off", value: 0 },
            { label: "Mode 1", value: 1 },
            { label: "Mode 2", value: 2 },
            { label: "Mode 3", value: 3 },
          ],
          activeVal: ex.finalmouseTourneyScroll,
          onSelect: (v) => ctrl.setBrandExtra({ finalmouseTourneyScroll: v }),
        })
      );
      rightCol.appendChild(
        createBrandOptionCard({
          id: "brand-fm-led",
          title: "Dongle LED Mode",
          desc: "Finalmouse ULX / SLX receiver lighting mode.",
          options: [
            { label: "Off", value: 0 },
            { label: "Steady", value: 1 },
            { label: "Breathing", value: 2 },
          ],
          activeVal: ex.finalmouseDongleLed,
          onSelect: (v) => ctrl.setBrandExtra({ finalmouseDongleLed: v }),
        })
      );
    }

    if (ctrl.meta?.isSlx) {
      const slxCard = document.createElement("div");
      slxCard.id = "brand-magnetic-card";
      slxCard.className = "atk-card brand-extra-card";
      slxCard.style.cssText =
        "background:var(--color-background-card,rgba(255,255,255,0.06));backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:18px 20px;color:var(--color-text-primary-85,#fff);display:flex;flex-direction:column;gap:12px;width:100%;box-sizing:border-box;";
      const renderSlx = () => {
        const e = ctrl._state.extra;
        const sideHtml = (label, modeKey, relKey, actKey, rtKey) => `
          <div style="flex:1 1 210px;padding:11px;border-radius:8px;background:rgba(255,255,255,0.04);display:flex;flex-direction:column;gap:8px;font-size:12px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span style="font-weight:600;">${label}</span>
              <button type="button" data-slx-mode="${modeKey}" style="cursor:pointer;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:600;border:1px solid rgba(255,255,255,0.14);background:${e[modeKey] === 1 ? "#ffffff" : "rgba(255,255,255,0.07)"};color:${e[modeKey] === 1 ? "#111111" : "#e5e5e5"};font-family:inherit;">
                ${e[modeKey] === 1 ? "TMR Analog" : "Mechanical"}
              </button>
            </div>
            <label style="display:flex;flex-direction:column;gap:3px;opacity:${e[modeKey] === 1 ? "1" : "0.45"};">
              <div style="display:flex;justify-content:space-between;"><span>Actuation</span><span>${e[actKey].toFixed(2)} mm</span></div>
              <input type="range" min="0.01" max="0.40" step="0.01" value="${e[actKey]}" data-slx-act="${actKey}" style="width:100%;accent-color:#fff;cursor:pointer;" />
            </label>
            <label style="display:flex;flex-direction:column;gap:3px;opacity:${e[modeKey] === 1 ? "1" : "0.45"};">
              <div style="display:flex;justify-content:space-between;"><span>Rapid Trigger</span><span>${e[rtKey]} µm</span></div>
              <input type="range" min="150" max="250" step="10" value="${e[rtKey]}" data-slx-rt="${rtKey}" style="width:100%;accent-color:#fff;cursor:pointer;" />
            </label>
            <div style="display:flex;gap:4px;align-items:center;justify-content:space-between;">
              <span style="opacity:0.75;">Release</span>
              <div style="display:flex;gap:4px;">
                ${["Normal", "Early", "Late"].map((rl, idx) => `<button type="button" data-slx-rel="${relKey}:${idx}" style="cursor:pointer;padding:3px 7px;border-radius:6px;font-size:11px;border:1px solid rgba(255,255,255,0.1);background:${e[relKey] === idx ? "#ffffff" : "rgba(255,255,255,0.07)"};color:${e[relKey] === idx ? "#111111" : "#e5e5e5"};font-family:inherit;">${rl}</button>`).join("")}
              </div>
            </div>
          </div>
        `;
        slxCard.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:14px;font-weight:600;">SLX TMR Analog &amp; PAW LOD</span>
            <span style="font-size:11px;opacity:0.7;">cmd 25 / 31 / 53</span>
          </div>
          <label style="display:flex;flex-direction:column;gap:4px;font-size:12px;">
            <div style="display:flex;justify-content:space-between;"><span>PAW Lift-Off Distance</span><span style="font-weight:600;">${e.slxPawLodMm.toFixed(1)} mm</span></div>
            <input type="range" min="0.7" max="1.7" step="0.1" value="${e.slxPawLodMm}" data-slx-lod="1" style="width:100%;accent-color:#fff;cursor:pointer;" />
          </label>
          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            ${sideHtml("Left Click (M1)", "slxClickModeL", "slxReleaseL", "slxTmrActMmL", "slxTmrRtUmL")}
            ${sideHtml("Right Click (M2)", "slxClickModeR", "slxReleaseR", "slxTmrActMmR", "slxTmrRtUmR")}
          </div>
        `;
        slxCard.querySelector("[data-slx-lod]")?.addEventListener("input", async (ev) => {
          await ctrl.setBrandExtra({ slxPawLodMm: Number(ev.target.value) });
          renderSlx();
        });
        slxCard.querySelectorAll("[data-slx-mode]").forEach((btn) => {
          btn.addEventListener("click", async () => {
            const k = btn.getAttribute("data-slx-mode");
            await ctrl.setBrandExtra({ [k]: e[k] === 1 ? 0 : 1 });
            renderSlx();
          });
        });
        slxCard.querySelectorAll("[data-slx-rel]").forEach((btn) => {
          btn.addEventListener("click", async () => {
            const [k, v] = btn.getAttribute("data-slx-rel").split(":");
            await ctrl.setBrandExtra({ [k]: Number(v) });
            renderSlx();
          });
        });
        slxCard.querySelectorAll("[data-slx-act]").forEach((inp) => {
          inp.addEventListener("input", async () => {
            await ctrl.setBrandExtra({ [inp.getAttribute("data-slx-act")]: Number(inp.value) });
            renderSlx();
          });
        });
        slxCard.querySelectorAll("[data-slx-rt]").forEach((inp) => {
          inp.addEventListener("input", async () => {
            await ctrl.setBrandExtra({ [inp.getAttribute("data-slx-rt")]: Number(inp.value) });
            renderSlx();
          });
        });
      };
      renderSlx();
      rightCol.appendChild(slxCard);
    } else if (ex.magnetic?.supported) {
      const magCard = document.createElement("div");
      magCard.id = "brand-magnetic-card";
      magCard.className = "atk-card brand-extra-card";
      magCard.style.cssText =
        "background:var(--color-background-card,rgba(255,255,255,0.06));backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:18px 20px;color:var(--color-text-primary-85,#fff);display:flex;flex-direction:column;gap:12px;width:100%;box-sizing:border-box;";
      const renderMag = () => {
        const m = ctrl._state.extra.magnetic;
        magCard.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:14px;font-weight:600;">Magnetic Switch Clicks</span>
            <span style="font-size:11px;opacity:0.7;">M1 / M2</span>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            <div style="flex:1 1 200px;padding:10px;border-radius:8px;background:rgba(255,255,255,0.04);display:flex;flex-direction:column;gap:8px;font-size:12px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span style="font-weight:600;">Left Click (M1)</span>
                <button type="button" data-mag-toggle="leftRtEnabled" style="cursor:pointer;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:600;border:1px solid rgba(255,255,255,0.14);background:${m.leftRtEnabled ? "#fff" : "rgba(255,255,255,0.07)"};color:${m.leftRtEnabled ? "#111" : "#e5e5e5"};font-family:inherit;">RT: ${m.leftRtEnabled ? "ON" : "OFF"}</button>
              </div>
              <label style="display:flex;flex-direction:column;gap:3px;">
                <div style="display:flex;justify-content:space-between;"><span>Actuation</span><span>Lv ${m.leftTrigger} / 20</span></div>
                <input type="range" min="1" max="20" value="${m.leftTrigger}" data-mag="leftTrigger" style="width:100%;accent-color:#fff;cursor:pointer;" />
              </label>
              <label style="display:flex;flex-direction:column;gap:3px;opacity:${m.leftRtEnabled ? "1" : "0.45"};">
                <div style="display:flex;justify-content:space-between;"><span>Rapid Trigger</span><span>Lv ${m.leftRt} / 10</span></div>
                <input type="range" min="1" max="10" value="${m.leftRt}" data-mag="leftRt" style="width:100%;accent-color:#fff;cursor:pointer;" />
              </label>
            </div>
            <div style="flex:1 1 200px;padding:10px;border-radius:8px;background:rgba(255,255,255,0.04);display:flex;flex-direction:column;gap:8px;font-size:12px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span style="font-weight:600;">Right Click (M2)</span>
                <button type="button" data-mag-toggle="rightRtEnabled" style="cursor:pointer;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:600;border:1px solid rgba(255,255,255,0.14);background:${m.rightRtEnabled ? "#fff" : "rgba(255,255,255,0.07)"};color:${m.rightRtEnabled ? "#111" : "#e5e5e5"};font-family:inherit;">RT: ${m.rightRtEnabled ? "ON" : "OFF"}</button>
              </div>
              <label style="display:flex;flex-direction:column;gap:3px;">
                <div style="display:flex;justify-content:space-between;"><span>Actuation</span><span>Lv ${m.rightTrigger} / 20</span></div>
                <input type="range" min="1" max="20" value="${m.rightTrigger}" data-mag="rightTrigger" style="width:100%;accent-color:#fff;cursor:pointer;" />
              </label>
              <label style="display:flex;flex-direction:column;gap:3px;opacity:${m.rightRtEnabled ? "1" : "0.45"};">
                <div style="display:flex;justify-content:space-between;"><span>Rapid Trigger</span><span>Lv ${m.rightRt} / 10</span></div>
                <input type="range" min="1" max="10" value="${m.rightRt}" data-mag="rightRt" style="width:100%;accent-color:#fff;cursor:pointer;" />
              </label>
            </div>
          </div>
        `;
        magCard.querySelectorAll("[data-mag-toggle]").forEach((btn) => {
          btn.addEventListener("click", async () => {
            const k = btn.getAttribute("data-mag-toggle");
            await ctrl.setMagneticConfig({ [k]: !m[k] });
            renderMag();
          });
        });
        magCard.querySelectorAll("input[data-mag]").forEach((inp) => {
          inp.addEventListener("input", async () => {
            const k = inp.getAttribute("data-mag");
            await ctrl.setMagneticConfig({ [k]: Number(inp.value) });
            renderMag();
          });
        });
      };
      renderMag();
      rightCol.appendChild(magCard);
    }
  }

  window.addEventListener("load", () => {
    let timer = null;
    const obs = new MutationObserver(() => {
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        try {
          syncBrandCards();
        } catch (_) {}
      }, 120);
    });
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();
