// Native Razer HID Driver for Leviathan Client (90-byte Feature Report Protocol)
// Protocol references: OpenMouse-Project/mouse-protocol (src/razer/codec.ts & devices.ts).
(function () {
  if (typeof window === "undefined") return;

  const RAZER_VID = 0x1532;
  const RAZER_PACKET_LEN = 90;

  // [model, wired/wireless, maxRate, maxDpi, txId, hasBattery, highRate, commitTxId, hasDpiButton, storageByte]
  const RAZER_MODELS = {
    0x00c0: { name: "Razer Viper V3 Pro (Wired)", maxRate: 1000, maxDpi: 35000, txId: 0x1f, hasBattery: true, highRate: false, hasDpiButton: false, storage: 0x01 },
    0x00c1: { name: "Razer Viper V3 Pro", maxRate: 8000, maxDpi: 35000, txId: 0x1f, hasBattery: true, highRate: true, commitTxId: 0x1f, hasDpiButton: false, storage: 0x01 },
    0x00b6: { name: "Razer DeathAdder V3 Pro (Wired)", maxRate: 1000, maxDpi: 30000, txId: 0x1f, hasBattery: true, highRate: false, hasDpiButton: false, storage: 0x01 },
    0x00b7: { name: "Razer DeathAdder V3 Pro", maxRate: 8000, maxDpi: 30000, txId: 0x1f, hasBattery: true, highRate: true, commitTxId: 0xff, hasDpiButton: false, storage: 0x01 },
    0x00be: { name: "Razer DeathAdder V4 Pro (Wired)", maxRate: 8000, maxDpi: 45000, txId: 0x1f, hasBattery: true, highRate: true, hasDpiButton: false, storage: 0x01 },
    0x00bf: { name: "Razer DeathAdder V4 Pro", maxRate: 8000, maxDpi: 45000, txId: 0x1f, hasBattery: true, highRate: true, commitTxId: 0xff, hasDpiButton: false, storage: 0x01 },
    0x00a5: { name: "Razer Viper V2 Pro (Wired)", maxRate: 1000, maxDpi: 30000, txId: 0x1f, hasBattery: true, highRate: false, hasDpiButton: false, storage: 0x01 },
    0x00a6: { name: "Razer Viper V2 Pro", maxRate: 8000, maxDpi: 30000, txId: 0x1f, hasBattery: true, highRate: true, commitTxId: 0xff, hasDpiButton: false, storage: 0x01 },
    0x00aa: { name: "Razer Basilisk V3 Pro (Wired)", maxRate: 1000, maxDpi: 30000, txId: 0x1f, hasBattery: true, highRate: false, hasDpiButton: true, storage: 0x01 },
    0x00ab: { name: "Razer Basilisk V3 Pro", maxRate: 8000, maxDpi: 30000, txId: 0x1f, hasBattery: true, highRate: true, commitTxId: 0xff, hasDpiButton: true, storage: 0x01 },
    0x00cc: { name: "Razer Basilisk V3 Pro 35K (Wired)", maxRate: 1000, maxDpi: 35000, txId: 0x1f, hasBattery: true, highRate: false, hasDpiButton: true, storage: 0x01 },
    0x00cd: { name: "Razer Basilisk V3 Pro 35K", maxRate: 8000, maxDpi: 35000, txId: 0x1f, hasBattery: true, highRate: true, commitTxId: 0xff, hasDpiButton: true, storage: 0x01 },
    0x00af: { name: "Razer Cobra Pro (Wired)", maxRate: 1000, maxDpi: 30000, txId: 0x1f, hasBattery: true, highRate: false, hasDpiButton: true, storage: 0x01 },
    0x00b0: { name: "Razer Cobra Pro", maxRate: 8000, maxDpi: 30000, txId: 0x1f, hasBattery: true, highRate: true, commitTxId: 0xff, hasDpiButton: true, storage: 0x01 },
    0x00b8: { name: "Razer Viper V3 HyperSpeed", maxRate: 1000, maxDpi: 30000, txId: 0x1f, hasBattery: true, highRate: false, hasDpiButton: true, storage: 0x01 },
    0x00c4: { name: "Razer DeathAdder V3 HyperSpeed (Wired)", maxRate: 1000, maxDpi: 26000, txId: 0x1f, hasBattery: true, highRate: false, hasDpiButton: false, storage: 0x01 },
    0x00c5: { name: "Razer DeathAdder V3 HyperSpeed", maxRate: 8000, maxDpi: 26000, txId: 0x1f, hasBattery: true, highRate: true, commitTxId: 0xff, hasDpiButton: false, storage: 0x01 },
    0x0091: { name: "Razer Viper 8KHz", maxRate: 8000, maxDpi: 20000, txId: 0x1f, hasBattery: false, highRate: true, hasDpiButton: false, storage: 0x01 },
    0x0094: { name: "Razer Orochi V2", maxRate: 1000, maxDpi: 18000, txId: 0x1f, hasBattery: true, highRate: false, hasDpiButton: true, storage: 0x01 },
    0x0084: { name: "Razer DeathAdder V2", maxRate: 1000, maxDpi: 20000, txId: 0x1f, hasBattery: false, highRate: false, hasDpiButton: true, storage: 0x00 },
    0x0085: { name: "Razer Basilisk V2", maxRate: 1000, maxDpi: 20000, txId: 0x1f, hasBattery: false, highRate: false, hasDpiButton: true, storage: 0x00 },
    0x007a: { name: "Razer Viper Ultimate (Wired)", maxRate: 1000, maxDpi: 20000, txId: 0x3f, hasBattery: true, highRate: false, hasDpiButton: true, storage: 0x01 },
    0x007b: { name: "Razer Viper Ultimate", maxRate: 1000, maxDpi: 20000, txId: 0x3f, hasBattery: true, highRate: false, hasDpiButton: true, storage: 0x01 },
    0x007c: { name: "Razer DeathAdder V2 Pro (Wired)", maxRate: 1000, maxDpi: 20000, txId: 0x3f, hasBattery: true, highRate: false, hasDpiButton: true, storage: 0x01 },
    0x007d: { name: "Razer DeathAdder V2 Pro", maxRate: 1000, maxDpi: 20000, txId: 0x3f, hasBattery: true, highRate: false, hasDpiButton: true, storage: 0x01 },
  };

  function getRazerMeta(pid) {
    return (
      RAZER_MODELS[pid] || {
        name: "Razer Mouse",
        maxRate: 1000,
        maxDpi: 20000,
        txId: 0x1f,
        hasBattery: false,
        highRate: false,
        hasDpiButton: false,
        storage: 0x01,
      }
    );
  }

  function razerChecksum(pkt) {
    let cs = 0;
    for (let i = 2; i < 88; i++) cs ^= pkt[i];
    return cs & 0xff;
  }

  function buildFeatures(Ar, meta) {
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
    { r: 0, g: 255, b: 102 },
    { r: 56, g: 189, b: 248 },
    { r: 234, g: 179, b: 8 },
    { r: 239, g: 68, b: 68 },
    { r: 168, g: 85, b: 247 },
  ];

  // Razer control indices (0x02 / 0x0c): Left=1, Right=2, Center=3, Back=4, Forward=5, DPI=0x60
  const BTN_TO_RAZER_CTRL = { 1: 0x01, 2: 0x02, 3: 0x03, 4: 0x04, 5: 0x05, 6: 0x60 };

  function buildRazerControllerClass(I) {
    const { XV, Xo } = I;

    return class RazerController extends XV {
      constructor(deviceHid, opts = {}) {
        super(deviceHid);
        this.__isRazer = true;
        this.deviceHid = deviceHid;
        this.device = deviceHid?.device || deviceHid;
        this.pid = opts.pid ?? this.device?.productId ?? deviceHid?.productId ?? 0x00c1;
        this.isDemo = !!(opts.isDemo || this.device?.__isDemoMock || deviceHid?.custom?.isDemo);
        this.meta = getRazerMeta(this.pid);
        this._queue = Promise.resolve();

        const supports8k = this.meta.maxRate >= 8000;
        const isWiredOnly = !this.meta.hasBattery || /\(Wired\)/i.test(this.meta.name);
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
          connectType: isWiredOnly ? Xo.wired : (supports8k ? Xo.dongle8K : Xo.dongle1K),
          version: this.isDemo ? "Demo 1.12" : "Razer HID",
          battery: { battery: 0, power: this.isDemo ? 94 : 0 },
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
            receiveVersion: "Razer HID",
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

      async _ensureControlDevice() {
        if (this.isDemo) return null;
        if (this._ctrlDevice && this._ctrlDevice.opened) return this._ctrlDevice;

        const candidates = [];
        if (this.device) candidates.push(this.device);
        if (navigator?.hid?.getDevices) {
          try {
            const all = await navigator.hid.getDevices();
            const same = all.filter((d) => d.vendorId === RAZER_VID && d.productId === this.pid && d !== this.device);
            // Prioritize non-blocked vendor/control HID interfaces before Generic Desktop Mouse (0x01:0x02)
            same.sort((a, b) => {
              const isStdMouse = (d) =>
                d.collections?.length === 1 && d.collections[0].usagePage === 1 && d.collections[0].usage === 2 ? 1 : 0;
              return isStdMouse(a) - isStdMouse(b);
            });
            candidates.push(...same);
          } catch (_) {}
        }

        // Probe with firmware read (0x00, 0x81, 0x02) to find the exact interface that answers
        for (const cand of candidates) {
          try {
            if (!cand.opened) await cand.open();
            const reply = await this._rawExchange(cand, 0x00, 0x81, 0x02, [], this.meta.txId);
            if (reply && reply[0] === 0x02) {
              this._ctrlDevice = cand;
              this._state.version = `v${reply[8] || 0}.${reply[9] || 0}`;
              return cand;
            }
          } catch (_) {}
        }
        if (this.device && !this.device.opened) {
          await this.device.open().catch(() => {});
        }
        this._ctrlDevice = this.device;
        return this._ctrlDevice;
      }

      async _rawExchange(dev, cmdClass, cmdId, dataSize, args = [], txId = 0x1f) {
        const pkt = new Uint8Array(RAZER_PACKET_LEN);
        pkt[1] = txId & 0xff;
        pkt[5] = dataSize & 0xff;
        pkt[6] = cmdClass & 0xff;
        pkt[7] = cmdId & 0xff;
        for (let i = 0; i < args.length && 8 + i < 88; i++) pkt[8 + i] = args[i] & 0xff;
        pkt[88] = razerChecksum(pkt);

        for (let attempt = 0; attempt < 3; attempt++) {
          await dev.sendFeatureReport(0, pkt);
          for (let read = 0; read < 6; read++) {
            await new Promise((r) => setTimeout(r, 40));
            const dv = await dev.receiveFeatureReport(0);
            const rawBuf = new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength);
            // Windows WebHID may prepend Report ID 0 (91 bytes) or omit it (90 bytes)
            const rx = rawBuf.length === 91 && rawBuf[0] === 0 ? rawBuf.subarray(1) : rawBuf;
            if (rx.length < RAZER_PACKET_LEN) continue;
            if (rx[0] === 0x01) continue; // RAZER_STATUS.busy -> keep polling without re-sending
            if (rx[88] !== razerChecksum(rx)) break; // corrupt -> re-send
            if (rx[6] === (cmdClass & 0xff) && rx[7] === (cmdId & 0xff)) {
              return rx;
            }
          }
        }
        return null;
      }

      async _razerXfer(cmdClass, cmdId, dataSize, args = [], txIdOverride = null) {
        if (this.isDemo || !this.device) return null;
        const run = async () => {
          const dev = await this._ensureControlDevice();
          if (!dev) return null;
          return this._rawExchange(dev, cmdClass, cmdId, dataSize, args, txIdOverride ?? this.meta.txId);
        };
        const next = this._queue.then(run, run);
        this._queue = next.catch(() => {});
        return next;
      }

      async _readRealBattery() {
        if (this.isDemo || !this.meta.hasBattery) return;
        const b = await this._razerXfer(0x07, 0x80, 0x02).catch(() => null);
        if (b && b[0] === 0x02) {
          const pct = Math.min(100, Math.max(0, Math.round(((b[9] || 0) * 100) / 255)));
          const chg = await this._razerXfer(0x07, 0x84, 0x02).catch(() => null);
          this._state.battery = { battery: chg && chg[0] === 0x02 && chg[9] ? 1 : 0, power: pct };
        }
      }

      async _syncFromHardware() {
        if (this.isDemo) return;
        try {
          await this._readRealBattery();
          // DPI (0x04, 0x85)
          const d = await this._razerXfer(0x04, 0x85, 0x07, [this.meta.storage]).catch(() => null);
          if (d && d[0] === 0x02) {
            const x = ((d[9] || 0) << 8) | (d[10] || 0);
            const y = ((d[11] || 0) << 8) | (d[12] || 0);
            const idx = this._state.mouseConfig.dpiLevel;
            if (x >= 100 && x <= 45000 && this._state.mouseConfig.dpiList[idx]) {
              this._state.mouseConfig.dpiList[idx].dpi = { xDpi: x, yDpi: y || x };
            }
          }
          // Polling rate
          if (this.meta.highRate) {
            const p = await this._razerXfer(0x00, 0xc0, 0x02, [0x00]).catch(() => null);
            if (p && p[0] === 0x02 && p[9] > 0) {
              this._state.mouseConfig.reportRate = Math.round(8000 / p[9]);
            }
          } else {
            const p = await this._razerXfer(0x00, 0x85, 0x01).catch(() => null);
            if (p && p[0] === 0x02 && p[8] > 0) {
              this._state.mouseConfig.reportRate = Math.round(1000 / p[8]);
            }
          }
        } catch (_) {}
      }

      async getMouseInfo() {
        if (!this.isDemo && this.meta.hasBattery && this._state.battery.power === 0) {
          await this._readRealBattery().catch(() => {});
        }
        return this.result(true, { connectType: this._state.connectType, battery: this._state.battery });
      }
      async getWirelessMouseOnline() { return this.result(true, { status: true }); }
      async getMouseCidMid() { return this.result(true, { cid: 0, mid: 0 }); }
      async getDongleVersion() { return this.result(true, this._state.version); }
      async getVersion() { return this.result(true, this._state.version); }
      async getPowerInfo() {
        if (!this.isDemo) await this._readRealBattery().catch(() => {});
        return this.result(true, this._state.battery);
      }
      async getProfile() { return this.result(true, 0); }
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
        const active = this._state.mouseConfig.dpiList[this._state.mouseConfig.dpiLevel]?.dpi || { xDpi: 1600, yDpi: 1600 };
        if (!this.isDemo) {
          await this._razerXfer(0x04, 0x05, 0x07, [
            this.meta.storage,
            (active.xDpi >> 8) & 0xff,
            active.xDpi & 0xff,
            (active.yDpi >> 8) & 0xff,
            active.yDpi & 0xff,
            0x00,
            0x00,
          ]).catch(() => {});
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

      async setMouseReportRate(cfgOrHz) {
        const hz = Number(typeof cfgOrHz === "object" ? cfgOrHz?.reportRate : cfgOrHz);
        if (!hz) return this.result(true, true);
        const clamped = Math.min(Math.max(125, hz), this.meta.maxRate || 1000);
        this._state.mouseConfig.reportRate = clamped;
        if (!this.isDemo) {
          if (this.meta.highRate) {
            const div = Math.max(1, Math.round(8000 / clamped));
            await this._razerXfer(0x00, 0x40, 0x02, [0x00, div]).catch(() => {});
            if (this.meta.commitTxId !== undefined) {
              await this._razerXfer(0x00, 0x40, 0x02, [0x01, div], this.meta.commitTxId).catch(() => {});
            }
            // Wait for 2.4 GHz link reconfiguration then read back confirmed rate
            await new Promise((r) => setTimeout(r, 400));
            const p = await this._razerXfer(0x00, 0xc0, 0x02, [0x00]).catch(() => null);
            if (p && p[0] === 0x02 && p[9] > 0) {
              this._state.mouseConfig.reportRate = Math.round(8000 / p[9]);
            }
          } else {
            const div = Math.max(1, Math.round(1000 / clamped));
            await this._razerXfer(0x00, 0x05, 0x01, [div]).catch(() => {});
          }
        }
        return this.result(true, true);
      }

      async setMouseSilentHeight(cfgOrLevel) {
        const lv = Number(typeof cfgOrLevel === "object" ? cfgOrLevel?.silentHeight : cfgOrLevel);
        if (!lv) return this.result(true, true);
        this._state.mouseConfig.silentHeight = Math.max(1, Math.min(3, lv));
        if (!this.isDemo) {
          await this._razerXfer(0x0b, 0x05, 0x0a, [0x00, 0x01, this._state.mouseConfig.silentHeight - 1, 0, 0, 0, 0, 0, 0, 0]).catch(() => {});
        }
        return this.result(true, true);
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
        if (typeof cfg?.sleepTime === "number") {
          this._state.mouseConfig.sleepTime = cfg.sleepTime;
          if (!this.isDemo && this.meta.hasBattery) {
            const sec = Math.max(60, Math.round(cfg.sleepTime));
            await this._razerXfer(0x07, 0x03, 0x02, [(sec >> 8) & 0xff, sec & 0xff]).catch(() => {});
          }
        }
        return this.result(true, true);
      }

      async setLightConfig() { return this.result(true, true); }

      async setKey(e) {
        const btnIdx = e?.defKey?.[1];
        if (btnIdx >= 1 && btnIdx <= this._state.buttons.length && Array.isArray(e?.changeKey)) {
          this._state.buttons[btnIdx - 1].changeKey = [...e.changeKey];
          const ctrlIdx = BTN_TO_RAZER_CTRL[btnIdx];
          if (!this.isDemo && ctrlIdx !== undefined) {
            // Left click (0x01) is locked on Standard layer by Razer firmware
            if (ctrlIdx !== 0x01) {
              const targetCode = e.changeKey[1] || 0;
              const isDisabled = e.changeKey[0] === 0 && targetCode === 0;
              const args = isDisabled
                ? [0x01, ctrlIdx, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]
                : ctrlIdx === 0x60
                  ? [0x01, 0x60, 0x00, 0x06, 0x01, 0x06, 0x00, 0x00, 0x00, 0x00]
                  : [0x01, ctrlIdx, 0x00, 0x01, 0x01, targetCode, 0x00, 0x00, 0x00, 0x00];
              await this._razerXfer(0x02, 0x0c, 0x0a, args, 0x10).catch(() => {});
            }
          }
        }
        return this.result(true, true);
      }

      async resetDevice() {
        return this.result(true, true);
      }
    };
  }

  function makeRazerFilter(I, pid, isDemo = false) {
    const RazerController = buildRazerControllerClass(I);
    const { qo, No, Ar, MW } = I;
    const meta = getRazerMeta(pid);
    const label = isDemo ? `${meta.name} (Demo)` : meta.name;
    return {
      controller: RazerController,
      meta: { deviceType: qo.MOUSE, solutionProvider: No.WAIZOWL },
      filters: [
        {
          vendorId: RAZER_VID,
          productId: pid,
          custom: {
            name: label,
            deviceName: label,
            title: label,
            sensor: meta.maxDpi >= 45000 ? "Focus Pro 45K" : meta.maxDpi >= 35000 ? "Focus Pro 35K" : "Focus Pro 30K",
            mouseCidMid: `RAZER,${pid.toString(16)}`,
            deviceFeatures: buildFeatures(Ar, meta),
            skin: [MW(qo.MOUSE)],
            firmwareMark: `razer-${pid.toString(16)}`,
            isDemo: !!isDemo,
          },
        },
      ],
    };
  }

  window.__atkRegisterRazer = () => {
    const I = window.__atkInternals;
    if (!I || window.__atkRzRegistered) return;
    window.__atkRzRegistered = true;

    const { qo, No, Ar, MW } = I;
    const RazerController = buildRazerControllerClass(I);
    const allFilters = [];

    for (const [pidStr, meta] of Object.entries(RAZER_MODELS)) {
      const pid = Number(pidStr);
      allFilters.push({
        vendorId: RAZER_VID,
        productId: pid,
        custom: {
          name: meta.name,
          deviceName: meta.name,
          title: meta.name,
          sensor: meta.maxDpi >= 45000 ? "Focus Pro 45K" : meta.maxDpi >= 35000 ? "Focus Pro 35K" : "Focus Pro 30K",
          mouseCidMid: `RAZER,${pid.toString(16)}`,
          deviceFeatures: buildFeatures(Ar, meta),
          skin: [MW(qo.MOUSE)],
          firmwareMark: `razer-${pid.toString(16)}`,
        },
      });
    }
    allFilters.push({
      vendorId: RAZER_VID,
      custom: {
        name: "Razer Mouse",
        deviceName: "Razer Mouse",
        title: "Razer Mouse",
        sensor: "Focus Pro",
        mouseCidMid: "RAZER,0",
        deviceFeatures: buildFeatures(Ar, getRazerMeta(0)),
        skin: [MW(qo.MOUSE)],
        firmwareMark: "razer-generic",
      },
    });

    const rzGroup = {
      controller: RazerController,
      meta: { deviceType: qo.MOUSE, solutionProvider: No.WAIZOWL },
      filters: allFilters,
    };
    I.pge.push(rzGroup);

    const origGetFilter = I.gm.getFilter.bind(I.gm);
    I.gm.getFilter = (dev) => {
      const hit = origGetFilter(dev);
      if (hit) return hit;
      if (dev && dev.vendorId === RAZER_VID) return rzGroup;
      return undefined;
    };
  };

  let rzDemoEndpoint = null;
  window.__atkToggleRazerDemo = async (pid = 0x00c1) => {
    const I = window.__atkInternals;
    if (!I) return false;
    const store = I.ERa();
    if (rzDemoEndpoint) {
      try { store.removeDevice(rzDemoEndpoint); } catch (_) {}
      const idx = I.gm.deviceHidList.findIndex((d) => d.endpointPath === rzDemoEndpoint);
      if (idx !== -1) I.gm.deviceHidList.splice(idx, 1);
      rzDemoEndpoint = null;
      return false;
    }
    const meta = getRazerMeta(pid);
    const mockDev = {
      __isDemoMock: true,
      vendorId: RAZER_VID,
      productId: pid,
      productName: `${meta.name} (Demo)`,
      opened: true,
      collections: [{ usagePage: 0x01, usage: 0x02 }],
      async open() {},
      async close() {},
      async sendFeatureReport() {},
      async receiveFeatureReport() { return new DataView(new ArrayBuffer(90)); },
      addEventListener() {},
      removeEventListener() {},
    };
    const filter = makeRazerFilter(I, pid, true);
    const pmInst = new I.pm(mockDev, filter);
    rzDemoEndpoint = pmInst.endpointPath;
    I.gm.deviceHidList.push(pmInst);
    try {
      await store.setDeviceByDeviceHid(pmInst);
    } catch (err) {
      console.error("[Razer Demo]", err);
    }
    return true;
  };

  function syncRazerUi() {
    const ctrl = window.__atkInternals?.gm?.getCurrentApi?.();
    if (!ctrl || !ctrl.__isRazer) return;
    const hideIds = ["params-setting-debounce-delay", "params-setting-dongle-light", "params-setting-bhop", "params-setting-speed-click"];
    if (!ctrl.meta?.hasBattery) hideIds.push("params-setting-sensor-power-time");
    hideIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.style.display = "none";
    });
  }

  window.addEventListener("load", () => {
    let timer = null;
    const obs = new MutationObserver(() => {
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        try {
          syncRazerUi();
        } catch (_) {}
      }, 250);
    });
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();
