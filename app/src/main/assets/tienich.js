/* Lịch Việt 3.10 — Tìm kiếm chung · Hướng dẫn lần đầu · Chế độ người lớn tuổi · Đọc thành tiếng */
(function () {
  var LV = window.LV, NB = LV.NB, $ = LV.$, esc = LV.esc, pad = LV.pad, toast = LV.toast;
  function call(fn, def) { try { return NB && NB[fn] ? NB[fn].apply(NB, [].slice.call(arguments, 2)) : def; } catch (e) { return def; } }
  function kvGet(k, d) { try { var s = NB ? call("getKV", "", k) : localStorage.getItem("kv_" + k); return s ? JSON.parse(s) : d; } catch (e) { return d; } }
  function kvSet(k, v) { var s = JSON.stringify(v); if (NB) call("setKV", false, k, s); else localStorage.setItem("kv_" + k, s); }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d"); }

  /* =================== Đọc thành tiếng =================== */
  /** Chuẩn hóa chữ cho giọng đọc tiếng Việt: ngày tháng, ký hiệu, viết tắt → lời nói. */
  var THU_R = { T2: "thứ Hai", T3: "thứ Ba", T4: "thứ Tư", T5: "thứ Năm", T6: "thứ Sáu", T7: "thứ Bảy", CN: "Chủ nhật" };
  function viText(s) {
    return String(s)
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "")
      .replace(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g, "ngày $1 tháng $2 năm $3")
      .replace(/\b(\d{1,2})\/(\d{1,2})\b/g, "$1 tháng $2")
      .replace(/(^|[^\p{L}])ÂL(?!\p{L})/gu, "$1âm lịch").replace(/(^|[^\p{L}])DL(?!\p{L})/gu, "$1dương lịch")
      .replace(/TP\.?\s?HCM/g, "Thành phố Hồ Chí Minh").replace(/(^|[^\p{L}])QĐND(?!\p{L})/gu, "$1Quân đội Nhân dân").replace(/(^|[^\p{L}])VN(?!\p{L})/gu, "$1Việt Nam")
      .replace(/\b(T[2-7]|CN)\b/g, function (m) { return THU_R[m]; })
      .replace(/(\d+)\s*h\s*[–-]\s*(\d+)\s*h\b/g, "$1 giờ đến $2 giờ").replace(/(\d+)h(\d{2})\b/g, "$1 giờ $2").replace(/(\d+)\s*h\b/g, "$1 giờ")
      .replace(/(\d+(?:[.,]\d+)?)\s*°C?/g, "$1 độ").replace(/(\d+(?:[.,]\d+)?)\s*%/g, "$1 phần trăm")
      .replace(/(\d+(?:[.,]\d+)?)\s*km\/h/g, "$1 ki lô mét một giờ").replace(/(\d+(?:[.,]\d+)?)\s*mm\b/g, "$1 mi li mét").replace(/(\d+(?:[.,]\d+)?)\s*km\b/g, "$1 ki lô mét")
      .replace(/(\d+),(\d+)/g, "$1 phẩy $2").replace(/(\d+)\.(\d+)/g, "$1 phẩy $2")
      .replace(/\s*[·•|]\s*/g, ", ").replace(/\s+[–—-]\s+/g, ", ").replace(/\s{2,}/g, " ").trim();
  }
  LV.viText = viText;
  LV.speak = function (text) {
    text = viText(text);
    if (NB && NB.speak) { var r = call("speak", "novi", text); if (r === "novi") LV.onNoViVoice(); else if (r === "loading") toast("Đang chọn giọng đọc tiếng Việt…"); return; }
    try { var u = new SpeechSynthesisUtterance(text); u.lang = "vi-VN"; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { toast("Không đọc được trên thiết bị này"); }
  };
  LV.onNoViVoice = function () {
    var s = $("viSheet"); if (!s) { toast("Máy chưa có giọng đọc tiếng Việt"); return; }
    s.hidden = false; history.pushState({ sheet: 1, vi: 1 }, "");
  };
  if ($("viSheet")) {
    var closeVi = function () { if (history.state && history.state.vi) history.back(); else $("viSheet").hidden = true; };
    $("viClose").onclick = closeVi;
    $("viGoogle").onclick = function () { call("openTtsSetup", null, 1); };
    $("viData").onclick = function () { call("openTtsSetup", null, 2); };
    $("viSet").onclick = function () { call("openTtsSetup", null, 3); };
    window.addEventListener("popstate", function (e) { if (!e.state || !e.state.vi) $("viSheet").hidden = true; });
  }
  function todayText() {
    var n = LV.homeDate ? LV.homeDate() : new Date(), d = n.getDate(), m = n.getMonth() + 1, y = n.getFullYear(), L = Lunar.solar2Lunar(d, m, y);
    var hol = (LV.holidays ? LV.holidays(d, m, y, L) : []);
    var g = Lunar.danhGia(d, m, y, null);
    return LV.THU[n.getDay()] + ", ngày " + d + " tháng " + m + " năm " + y + ". Âm lịch ngày " + L.day + " tháng " + LV.THANG_AM[L.month] + (L.leap ? " nhuận" : "") +
      " năm " + Lunar.canChiYear(L.year) + ". Ngày " + Lunar.canChiDay(L.jd) + ", " + (g.hoangDao ? "ngày hoàng đạo" : "ngày hắc đạo") + "." + (hol.length ? " Hôm nay là " + hol.join(", ") + "." : "");
  }
  LV.todayText = todayText;
  if ($("btnSpeak")) $("btnSpeak").onclick = function () { LV.speak(todayText()); };
  if ($("vkSpeak")) $("vkSpeak").onclick = function () { LV.speak($("vkText").textContent.replace(/\(3 lần\)/g, "ba lần")); };

  /* =================== Tìm kiếm chung =================== */
  var IDX = null;
  function buildIndex() {
    var a = [];
    var tools = [["sogio", "Sổ giỗ gia tộc", "gio ngay mat cao gio"], ["phahe", "Phả hệ gia đình", "cay gia pha dong ho"], ["lamnha", "Tuổi làm nhà", "kim lau hoang oc tam tai muon tuoi xay nha"],
      ["hoptuoi", "Hợp tuổi vợ chồng", "cuoi hoi thang cuoi ket hon"], ["tuvi", "Sao hạn năm", "sao chieu menh han tam tai mau hop"], ["battrach", "Hướng hợp tuổi", "bat trach huong nha cua bep ban tho"],
      ["laban", "La bàn 24 sơn", "huong nha do huong la ban"], ["loban", "Thước Lỗ Ban", "kich thuoc cua ban tho"], ["xongdat", "Tuổi xông đất", "xong nha mo hang tet"],
      ["vankhan", "Văn khấn", "khan cung le so"], ["samle", "Sắm lễ", "mam cung le vat"], ["hieuhy", "Sổ hiếu hỷ", "dam cuoi tien mung"], ["xungho", "Xưng hô họ hàng", "goi chu bac co di cau"],
      ["nhip", "Nhịp sinh học", "suc khoe cam xuc"], ["datten", "Đặt tên con", "ten be dat ten"], ["ngaytot", "Ngày tốt theo việc", "xem ngay tot dong tho khai truong cuoi"]];
    tools.forEach(function (x) { a.push({ t: x[1], s: "Gia lễ", k: norm(x[1] + " " + x[2]), go: function () { LV.openTool(x[0]); } }); });
    try {
      LV.rems.all().forEach(function (r) {
        var n = LV.rems.next(r);
        a.push({ t: (r.gio ? "🕯 " : "") + r.title, s: (r.gio ? "Ngày giỗ" : "Nhắc việc") + " · " + r.d + "/" + (r.every == 1 ? "hằng tháng" : r.m) + " ÂL" + (n ? " · " + LV.rems.when(n) : ""), k: norm(r.title + " " + (r.gio ? (r.gio.ten || "") + " " + (r.gio.vai || "") + " gio" : "")),
          go: function () { if (r.gio) LV.openTool("sogio"); else if (n) LV.gotoDate(n.d, n.m, n.y); } });
      });
    } catch (e) {}
    try { (kvGet("phahe", []) || []).forEach(function (p) { a.push({ t: p.ten, s: "Phả hệ" + (p.sinh ? " · sinh " + p.sinh : ""), k: norm(p.ten + " " + (p.ghi || "")), go: function () { LV.openTool("phahe"); } }); }); } catch (e) {}
    // ngày lễ trong 400 ngày tới
    var t0 = new Date(); t0.setHours(0, 0, 0, 0);
    for (var i = 0; i < 400; i++) {
      var d = new Date(t0); d.setDate(d.getDate() + i);
      var dd = d.getDate(), mm = d.getMonth() + 1, yy = d.getFullYear(), L = Lunar.solar2Lunar(dd, mm, yy);
      var hs = (LV.holidays ? LV.holidays(dd, mm, yy, L) : []).concat(LV.leKhac ? LV.leKhac(dd, mm, yy, L) : []);
      hs.forEach(function (h) {
        (function (dd, mm, yy, h) { a.push({ t: h, s: "Ngày lễ · " + pad(dd) + "/" + pad(mm) + "/" + yy, k: norm(h + " " + dd + "/" + mm + " " + pad(dd) + "/" + pad(mm)), go: function () { LV.gotoDate(dd, mm, yy); } }); })(dd, mm, yy, h);
      });
    }
    var sets = [["Sao lưu & khôi phục", "sao luu khoi phuc doi may", "bkNow"], ["Thông báo, nhắc việc", "thong bao nhac viec vivo pin", "nTest"], ["Thêm widget", "widget man hinh chinh tien ich", "addWidgets"],
      ["Cỡ chữ, chế độ người lớn tuổi", "co chu to nguoi lon tuoi", "zoom"], ["Châm ngôn của tôi", "cham ngon cau noi", "myQ"], ["Ngày sinh, gia đình", "ngay sinh gia dinh tuoi", "pplAdd"]];
    sets.forEach(function (x) { a.push({ t: x[0], s: "Cài đặt", k: norm(x[0] + " " + x[1]), go: function () { LV.openTab("tab-set"); setTimeout(function () { var el = $(x[2]); if (el && LV.revealSetting) LV.revealSetting(el); else if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); }, 250); } }); });
    return a;
  }
  /* Hiểu câu ngày tháng: "20/11", "20/11/2027", "rằm tháng 7", "mùng 1 tháng giêng", "15/8 âm", "tuổi 1990" */
  function parseQuery(q) {
    var n = norm(q).trim(), out = [], now = new Date(), y0 = now.getFullYear();
    var THANG = { gieng: 1, gien: 1, chap: 12, mot: 11, muoi: 10 };
    var m1 = /^(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?(\s*(am|al|am lich))?$/.exec(n);
    if (m1) {
      var d = +m1[1], m = +m1[2], y = m1[3] ? (+m1[3] < 100 ? 2000 + +m1[3] : +m1[3]) : null;
      if (m1[4]) { // âm lịch
        var yy = y || y0, s = sol(d, m, yy);
        if (s && new Date(s[2], s[1] - 1, s[0]) < now && !y) s = sol(d, m, yy + 1);
        if (s) out.push({ t: "Ngày " + d + "/" + m + " âm lịch → " + pad(s[0]) + "/" + pad(s[1]) + "/" + s[2], s: "Đổi âm → dương", go: function () { LV.gotoDate(s[0], s[1], s[2]); } });
      } else if (d >= 1 && d <= 31 && m >= 1 && m <= 12) {
        var yy2 = y || y0, L = Lunar.solar2Lunar(d, m, yy2);
        out.push({ t: pad(d) + "/" + pad(m) + "/" + yy2 + " → âm lịch " + L.day + "/" + L.month + (L.leap ? " nhuận" : "") + " " + Lunar.canChiYear(L.year), s: "Đổi dương → âm · mở trên lịch", go: function () { LV.gotoDate(d, m, yy2); } });
      }
    }
    var m2 = /(ram|mung\s*(\d{1,2})|ngay\s*(\d{1,2}))\s*thang\s*(\d{1,2}|gieng|chap|mot|muoi)/.exec(n);
    if (m2) {
      var ld = m2[1] === "ram" ? 15 : +(m2[2] || m2[3]), lm = /\d/.test(m2[4]) ? +m2[4] : THANG[m2[4]];
      if (ld >= 1 && ld <= 30 && lm >= 1 && lm <= 12) {
        var s2 = sol(ld, lm, y0);
        if (!s2 || new Date(s2[2], s2[1] - 1, s2[0]) < new Date(now.getFullYear(), now.getMonth(), now.getDate())) s2 = sol(ld, lm, y0 + 1);
        if (s2) out.push({ t: (ld === 15 ? "Rằm" : "Ngày " + ld) + " tháng " + LV.THANG_AM[lm] + " âm lịch → " + pad(s2[0]) + "/" + pad(s2[1]) + "/" + s2[2], s: "Lần tới · mở trên lịch", go: function () { LV.gotoDate(s2[0], s2[1], s2[2]); } });
      }
    }
    var m3 = /(tuoi|sinh nam|nam sinh)\s*(\d{4})/.exec(n);
    if (m3) {
      var by = +m3[2];
      if (by > 1900 && by <= y0) {
        out.push({ t: "Tuổi " + PT.canChi(by) + " – mệnh " + PT.napAm(by).ten, s: "Xem sao hạn năm nay", go: function () { kvSet("p_tv", { y: by, nam: true }); LV.openTool("tuvi"); } });
        out.push({ t: "Tuổi " + PT.canChi(by) + ": làm nhà năm " + y0 + "?", s: "Kim Lâu · Hoang Ốc · Tam Tai", go: function () { kvSet("p_chu", { y: by, nam: true }); LV.openTool("lamnha"); } });
      }
    }
    return out;
  }
  function sol(d, m, y) { // âm -> dương; ngày 30 tháng thiếu thì lùi 29
    var r = Lunar.lunar2Solar(d, m, y, 0) || (d === 30 ? Lunar.lunar2Solar(29, m, y, 0) : null);
    return r ? [r.day, r.month, r.year] : null;
  }
  function renderSearch() {
    var q = $("srQ").value, n = norm(q).trim(), res = [];
    if (n.length >= 1) {
      res = parseQuery(q);
      if (!IDX) IDX = buildIndex();
      var words = n.split(/\s+/).filter(Boolean);
      IDX.forEach(function (x) { if (words.every(function (w) { return x.k.indexOf(w) >= 0; })) res.push(x); });
    }
    var seen = {}; res = res.filter(function (x) { var k = x.t + "|" + x.s; if (seen[k]) return false; seen[k] = 1; return true; }).slice(0, 30);
    $("srRes").innerHTML = !n ? '<div class="muted">Gõ thử: “giỗ bố”, “rằm tháng 7”, “20/11”, “15/8 âm”, “tuổi 1990”, “làm nhà”, “văn khấn”, “sao lưu”…</div>' :
      res.length ? res.map(function (x, i) { return '<button class="srow" data-i="' + i + '"><b>' + esc(x.t) + "</b><small>" + esc(x.s) + "</small></button>"; }).join("") : '<div class="muted">Không tìm thấy.</div>';
    $("srRes").querySelectorAll(".srow").forEach(function (b) { b.onclick = function () { var x = res[+b.getAttribute("data-i")]; closeSearch(true); setTimeout(x.go, 60); }; });
  }
  function openSearch() {
    IDX = null; $("srQ").value = ""; renderSearch(); $("srSheet").hidden = false;
    history.pushState({ sheet: 1, tab: LV.curTab() }, "");
    setTimeout(function () { $("srQ").focus(); }, 80);
  }
  function closeSearch(viaGo) { if (history.state && history.state.sheet && !viaGo) history.back(); else { $("srSheet").hidden = true; if (viaGo && history.state && history.state.sheet) history.replaceState({ tab: LV.curTab() }, ""); } }
  LV.openSearch = openSearch;
  $("srQ").addEventListener("input", renderSearch);
  $("srClose").onclick = function () { closeSearch(false); };
  document.querySelectorAll(".btnSearch").forEach(function (b) { b.onclick = openSearch; });
  window.addEventListener("popstate", function () { if (!(history.state && history.state.sheet)) $("srSheet").hidden = true; });

  /* =================== Chế độ người lớn tuổi =================== */
  function applySenior(on) {
    document.body.classList.toggle("senior", !!on);
    if ($("seniorTg")) $("seniorTg").checked = !!on;
  }
  var senior = kvGet("senior", false);
  applySenior(senior);
  if ($("seniorTg")) $("seniorTg").onchange = function () {
    senior = this.checked; kvSet("senior", senior); applySenior(senior);
    if (senior) { call("setTextZoom", null, 130); var cb = $("animeOn"); if (cb && cb.checked) { cb.checked = false; if (cb.onchange) cb.onchange(); } toast("Đã bật: chữ to, nút to, tắt hiệu ứng"); }
    else { call("setTextZoom", null, 100); toast("Đã tắt chế độ người lớn tuổi"); }
  };

  /* =================== Hướng dẫn lần đầu =================== */
  var STEPS = [
    { ic: "📅", t: "Chào mừng đến Lịch Việt", d: "Lịch âm dương chính xác, tờ lịch xé, thời tiết, nhắc việc âm lịch – không quảng cáo, không thu thập dữ liệu." },
    { ic: "🎂", t: "Ngày sinh của bạn", d: "Nhập theo dương lịch, app tự đổi sang tuổi âm (người sinh trước Tết được tính đúng năm).", birth: true },
    { ic: "🕯️", t: "Tab Gia lễ", d: "Sổ giỗ (tự nhắc cáo giỗ), phả hệ, văn khấn điền sẵn, tuổi làm nhà, hợp tuổi, hướng nhà, Lỗ Ban, đặt tên con…" },
    { ic: "🔔", t: "Nhắc việc & widget", d: "Cho phép thông báo để được nhắc ngày giỗ, rằm, mùng 1. Thêm widget ở Cài đặt › Thêm widget. Máy vivo: xem hướng dẫn chạy nền trong mục Thông báo.", notif: true }
  ];
  var step = 0;
  function renderOb() {
    var s = STEPS[step];
    $("obBody").innerHTML = '<div class="obic">' + s.ic + "</div><h2>" + s.t + '</h2><p class="muted">' + s.d + "</p>" +
      (s.birth ? '<label class="field soldate">Ngày sinh (dương lịch)<input type="date" id="obBirth" value="' + esc(call("getBirth", "") || "") + '"></label><div class="muted" id="obBirthH"></div>' : "") +
      (s.notif ? '<button class="small primary" id="obNotif">Cho phép thông báo</button>' : "") +
      '<div class="obdots">' + STEPS.map(function (x, i) { return '<i class="' + (i === step ? "on" : "") + '"></i>'; }).join("") + "</div>";
    $("obNext").textContent = step === STEPS.length - 1 ? "Bắt đầu" : "Tiếp";
    $("obSkip").hidden = step === STEPS.length - 1;
    if ($("obBirth")) $("obBirth").onchange = function () {
      var v = this.value; if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return;
      if (NB) call("setBirth", null, v); else localStorage.setItem("birth", v);
      var p = v.split("-").map(Number), t = Lunar.tuoi(p[2], p[1], p[0]);
      $("obBirthH").textContent = "→ Tuổi " + t.canChi + " · mệnh " + t.menh;
      if (LV.renderAll) LV.renderAll();
    };
    if ($("obNotif")) $("obNotif").onclick = function () { call("requestNotifPermission"); };
  }
  function doneOb() { kvSet("onboard", 1); $("obSheet").hidden = true; }
  $("obNext").onclick = function () { if (step < STEPS.length - 1) { step++; renderOb(); } else doneOb(); };
  $("obSkip").onclick = doneOb;
  LV.showOnboarding = function () { step = 0; renderOb(); $("obSheet").hidden = false; };
  if (!kvGet("onboard", 0) && !(call("getBirth", "") || "")) setTimeout(LV.showOnboarding, 400);
  else if (!kvGet("onboard", 0)) kvSet("onboard", 1); // người dùng cũ đã có dữ liệu: không làm phiền
})();
