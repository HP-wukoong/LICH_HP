(function () {
  var $ = function (id) { return document.getElementById(id); };
  var NB = window.AndroidBridge || null;
  window.addEventListener("error", function (e) {
    try { if (NB && NB.logJsError) NB.logJsError((e.message || "") + " @" + (e.filename || "").split("/").pop() + ":" + (e.lineno || 0)); } catch (x) {}
  });
  // Tiết kiệm pin: bỏ hiệu ứng kính mờ
  try { if (NB && NB.isPowerSave && NB.isPowerSave()) document.body.classList.add("lite"); } catch (e) {}
  var THU = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
  var THU_N = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  var THANG_AM = ["", "Giêng", "Hai", "Ba", "Tư", "Năm", "Sáu", "Bảy", "Tám", "Chín", "Mười", "Mười Một", "Chạp"];
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  /* ---------- Sáng / tối theo máy ---------- */
  window.setDark = function (d) { document.body.classList.toggle("dark", !!d); document.documentElement.className = d ? "dark-pre" : ""; };
  window.setDark(window.__dark);
  if (!NB && window.matchMedia) matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function (e) { window.setDark(e.matches); });

  /* ---------- Ngày lễ ---------- */
  var LE_DUONG = {
    "1/1": "Tết Dương lịch", "9/1": "Ngày HS-SV Việt Nam", "3/2": "Thành lập Đảng CSVN", "14/2": "Lễ Tình nhân",
    "27/2": "Thầy thuốc Việt Nam", "8/3": "Quốc tế Phụ nữ", "26/3": "Thành lập Đoàn TNCS", "30/4": "Giải phóng miền Nam",
    "1/5": "Quốc tế Lao động", "19/5": "Sinh nhật Bác Hồ", "1/6": "Quốc tế Thiếu nhi", "28/6": "Gia đình Việt Nam",
    "27/7": "Thương binh Liệt sĩ", "19/8": "Cách mạng tháng Tám", "2/9": "Quốc khánh", "13/10": "Doanh nhân Việt Nam",
    "20/10": "Phụ nữ Việt Nam", "20/11": "Nhà giáo Việt Nam", "22/12": "Thành lập QĐND Việt Nam", "24/12": "Giáng sinh"
  };
  var LE_AM = {
    "1/1": "Tết Nguyên đán", "2/1": "Tết Nguyên đán", "3/1": "Tết Nguyên đán", "15/1": "Tết Nguyên tiêu",
    "3/3": "Tết Hàn thực", "10/3": "Giỗ Tổ Hùng Vương", "15/4": "Lễ Phật đản", "5/5": "Tết Đoan ngọ",
    "7/7": "Thất tịch", "15/7": "Lễ Vu Lan", "15/8": "Tết Trung thu", "9/9": "Tết Trùng cửu",
    "15/10": "Tết Hạ nguyên", "23/12": "Ông Táo chầu trời"
  };
  function holidays(d, m, y, L) {
    L = L || Lunar.solar2Lunar(d, m, y);
    var h = [];
    if (LE_DUONG[d + "/" + m]) h.push(LE_DUONG[d + "/" + m]);
    if (!L.leap && LE_AM[L.day + "/" + L.month]) h.push(LE_AM[L.day + "/" + L.month] + " (ÂL)");
    return h;
  }
  /* Ngày lễ mở rộng theo nhóm (bật/tắt trong Cài đặt): không tô đỏ, chỉ ghi chú */
  var LE_NHOM = {
    nganh: { ten: "Ngày truyền thống Việt Nam", duong: { "6/1": "Tổng tuyển cử đầu tiên (1946)", "3/3": "Bộ đội Biên phòng", "27/3": "Thể thao Việt Nam",
      "21/4": "Sách và Văn hóa đọc VN", "27/4": "Kiến trúc sư VN", "7/5": "Chiến thắng Điện Biên Phủ", "18/5": "Khoa học và Công nghệ VN",
      "6/6": "Người cao tuổi VN", "21/6": "Báo chí Cách mạng VN", "20/7": "Truyền thống Cảnh sát nhân dân", "28/8": "Truyền thống ngành Giao thông vận tải",
      "4/10": "Toàn dân Phòng cháy chữa cháy", "10/10": "Giải phóng Thủ đô", "14/10": "Nông dân VN", "15/10": "Hội LHTN Việt Nam",
      "9/11": "Pháp luật Việt Nam", "18/11": "Đại đoàn kết toàn dân tộc", "23/11": "Di sản Văn hóa VN", "26/12": "Dân số Việt Nam" } },
    qt: { ten: "Ngày quốc tế", duong: { "20/3": "Quốc tế Hạnh phúc", "1/4": "Cá tháng Tư", "22/4": "Ngày Trái Đất", "5/6": "Môi trường thế giới",
      "1/10": "Quốc tế Người cao tuổi", "16/10": "Lương thực thế giới", "31/10": "Halloween", "1/12": "Thế giới phòng chống AIDS" }, dong: true },
    phat: { ten: "Phật giáo (âm lịch)", am: { "8/2": "Vía Phật Thích Ca xuất gia", "15/2": "Vía Phật nhập Niết bàn", "19/2": "Vía Quán Thế Âm đản sinh",
      "4/4": "Vía Văn Thù Bồ Tát", "19/6": "Vía Quán Thế Âm thành đạo", "30/7": "Vía Địa Tạng Bồ Tát", "19/9": "Vía Quán Thế Âm xuất gia",
      "17/11": "Vía Phật A Di Đà", "8/12": "Vía Phật Thích Ca thành đạo" } },
    cong: { ten: "Công giáo", duong: { "25/12": "Lễ Giáng sinh", "15/8": "Đức Mẹ Lên Trời", "1/11": "Lễ Các Thánh", "8/12": "Đức Mẹ Vô Nhiễm" }, phucSinh: true }
  };
  function phucSinh(y) { // Chúa nhật Phục sinh (thuật toán Gregorian)
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, mo - 1, da);
  }
  function holGroups() { try { var s = NB && NB.getKV ? NB.getKV("holgroups") : localStorage.getItem("kv_holgroups"); return s ? JSON.parse(s) : { nganh: true, qt: true, phat: false, cong: false }; } catch (e) { return { nganh: true, qt: true }; } }
  function leKhac(d, m, y, L) {
    L = L || Lunar.solar2Lunar(d, m, y);
    var g = holGroups(), out = [];
    Object.keys(LE_NHOM).forEach(function (k) {
      if (!g[k]) return; var G = LE_NHOM[k];
      if (G.duong && G.duong[d + "/" + m]) out.push(G.duong[d + "/" + m]);
      if (G.am && !L.leap && G.am[L.day + "/" + L.month]) out.push(G.am[L.day + "/" + L.month]);
      if (G.phucSinh) {
        var ps = phucSinh(y), off = Math.round((new Date(y, m - 1, d) - ps) / 864e5);
        var M = { "-46": "Thứ Tư Lễ Tro", "-7": "Chúa nhật Lễ Lá", "-2": "Thứ Sáu Tuần Thánh", "0": "Đại lễ Phục Sinh", "39": "Chúa Thăng Thiên", "49": "Lễ Chúa Thánh Thần Hiện Xuống" };
        if (M[off]) out.push(M[off]);
      }
      if (G.dong) { // Ngày của Mẹ (CN thứ 2 tháng 5), Ngày của Cha (CN thứ 3 tháng 6)
        var dt = new Date(y, m - 1, d), n = Math.ceil(d / 7);
        if (dt.getDay() === 0 && m === 5 && n === 2) out.push("Ngày của Mẹ");
        if (dt.getDay() === 0 && m === 6 && n === 3) out.push("Ngày của Cha");
      }
    });
    return out;
  }
  function amText(L) { return L.day + "/" + L.month + (L.leap ? " nhuận" : ""); }
  function thangAm(L) { return "tháng " + THANG_AM[L.month] + (L.leap ? " (nhuận)" : ""); }

  /* ---------- Ngày sinh & tuổi ---------- */
  function getBirth() {
    try { return (NB ? NB.getBirth() : localStorage.getItem("birth")) || ""; } catch (e) { return ""; }
  }
  function setBirth(v) {
    try { if (NB) NB.setBirth(v); else localStorage.setItem("birth", v); } catch (e) {}
  }
  function tuoiOf(b) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b || "")) return null;
    var p = b.split("-").map(Number), t = Lunar.tuoi(p[2], p[1], p[0]);
    t.birth = pad(p[2]) + "/" + pad(p[1]) + "/" + p[0];
    t.birthLunar = amText(t.lunar) + " năm " + t.canChi;
    return t;
  }
  /* Danh sách người xem tuổi: "Tôi" (ngày sinh chính) + các thành viên gia đình (giadinh.js) */
  function people() {
    var out = [], me = tuoiOf(getBirth());
    if (me) { me.name = "Tôi"; out.push(me); }
    var ex = []; try { ex = window.LV && LV.extraPeople ? LV.extraPeople() : []; } catch (e) {}
    ex.forEach(function (p) { var t = tuoiOf(p.birth); if (t) { t.name = p.name; out.push(t); } });
    return out;
  }
  function tuoiInfo() {
    var b = getBirth(); if (!/^\d{4}-\d{2}-\d{2}$/.test(b)) return null;
    var p = b.split("-").map(Number), t = Lunar.tuoi(p[2], p[1], p[0]);
    t.birth = pad(p[2]) + "/" + pad(p[1]) + "/" + p[0];
    t.birthLunar = amText(t.lunar) + " năm " + t.canChi;
    return t;
  }
  function familyRows(n) {
    var ps = people().slice(1); if (!ps.length) return "";
    return '<div class="fam">' + ps.slice(0, 6).map(function (p, i) {
      var e = Lunar.danhGia(n.getDate(), n.getMonth() + 1, n.getFullYear(), p.chi);
      return '<div class="famrow" data-p="' + (i + 1) + '"><b>' + esc(p.name) + "</b><span>" + p.canChi + (e.xung ? " · xung" : "") + "</span>" + dots(e.diem) +
        '<span class="chip c' + e.diem + '">' + e.muc + "</span></div>";
    }).join("") + "</div>";
  }
  function dots(n) { var s = '<span class="dots">'; for (var i = 1; i <= 5; i++) s += '<i class="' + (i <= n ? "f" : "") + '"></i>'; return s + "</span>"; }

  /* ---------- Đồng hồ & Hôm nay ---------- */
  var lastKey = "";
  function tick() {
    var n = new Date(), d = n.getDate(), m = n.getMonth() + 1, y = n.getFullYear();
    var ck = pad(n.getHours()) + ":" + pad(n.getMinutes()), ce = $("clock");
    if (ce.textContent !== ck) ce.textContent = ck;   // chỉ ghi khi đổi phút: tránh vẽ lại & co chữ mỗi giây
    var key = d + "/" + m + "/" + y + "/" + n.getHours();
    if (key === lastKey) return;
    lastKey = key;
    var L = Lunar.solar2Lunar(d, m, y);
    $("hWeek").innerHTML = "<b>" + THU[n.getDay()] + "</b><span>Tuần " + Lunar.isoWeek(d, m, y) + "</span>";
    var hd = d + " tháng " + m + ", " + y;
    if ($("hDate").textContent !== hd) { $("hDate").textContent = hd; setTimeout(function () { if (window.LV && LV.fitText) LV.fitText(); }, 0); }
    $("gioCC").textContent = "Giờ " + Lunar.canChiHour(L.jd, n.getHours());
    $("lunarBig").innerHTML = L.day + "<small>/" + L.month + (L.leap ? "N" : "") + "</small>";
    $("lunarYear").textContent = "Năm " + Lunar.canChiYear(L.year);
    renderDayInfo();
    if (viewY === null) { viewY = y; viewM = m; selD = [d, m, y]; }
    renderCal();
  }

  /* Ngày đang xem ở trang chủ: hôm nay, hoặc ngày đã vuốt tới trên tờ lịch (kiểu B) */
  function focusDate() { try { if (window.LV && LV.homeDate) return LV.homeDate(); } catch (e) {} return new Date(); }
  function dayLabel(n) {
    var t = new Date(); t.setHours(0, 0, 0, 0); var x = new Date(n); x.setHours(0, 0, 0, 0);
    var k = Math.round((x - t) / 864e5);
    return k === 0 ? "Hôm nay" : k === 1 ? "Ngày mai" : k === -1 ? "Hôm qua" : THU_N[n.getDay()] + " " + pad(n.getDate()) + "/" + pad(n.getMonth() + 1);
  }
  function renderDayInfo() {
    var n = focusDate(), d = n.getDate(), m = n.getMonth() + 1, y = n.getFullYear(), L = Lunar.solar2Lunar(d, m, y);
    var hol = holidays(d, m, y, L), lbl = dayLabel(n);
    var rows = [
      ["Ngày", Lunar.canChiDay(L.jd) + " · tháng " + Lunar.canChiMonth(L.month, L.year)],
      ["Tiết khí", Lunar.tietKhi(L.jd)],
      ["Giờ hoàng đạo", Lunar.gioHoangDao(L.jd).map(function (g) { return g.split(" ")[0]; }).join(", ")]
    ];
    if (window.NCT) {
      var st = NCT.saoTu(d, m, y), hh = NCT.huong(L.jd), kk = NCT.ngayKy(L.day, L.month, (L.jd + 1) % 12);
      rows.push(["Sao", st.day + " (" + (st.tot ? "tốt" : "xấu") + ")"]);
      rows.push(["Xuất hành", "Hỷ thần " + hh.hy + " · Tài thần " + hh.tai]);
      if (kk.length) rows.push(["Ngày kỵ", kk.map(function (k) { return k.ten; }).join(", "), "hol"]);
    }
    if (hol.length) rows.unshift(["Sự kiện", hol.join(", "), "hol"]);
    if (lbl !== "Hôm nay") rows.unshift(["Đang xem", (lbl === "Ngày mai" || lbl === "Hôm qua" ? lbl + " · " : "") + THU_N[n.getDay()] + " " + pad(d) + "/" + pad(m) + "/" + y +
      " · ÂL " + L.day + "/" + L.month + (L.leap ? "N" : ""), "viewing"]);
    $("todayInfo").innerHTML = rows.map(function (r) { return '<div class="r"><span>' + r[0] + '</span><b class="' + (r[2] || "") + '">' + esc(r[1]) + "</b></div>"; }).join("");
    renderAgeCard();
    if (lastWx) { if (sameDay(n, new Date())) renderWeather(lastWx.w, lastWx.place, lastWx.ts); else dayWx(n); }
  }
  function renderAgeCard() {
    var t = tuoiInfo(), n = focusDate();
    if (!t) {
      $("ageCard").innerHTML = '<div class="age"><div class="av">?</div><div class="m"><b>Xem ngày tốt xấu theo tuổi</b><div class="s">Nhập ngày sinh một lần trong Cài đặt</div></div><button class="small">Nhập</button></div>';
      $("ageCard").onclick = function () { openTab("tab-set"); setTimeout(function () { if (LV.revealSetting) LV.revealSetting("birth"); $("birth").focus(); }, 200); };
      return;
    }
    var r = Lunar.danhGia(n.getDate(), n.getMonth() + 1, n.getFullYear(), t.chi);
    $("ageCard").innerHTML = '<div class="age"><div class="av">' + t.chiName + '</div><div class="m"><div class="s">' + dayLabel(n) + " với tuổi " + t.canChi +
      '</div><b>' + r.muc + "</b> " + dots(r.diem) + '<div class="s">Giờ tốt: ' + r.gioTot.slice(0, 4).map(function (g) { return g.split(" ")[0]; }).join(", ") +
      '</div></div><span class="chip c' + r.diem + '">Chi tiết ›</span></div>' + familyRows(n);
    $("ageCard").onclick = function (e) { var row = e.target.closest("[data-p]"); openAge(row ? +row.getAttribute("data-p") : 0); };
  }

  /* ---------- Lịch tháng ---------- */
  var viewY = null, viewM = null, selD = null;
  function renderCal() {
    var first = new Date(viewY, viewM - 1, 1), start = (first.getDay() + 6) % 7, t = new Date(), html = "";
    var last = new Date(viewY, viewM, 0).getDate();
    var La = Lunar.solar2Lunar(1, viewM, viewY), Lb = Lunar.solar2Lunar(last, viewM, viewY);
    $("calTitle").textContent = "Tháng " + viewM + ", " + viewY;
    var w1 = Lunar.isoWeek(1, viewM, viewY), w2 = Lunar.isoWeek(last, viewM, viewY);
    $("calSub").innerHTML = "<span>Tuần " + w1 + "–" + w2 + " · năm " + Lunar.canChiYear(Lb.year) + "</span><span>Âm lịch " + esc(La.month === Lb.month ? thangAm(La) : "tháng " + THANG_AM[La.month] + (La.leap ? " nhuận" : "") + " – " + THANG_AM[Lb.month] + (Lb.leap ? " nhuận" : "")) + "</span>";
    var tw = Lunar.isoWeek(t.getDate(), t.getMonth() + 1, t.getFullYear());
    for (var i = 0; i < 42; i++) {
      var dt = new Date(viewY, viewM - 1, 1 - start + i), d = dt.getDate(), m = dt.getMonth() + 1, y = dt.getFullYear();
      if (i % 7 === 0) {
        if (i >= 35 && m !== viewM) break;
        var wk = Lunar.isoWeek(d, m, y), cur = wk === tw && Math.abs(dt - t) < 7 * 864e5;
        html += '<div class="wk' + (cur ? " cur" : "") + '">' + wk + "</div>";
      }
      var L = Lunar.solar2Lunar(d, m, y), cls = "cell";
      if (i % 7 === 6) cls += " sun";
      if (m !== viewM) cls += " other";
      if (d === t.getDate() && m === t.getMonth() + 1 && y === t.getFullYear()) cls += " today";
      else if (selD && selD[0] === d && selD[1] === m && selD[2] === y) cls += " sel";
      if (holidays(d, m, y, L).length) cls += " dot"; else if (leKhac(d, m, y, L).length) cls += " dot2";
      var lt = L.day === 1 ? L.day + "/" + L.month + (L.leap ? "N" : "") : L.day;
      html += '<div class="' + cls + '" data-d="' + d + "/" + m + "/" + y + '"><span class="s">' + d + '</span><span class="l' + (L.day === 1 || L.day === 15 ? " m" : "") + '">' + lt + "</span></div>";
    }
    $("calGrid").innerHTML = html;
    renderSel();
    renderEvents();
  }
  function renderSel() {
    if (!selD) return;
    var d = selD[0], m = selD[1], y = selD[2], dt = new Date(y, m - 1, d), L = Lunar.solar2Lunar(d, m, y), hol = holidays(d, m, y, L).concat(leKhac(d, m, y, L));
    $("selDay").innerHTML = '<div class="bx"><b>' + d + "</b><span>" + THU_N[dt.getDay()] + " · Tuần " + Lunar.isoWeek(d, m, y) + '</span></div><div class="tx"><b>Âm lịch ' +
      amText(L) + " " + Lunar.canChiYear(L.year) + "</b><br>Ngày " + Lunar.canChiDay(L.jd) + " · Tiết " + Lunar.tietKhi(L.jd) +
      "<br>Hoàng đạo: " + Lunar.gioHoangDao(L.jd).map(function (g) { return g.split(" ")[0]; }).join(", ") +
      (hol.length ? '<br><b class="hol">' + esc(hol.join(", ")) + "</b>" : "") + "</div>";
    renderDetail(d, m, y, L);
    var t = tuoiInfo();
    if (!t) { $("selAge").style.display = "none"; return; }
    var r = Lunar.danhGia(d, m, y, t.chi);
    $("selAge").style.display = "";
    $("selAge").innerHTML = '<div class="age"><div class="av">' + t.chiName + '</div><div class="m"><div class="s">Với tuổi ' + t.canChi + " · " + r.than +
      " · trực " + r.truc + "</div><b>" + r.muc + "</b> " + dots(r.diem) + '<div class="s">Giờ tốt: ' + r.gioTot.map(function (g) { return g.split(" ")[0]; }).join(", ") + "</div></div></div>";
  }
  /* Chi tiết ngày đang chọn: 28 tú, hướng xuất hành, giờ Lý Thuần Phong, ngày kỵ + lối tắt */
  function renderDetail(d, m, y, L) {
    if (!window.NCT) return;
    var s = NCT.saoTu(d, m, y), h = NCT.huong(L.jd), ky = NCT.ngayKy(L.day, L.month, (L.jd + 1) % 12), xh = NCT.xuatHanh(L.day, L.month);
    var html = '<div class="sec">CHI TIẾT NGÀY</div>' +
      '<div class="dtl"><span>Sao (28 tú)</span><b class="' + (s.tot ? "ok" : "bad") + '">' + s.day + " – " + (s.tot ? "tốt" : "xấu") + "</b></div><div class=\"dtn\">" + esc(s.y) + "</div>" +
      '<div class="dtl"><span>Hướng xuất hành</span><b>Hỷ thần: ' + h.hy + "<br>Tài thần: " + h.tai + "</b></div>" +
      (ky.length ? ky.map(function (k) { return '<div class="dtl"><span>Ngày kỵ</span><b class="bad">' + k.ten + '</b></div><div class="dtn">' + k.y + "</div>"; }).join("") : '<div class="dtl"><span>Ngày kỵ</span><b class="ok">Không phạm Tam Nương, Nguyệt Kỵ, Dương Công, Thụ Tử, Sát Chủ</b></div>') +
      (function () {
        var tk = Lunar.tietKhiInfo ? Lunar.tietKhiInfo(L.jd) : null; if (!tk) return "";
        var f = function (o) { return pad(o.d) + "/" + pad(o.m) + " khoảng " + pad(o.h) + ":" + pad(o.mi); };
        return '<div class="dtl"><span>Tiết khí</span><b>' + tk.ten + "<small>bắt đầu " + f(tk.start) + " · tiếp theo " + tk.next.ten + " " + f(tk.next.at) + "</small></b></div>";
      })() +
      (function () {
        var gs = Lunar.gioSao ? Lunar.gioSao(L.jd) : null; if (!gs) return "";
        var ct = (function () { var tt = tuoiInfo(); return tt ? tt.chi : -1; })();
        return '<details class="dtx"><summary>Giờ hoàng – hắc đạo (12 sao)</summary>' + gs.map(function (g) {
          var note = g.xungNgay ? " · xung ngày" : (ct >= 0 && (g.i - ct + 12) % 12 === 6 ? " · xung tuổi bạn" : "");
          return '<div class="dtl"><span>' + g.chi + "<small>" + g.khung + '</small></span><b class="' + (g.tot && !note ? "ok" : g.tot ? "" : "bad") + '">' + g.sao + "<small>" + (g.tot ? "Hoàng đạo – tốt" : "Hắc đạo – xấu") + note + "</small></b></div>";
        }).join("") + "</details>";
      })() +
      '<details class="dtx"><summary>Giờ xuất hành (Lý Thuần Phong)</summary>' + xh.map(function (x) {
        return '<div class="dtl"><span>' + x.gio + "<small>" + x.khung + '</small></span><b class="' + (x.tot ? "ok" : "bad") + '">' + x.ten + "<small>" + x.y + "</small></b></div>";
      }).join("") + "</details>" +
      '<div class="row2 dtact"><button class="small" data-a="rem">＋ Nhắc việc</button><button class="small" data-a="gio">🕯️ Ghi giỗ</button><button class="small" data-a="vk">🙏 Văn khấn</button></div>';
    $("selDetail").innerHTML = html;
    $("selDetail").querySelector(".dtact").onclick = function (e) {
      var b = e.target.closest("[data-a]"); if (!b) return; var a = b.getAttribute("data-a");
      if (a === "rem" && LV.openRem) LV.openRem({ d: L.day, m: L.month });
      if (a === "gio" && LV.openTool) LV.openTool("sogio", { add: 1, d: L.day, m: L.month, nam: L.year });
      if (a === "vk" && LV.openVK) LV.openVK(L.day === 1 || L.day === 15 ? "ram" : undefined, new Date(y, m - 1, d));
    };
  }
  function deviceEvents() {
    try { return NB && NB.getEvents ? JSON.parse(NB.getEvents(60)) : null; } catch (e) { return null; }
  }
  window.onCalendarChanged = function () { renderCal(); if ($("tab-set").classList.contains("active")) renderSettings(); };
  function renderEvents() {
    var dev = deviceEvents();
    if (dev) {
      var t0 = new Date(), d0 = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate());
      dev = dev.filter(function (e) { return new Date(e.y, e.m - 1, e.d) >= d0; });   // bỏ sự kiện đã qua (danh sách cũ sau nửa đêm…)
      var html = dev.slice(0, 5).map(function (e) {
        var dt = new Date(e.y, e.m - 1, e.d), today = e.y === t0.getFullYear() && e.m === t0.getMonth() + 1 && e.d === t0.getDate();
        var col = e.kind === 1 ? "var(--red)" : e.kind === 2 ? "var(--orange)" : "var(--acc)";
        return '<div class="ev"><span><i style="display:inline-block;width:7px;height:7px;border-radius:4px;background:' + col + ';margin-right:8px"></i>' +
          (e.kind === 1 ? '<span class="hol" style="color:var(--red)!important">' + esc(e.title) + "</span>" : esc(e.title)) + "</span><b>" +
          (today ? "Hôm nay" : THU_N[dt.getDay()] + " · " + pad(e.d) + "/" + pad(e.m)) + (e.time ? " " + e.time : "") + "</b></div>";
      }).join("");
      $("events").innerHTML = html || '<div class="muted">Không có sự kiện.</div>';
      return;
    }
    var out = [], t = new Date(); t.setHours(0, 0, 0, 0);
    for (var k = 1; k <= 120 && out.length < 4; k++) {
      var dt = new Date(t.getTime() + k * 864e5), d = dt.getDate(), m = dt.getMonth() + 1, y = dt.getFullYear();
      var L = Lunar.solar2Lunar(d, m, y), h = holidays(d, m, y, L);
      if (L.day === 1 && !h.length) h = ["Mùng 1 " + thangAm(L)];
      if (L.day === 15 && !h.length) h = ["Rằm " + thangAm(L)];
      h.forEach(function (x) { if (out.length < 4) out.push('<div class="ev"><span>' + esc(x) + "</span><b>" + THU_N[dt.getDay()] + " · " + pad(d) + "/" + pad(m) + "</b></div>"); });
    }
    $("events").innerHTML = out.join("");
  }
  $("calGrid").addEventListener("click", function (e) {
    var c = e.target.closest(".cell"); if (!c) return;
    var p = c.getAttribute("data-d").split("/").map(Number);
    selD = p; if (p[1] !== viewM) { viewM = p[1]; viewY = p[2]; }
    renderCal();
  });
  function shiftM(k) { viewM += k; if (viewM < 1) { viewM = 12; viewY--; } if (viewM > 12) { viewM = 1; viewY++; } renderCal(); }
  $("prevM").onclick = function () { shiftM(-1); };
  $("nextM").onclick = function () { shiftM(1); };
  function calToday() { var t = new Date(); viewY = t.getFullYear(); viewM = t.getMonth() + 1; selD = [t.getDate(), viewM, viewY]; renderCal(); }
  $("btnToday").onclick = calToday;
  var sx = null, sy = null;
  $("calGrid").addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  $("calGrid").addEventListener("touchend", function (e) {
    if (sx === null) return; var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = sy = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) shiftM(dx < 0 ? 1 : -1);
  }, { passive: true });

  /* ---------- Màn xem ngày theo tuổi ---------- */
  var ageIdx = 0;
  function openAge(idx) {
    var ps = people(); if (!ps.length) return;
    ageIdx = typeof idx === "number" && idx >= 0 && idx < ps.length ? idx : 0;
    var t = ps[ageIdx];
    $("agePeople").innerHTML = ps.length > 1 ? ps.map(function (p, i) { return '<button class="chp' + (i === ageIdx ? " on" : "") + '" data-i="' + i + '">' + esc(p.name) + "</button>"; }).join("") : "";
    $("agePeople").onclick = function (e) { var b = e.target.closest("[data-i]"); if (b) openAge(+b.getAttribute("data-i")); };
    var n = focusDate(), r = Lunar.danhGia(n.getDate(), n.getMonth() + 1, n.getFullYear(), t.chi);
    $("ageProfile").innerHTML = '<div class="av">' + t.chiName + '</div><div class="m"><div class="s">Ngày sinh ' + t.birth + " · ÂL " + t.birthLunar +
      "</div><b>" + (t.name && t.name !== "Tôi" ? esc(t.name) + " · " : "") + "Tuổi " + t.canChi + '</b><div class="s">Mệnh ' + t.menh + '</div></div><button class="small" id="ageEdit">Sửa</button>';
    $("ageEdit").onclick = function () { closeAge(); history.replaceState({ tab: "tab-set" }, ""); showTab("tab-set"); setTimeout(function () { if (LV.revealSetting) LV.revealSetting("birth"); }, 120); };
    var L = r.L;
    $("ageHero").innerHTML = '<div class="s">' + dayLabel(n) + " · " + THU_N[n.getDay()] + " " + pad(n.getDate()) + "/" + pad(n.getMonth() + 1) + " · ÂL " + amText(L) +
      " · ngày " + r.canChiNgay + '</div><div class="m"><b>' + r.muc + "</b>" + dots(r.diem) + '</div><div class="g">Giờ tốt cho bạn: ' + r.gioTot.join(", ") + "</div>";
    $("ageWhy").innerHTML = r.lyDo.map(function (x) {
      return '<div class="why"><span class="k ' + (x.ok > 0 ? "p" : x.ok < 0 ? "n" : "z") + '">' + (x.ok > 0 ? "✓" : x.ok < 0 ? "✕" : "–") + "</span><div><b>" + esc(x.t) + "</b><small>" + esc(x.n) + "</small></div></div>";
    }).join("");
    $("ageUpTitle").textContent = "14 NGÀY TIẾP THEO CHO TUỔI " + t.canChi.toUpperCase();
    var up = "";
    for (var k = 1; k <= 14; k++) {
      var dt = new Date(n.getFullYear(), n.getMonth(), n.getDate() + k), d = dt.getDate(), m = dt.getMonth() + 1, y = dt.getFullYear();
      var e = Lunar.danhGia(d, m, y, t.chi), why = e.xung ? "Xung tuổi " + t.chiName : (e.hoangDao ? "Hoàng đạo " : "Hắc đạo ") + e.than + " · trực " + e.truc;
      up += '<div class="up"><div class="d">' + THU_N[dt.getDay()] + " · " + pad(d) + "/" + pad(m) + "<small>" + amText(e.L) + " · " + e.canChiNgay +
        '</small></div><div class="w">' + why + '</div><span class="chip c' + e.diem + '">' + e.muc + "</span></div>";
    }
    $("ageUp").innerHTML = up;
    $("scrAge").classList.add("show"); $("scrAge").scrollTop = 0;
    if (!(history.state && history.state.age)) history.pushState({ age: 1, tab: curTab }, "");
  }
  function closeAge() { $("scrAge").classList.remove("show"); }
  $("ageBack").onclick = function () { history.back(); };
  window.addEventListener("popstate", function () {
    var s = history.state || {};
    if (!s.age) closeAge();
    if (!s.sheet) { $("wgHelp").hidden = true; if (window.LV && LV.closeSheet) LV.closeSheet(); }
    showTab(s.tab || "tab-today");
  });

  /* ---------- Tab ---------- */
  var curTab = "tab-today", TABS = ["tab-today", "tab-cal", "tab-giale", "tab-weather", "tab-set"];
  function showTab(id) {
    if (TABS.indexOf(id) < 0) id = "tab-today";
    var changed = id !== curTab; curTab = id;
    document.querySelectorAll("nav.bottom button").forEach(function (x) { x.classList.toggle("active", x.getAttribute("data-tab") === id); });
    document.querySelectorAll(".tab").forEach(function (x) { x.classList.toggle("active", x.id === id); });
    var pill = document.querySelector("nav.bottom .pill");
    if (pill) {
      pill.style.setProperty("--i", TABS.indexOf(id));
      if (changed) { pill.classList.remove("squish"); void pill.offsetWidth; pill.classList.add("squish"); }
    }
    if (id === "tab-set") renderSettings();
    if (id === "tab-cal" && window.LV && LV.renderViec) LV.renderViec();
    if (changed) window.scrollTo(0, 0);
  }
  function openTab(id) {
    if (id === curTab) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    var s = history.state || {};
    if (id === "tab-today") { if (s.tab && !s.age) { history.back(); return; } showTab(id); return; }
    if (s.tab && !s.age) history.replaceState({ tab: id }, ""); else history.pushState({ tab: id }, "");
    showTab(id);
  }
  document.querySelectorAll("nav.bottom button").forEach(function (b) {
    b.onclick = function () {
      var id = b.getAttribute("data-tab");
      if (id === "tab-cal") calToday();   // mục Lịch luôn mở ra ngày hôm nay
      openTab(id);
    };
  });

  /* ---------- Thời tiết ---------- */
  function icon(code, isDay, cls) { return '<div class="ic ' + (cls || "") + '">' + WX.icon(code, isDay) + "</div>"; }
  function currentModel() { try { return NB ? NB.getModel() : (localStorage.getItem("model") || "ecmwf_ifs"); } catch (e) { return "ecmwf_ifs"; } }

  var lastWx = null;
  function sameDay(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
  /* Trang chủ đang xem ngày khác (lật tờ lịch): ô thời tiết hiện dự báo của đúng ngày đó */
  function dayWx(n) {
    if (!lastWx) return;
    var w = lastWx.w, dly = w.daily, h = w.hourly, key = n.getFullYear() + "-" + pad(n.getMonth() + 1) + "-" + pad(n.getDate());
    var k = dly.time.indexOf(key), lbl = dayLabel(n);
    $("upd").innerHTML = '<span class="viewing">Dự báo ' + esc(lbl === "Ngày mai" ? "ngày mai" : lbl === "Hôm qua" ? "hôm qua" : lbl) + "</span>";
    if (k < 0) {
      $("wIcon").innerHTML = ""; $("wTemp").textContent = "–";
      $("wDesc").textContent = sameDay(n, new Date()) || n > new Date() ? "Chưa có dự báo cho ngày này (chỉ có 7 ngày tới)" : "Ngày đã qua – không có dữ liệu";
      $("wHL").innerHTML = ""; $("hint1").innerHTML = ""; $("hours5").innerHTML = "";
      return;
    }
    var pp = dly.precipitation_probability_max ? dly.precipitation_probability_max[k] : null;
    var uv = dly.uv_index_max && dly.uv_index_max[k] != null ? Math.round(dly.uv_index_max[k]) : null;
    $("wIcon").innerHTML = WX.icon(dly.weather_code[k], 1);
    $("wTemp").textContent = Math.round(dly.temperature_2m_max[k]) + "°";
    $("wDesc").textContent = WX.desc(dly.weather_code[k]) + " · thấp " + Math.round(dly.temperature_2m_min[k]) + "°";
    $("wHL").innerHTML = (pp != null ? "Mưa " + pp + "%<br>" : "") + (uv != null ? "UV " + uv + "<br>" : "") + "Lặn " + ((dly.sunset && dly.sunset[k]) || "–").slice(11);
    var five = "", rainH = [], maxP = 0;
    for (var i = 0; i < h.time.length; i++) {
      if (h.time[i].slice(0, 10) !== key) continue;
      var hr = +h.time[i].slice(11, 13), pr = h.precipitation_probability ? h.precipitation_probability[i] : null;
      if ((pr != null && pr >= 50) || h.weather_code[i] >= 61) { rainH.push(hr); maxP = Math.max(maxP, pr || 0); }
      if ([6, 9, 12, 15, 18].indexOf(hr) >= 0)
        five += "<div>" + hr + "h" + icon(h.weather_code[i], h.is_day[i]) + "<b>" + Math.round(h.temperature_2m[i]) + '°</b><div class="p">' + WX.popText(h, i) + "</div></div>";
    }
    $("hours5").innerHTML = five;
    $("hint1").innerHTML = rainH.length ? '<div class="ic">' + (WX_ICONS.umbrella || "") + "</div><span>" + lbl + ": có thể mưa khoảng " + rainH[0] + "h" +
      (rainH.length > 1 ? "–" + rainH[rainH.length - 1] + "h" : "") + (maxP ? " (tới " + maxP + "%)" : "") + "</span>" : "";
  }
  function renderWeather(w, placeName, ts) {
    lastWx = { w: w, place: placeName, ts: ts };
    var c = w.current, dly = w.daily, h = w.hourly, num = WX.num;
    var place = placeName || "Vị trí hiện tại", t = new Date(ts), hint = WX.rainHint(w);
    $("place").textContent = place; $("place2").textContent = place;
    var old = ts && Date.now() - ts > 3 * 3600e3;
    $("upd").innerHTML = ts ? (old ? '<span class="stale">Dữ liệu cũ · ' : "Cập nhật ") + (t.toDateString() === new Date().toDateString() ? "" : pad(t.getDate()) + "/" + pad(t.getMonth() + 1) + " ") + pad(t.getHours()) + ":" + pad(t.getMinutes()) + (old ? "</span>" : "") : "";
    $("wIcon").innerHTML = WX.icon(c.weather_code, c.is_day);
    $("wTemp").textContent = Math.round(c.temperature_2m) + "°";
    $("wDesc").textContent = WX.desc(c.weather_code) + " · cảm giác " + Math.round(c.apparent_temperature) + "°";
    $("wHL").innerHTML = "Cao " + Math.round(dly.temperature_2m_max[0]) + "°<br>Thấp " + Math.round(dly.temperature_2m_min[0]) + "°<br>Ẩm " + c.relative_humidity_2m + "%";
    var hintHtml = hint ? '<div class="ic">' + (WX_ICONS.umbrella || "") + "</div><span>" + esc(hint) + "</span>" : "";
    $("hint1").innerHTML = hintHtml; $("hint2").innerHTML = hintHtml;

    var i0 = WX.hourIndex(w), five = "", firstRain = -1;
    for (var i = i0 + 1; i < Math.min(i0 + 6, h.time.length); i++) {
      var pr = h.precipitation_probability ? h.precipitation_probability[i] : null;
      var rainy = h.weather_code[i] >= 51 || (pr != null && pr >= 50);
      if (rainy && firstRain < 0) firstRain = i;
      five += '<div class="' + (i === firstRain ? "on" : "") + '">' + WX.hourOf(h.time[i]) + "h" + icon(h.weather_code[i], h.is_day[i]) +
        "<b>" + Math.round(h.temperature_2m[i]) + '°</b><div class="p">' + WX.popText(h, i) + "</div></div>";
    }
    $("hours5").innerHTML = five;

    $("hIcon").innerHTML = WX.icon(c.weather_code, c.is_day);
    $("hTemp").textContent = Math.round(c.temperature_2m) + "°";
    $("hDesc").textContent = WX.desc(c.weather_code) + " · cảm giác " + Math.round(c.apparent_temperature) + "°";
    var uv = dly.uv_index_max && dly.uv_index_max[0] != null ? Math.round(dly.uv_index_max[0]) : null;
    var uvT = uv == null ? "–" : uv + (uv >= 8 ? " · rất cao" : uv >= 6 ? " · cao" : uv >= 3 ? " · TB" : " · thấp");
    $("hMet").innerHTML = "<div>Ẩm<b>" + c.relative_humidity_2m + "%</b></div><div>Gió<b>" + Math.round(c.wind_speed_10m) + " km/h</b></div><div>UV<b>" + uvT +
      "</b></div><div>Lặn<b>" + ((dly.sunset && dly.sunset[0]) || "–").slice(11) + "</b></div>";

    var hh = "";
    for (var j = i0; j < Math.min(i0 + 24, h.time.length); j++) {
      hh += "<div>" + (j === i0 ? "Giờ này" : WX.hourOf(h.time[j]) + "h") + icon(h.weather_code[j], h.is_day[j]) + "<b>" + Math.round(h.temperature_2m[j]) +
        '°</b><div class="p">' + WX.popText(h, j) + "</div></div>";
    }
    $("h24").innerHTML = hh;
    var fd = focusDate(); if (!sameDay(fd, new Date())) dayWx(fd);

    var lo = Math.min.apply(null, dly.temperature_2m_min), hi = Math.max.apply(null, dly.temperature_2m_max), span = Math.max(1, hi - lo), dd = "";
    for (var k = 0; k < dly.time.length; k++) {
      var p = dly.time[k].split("-").map(Number), dt = new Date(p[0], p[1] - 1, p[2]), L = Lunar.solar2Lunar(p[2], p[1], p[0]);
      var mn = dly.temperature_2m_min[k], mx = dly.temperature_2m_max[k];
      var pp = dly.precipitation_probability_max ? dly.precipitation_probability_max[k] : null;
      var ps = dly.precipitation_sum ? num(dly.precipitation_sum[k], 0) : 0;
      var ppT = pp != null ? pp + "%" : (ps >= 0.1 ? ps.toFixed(1) + "mm" : "");
      dd += '<div class="d7"><div class="n"><b>' + (k === 0 ? "Hôm nay" : THU[dt.getDay()]) + "</b><div>" + pad(p[2]) + "/" + pad(p[1]) + " · ÂL " + L.day + "/" + L.month +
        "</div></div>" + icon(dly.weather_code[k], 1) + '<span class="pp">' + ppT + '</span><div class="bar"><span class="lo">' + Math.round(mn) +
        '°</span><span class="tr"><i style="left:' + ((mn - lo) / span * 100).toFixed(0) + "%;right:" + ((hi - mx) / span * 100).toFixed(0) + '%"></i></span><b>' + Math.round(mx) + "°</b></div></div>";
    }
    $("d7").innerHTML = dd;
    var mdl = (WX.MODELS.filter(function (x) { return x.id === currentModel(); })[0] || {}).name || "";
    $("src").textContent = "Nguồn: Open-Meteo · " + mdl;
    // phần chi tiết (đa mô hình, thực đo, theo buổi…) luôn vẽ lại sau phần cơ bản
    try { if (LV.wxPlus && lastFull) LV.wxPlus(lastFull); } catch (e2) { if (window.console) console.error("wxPlus", e2); }
  }
  var lastFull = null;

  function setSpin(on) { document.querySelectorAll(".btnRefresh").forEach(function (b) { b.classList.toggle("spin", on); }); }
  var lastTs = 0;
  window.onNativeWeather = function (payload, err) {
    setSpin(false);
    if (payload) {
      try {
        var o = JSON.parse(payload);
        if (o && o.w && o.w.current && o.w.daily && o.w.hourly) {
          lastFull = o; renderWeather(o.w, o.place, o.ts); lastTs = o.ts || 0;
        }
      } catch (e) { if (window.console) console.error("weather render", e); }
    }
    if (err) toast(err);
  };
  function toast(msg) {
    var t = $("toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove("show"); }, 3500);
  }
  function webRefresh() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(function (p) {
      var lat = p.coords.latitude.toFixed(4), lon = p.coords.longitude.toFixed(4);
      Promise.all([
        fetch(WX.url(lat, lon, currentModel())).then(function (r) { return r.json(); }),
        fetch("https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=" + lat + "&longitude=" + lon + "&localityLanguage=vi")
          .then(function (r) { return r.json(); }).catch(function () { return null; })
      ]).then(function (res) {
        var g = res[1], name = g ? [g.locality || g.city, g.principalSubdivision].filter(Boolean).join(", ") : "";
        var o = { w: res[0], place: name, ts: Date.now() };
        try { localStorage.setItem("wcache", JSON.stringify(o)); } catch (e) {}
        window.onNativeWeather(JSON.stringify(o), null);
      }).catch(function () { window.onNativeWeather("", "Không tải được thời tiết"); });
    }, function () { window.onNativeWeather("", "Chưa có quyền vị trí"); }, { timeout: 15000, maximumAge: 600000 });
  }
  var lastTry = 0;
  function refresh() { lastTry = Date.now(); setSpin(true); if (NB) NB.requestWeather(); else webRefresh(); }
  try { var cached = NB ? NB.getCachedWeather() : localStorage.getItem("wcache"); if (cached) window.onNativeWeather(cached, null); } catch (e) {}
  document.querySelectorAll(".btnRefresh").forEach(function (b) { b.onclick = refresh; });

  /* ---------- Cài đặt ---------- */
  var WTYPES = [
    { id: "tolich", name: "Tờ lịch xé (lật ngày)", size: "3×3" }, { id: "gio", name: "Ngày giỗ sắp tới", size: "3×2" },
    { id: "clock", name: "Đồng hồ & Lịch", size: "4×2" }, { id: "date", name: "Ngày · Tuần · Âm lịch", size: "4×2" },
    
    
    { id: "compact", name: "Thanh gọn", size: "4×1" },
    { id: "summaryq", name: "Tổng hợp + Châm ngôn", size: "5×3" },
    { id: "map", name: "Bản đồ Việt Nam", size: "5×3" },
    { id: "art", name: "Nghệ thuật", size: "5×3" }
  ];
  function renderBirthInfo() {
    var t = tuoiInfo();
    $("birthInfo").innerHTML = t ? "Âm lịch: <b>" + t.birthLunar + "</b><br>Tuổi <b>" + t.canChi + "</b> · mệnh " + t.menh : "Chưa nhập ngày sinh.";
  }
  $("birth").addEventListener("change", function () {
    setBirth(this.value); renderBirthInfo(); renderAgeCard(); renderSel();
    if (this.value) toast("Đã lưu ngày sinh");
  });
  function renderSettings() {
    $("birth").value = getBirth(); renderBirthInfo();
    var hasCal = false; try { hasCal = NB ? NB.hasCalendar() : false; } catch (e) {}
    $("calPerm").innerHTML = hasCal ? '<div class="muted">Đã kết nối – sự kiện và ngày lễ từ lịch của máy hiện trên app và widget.</div>'
      : '<div class="muted" style="margin-bottom:10px">Cho phép đọc lịch của máy để hiện lịch hẹn và ngày lễ chính thức (bật lịch “Ngày lễ ở Việt Nam” trong Google Calendar).</div><button class="small" id="btnCal">Cho phép đọc lịch</button>';
    if (!hasCal && $("btnCal")) $("btnCal").onclick = function () { if (NB) NB.requestCalendar(); };
    var cm = currentModel();
    $("models").innerHTML = WX.MODELS.map(function (m) {
      return '<label class="opt"><input type="radio" name="model" value="' + m.id + '"' + (m.id === cm ? " checked" : "") + "><span><b>" + m.name + "</b><small>" + m.note + "</small></span></label>";
    }).join("");
    $("models").querySelectorAll("input").forEach(function (r) {
      r.onchange = function () {
        if (NB) NB.setModel(r.value); else { localStorage.setItem("model", r.value); webRefresh(); }
        setSpin(true); toast("Đã đổi nguồn dự báo: " + r.parentNode.querySelector("b").textContent);
      };
    });
    var iv = 30; try { iv = NB ? NB.getInterval() : 30; } catch (e) {}
    $("interval").innerHTML = [15, 30, 60].map(function (v) { return '<button class="chp' + (v === iv ? " on" : "") + '" data-v="' + v + '">' + v + " phút</button>"; }).join("");
    $("interval").querySelectorAll("button").forEach(function (b) {
      b.onclick = function () { if (NB) NB.setInterval(parseInt(b.getAttribute("data-v"), 10)); renderSettings(); };
    });
    $("addWidgets").innerHTML = WTYPES.map(function (t) { return '<button class="wbtn" data-t="' + t.id + '"><b>' + t.name + "</b><small>" + t.size + "</small></button>"; }).join("");
    $("addWidgets").querySelectorAll("button").forEach(function (b) {
      b.onclick = function () { pinWidget(b.getAttribute("data-t")); };
    });
    var list = []; try { list = NB ? JSON.parse(NB.listWidgets()) : []; } catch (e) {}
    $("myWidgets").innerHTML = list.length ? list.map(function (x) {
      var t = WTYPES.filter(function (y) { return y.id === x.type; })[0] || WTYPES[0];
      return '<div class="ev" style="align-items:center"><span>' + t.name + ' <small style="color:var(--tx3)">' + t.size + '</small></span><button class="small" data-id="' + x.id + '">Tùy chỉnh</button></div>';
    }).join("") : '<div class="muted">Chưa có widget nào trên màn hình chính.</div>';
    $("myWidgets").querySelectorAll("button").forEach(function (b) { b.onclick = function () { NB.configureWidget(parseInt(b.getAttribute("data-id"), 10)); }; });
    if (window.LV && LV.renderSettingsExtra) LV.renderSettingsExtra();
  }
  /* Thêm widget ra màn hình chính: gọi launcher; nếu launcher (vd. vivo) không hỏi thì hiện hướng dẫn */
  var pinWait = null;
  function widgetCount() { try { return NB ? JSON.parse(NB.listWidgets()).length : 0; } catch (e) { return 0; } }
  function pinWidget(type) {
    var r = NB && NB.pinWidget ? String(NB.pinWidget(type)) : "unsupported";
    if (r === "true") r = "ok";
    if (r !== "ok") { showWgHelp(false); return; }
    toast("Bấm “Thêm” trên hộp thoại của màn hình chính");
    var n0 = widgetCount();
    clearTimeout(pinWait);
    pinWait = setTimeout(function () { if (widgetCount() <= n0) showWgHelp(true); }, 9000);
  }
  setTimeout(function () { window.LV.pinned = function () { clearTimeout(pinWait); toast("Đã thêm widget ra màn hình chính"); renderSettings(); }; }, 0);
  function showWgHelp(asked) {
    $("wgHelpLead").textContent = asked ? "Chưa thấy widget được thêm. Máy vivo/OPPO/Xiaomi thường chặn app tự thêm widget – làm theo một trong hai cách:" :
      "Màn hình chính của máy không cho app tự thêm widget – thêm tay theo cách dưới đây:";
    $("wgHelp").hidden = false; history.pushState({ sheet: 1, tab: curTab }, "");
  }
  $("wgHelpClose").onclick = function () { if (history.state && history.state.sheet) history.back(); else $("wgHelp").hidden = true; };
  $("wgHelpPerm").onclick = function () { if (NB && NB.openAppDetails) NB.openAppDetails(); };
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) return;
    if (curTab !== "tab-cal") calToday();
    lastKey = ""; tick(); autoRefresh();
    if (window.applyInsets) window.applyInsets();
    if ($("tab-set").classList.contains("active")) renderSettings();
  });

  function intervalMin() { var v = 30; try { v = NB ? NB.getInterval() : 30; } catch (e) {} return v > 0 ? v : 30; }
  function autoRefresh() {
    var iv = intervalMin() * 60000 - 30000, now = Date.now();
    if (now - lastTs > iv && now - lastTry > iv) refresh();
  }
  window.addEventListener("resize", function () { if (window.applyInsets) window.applyInsets(); });
  [150, 600, 1500].forEach(function (ms) { setTimeout(function () { if (window.applyInsets) window.applyInsets(); }, ms); });

  /* Tự co chữ các số lớn khi không đủ chỗ (cỡ chữ hệ thống/app lớn, màn hẹp) */
  var FIT = ["#calTitle", "#tlMonth", "#hDate", "#clock", "#lunarBig", "#tlDay", "#wTemp", "#hTemp", ".tl-big", ".tl-mid", ".tl-right"];
  function fitSig(el) { var b = el.parentElement; return el.textContent + "|" + el.clientWidth + "|" + el.scrollWidth + "|" + (b ? b.clientWidth + "/" + b.scrollWidth : ""); }
  function fitText() {
    FIT.forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (el) {
        if (!el.offsetParent) return;
        var sig = fitSig(el);
        if (el.__fitSig === sig) return;   // không đổi chữ/khung: khỏi đo lại
        if (el.dataset.fitOrig === undefined) el.dataset.fitOrig = el.style.fontSize || "";
        el.style.fontSize = el.dataset.fitOrig;   // về cỡ gốc rồi mới đo lại
        // Số lớn (giờ, ngày âm, nhiệt độ…) không bao giờ xuống dòng: chỉ co chữ, chỉ đo chính nó
        var num = /^(clock|lunarBig|tlDay|wTemp|hTemp)$/.test(el.id) || el.classList.contains("tl-big");
        var base = parseFloat(getComputedStyle(el).fontSize), fs = base, box = num ? null : el.parentElement, i = 0;
        var tooWide = function () { return el.scrollWidth > el.clientWidth + 1 || (box && box.scrollWidth > box.clientWidth + 1); };
        el.style.whiteSpace = num ? "nowrap" : "";
        while (tooWide() && i++ < 20 && fs > base * (num ? 0.4 : 0.5)) { fs *= 0.92; el.style.fontSize = fs + "px"; }
        if (!num && tooWide()) el.style.whiteSpace = "normal"; // chữ dài, phông rộng: cho xuống dòng thay vì tràn
        el.__fitSig = fitSig(el);
      });
    });
  }
  var fitT = 0;
  function fitSoon() { clearTimeout(fitT); fitT = setTimeout(fitText, 60); }
  window.addEventListener("resize", fitSoon);
  new MutationObserver(fitSoon).observe(document.getElementById("homeList") || document.body, { childList: true, subtree: true, characterData: true });

  window.LV = window.LV || {};
  window.LV.leKhac = leKhac; LV.LE_NHOM = LE_NHOM; LV.holGroups = holGroups;
  window.LV.renderAll = function () { try { renderDayInfo(); renderAgeCard(); renderCal(); renderSel(); renderEvents(); if (window.LV.renderDem) window.LV.renderDem(); } catch (e) {} };
  LV.NB = NB; LV.$ = $; LV.esc = esc; LV.pad = pad; LV.toast = toast; LV.openTab = openTab; LV.THU = THU; LV.THU_N = THU_N; LV.THANG_AM = THANG_AM;
  LV.curTab = function () { return curTab; };
  LV.gotoDate = function (d, m, y) { viewY = y; viewM = m; selD = [d, m, y]; openTab("tab-cal"); renderCal(); };
  LV.refreshWeather = refresh;
  LV.refreshDay = renderDayInfo;
  LV.people = people;
  LV.fitText = fitText;
  LV.holidays = holidays;

  tick(); setInterval(function () { if (!document.hidden) tick(); }, 1000);
  showTab("tab-today");
  autoRefresh();
  setInterval(autoRefresh, 60 * 1000);
})();
