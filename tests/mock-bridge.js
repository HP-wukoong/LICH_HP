/* Bridge Android giả lập để chạy/kiểm thử giao diện trên máy tính (Chrome).
   Dùng: nạp file này TRƯỚC index.html (Playwright add_init_script). Biến window.__mock điều khiển dữ liệu. */
(function () {
  var M = window.__mock || {};
  var store = { birth: "1990-05-12", model: "ecmwf_ifs", interval: 30, zoom: 100, rems: "[]", log: "",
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
    deviceInfo: function () { return "Lịch Việt 3.4.0 · test"; },
    shareFile: function (name, mime, data, b64, title) { window.__shared = { name: name, mime: mime, data: data, b64: b64 }; L("shareFile:" + name); return true; },
    printHtml: function (title, html) { window.__printed = html; L("printHtml:" + title); return true; },
    openAppDetails: function () { L("openAppDetails"); },
    getKV: function (k) { return sessionStorage.getItem("mockKV_" + k) || ""; }, setKV: function (k, v) { sessionStorage.setItem("mockKV_" + k, v); return true; },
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
