/* Lịch Việt 3.3 — tính năng mới: Tết, cập nhật, nhắc việc âm lịch, đổi ngày, vị trí cố định,
   thông báo, cỡ chữ, sao lưu, báo lỗi. Dùng API chung window.LV do app.js cung cấp. */
(function () {
  var LV = window.LV, NB = LV.NB, $ = LV.$, esc = LV.esc, pad = LV.pad, toast = LV.toast;
  var THANG_AM = LV.THANG_AM;
  function call(fn, def) { try { return NB && NB[fn] ? NB[fn].apply(NB, [].slice.call(arguments, 2)) : def; } catch (e) { return def; } }
  function json(s, def) { try { return s ? JSON.parse(s) : def; } catch (e) { return def; } }
  function chips(el, val) { el.querySelectorAll(".chp").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-v") === String(val)); }); }
  function today() { var n = new Date(); return [n.getDate(), n.getMonth() + 1, n.getFullYear()]; }

  /* ---------------- Đếm ngược Tết ---------------- */
  function renderTet() {
    var t = today(), r = Lunar.nextTet(t[0], t[1], t[2]), el = $("tet");
    if (!r || !r.date) { el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = "<i>🧧</i><span>Tết " + Lunar.canChiYear(r.lunarYear) + "<small>" + LV.THU[new Date(r.date.year, r.date.month - 1, r.date.day).getDay()] + ", " + pad(r.date.day) + "/" + pad(r.date.month) + "/" + r.date.year +
      "</small></span><b>" + r.days + "</b> ngày";
    el.onclick = function () { LV.gotoDate(r.date.day, r.date.month, r.date.year); };
  }

  /* ---------------- Cập nhật ứng dụng ---------------- */
  var lastUpd = null, updForced = false, updStateNow = "idle", openWhenHas = false;
  var RELEASES = "https://github.com/HP-wukoong/LICH_HP/releases/latest";
  /* "Để sau": không tự bật lại bảng cập nhật cho phiên bản đó trong 12 giờ */
  function snoozed(v) { try { var o = JSON.parse(localStorage.getItem("updSnooze") || "{}"); return o.v === v && Date.now() < o.until; } catch (e) { return false; } }
  function snooze(v) { try { localStorage.setItem("updSnooze", JSON.stringify({ v: v, until: Date.now() + 12 * 3600e3 })); } catch (e) {} }
  window.onUpdate = function (s, auto) {
    var u = json(s, null); lastUpd = u;
    var info = $("updInfo"), ban = $("updBanner");
    if (!u) return;
    if (u.has) {
      ban.hidden = false;
      ban.innerHTML = "<span>Có bản mới <b>" + esc(u.version) + "</b></span><button id=\"updGo\">Cập nhật</button>";
      $("updGo").onclick = function () { openUpd(); };
    } else ban.hidden = true;
    $("updOpen").hidden = !u.has;
    if (info) info.innerHTML = "Đang dùng <b>" + esc(u.current || "") + "</b>" +
      (u.error ? '<br><span style="color:var(--bad)">' + esc(u.error) + "</span>"
        : u.none ? "<br>Chưa có bản phát hành nào trên GitHub"
        : u.has ? " · có bản <b>" + esc(u.version) + "</b>" : " · đã là bản mới nhất");
    if (openWhenHas) { openWhenHas = false; if (u.has) { openUpd(); return; } }
    // mở app / quay lại app: có bản mới thì tự nhắc cài (trừ khi vừa bấm "Để sau", hoặc đang dở thao tác khác)
    if (auto && u.has && !snoozed(u.version) && $("updSheet").hidden && $("remSheet").hidden && !document.getElementById("scrAge").classList.contains("show")) { openUpd(); return; }
    if (updForced) {
      updForced = false;
      toast(u.error ? u.error : u.none ? "Chưa có bản phát hành nào trên GitHub" : u.has ? "Có bản mới " + u.version : "Bạn đang dùng bản mới nhất");
      if (u.has) openUpd();
    }
  };
  $("updCheck").onclick = function () {
    if (!NB) return toast("Chỉ kiểm tra được trong app");
    updForced = true; $("updInfo").textContent = "Đang kiểm tra…"; call("checkUpdate", null, true);
  };
  $("updOpen").onclick = function () { openUpd(); };
  function setUpdState(st, msg) {
    updStateNow = st;
    var el = $("updState"), btn = $("updGoBtn");
    el.className = "updstate" + (st === "error" ? " err" : "");
    el.textContent = msg || "";
    btn.textContent = st === "need_permission" ? (call("canInstall", false) ? "Cài đặt" : "Cho phép cài đặt")
      : st === "error" ? "Thử lại" : st === "installing" ? "Mở lại trình cài" : st === "downloading" ? "Đang tải…" : "Cập nhật ngay";
    btn.disabled = st === "downloading";
  }
  function openUpd() {
    var u = lastUpd; if (!u || !u.has) return;
    $("updVer").innerHTML = "Bản mới <b>" + esc(u.version) + "</b> · đang dùng " + esc(u.current);
    $("updNotes").textContent = u.notes || "";
    $("updNotes").hidden = !u.notes;
    if (updStateNow === "idle" || updStateNow === "error") setUpdState("idle", "App tải bản mới về, kiểm tra chữ ký rồi nhờ Android cài đè – dữ liệu được giữ nguyên.");
    $("updSheet").hidden = false;
    history.pushState({ sheet: 1, tab: LV.curTab() }, "");
  }
  $("updClose").onclick = function () { if (history.state && history.state.sheet) history.back(); else $("updSheet").hidden = true; };
  $("updSheet").onclick = function (e) { if (e.target === this) $("updClose").onclick(); };
  $("updLater").onclick = function () { if (lastUpd && lastUpd.version) snooze(lastUpd.version); $("updClose").onclick(); toast("Sẽ nhắc lại sau"); };
  $("updBrowser").onclick = function () { call("openUrl", null, (lastUpd && lastUpd.url) || RELEASES); };
  $("updGoBtn").addEventListener("click", function () {
    var u = lastUpd; if (!u || !NB) return;
    if (updStateNow === "need_permission") {
      if (call("canInstall", false)) { setUpdState("installing", "Đang mở trình cài đặt…"); call("installUpdate"); }
      else call("openInstallSettings");
      return;
    }
    if (updStateNow === "installing" && call("hasDownloadedUpdate", false)) { call("installUpdate"); return; }
    $("updProgWrap").hidden = false; try { $("updProg").reset(); } catch (e) {}
    setUpdState("downloading", "Đang tải bản " + u.version + "…");
    call("startUpdate", null, u.url);
  });
  window.onUpdateProgress = function (p) { try { if (p >= 0) $("updProg").set(p / 100); } catch (e) {} };
  window.onUpdateState = function (st, msg) {
    if (st === "error") { try { $("updProg").reset(); } catch (e) {} $("updProgWrap").hidden = true; }
    if (st !== "error") { try { $("updProg").set(1); } catch (e) {} }
    setUpdState(st, msg);
    if (st === "installing") { try { $("updGoBtn").done(); } catch (e) {} }
  };
  function updResume() {
    var e = call("takeInstallError", ""); if (e) { setUpdState("error", e); toast(e); }
    if (!$("updSheet").hidden && updStateNow === "need_permission" && call("canInstall", false)) {
      setUpdState("installing", "Đang mở trình cài đặt…"); call("installUpdate");
    }
  }

  /* ---------------- Nhắc việc âm lịch ---------------- */
  var rems = [];
  function loadRems() { rems = json(NB ? call("getReminders", "[]") : localStorage.getItem("rems"), []); }
  function saveRems() {
    var s = JSON.stringify(rems);
    if (NB) { if (!call("saveReminders", false, s)) toast("Không lưu được nhắc việc"); loadRems(); }
    else localStorage.setItem("rems", s);
    renderRems();
  }
  /* ngày dương gần nhất (từ hôm nay) ứng với nhắc việc */
  function nextOccur(r) {
    var n = new Date(); n.setHours(0, 0, 0, 0);
    for (var k = 0; k < 400; k++) {
      var dt = new Date(n.getTime() + k * 864e5), d = dt.getDate(), m = dt.getMonth() + 1, y = dt.getFullYear();
      var L = Lunar.solar2Lunar(d, m, y);
      if (L.leap) continue;
      if (r.every == 0 && L.month !== r.m) continue;
      if (L.day === r.d) return { d: d, m: m, y: y, k: k };
      if (r.d === 30 && L.day === 29) {
        var t2 = new Date(dt.getTime() + 864e5), L2 = Lunar.solar2Lunar(t2.getDate(), t2.getMonth() + 1, t2.getFullYear());
        if (L2.day === 1) return { d: d, m: m, y: y, k: k, short: true };
      }
    }
    return null;
  }
  LV.rems = { all: function () { loadRems(); return rems.slice(); }, save: function (list) { rems = list; saveRems(); if (LV.renderDem) LV.renderDem(); },
    next: function (r) { return nextOccur(r); }, when: function (o) { return whenText(o); } };
  function whenText(o) {
    if (!o) return "";
    return (o.k === 0 ? "Hôm nay" : o.k === 1 ? "Ngày mai" : "Còn " + o.k + " ngày") + " · " + LV.THU_N[new Date(o.y, o.m - 1, o.d).getDay()] + " " + pad(o.d) + "/" + pad(o.m) + "/" + o.y +
      (o.short ? " (tháng thiếu, nhắc ngày 29)" : "");
  }
  function renderRems() {
    var list = rems.map(function (r, i) { return { r: r, i: i, n: nextOccur(r) }; });
    list.sort(function (a, b) { return (a.n ? a.n.k : 999) - (b.n ? b.n.k : 999); });
    $("remList").innerHTML = list.length ? list.map(function (x) {
      var r = x.r;
      return '<div class="rem' + (r.gio ? " gio" : "") + '" data-i="' + x.i + '"><div class="dd"><b>' + r.d + "</b><small>" + (r.every == 1 ? "hằng tháng" : "th " + r.m) + '</small></div><div class="tx"><b>' +
        (r.gio ? "🕯️ " : "") + esc(r.title) + "</b><small>" + whenText(x.n) + (r.before ? " · báo trước " + r.before + " ngày" : "") + "</small></div></div>";
    }).join("") : '<div class="muted">Chưa có nhắc việc. Thêm ngày giỗ, sinh nhật âm lịch…</div>';
    $("remList").querySelectorAll(".rem").forEach(function (el) { el.onclick = function () { if (el.classList.contains("gio") && LV.openTool) LV.openTool("sogio"); else openSheet(parseInt(el.getAttribute("data-i"), 10)); }; });
    var cfg = notifCfg(), perm = call("hasNotifPermission", true);
    $("remHint").textContent = NB ? (perm ? "Thông báo lúc " + cfg.hour + "h mỗi ngày." : "⚠ Chưa bật thông báo – vào Cài đặt › Thông báo.") : "";
  }
  // bảng sửa
  var editIdx = -1, ed = null;
  (function initSelects() {
    var s = ""; for (var d = 1; d <= 30; d++) s += '<option value="' + d + '">Ngày ' + d + (d === 1 ? " (mùng 1)" : d === 15 ? " (rằm)" : "") + "</option>"; $("remD").innerHTML = s;
    s = ""; for (var m = 1; m <= 12; m++) s += '<option value="' + m + '">Tháng ' + THANG_AM[m] + "</option>"; $("remM").innerHTML = s;
  })();
  function syncSheet() {
    chips($("remEvery"), ed.every); chips($("remBefore"), ed.before);
    $("remD").value = ed.d; $("remM").value = ed.m; $("remM").hidden = ed.every == 1;
    $("remNext").textContent = "Lần tới: " + (whenText(nextOccur(ed)) || "–");
  }
  function openSheet(i, pre) {
    editIdx = i;
    var L = Lunar.solar2Lunar.apply(null, today());
    ed = i >= 0 ? JSON.parse(JSON.stringify(rems[i])) : { title: "", d: pre ? pre.d : L.day, m: pre ? pre.m : L.month, every: 0, before: 1 };
    $("remTitle").textContent = i >= 0 ? "Sửa nhắc việc" : "Thêm nhắc việc";
    $("remText").value = ed.title; $("remDel").hidden = i < 0; $("remSolar").value = ""; $("remSolarHint").textContent = "";
    syncSheet();
    $("remSheet").hidden = false;
    history.pushState({ sheet: 1, tab: LV.curTab() }, "");
    setTimeout(function () { if (i < 0) $("remText").focus(); }, 300);
  }
  LV.closeSheet = function () { $("remSheet").hidden = true; $("updSheet").hidden = true; };
  LV.openRem = function (pre) { openSheet(-1, pre); };
  function closeSheet() { if (history.state && history.state.sheet) history.back(); else LV.closeSheet(); }
  $("remAdd").onclick = function () { openSheet(-1); };
  $("remClose").onclick = closeSheet;
  $("remSheet").onclick = function (e) { if (e.target === this) closeSheet(); };
  $("remEvery").onclick = function (e) { var b = e.target.closest(".chp"); if (b) { ed.every = +b.getAttribute("data-v"); syncSheet(); } };
  $("remBefore").onclick = function (e) { var b = e.target.closest(".chp"); if (b) { ed.before = +b.getAttribute("data-v"); syncSheet(); } };
  $("remSolar").onchange = function () {
    var v = this.value; if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return;
    var p = v.split("-").map(Number), L = Lunar.solar2Lunar(p[2], p[1], p[0]);
    ed.d = L.day; ed.m = L.month; syncSheet();
    $("remSolarHint").textContent = "→ " + pad(p[2]) + "/" + pad(p[1]) + "/" + p[0] + " là ngày " + L.day + " tháng " + THANG_AM[L.month] + (L.leap ? " (nhuận – nhắc theo tháng thường)" : "") + " năm " + Lunar.canChiYear(L.year) + " âm lịch";
  };
  $("remD").onchange = function () { ed.d = +this.value; syncSheet(); };
  $("remM").onchange = function () { ed.m = +this.value; syncSheet(); };
  $("remSave").onclick = function () {
    ed.title = $("remText").value.trim();
    if (!ed.title) { toast("Nhập nội dung nhắc việc"); $("remText").focus(); return; }
    if (!ed.id) ed.id = Date.now().toString(36);
    if (editIdx >= 0) rems[editIdx] = ed; else rems.push(ed);
    saveRems(); closeSheet(); toast("Đã lưu nhắc việc");
    if (NB && !call("hasNotifPermission", true)) setTimeout(function () { call("requestNotifPermission"); }, 400);
  };
  $("remDel").onclick = function () {
    if (editIdx < 0) return;
    rems.splice(editIdx, 1); saveRems(); closeSheet(); toast("Đã xóa");
  };

  /* ---------------- Đổi ngày âm ↔ dương ---------------- */
  var convMode = "s2l";
  $("convMode").onclick = function (e) {
    var b = e.target.closest(".chp"); if (!b) return;
    convMode = b.getAttribute("data-v"); chips(this, convMode);
    $("convS2L").hidden = convMode !== "s2l"; $("convL2S").hidden = convMode !== "l2s"; conv();
  };
  function conv() {
    var out = $("convRes"), go = null;
    if (convMode === "s2l") {
      var v = $("convSolar").value; if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) { out.innerHTML = ""; return; }
      var p = v.split("-").map(Number), L = Lunar.solar2Lunar(p[2], p[1], p[0]);
      out.innerHTML = "Âm lịch: <b>" + L.day + "/" + L.month + (L.leap ? " nhuận" : "") + "</b> năm " + Lunar.canChiYear(L.year) +
        "<br>Ngày " + Lunar.canChiDay(L.jd) + " · tháng " + Lunar.canChiMonth(L.month, L.year);
      go = [p[2], p[1], p[0]];
    } else {
      var d = +$("convLd").value, m = +$("convLm").value, y = +$("convLy").value, lp = $("convLeap").checked;
      if (!d || !m || !y) { out.innerHTML = ""; return; }
      var s = (d >= 1 && d <= 30 && m >= 1 && m <= 12 && y >= 1900 && y <= 2199) ? Lunar.lunar2Solar(d, m, y, lp ? 1 : 0) : null;
      if (!s) { out.innerHTML = '<span class="err">Ngày âm này không có' + (lp ? " (năm " + y + " không nhuận tháng " + m + ")" : d === 30 ? " (tháng " + m + " năm " + y + " là tháng thiếu)" : "") + "</span>"; return; }
      out.innerHTML = "Dương lịch: <b>" + LV.THU[new Date(s.year, s.month - 1, s.day).getDay()] + ", " + pad(s.day) + "/" + pad(s.month) + "/" + s.year + "</b>";
      go = [s.day, s.month, s.year];
    }
    if (go) { out.innerHTML += ' <button class="link" id="convGo">Xem trên lịch ›</button>'; $("convGo").onclick = function () { LV.gotoDate(go[0], go[1], go[2]); }; }
  }
  ["convSolar", "convLd", "convLm", "convLy", "convLeap"].forEach(function (id) { $(id).addEventListener("input", conv); $(id).addEventListener("change", conv); });
  (function () { var t = today(); $("convSolar").value = t[2] + "-" + pad(t[1]) + "-" + pad(t[0]); var L = Lunar.solar2Lunar(t[0], t[1], t[2]); $("convLy").value = L.year; conv(); })();

  /* ---------------- Cài đặt: vị trí ---------------- */
  function renderLoc() {
    var lm = json(call("getLocMode", null), { fixed: false, place: "", gps: true });
    chips($("locMode"), lm.fixed ? "fixed" : "gps");
    $("locSearch").hidden = !lm.fixed;
    $("locInfo").innerHTML = lm.fixed ? "Đang dùng: <b>" + esc(lm.place || "chưa chọn") + "</b> · không cần GPS, tiết kiệm pin."
      : "Lấy vị trí khi mở app" + (lm.gps ? "" : " (chưa cấp quyền vị trí)") + ". Widget dùng vị trí gần nhất.";
  }
  $("locMode").onclick = function (e) {
    var b = e.target.closest(".chp"); if (!b || !NB) return;
    if (b.getAttribute("data-v") === "gps") { call("useGps"); toast("Đã chuyển sang lấy vị trí GPS"); renderLoc(); }
    else { chips(this, "fixed"); $("locSearch").hidden = false; $("placeQ").focus(); }
  };
  function doSearch() { var q = $("placeQ").value.trim(); if (q.length < 2) return; $("placeRes").innerHTML = '<div class="muted" style="padding:8px 0">Đang tìm…</div>'; call("searchPlaces", null, q); }
  $("placeGo").onclick = doSearch;
  $("placeQ").addEventListener("keydown", function (e) { if (e.key === "Enter") doSearch(); });
  window.onPlaces = function (s) {
    var a = json(s, []);
    $("placeRes").innerHTML = a.length ? a.map(function (p, i) { return '<button class="place" data-i="' + i + '">' + esc(p.name) + "<small>" + esc(p.sub) + "</small></button>"; }).join("")
      : '<div class="muted" style="padding:8px 0">Không tìm thấy (hoặc không có mạng).</div>';
    $("placeRes").querySelectorAll(".place").forEach(function (b) {
      b.onclick = function () {
        var p = a[+b.getAttribute("data-i")], name = p.name + (p.sub ? ", " + p.sub.split(",")[0] : "");
        call("setFixedPlace", null, name, p.lat, p.lon); $("placeRes").innerHTML = ""; $("placeQ").value = "";
        toast("Đã chọn " + p.name); renderLoc(); if (LV.refreshWeather) LV.refreshWeather();
      };
    });
  };

  /* ---------------- Cài đặt: thông báo ---------------- */
  function notifCfg() { return json(call("getNotif", null), { hour: 7, mung1: true, ram: true, rain: true, heat: true }); }
  function renderNotif() {
    var c = notifCfg(), perm = call("hasNotifPermission", true);
    $("notifPerm").innerHTML = perm ? "" : '<div class="muted" style="margin-bottom:8px">Thông báo đang tắt nên nhắc việc và cảnh báo thời tiết sẽ không hiện.</div><button class="small primary" id="nAsk">Bật thông báo</button>';
    if (!perm) $("nAsk").onclick = function () { call("requestNotifPermission"); };
    $("nMung1").checked = !!c.mung1; $("nRam").checked = !!c.ram; $("nRain").checked = !!c.rain; $("nHeat").checked = !!c.heat; $("nLe").checked = c.le !== false;
    $("nHour").innerHTML = [5, 6, 7, 8, 19, 20].map(function (h) { return '<button class="chp' + (h === c.hour ? " on" : "") + '" data-v="' + h + '">' + h + "h</button>"; }).join("");
  }
  function renderBattery() {
    var free = call("isBatteryFree", true), exact = call("exactAlarmOk", true);
    $("batteryRow").innerHTML = free && exact ? "" : '<div class="warnbox">' + (free ? "" : "Máy đang tối ưu pin cho Lịch Việt nên nhắc việc, widget có thể trễ hoặc không chạy. ") +
      (exact ? "" : "Chưa được dùng báo thức chính xác. ") + '<button class="small primary" id="batAsk">Cho phép chạy nền</button>' +
      '<div class="muted" style="font-size:12px;margin-top:6px">Trên vivo: thêm Cài đặt › Pin › Quản lý điện năng nền › Lịch Việt › Cho phép.</div></div>';
    if (!(free && exact)) $("batAsk").onclick = function () { call("requestBatteryFree"); };
  }
  function setNotif(patch) { var c = notifCfg(); for (var k in patch) c[k] = patch[k]; call("setNotif", null, JSON.stringify(c)); renderNotif(); renderRems(); }
  [["nMung1", "mung1"], ["nRam", "ram"], ["nRain", "rain"], ["nHeat", "heat"], ["nLe", "le"]].forEach(function (x) {
    $(x[0]).onchange = function () { var o = {}; o[x[1]] = this.checked; setNotif(o); };
  });
  $("nHour").onclick = function (e) { var b = e.target.closest(".chp"); if (b) setNotif({ hour: +b.getAttribute("data-v") }); };
  $("nTest").onclick = function () { if (!call("hasNotifPermission", false)) { call("requestNotifPermission"); return; } call("testNotif"); toast("Đã gửi thông báo thử"); };
  $("nTestLater").onclick = function () {
    if (!call("hasNotifPermission", false)) { call("requestNotifPermission"); return; }
    call("testNotifLater", null, 60); toast("Đã hẹn nhắc thử sau 1 phút – hãy tắt màn hình và chờ");
  };
  $("nAuto").onclick = function () { call("openAutoStart"); };
  function renderHolGroups() {
    var g = LV.holGroups ? LV.holGroups() : {};
    $("holGroups").innerHTML = Object.keys(LV.LE_NHOM || {}).map(function (k) {
      return '<div class="tg">' + LV.LE_NHOM[k].ten + ' <input type="checkbox" data-g="' + k + '"' + (g[k] ? " checked" : "") + ' aria-label="' + LV.LE_NHOM[k].ten + '"></div>';
    }).join("");
    $("holGroups").querySelectorAll("input").forEach(function (c) {
      c.onchange = function () {
        var g2 = LV.holGroups(); g2[c.getAttribute("data-g")] = c.checked; var s = JSON.stringify(g2);
        if (NB && NB.setKV) NB.setKV("holgroups", s); else localStorage.setItem("kv_holgroups", s);
        if (LV.renderAll) LV.renderAll();
      };
    });
  }
  renderHolGroups();
  if ($("obAgain")) $("obAgain").onclick = function () { if (LV.showOnboarding) LV.showOnboarding(); };
  window.onPermChanged = function () { if (LV.curTab() === "tab-set") { renderNotif(); renderLoc(); renderBattery(); } renderRems(); updResume(); };

  /* ---------------- Cài đặt: cỡ chữ ---------------- */
  function renderZoom() {
    var z = call("getTextZoom", 100);
    $("zoom").innerHTML = [[90, "Nhỏ"], [100, "Vừa"], [115, "Lớn"], [130, "Rất lớn"]].map(function (x) {
      return '<button class="chp' + (x[0] === z ? " on" : "") + '" data-v="' + x[0] + '">' + x[1] + "</button>"; }).join("");
  }
  $("zoom").onclick = function (e) { var b = e.target.closest(".chp"); if (!b || !NB) return; call("setTextZoom", null, +b.getAttribute("data-v")); setTimeout(renderZoom, 50); };

  /* ---------------- Sao lưu ---------------- */
  $("bkExport").onclick = function () {
    var s = call("exportSettings", "");
    if (!s) return toast("Không xuất được");
    call("shareText", null, "Sao lưu Lịch Việt", s);
  };
  function renderBk() {
    var o = {}; try { o = JSON.parse(call("getBackupInfo", "{}") || "{}"); } catch (e) {}
    var f = o.freq || "week";
    [].forEach.call($("bkFreq").children, function (b) { b.classList.toggle("on", b.getAttribute("data-v") === f); });
    var when = o.last ? new Date(o.last) : null;
    $("bkInfo").innerHTML = (f === "off" ? "Đang tắt sao lưu tự động. " : "Tự lưu " + (f === "day" ? "mỗi ngày" : "mỗi tuần") + " vào <b>" + esc(o.dir || "Tải về › LichViet") + "</b> (giữ 6 bản mới nhất). ") +
      (when ? "Lần gần nhất: " + pad(when.getDate()) + "/" + pad(when.getMonth() + 1) + "/" + when.getFullYear() + " " + pad(when.getHours()) + ":" + pad(when.getMinutes()) : "Chưa có bản sao lưu nào.") +
      "<br>Đổi máy / cài lại: bấm “Khôi phục từ file…” rồi chọn file LichViet-saoluu-….json.";
  }
  $("bkFreq").onclick = function (e) { var b = e.target.closest("[data-v]"); if (!b) return; call("setBackupFreq", null, b.getAttribute("data-v")); renderBk(); };
  $("bkNow").onclick = function () { var n = call("backupNow", ""); toast(n ? "Đã sao lưu: " + n : "Sao lưu không thành công"); renderBk(); };
  $("bkPick").onclick = function () { LV._pickTarget = ""; if (NB) call("pickBackup", null); else toast("Chỉ dùng được trong app"); };
  LV.onBackupPicked = function (s) {
    if (LV._pickTarget === "giadinh") { LV._pickTarget = ""; if (!s) return toast("Chưa chọn file"); return LV.importFamily(s); }
    if (!s) return toast("Chưa chọn file sao lưu");
    var r = call("importSettings", "Chỉ khôi phục được trong app", s);
    toast(r); if (/^Đã/.test(r)) { loadRems(); renderRems(); LV.renderAll && LV.renderAll(); renderBk(); }
  };
  renderBk();
  $("bkImport").onclick = function () { $("bkBox").hidden = !$("bkBox").hidden; if (!$("bkBox").hidden) $("bkText").focus(); };
  $("bkApply").onclick = function () {
    var s = $("bkText").value.trim(); if (!s) return toast("Dán nội dung sao lưu trước");
    var r = call("importSettings", "Chỉ khôi phục được trong app", s);
    toast(r); if (/^Đã/.test(r)) { $("bkText").value = ""; $("bkBox").hidden = true; loadRems(); renderRems(); LV.renderAll && LV.renderAll(); }
  };

  /* ---------------- Báo lỗi ---------------- */
  function renderLog() {
    var s = call("getCrashLog", "");
    var n = (s.match(/CRASH/g) || []).length, lines = s ? s.split("\n").filter(function (x) { return /^\d{4}-/.test(x); }).length : 0;
    $("logInfo").textContent = s ? lines + " mục" + (n ? " · " + n + " lần app bị văng" : "") + " (lưu trên máy, không tự gửi đi)" : "Không có lỗi nào được ghi nhận ✓";
    if (!$("logText").hidden) $("logText").textContent = s || "(trống)";
  }
  $("logView").onclick = function () { $("logText").hidden = !$("logText").hidden; renderLog(); };
  $("logSend").onclick = function () { var s = call("getCrashLog", ""); call("shareText", null, "Báo lỗi Lịch Việt", call("deviceInfo", "") + "\n\n" + (s || "(không có lỗi)")); };
  $("logClear").onclick = function () { call("clearCrashLog"); renderLog(); toast("Đã xóa nhật ký"); };

  /* ---------------- Gắn vào app ---------------- */
  LV.renderSettingsExtra = function () { renderLoc(); renderNotif(); renderBattery(); if (LV.renderHomeOrder) LV.renderHomeOrder(); renderZoom(); renderLog(); if (lastUpd) window.onUpdate(JSON.stringify(lastUpd)); };
  var ver = call("getVersion", ""); if (ver) { $("verNote").textContent = ver; $("updInfo").textContent = "Đang dùng " + ver; }
  loadRems(); renderRems(); renderTet();
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { renderTet(); renderRems(); } });
  // mở từ thông báo "Có bản mới" -> mở thẳng bảng cập nhật
  window.onLaunchAction = function (a) {
    if (a === "update") { openWhenHas = true; call("checkUpdate", null, false); return; }
    var md = /^date:(\d{4})-(\d{2})-(\d{2})$/.exec(a || ""); // từ widget Tờ lịch xé
    if (md) LV.gotoDate(+md[3], +md[2], +md[1]);
    if (/^pinned:/.test(a || "") && LV.pinned) { LV.pinned(); return; }
    var tb = /^tab:(tab-[a-z]+)$/.exec(a || ""); if (tb) { LV.openTab(tb[1]); return; }
    var mt = /^tool:([a-z]+)$/.exec(a || ""); // từ widget Ngày giỗ
    if (mt && LV.openTool) LV.openTool(mt[1]);
  };
  var la = call("takeLaunchAction", "");
  if (la) window.onLaunchAction(la);
  // kiểm tra bản mới khi mở app (kết quả được nhớ, hỏi GitHub tối đa vài lần/ngày)
  else setTimeout(function () { call("checkUpdateOnOpen"); }, 1500);
  // quay lại app từ nền: kiểm tra lại (phía Android tự giới hạn 30 phút/lần hỏi GitHub)
  document.addEventListener("visibilitychange", function () { if (!document.hidden && NB) setTimeout(function () { call("checkUpdateOnOpen"); }, 800); });
})();
