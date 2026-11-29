(() => {
  if (window.top !== window || window.__atkWlmouseNative) return;
  window.__atkWlmouseNative = true;

  const VID = 0x36a7;
  const DONGLE_1K_PID = 0xa882;
  const DEFAULT_COLORS = [
    { r: 255, g: 0, b: 0 },
    { r: 0, g: 0, b: 255 },
    { r: 0, g: 255, b: 0 },
    { r: 255, g: 0, b: 255 },
    { r: 255, g: 255, b: 0 },
    { r: 255, g: 255, b: 255 },
  ];
  const DEFAULT_DPI = [400, 800, 1600, 3200, 6400, 12800];
  const POLLING_TO_CODE = { 1000: 1, 500: 2, 250: 4, 125: 8, 2000: 16, 4000: 32, 8000: 64 };
  const CODE_TO_POLLING = { 1: 1000, 2: 500, 4: 250, 8: 125, 16: 1000, 32: 4000, 64: 8000 };

  // Official WLMOUSE models from https://gm.wlmouse.gg/Config/env-models.json
  const WL_MODELS = [
    ["HUAN",           0xa864, 0xa863, 30000, [0.7, 1, 2], 1, 1, 1, 1, 0, 1, 6],
    ["HUAN M",         0xa859, 0xa863, 50000, [0.7, 1, 2], 1, 1, 1, 1, 0, 1, 6],
    ["BEAST MIAO",     0xa867, 0xa866, 30000, [0.7, 1, 2], 1, 1, 1, 1, 0, 1, 6],
    ["STRIDER",        0xa873, 0xa872, 30000, [0.7, 1, 2], 1, 1, 1, 1, 0, 1, 6],
    ["YING",           0xa875, 0xa874, 30000, [0.7, 1, 2], 1, 1, 1, 1, 0, 1, 6],
    ["SWORD X",        0xa879, 0xa878, 30000, [0.7, 1, 2], 1, 1, 1, 1, 0, 1, 6],
    ["BEAST MINI",     0xa886, 0xa885, 26000, [1, 2],      1, 1, 1, 1, 0, 1, 6],
    ["BEAST MINI PRO", 0xa869, 0xa868, 30000, [0.7, 1, 2], 1, 1, 1, 1, 0, 1, 6],
    ["BEAST MAX",      0xa881, 0xa880, 30000, [0.7, 1, 2], 1, 1, 1, 1, 0, 1, 6],
    ["BEAST X",        0xa884, 0xa883, 26000, [1, 2],      1, 1, 1, 1, 0, 1, 6],
    ["BEAST X PRO",    0xa871, 0xa870, 30000, [0.7, 1, 2], 1, 1, 1, 1, 0, 1, 6],
    ["BEAST G",        0xa861, 0xa860, 30000, [0.7, 1, 2], 1, 1, 1, 1, 0, 1, 6],
    ["BEAST X V2",     0xa857, 0xa856, 50000, [0.7, 1, 2], 1, 1, 1, 1, 0, 1, 6],
  ];

  function findModelByPid(pid) {
    for (const row of WL_MODELS) {
      if (row[1] === pid) return { row, isWireless: false };
      if (row[2] === pid) return { row, isWireless: true };
    }
    if (pid === DONGLE_1K_PID) return { row: WL_MODELS[10], isWireless: true };
    return { row: WL_MODELS[10], isWireless: false };
  }

  function buildFeatures(Ar, row) {
    const [, , , , , hyper, angle, dpiXY, , dpiRgb] = row;
    return {
      [Ar.XyDpi]: !!dpiXY,
      [Ar.SensorAngle]: !!angle,
      [Ar.AthleticsMax]: !!hyper,
      [Ar.DpiRgb]: !!dpiRgb,
      [Ar.FarDistance]: false,
      [Ar.BottomButton]: false,
      [Ar.MouseBhop]: false,
      [Ar.ScrollReverse]: false,
      [Ar.FastTrigger]: false,
      sensorCenterPoint: false,
      dynamicSensitivity: false,
    };
  }

  function lodMmToEnum(mm) {
    const v = Number(mm);
    if (v > 0 && v < 0.9) return 3; // 0.7mm
    if (v >= 1.5) return 2; // 2mm
    return 1; // 1mm
  }

  function lodEnumToMm(en) {
    if (en === 3) return 0.7;
    if (en === 2) return 2;
    return 1;
  }
  function encodeLodByte(mm) {
    const v = Number(mm);
    if (v > 1 && v < 2) return ((Math.floor(v) << 4) | Math.round((v * 10) % 10)) & 0xff;
    if (v < 1) return (Math.round(v * 10) | 128) & 0xff;
    return Math.round(v) & 0xff;
  }

  function decodeLodByte(b) {
    if ((b & 128) !== 0) return Number(((b & 127) / 10).toFixed(1));
    if (b >= 16) return Number((((b >> 4) * 10 + (b & 15)) / 10).toFixed(1));
    return b === 0 ? 1 : b;
  }

  function buildWlmouseControllerClass(I) {
    if (window.__AtkWlmouseController) return window.__AtkWlmouseController;
    const { XV, Xo } = I;

    class WlmouseController extends XV {
      static __isHidFactory = true;

      constructor(device, endpointOrCustom) {
        super(device, typeof endpointOrCustom === "object" ? endpointOrCustom : undefined);
        this.__isWlmouse = true;
        this._hidDevice = device;
        this._isReal = !!(device && !device.__isDemoMock && typeof device.sendFeatureReport === "function");
        this._pid = device?.productId ?? 0xa870;
        const found = findModelByPid(this._pid);
        this._model = found.row;
        this._isWireless = found.isWireless;
        this._isNew = !!found.row[10];
        this._profile = 0;
        this._hidIndex = 0;

        this.buttonKeys = ["left", "right", "center", "side1", "side2"];
        this.buttonKeysValue = [
          [0, 1, 1, 0, 0],
          [0, 2, 1, 1, 0],
          [0, 3, 1, 2, 0],
          [0, 4, 1, 3, 0],
          [0, 5, 1, 4, 0],
        ];
        this._state = {
          connectType: this._isWireless ? Xo.dongle8K : Xo.wired8K,
          onboard: 0,
          version: this._isReal ? "1.0.0.0" : "Demo 1.0.0",
          battery: { battery: 0, power: 92 },
          mouseConfig: {
            reportRate: this._isWireless ? 4000 : 1000,
            moveSync: 1,
            lineCorrection: 0,
            rippleCorrection: 0,
            keyDebounceTime: 4,
            sensorModel: 0,
            silentHeight: lodMmToEnum(found.row[4][0] ?? 1),
            sleepTime: 1,
            hyperMode: 0,
            trackingMode: 0,
            scrollHp: 0,
            dongleLightMode: 1,
            sensorAngleEnable: true,
            sensorAngle: 0,
            dpiLevel: 1,
            dpiTotal: 4,
            dpiList: DEFAULT_DPI.slice(0, found.row[11]).map((v, i) => ({
              dpi: { xDpi: v, yDpi: v },
              color: { ...DEFAULT_COLORS[i % DEFAULT_COLORS.length] },
            })),
            receiveVersion: "1.0.0.0",
          },
          buttons: [
            { label: "left", defaultLabel: "left", defaultKey: [0, 1, 1, 0, 0], changeKey: [0, 1, 1, 0, 0] },
            { label: "right", defaultLabel: "right", defaultKey: [0, 2, 1, 1, 0], changeKey: [0, 2, 1, 1, 0] },
            { label: "center", defaultLabel: "center", defaultKey: [0, 3, 1, 2, 0], changeKey: [0, 3, 1, 2, 0] },
            { label: "side1", defaultLabel: "side1", defaultKey: [0, 4, 1, 3, 0], changeKey: [0, 4, 1, 3, 0] },
            { label: "side2", defaultLabel: "side2", defaultKey: [0, 5, 1, 4, 0], changeKey: [0, 5, 1, 4, 0] },
          ],
        };
      }

      isConnected() {
        return !!(this._hidDevice && (this._hidDevice.opened || this._hidDevice.__isDemoMock)) || !!this._custom?.isDemo;
      }

      async destroy() {
        try {
          if (this._isReal && this._hidDevice.opened) await this._hidDevice.close();
        } catch (_) {}
      }

      async _xfer(bytes, delayMs = 30) {
        if (!this._isReal) return new Uint8Array(64);
        if (!this._hidDevice.opened) await this._hidDevice.open();
        const pkt = new Uint8Array(64);
        pkt.set(bytes);
        await this._hidDevice.sendFeatureReport(0, pkt);
        await new Promise((r) => setTimeout(r, delayMs));
        const dv = await this._hidDevice.receiveFeatureReport(0);
        const rx = new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength);
        if (rx[0] === 0xa1) this._hidIndex = 1;
        else if (rx[1] === 0xa1) this._hidIndex = 0;
        return rx;
      }

      _at(rx, idx) {
        return rx[idx - this._hidIndex] ?? 0;
      }

      async getMouseInfo() {
        if (this._isReal) {
          try {
            const rx = await this._xfer([0, 0, 2, 2, 0, 131], 80);
            const chg = this._at(rx, 7);
            const pct = this._at(rx, 8);
            if (pct > 0 && pct <= 100) this._state.battery = { battery: chg ? 1 : 0, power: pct };
          } catch (_) {}
        }
        return this.result(true, { connectType: this._state.connectType, battery: this._state.battery });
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

      async getPowerInfo() {
        const { data } = await this.getMouseInfo();
        return this.result(true, data.battery);
      }

      async fetchControlData() { return {}; }
      async fetchControlPerformance() { return {}; }
      async fetchControlDpi() { return {}; }
      async transferForResult() { return this.result(true, new ArrayBuffer(64)); }

      async getVersion() {
        return this.result(true, this._state.version);
      }

      async getProfile() {
        return this.result(true, this._profile);
      }

      async getCurrentKeyMatrix() {
        return this.result(true, [[this._state.buttons.map((b) => ({ ...b }))]]);
      }

      async getMouseFunction() {
        return this.result(true, { ...this._state.mouseConfig });
      }

      async getDeviceData(progressCb) {
        if (typeof progressCb === "function") progressCb(10);
        if (this._isReal) {
          await this._syncFromHardware();
        }
        if (typeof progressCb === "function") progressCb(100);
        const name = this._custom?.name || `WLMOUSE ${this._model[0]}`;
        return this.result(true, {
          keyActions: [[this._state.buttons.map((b) => ({ ...b }))]],
          deviceConfig: {
            connectType: this._state.connectType,
            onboard: this._profile,
            version: this._state.version,
            device_name: name,
            mouseConfig: { ...this._state.mouseConfig },
          },
        });
      }

      async _syncFromHardware() {
        const p = this._profile;
        const mc = this._state.mouseConfig;
        try {
          const rx = await this._xfer([0, 0, 2, 2, 1, 128, this._isNew ? p : 0]);
          const hz = CODE_TO_POLLING[this._at(rx, 8)];
          if (hz) mc.reportRate = hz;
        } catch (_) {}
        try {
          const rx = await this._xfer([0, 0, 2, 2, 0, 136, p]);
          if (rx.length >= 9) mc.keyDebounceTime = this._at(rx, 8);
        } catch (_) {}
        try {
          const rx = await this._xfer([0, 0, 2, 3, 1, 136, this._isNew ? p : 0]);
          const mm = decodeLodByte(this._at(rx, 8));
          if (mm > 0 && mm <= 3) mc.silentHeight = lodMmToEnum(mm);
        } catch (_) {}
        try {
          const rx = await this._xfer([0, 0, 2, 2, 1, 137, this._isNew ? p : 0]);
          mc.moveSync = this._at(rx, 8) === 1 ? 1 : 0;
        } catch (_) {}
        try {
          const rx = await this._xfer([0, 0, 2, 2, 1, 132, this._isNew ? p : 0]);
          mc.lineCorrection = this._at(rx, 8) === 1 ? 1 : 0;
        } catch (_) {}
        try {
          const rx = await this._xfer([0, 0, 2, 2, 1, 138, this._isNew ? p : 0]);
          mc.rippleCorrection = this._at(rx, 8) === 1 ? 1 : 0;
        } catch (_) {}
        try {
          const rx = await this._xfer([0, 0, 2, 2, 1, 139, this._isNew ? p : 0]);
          mc.sensorModel = this._at(rx, 8) === 1 ? 2 : 0;
        } catch (_) {}
        try {
          const rx = await this._xfer([0, 0, 2, 3, 0, 135, this._isNew ? p : 0]);
          const mins = (this._at(rx, 8) << 8) | this._at(rx, 9);
          if (mins > 0 && mins <= 60) mc.sleepTime = mins;
        } catch (_) {}
        try {
          const rx = await this._xfer([0, 0, 2, 10, 1, 129, p, 0], 80);
          const count = this._at(rx, 8);
          if (count >= 1 && count <= 6) {
            mc.dpiTotal = count;
            for (let i = 0; i < count; i++) {
              const x = (this._at(rx, 9 + i * 4) << 8) + this._at(rx, 10 + i * 4);
              const y = (this._at(rx, 11 + i * 4) << 8) + this._at(rx, 12 + i * 4);
              if (x >= 50 && x <= 50000 && mc.dpiList[i]) {
                mc.dpiList[i].dpi = { xDpi: x, yDpi: y || x };
              }
            }
          }
        } catch (_) {}
        await this.getMouseInfo();
      }

      async setMouseDpiValues(cfg) {
        if (!cfg?.dpiList) return this.result(true);
        this._state.mouseConfig.dpiList = cfg.dpiList.map((e) => ({
          dpi: { xDpi: e.dpi.xDpi, yDpi: e.dpi.yDpi },
          color: { ...e.color },
        }));
        if (this._isReal) {
          const payload = [];
          for (const item of cfg.dpiList) {
            const x = Math.round(item.dpi.xDpi);
            const y = Math.round(item.dpi.yDpi ?? x);
            payload.push((x >> 8) & 255, x & 255, (y >> 8) & 255, y & 255);
          }
          await this._xfer([0, 0, 2, 26, 1, 1, this._profile, cfg.dpiList.length, ...payload]).catch(() => {});
        }
        return this.result(true);
      }

      async setMouseDpiColors(cfg) {
        if (!cfg?.dpiList) return this.result(true);
        if (this._isReal) {
          const payload = [];
          for (const item of cfg.dpiList) {
            payload.push(item.color?.r ?? 255, item.color?.g ?? 255, item.color?.b ?? 255);
          }
          await this._xfer([0, 0, 2, 20, 1, 2, this._profile, cfg.dpiList.length, ...payload]).catch(() => {});
        }
        return this.result(true);
      }

      async setMouseDpiConfig(cfg) {
        if (typeof cfg?.dpiLevel === "number") {
          this._state.mouseConfig.dpiLevel = cfg.dpiLevel;
          if (this._isReal) await this._xfer([0, 0, 2, 2, 1, 0, this._profile, cfg.dpiLevel]).catch(() => {});
        }
        if (typeof cfg?.dpiTotal === "number") {
          this._state.mouseConfig.dpiTotal = cfg.dpiTotal;
        }
        return this.result(true);
      }

      async setMouseReportRate(cfg) {
        const hz = Number(cfg?.reportRate);
        if (!hz) return this.result(true);
        this._state.mouseConfig.reportRate = hz;
        const code = POLLING_TO_CODE[hz] ?? 1;
        if (this._isReal) {
          const args = this._isNew ? [this._profile, code] : [code];
          await this._xfer([0, 0, 2, 2, 1, 0, ...args]).catch(() => {});
        }
        return this.result(true);
      }

      async setMouseSilentHeight(cfg) {
        const en = Number(cfg?.silentHeight);
        if (!en) return this.result(true);
        this._state.mouseConfig.silentHeight = en;
        if (this._isReal) {
          const enc = encodeLodByte(lodEnumToMm(en));
          const args = this._isNew ? [this._profile, enc, 0] : [enc, 0];
          await this._xfer([0, 0, 2, 3, 1, 8, ...args]).catch(() => {});
        }
        return this.result(true);
      }

      async setHyperMode(on) {
        const v = on ? 1 : 0;
        this._state.mouseConfig.hyperMode = v;
        if (this._isReal) {
          const args = this._isNew ? [this._profile, v] : [v];
          await this._xfer([0, 0, 2, 2, 1, 11, ...args]).catch(() => {});
        }
        return this.result(true);
      }

      async setTrackingMode(hp) {
        const v = hp ? 1 : 0;
        this._state.mouseConfig.trackingMode = v;
        if (this._isReal) {
          const args = this._isNew ? [this._profile, v] : [v];
          await this._xfer([0, 0, 2, 2, 1, 19, ...args]).catch(() => {});
        }
        return this.result(true);
      }

      async setScrollHP(on) {
        const v = on ? 1 : 0;
        this._state.mouseConfig.scrollHp = v;
        if (this._isReal) {
          await this._xfer([0, 0, 2, 4, 0, 25, this._profile, v, 0, 0]).catch(() => {});
        }
        return this.result(true);
      }

      async setWlmouseLight(mode) {
        const m = Number(mode) || 0;
        this._state.mouseConfig.dongleLightMode = m;
        if (this._isReal) {
          await this._xfer([0, 0, 2, 5, 2, 0, 1, m, 3, 3]).catch(() => {});
        }
        return this.result(true);
      }

      async setKeyDebounceTime(cfg) {
        const ms = Number(cfg?.keyDebounceTime);
        if (Number.isNaN(ms)) return this.result(true);
        this._state.mouseConfig.keyDebounceTime = ms;
        if (this._isReal) await this._xfer([0, 0, 2, 2, 0, 8, this._profile, ms]).catch(() => {});
        return this.result(true);
      }

      async setMouseMoveSync(cfg) {
        const on = cfg?.moveSync ? 1 : 0;
        this._state.mouseConfig.moveSync = on;
        if (this._isReal) {
          const args = this._isNew ? [this._profile, on] : [on];
          await this._xfer([0, 0, 2, 2, 1, 9, ...args]).catch(() => {});
        }
        return this.result(true);
      }

      async setMouseRippleCorrection(cfg) {
        const on = cfg?.rippleCorrection ? 1 : 0;
        this._state.mouseConfig.rippleCorrection = on;
        if (this._isReal) {
          const args = this._isNew ? [this._profile, on] : [on];
          await this._xfer([0, 0, 2, 2, 1, 10, ...args]).catch(() => {});
        }
        return this.result(true);
      }

      async setMouseLineCorrection(cfg) {
        const on = cfg?.lineCorrection ? 1 : 0;
        this._state.mouseConfig.lineCorrection = on;
        if (this._isReal) {
          const args = this._isNew ? [this._profile, on] : [on];
          await this._xfer([0, 0, 2, 2, 1, 4, ...args]).catch(() => {});
        }
        return this.result(true);
      }

      async setMousePerformance(cfg) {
        if (typeof cfg?.sensorModel === "number") {
          this._state.mouseConfig.sensorModel = cfg.sensorModel;
          const hyper = cfg.sensorModel >= 2 ? 1 : 0;
          if (this._isReal) {
            const args = this._isNew ? [this._profile, hyper] : [hyper];
            await this._xfer([0, 0, 2, 2, 1, 11, ...args]).catch(() => {});
          }
        }
        return this.result(true);
      }

      async setSensorAngle(cfg) {
        if (typeof cfg?.sensorAngle === "number") {
          this._state.mouseConfig.sensorAngle = cfg.sensorAngle;
          const v = cfg.sensorAngle >= 0 ? cfg.sensorAngle : 256 - Math.abs(cfg.sensorAngle);
          if (this._isReal) {
            const args = this._isNew ? [this._profile, v & 255] : [v & 255];
            await this._xfer([0, 0, 2, 2, 1, 20, ...args]).catch(() => {});
          }
        }
        return this.result(true);
      }

      async setMouseSleepTime(cfg) {
        if (typeof cfg?.sleepTime === "number") {
          this._state.mouseConfig.sleepTime = cfg.sleepTime;
          const mins = Math.max(1, Math.round(cfg.sleepTime));
          if (this._isReal) {
            const args = this._isNew ? [this._profile, (mins >> 8) & 255, mins & 255] : [(mins >> 8) & 255, mins & 255];
            await this._xfer([0, 0, 2, 3, 0, 7, ...args]).catch(() => {});
          }
        }
        return this.result(true);
      }

      async setKey(e) {
        const btnIdx = e?.defKey?.[1];
        if (btnIdx >= 1 && btnIdx <= 5 && Array.isArray(e?.changeKey)) {
          this._state.buttons[btnIdx - 1].changeKey = [...e.changeKey];
          if (this._isReal) {
            const code = e.changeKey;
            await this._xfer([0, 0, 2, 5 + code.length, 3, 0, this._profile, btnIdx, 0, 1, code.length, ...code]).catch(() => {});
          }
        }
        return this.result(true);
      }

      async resetDevice() {
        if (this._isReal) await this._xfer([0, 0, 2, 1, 0, 13, this._profile]).catch(() => {});
        return this.result(true);
      }
    }

    window.__AtkWlmouseController = WlmouseController;
    return WlmouseController;
  }

  function makeWlmouseFilter(I, row, isDemo = false, isDongle = false) {
    const WlmouseController = buildWlmouseControllerClass(I);
    const { qo, No, Ar, MW } = I;
    const [name, wiredPid, dongle8kPid, maxDpi] = row;
    const pid = isDongle ? dongle8kPid : wiredPid;
    const label = isDemo ? `WLMOUSE ${name} (Demo)` : `WLMOUSE ${name}`;
    return {
      controller: WlmouseController,
      meta: { deviceType: qo.MOUSE, solutionProvider: No.WAIZOWL },
      filters: [
        {
          vendorId: VID,
          productId: pid,
          custom: {
            name: label,
            deviceName: label,
            title: label,
            sensor: maxDpi >= 30000 ? "PAW3950" : "PAW3395",
            mouseCidMid: `WLMOUSE,${pid.toString(16)}`,
            deviceFeatures: buildFeatures(Ar, row),
            skin: [MW(qo.MOUSE)],
            firmwareMark: `wlmouse-${name.toLowerCase().replace(/\s+/g, "-")}`,
            isDemo: !!isDemo,
          },
        },
      ],
    };
  }

  window.__atkRegisterWlmouse = () => {
    const I = window.__atkInternals;
    if (!I || window.__atkWlRegistered) return;
    window.__atkWlRegistered = true;

    const { qo, No, Ar, MW } = I;
    const WlmouseController = buildWlmouseControllerClass(I);
    const allFilters = [];

    for (const row of WL_MODELS) {
      const [name, wiredPid, dongle8kPid, maxDpi] = row;
      const customBase = {
        name: `WLMOUSE ${name}`,
        deviceName: `WLMOUSE ${name}`,
        title: `WLMOUSE ${name}`,
        sensor: maxDpi >= 30000 ? "PAW3950" : "PAW3395",
        mouseCidMid: `WLMOUSE,${wiredPid.toString(16)}`,
        deviceFeatures: buildFeatures(Ar, row),
        skin: [MW(qo.MOUSE)],
        firmwareMark: `wlmouse-${name.toLowerCase().replace(/\s+/g, "-")}`,
      };
      allFilters.push({ vendorId: VID, productId: wiredPid, custom: { ...customBase } });
      if (dongle8kPid) {
        allFilters.push({ vendorId: VID, productId: dongle8kPid, custom: { ...customBase, mouseCidMid: `WLMOUSE,${dongle8kPid.toString(16)}` } });
      }
    }
    allFilters.push({
      vendorId: VID,
      productId: DONGLE_1K_PID,
      custom: {
        name: "WLMOUSE 1K Dongle",
        deviceName: "WLMOUSE 1K Dongle",
        title: "WLMOUSE 1K Dongle",
        sensor: "PAW3395",
        mouseCidMid: `WLMOUSE,${DONGLE_1K_PID.toString(16)}`,
        deviceFeatures: buildFeatures(Ar, WL_MODELS[10]),
        skin: [MW(qo.MOUSE)],
        firmwareMark: "wlmouse-1k",
      },
    });

    const wlGroup = {
      controller: WlmouseController,
      meta: { deviceType: qo.MOUSE, solutionProvider: No.WAIZOWL },
      filters: allFilters,
    };
    I.pge.push(wlGroup);

    const origGetFilter = I.gm.getFilter.bind(I.gm);
    I.gm.getFilter = (dev) => {
      const hit = origGetFilter(dev);
      if (hit) return hit;
      if (dev && dev.vendorId === VID) return wlGroup;
      return undefined;
    };
  };

  let wlDemoEndpoint = null;
  window.__atkToggleWlmouseDemo = async () => {
    const I = window.__atkInternals;
    if (!I) return false;
    const store = I.ERa();
    if (wlDemoEndpoint) {
      try { store.removeDevice(wlDemoEndpoint); } catch (_) {}
      const idx = I.gm.deviceHidList.findIndex((d) => d.endpointPath === wlDemoEndpoint);
      if (idx !== -1) I.gm.deviceHidList.splice(idx, 1);
      wlDemoEndpoint = null;
      return false;
    }
    const row = WL_MODELS[10]; // BEAST X PRO
    const mockDev = {
      __isDemoMock: true,
      vendorId: VID,
      productId: row[2],
      productName: `WLMOUSE ${row[0]} (Demo)`,
      opened: true,
      collections: [{ usagePage: 0xff00, usage: 1 }],
      async open() {},
      async close() {},
      addEventListener() {},
      removeEventListener() {},
    };
    const filter = makeWlmouseFilter(I, row, true, true);
    const pmInst = new I.pm(mockDev, filter);
    wlDemoEndpoint = pmInst.endpointPath;
    I.gm.deviceHidList.push(pmInst);
    try {
      await store.setDeviceByDeviceHid(pmInst);
    } catch (err) {
      console.error("[WLMOUSE Demo]", err);
    }
    return true;
  };

  // Inject ATK-styled WLMOUSE-exclusive cards into Performance Settings & Parameter Settings
  function createAtkOptionCard({ id, title, desc, options, activeVal, onSelect }) {
    const card = document.createElement("div");
    card.id = id;
    card.className = "atk-card wl-extra-card";
    card.style.cssText = "background:var(--color-background-card,rgba(255,255,255,0.06));backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:18px 20px;color:var(--color-text-primary-85,#fff);display:flex;flex-direction:column;gap:12px;width:100%;box-sizing:border-box;";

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
        el.style.background = active ? "#ffffff" : "rgba(255,255,255,0.07)";
        el.style.color = active ? "#111111" : "var(--color-text-primary-85,#e5e5e5)";
      });
    };

    for (const opt of options) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = opt.label;
      btn.style.cssText = "flex:1 1 auto;min-width:68px;padding:9px 14px;border-radius:8px;border:1px solid rgba(255,255,255,0.08);font-size:13px;font-weight:600;cursor:pointer;transition:all .15s ease;font-family:inherit;";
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

  function syncWlmouseCards() {
    const ctrl = window.__atkInternals?.gm?.getCurrentApi?.();
    if (!ctrl || !ctrl.__isWlmouse) {
      document.querySelectorAll(".wl-extra-card").forEach((el) => el.remove());
      return;
    }
    const mc = ctrl._state?.mouseConfig || {};

    // 1. Performance Settings: Hyper Mode + Tracking Mode in right column
    const perfRate = document.getElementById("performance-setting-polling-rate");
    if (perfRate && !document.getElementById("wl-perf-hyper-mode")) {
      const rightCol = perfRate.parentElement?.parentElement?.nextElementSibling;
      if (rightCol) {
        rightCol.appendChild(createAtkOptionCard({
          id: "wl-perf-hyper-mode",
          title: "Hyper Mode",
          desc: "WLMOUSE high-speed sensor & RF optimization mode.",
          options: [{ label: "Off", value: 0 }, { label: "On", value: 1 }],
          activeVal: mc.hyperMode ? 1 : 0,
          onSelect: (v) => ctrl.setHyperMode(v),
        }));
        rightCol.appendChild(createAtkOptionCard({
          id: "wl-perf-tracking-mode",
          title: "Tracking Mode",
          desc: "Switch between battery-saving Low Power and Corded High Performance.",
          options: [{ label: "Low Power", value: 0 }, { label: "Corded HP", value: 1 }],
          activeVal: mc.trackingMode ? 1 : 0,
          onSelect: (v) => ctrl.setTrackingMode(v),
        }));
      }
    }

    // 2. Parameter Settings: Scroll HP + Dongle/Mouse RGB after LOD card
    const lodCard = document.getElementById("params-setting-silence-height");
    if (lodCard && !document.getElementById("wl-param-scroll-hp")) {
      const listWrap = lodCard.parentElement?.parentElement;
      if (listWrap) {
        listWrap.appendChild(createAtkOptionCard({
          id: "wl-param-scroll-hp",
          title: "Scroll Wheel High-Speed",
          desc: "WLMOUSE high-precision encoder response for rapid scrolling.",
          options: [{ label: "Off", value: 0 }, { label: "On", value: 1 }],
          activeVal: mc.scrollHp ? 1 : 0,
          onSelect: (v) => ctrl.setScrollHP(v),
        }));
        if (ctrl._model?.[2]) {
          listWrap.appendChild(createAtkOptionCard({
            id: "wl-param-dongle-rgb",
            title: "Dongle / Mouse RGB",
            desc: "WLMOUSE 8K receiver & mouse lighting effect mode.",
            options: [
              { label: "Off", value: 0 },
              { label: "Steady", value: 1 },
              { label: "Breathing", value: 2 },
              { label: "Neon", value: 4 },
            ],
            activeVal: mc.dongleLightMode ?? 1,
            onSelect: (v) => ctrl.setWlmouseLight(v),
          }));
        }
      }
    }
  }

  window.addEventListener("load", () => {
    const target = document.getElementById("app") || document.body;
    const obs = new MutationObserver(() => syncWlmouseCards());
    obs.observe(target, { childList: true, subtree: true });
    syncWlmouseCards();
  });
})();
