/* Bridge Android giả lập để chạy/kiểm thử giao diện trên máy tính (Chrome).
   Dùng: nạp file này TRƯỚC index.html (Playwright add_init_script). Biến window.__mock điều khiển dữ liệu. */
(function () {
  var M = window.__mock || {};
  var store = { birth: (window.__mock && window.__mock.birth !== undefined) ? window.__mock.birth : "1990-05-12", model: "ecmwf_ifs", interval: 30, zoom: 100, rems: "[]", log: "",
    notif: { hour: 7, mung1: true, ram: true, rain: true, heat: true }, fixed: false, place: "Phường Hội Phú, Pleiku" };
  window.__log = [];
  function L(x) { window.__log.push(x); }
  window.AndroidBridge = {
    isDark: function () { return !!M.dark; },
    getInsets: function () { return JSON.stringify({ top: 38.5, bottom: 16 }); },
    isPowerSave: function () { return !!M.lite; },
    getVersion: function () { return "3.5.0"; },
    getCachedWeather: function () { return M.payload || ""; },
    requestWeather: function () { L("req"); setTimeout(function () { window.onNativeWeather(M.payload || "", M.payload ? null : "Chưa có vị trí"); }, 200); },
    getModel: function () { return store.model; }, setModel: function (m) { store.model = m; },
    getInterval: function () { return store.interval; }, setInterval: function (v) { store.interval = v; },
    hasBgLocation: function () { return true; }, requestBgLocation: function () {},
    getLocMode: function () { return JSON.stringify({ fixed: store.fixed, place: store.place, gps: true }); },
    searchPlaces: function (q) { L("search:" + q); setTimeout(function () { window.onPlaces(JSON.stringify([{ name: "Pleiku", sub: "Gia Lai, Việt Nam", lat: 13.98, lon: 108.0 }, { name: "Pleiku 2", sub: "Gia Lai", lat: 13.9, lon: 108.1 }])); }, 50); },
    setFixedPlace: function (n, a, b) { store.fixed = true; store.place = n; L("fixed:" + n + ":" + a + ":" + b); },
    useGps: function () { store.fixed = false; L("gps"); },
    hasCalendar: function () { return true; }, requestCalendar: function () {},
    getEvents: function () { return JSON.stringify([{ y: 2026, m: 11, d: 28, title: "Họp giao ban", kind: 0, time: "08:00" }, { y: 2026, m: 12, d: 22, title: "Ngày thành lập QĐND", kind: 1, time: "" }]); },
    getBirth: function () { return store.birth; }, setBirth: function (b) { store.birth = b; },
    listWidgets: function () { return JSON.stringify([{ id: 5, type: "clock" }]); }, configureWidget: function () {}, pinWidget: function (t) { L("pinWidget:" + t); return sessionStorage.getItem("mockPin") || "ok"; },
    getReminders: function () { return store.rems; },
    saveReminders: function (s) { try { JSON.parse(s); store.rems = s; L("saveRems"); return true; } catch (e) { return false; } },
    getNotif: function () { return JSON.stringify(store.notif); }, setNotif: function (s) { store.notif = JSON.parse(s); L("notif"); },
    hasNotifPermission: function () { return M.notif !== false; }, requestNotifPermission: function () { L("askNotif"); }, testNotif: function () { L("testNotif"); },
    getTextZoom: function () { return store.zoom; }, setTextZoom: function (z) { store.zoom = z; document.body.style.zoom = z / 100; },
    exportSettings: function () { return JSON.stringify({ app: "LichViet", birth: store.birth, reminders: JSON.parse(store.rems) }); },
    importSettings: function (s) { try { var o = JSON.parse(s); if (o.app !== "LichViet") return "Không phải dữ liệu sao lưu của Lịch Việt"; store.rems = JSON.stringify(o.reminders || []); return "Đã khôi phục 2 mục cài đặt"; } catch (e) { return "Dữ liệu không hợp lệ"; } },
    shareText: function (a, b) { L("share:" + a); },
    checkUpdateOnOpen: function () { L("checkOnOpen"); setTimeout(function () { window.onUpdate(JSON.stringify(M.update || { ok: true, has: false, current: "3.6.3", version: "3.6.3" }), true); }, 30); },
    checkUpdate: function () { setTimeout(function () { window.onUpdate(JSON.stringify(M.update || { ok: true, has: false, current: "3.3.0", version: "3.3.0" })); }, 30); },
    openUrl: function (u) { L("open:" + u); },
    getCrashLog: function () { return store.log; }, clearCrashLog: function () { store.log = ""; },
    logJsError: function (m) { store.log += "2026-11-28 22:00:00  JS " + m + "\n"; L("jserr:" + m); },
    loadRegional: function (kind) {
      setTimeout(function () {
        var pts = kind === "near" ? ["Tây Bắc", "Bắc", "Đông Bắc", "Tây", "Tại chỗ", "Đông", "Tây Nam", "Nam", "Đông Nam"].map(function (n, i) { return { name: n, lat: 14, lon: 108, d: i === 4 ? 0 : 20 }; }) : (M.vnpts || []);
        var now = new Date(); now.setMinutes(0, 0, 0); var t0 = new Date(now); t0.setHours(0);
        function iso(d) { var p = function (n) { return (n < 10 ? "0" : "") + n; }; return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "T" + p(d.getHours()) + ":00"; }
        var data = pts.map(function (p, i) {
          var hi = Math.round(36 - (p.lat - 8) * 0.9 - (p.reg === "Tây Nguyên" ? 6 : 0)), wet = (i % 3 === 0);
          var times = [], pr = [], pp = []; for (var h = 0; h < 48; h++) { var d = new Date(t0.getTime() + h * 3600e3); times.push(iso(d)); var r = wet && (d.getHours() >= 15 && d.getHours() < 18); pr.push(r ? 2 : 0); pp.push(r ? 75 : 10); }
          return { current: { temperature_2m: hi - 3, weather_code: wet ? 61 : 2, wind_speed_10m: 8 + i % 15, wind_direction_10m: (i * 40) % 360, is_day: 1 },
            hourly: { time: times, precipitation: pr, precipitation_probability: pp },
            daily: { temperature_2m_min: [hi - 9, hi - 8], temperature_2m_max: [hi, hi + 1], weather_code: [wet ? 80 : 2, 3], precipitation_probability_max: [wet ? 75 : 10, 30], precipitation_sum: [wet ? 6 : 0, 1], wind_speed_10m_max: [10 + i % 30, 12], wind_gusts_10m_max: [20 + i % 40, 25] } };
        });
        LV.onRegional({ ok: true, kind: kind, ts: Date.now(), pts: pts, data: data });
      }, 40);
    },
    loadDownloadStats: function () { setTimeout(function () { LV.onDlStats({ ok: true, total: 1234, latest: "3.10.3", versions: [{ v: "3.10.3", n: 40, date: "2026-12-02" }, { v: "3.10.2", n: 310, date: "2026-12-02" }, { v: "3.10.0", n: 884, date: "2026-11-30" }] }); }, 30); },
    loadFeedback: function () { setTimeout(function () { LV.onFeedback({ ok: true, items: [{ n: 12, title: "Góp ý: Thêm lịch tiết khí", body: "Mong app có thêm…", state: "open", comments: 1, date: "2026-12-01", url: "https://github.com/HP-wukoong/LICH_HP/issues/12" }, { n: 9, title: "Báo lỗi: widget trống", body: "", state: "closed", comments: 2, date: "2026-11-30", url: "https://github.com/HP-wukoong/LICH_HP/issues/9" }] }); }, 30); },
    sendFeedbackGithub: function (k, t, b) { window.__gy = { k: k, t: t, b: b }; L("gyGh"); },
    iconPreview: function (k) { return k === "custom" ? (sessionStorage.getItem("mockIc") || "") : ""; },
    pickIconImage: function () { setTimeout(function () { sessionStorage.setItem("mockIc", "icon_vn.png"); LV.onIconPicked("icon_vn.png"); }, 30); },
    pinIcon: function (k, l) { window.__pin = { k: k, l: l }; return "ok"; },
    deviceInfo: function () { return "Lịch Việt 3.4.0 · test"; },
    shareFile: function (name, mime, data, b64, title) { window.__shared = { name: name, mime: mime, data: data, b64: b64 }; L("shareFile:" + name); return true; },
    printHtml: function (title, html) { window.__printed = html; L("printHtml:" + title); return true; },
    openAppDetails: function () { L("openAppDetails"); },
    getBackupInfo: function () { return sessionStorage.getItem("mockBk") || JSON.stringify({ freq: "week", last: 0, dir: "Tải về › LichViet" }); },
    setBackupFreq: function (f) { var o = JSON.parse(this.getBackupInfo()); o.freq = f; sessionStorage.setItem("mockBk", JSON.stringify(o)); },
    backupNow: function () { var o = JSON.parse(this.getBackupInfo()); o.last = Date.now(); o.name = "LichViet-saoluu-test.json"; sessionStorage.setItem("mockBk", JSON.stringify(o)); return o.name; },
    pickBackup: function () { setTimeout(function () { LV.onBackupPicked(AndroidBridge.exportSettings ? AndroidBridge.exportSettings() : ""); }, 50); },
    testNotifLater: function (s) { L("testNotifLater:" + s); }, openAutoStart: function () { L("openAutoStart"); },
    getKV: function (k) { var v = sessionStorage.getItem("mockKV_" + k); if (v === null && k === "setopen") return '"all"'; if (v === null && k === "onboard" && !sessionStorage.getItem("mockFresh")) return "1"; return v || ""; },
    speak: function (s) { window.__spoken = s; L("speak"); return "ok"; }, stopSpeak: function () {}, setKV: function (k, v) { sessionStorage.setItem("mockKV_" + k, v); return true; },
    getMyQuotes: function () { return sessionStorage.getItem("mockMyQ") || "{}"; }, setMyQuotes: function (t, m) { sessionStorage.setItem("mockMyQ", JSON.stringify({ text: t, mode: m })); L("setMyQuotes"); },
    getTinChu: function () { return sessionStorage.getItem("mockTC") || "{}"; }, setTinChu: function (s) { sessionStorage.setItem("mockTC", s); },
    getPeople: function () { return sessionStorage.getItem("mockPeople") || "[]"; },
    setPeople: function (s) { sessionStorage.setItem("mockPeople", s); L("people"); return true; },
    getHomeCfg: function () { return sessionStorage.getItem("mockHome") || M.home || ""; },
    setHomeCfg: function (s) { sessionStorage.setItem("mockHome", s); L("home"); },
    getQuote: function () { return "Có công mài sắt, có ngày nên kim. — Tục ngữ"; },
    getQuoteFor: function (d, m, y) { var n = new Date(); return (d === n.getDate() && m === n.getMonth() + 1 && y === n.getFullYear()) ? "Có công mài sắt, có ngày nên kim. — Tục ngữ" : "Biết người biết ta, trăm trận không nguy. — Tôn Tử (Mưu công)"; },
    startUpdate: function (u) { L("startUpdate:" + u); var p = 0; var iv = setInterval(function () { p += 25; window.onUpdateProgress(p);
      if (p >= 100) { clearInterval(iv); window.__dl = true; if (M.canInstall) window.onUpdateState("installing", "Xác nhận cài đặt"); else window.onUpdateState("need_permission", "Cho phép Lịch Việt cài ứng dụng"); } }, 60); },
    canInstall: function () { return !!M.canInstall; }, hasDownloadedUpdate: function () { return !!window.__dl; },
    installUpdate: function () { L("install"); setTimeout(function () { window.onUpdateState("installing", "Xác nhận cài đặt"); }, 30); },
    openInstallSettings: function () { L("openInstallSettings"); M.canInstall = true; },
    takeInstallError: function () { return ""; },
    isBatteryFree: function () { return !!M.batteryFree; }, exactAlarmOk: function () { return true; }, requestBatteryFree: function () { L("battery"); },
    takeLaunchAction: function () { var a = M.launch || ""; M.launch = ""; return a; }
  };
})();
