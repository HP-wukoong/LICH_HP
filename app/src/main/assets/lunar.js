/* Âm lịch Việt Nam - thuật toán thiên văn (theo Hồ Ngọc Đức), múi giờ +7 */
(function (root) {
  var PI = Math.PI, TZ = 7.0;
  var INT = Math.floor;

  function jdFromDate(dd, mm, yy) {
    var a = INT((14 - mm) / 12), y = yy + 4800 - a, m = mm + 12 * a - 3;
    var jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045;
    if (jd < 2299161) jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083;
    return jd;
  }

  function jdToDate(jd) {
    var a, b, c;
    if (jd > 2299160) { a = jd + 32044; b = INT((4 * a + 3) / 146097); c = a - INT((b * 146097) / 4); }
    else { b = 0; c = jd + 32082; }
    var d = INT((4 * c + 3) / 1461), e = c - INT((1461 * d) / 4), m = INT((5 * e + 2) / 153);
    return [e - INT((153 * m + 2) / 5) + 1, m + 3 - 12 * INT(m / 10), b * 100 + d - 4800 + INT(m / 10)];
  }

  function newMoon(k) {
    var T = k / 1236.85, T2 = T * T, T3 = T2 * T, dr = PI / 180;
    var Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
    Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
    var M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
    var Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
    var F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
    var C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
    C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
    C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
    C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
    C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
    C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
    C1 = C1 + 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
    var deltat = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
                         : -0.000278 + 0.000265 * T + 0.000262 * T2;
    return Jd1 + C1 - deltat;
  }

  /* Kinh độ mặt trời (radian, 0..2PI) tại ngày Julius jdn (thời điểm 0h giờ địa phương) */
  function sunLongitudeRad(jdn) {
    var T = (jdn - 2451545.5 - TZ / 24) / 36525, T2 = T * T, dr = PI / 180;
    var M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
    var L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
    var DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
    DL += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
    var L = (L0 + DL) * dr;
    L = L - PI * 2 * INT(L / (PI * 2));
    return L;
  }
  function getSunLongitude(jdn) { return INT(sunLongitudeRad(jdn) / PI * 6); }
  function getNewMoonDay(k) { return INT(newMoon(k) + 0.5 + TZ / 24); }

  function getLunarMonth11(yy) {
    var off = jdFromDate(31, 12, yy) - 2415021;
    var k = INT(off / 29.530588853);
    var nm = getNewMoonDay(k);
    if (getSunLongitude(nm) >= 9) nm = getNewMoonDay(k - 1);
    return nm;
  }

  function getLeapMonthOffset(a11) {
    var k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5), last, i = 1;
    var arc = getSunLongitude(getNewMoonDay(k + i));
    do { last = arc; i++; arc = getSunLongitude(getNewMoonDay(k + i)); } while (arc != last && i < 14);
    return i - 1;
  }

  function solar2Lunar(dd, mm, yy) {
    var dayNumber = jdFromDate(dd, mm, yy);
    var k = INT((dayNumber - 2415021.076998695) / 29.530588853);
    var monthStart = getNewMoonDay(k + 1);
    if (monthStart > dayNumber) monthStart = getNewMoonDay(k);
    var a11 = getLunarMonth11(yy), b11 = a11, lunarYear;
    if (a11 >= monthStart) { lunarYear = yy; a11 = getLunarMonth11(yy - 1); }
    else { lunarYear = yy + 1; b11 = getLunarMonth11(yy + 1); }
    var lunarDay = dayNumber - monthStart + 1;
    var diff = INT((monthStart - a11) / 29);
    var lunarLeap = 0, lunarMonth = diff + 11;
    if (b11 - a11 > 365) {
      var leapMonthDiff = getLeapMonthOffset(a11);
      if (diff >= leapMonthDiff) { lunarMonth = diff + 10; if (diff == leapMonthDiff) lunarLeap = 1; }
    }
    if (lunarMonth > 12) lunarMonth -= 12;
    if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;
    return { day: lunarDay, month: lunarMonth, year: lunarYear, leap: lunarLeap, jd: dayNumber };
  }

  /* Âm -> dương. Trả về {day, month, year} hoặc null nếu ngày âm không tồn tại (vd 30 tháng thiếu, tháng nhuận sai). */
  function lunar2Solar(lunarDay, lunarMonth, lunarYear, lunarLeap) {
    var a11, b11;
    if (lunarMonth < 11) { a11 = getLunarMonth11(lunarYear - 1); b11 = getLunarMonth11(lunarYear); }
    else { a11 = getLunarMonth11(lunarYear); b11 = getLunarMonth11(lunarYear + 1); }
    var k = INT(0.5 + (a11 - 2415021.076998695) / 29.530588853);
    var off = lunarMonth - 11; if (off < 0) off += 12;
    if (b11 - a11 > 365) {
      var leapOff = getLeapMonthOffset(a11), leapMonth = leapOff - 2; if (leapMonth < 0) leapMonth += 12;
      if (lunarLeap && lunarMonth != leapMonth) return null;
      if (lunarLeap || off >= leapOff) off += 1;
    } else if (lunarLeap) return null;
    var jd = getNewMoonDay(k + off) + lunarDay - 1, s = jdToDate(jd);
    var chk = solar2Lunar(s[0], s[1], s[2]);
    if (chk.day !== lunarDay || chk.month !== lunarMonth || !!chk.leap !== !!lunarLeap) return null;
    return { day: s[0], month: s[1], year: s[2] };
  }
  /* Tết Nguyên đán kế tiếp tính từ ngày dương cho trước */
  function nextTet(dd, mm, yy) {
    var L = solar2Lunar(dd, mm, yy), t = lunar2Solar(1, 1, L.year + 1, 0);
    return { date: t, lunarYear: L.year + 1, days: Math.round((Date.UTC(t.year, t.month - 1, t.day) - Date.UTC(yy, mm - 1, dd)) / 864e5) };
  }

  var CAN = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"];
  var CHI = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"];
  var TIETKHI = ["Xuân phân", "Thanh minh", "Cốc vũ", "Lập hạ", "Tiểu mãn", "Mang chủng",
    "Hạ chí", "Tiểu thử", "Đại thử", "Lập thu", "Xử thử", "Bạch lộ",
    "Thu phân", "Hàn lộ", "Sương giáng", "Lập đông", "Tiểu tuyết", "Đại tuyết",
    "Đông chí", "Tiểu hàn", "Đại hàn", "Lập xuân", "Vũ thủy", "Kinh trập"];
  var GIO_HD = ["110100101100", "001101001011", "110011010010", "101100110100", "001011001101", "010010110011"];

  function canChiYear(y) { return CAN[(y + 6) % 10] + " " + CHI[(y + 8) % 12]; }
  function canChiMonth(m, y) { return CAN[(y * 12 + m + 3) % 10] + " " + CHI[(m + 1) % 12]; }
  function canChiDay(jd) { return CAN[(jd + 9) % 10] + " " + CHI[(jd + 1) % 12]; }
  function tietKhi(jd) { return TIETKHI[INT(sunLongitudeRad(jd + 1) / PI * 12)]; }
  function gioHoangDao(jd) {
    var chiDay = (jd + 1) % 12, s = GIO_HD[chiDay % 6], out = [];
    for (var i = 0; i < 12; i++) if (s.charAt(i) == "1") {
      out.push(CHI[i] + " (" + ((i * 2 + 23) % 24) + "-" + ((i * 2 + 1) % 24) + "h)");
    }
    return out;
  }
  /* Giờ hoàng đạo / hắc đạo kèm tên sao (Thanh Long khởi theo chi ngày) */
  var SAO_GIO = [["Thanh Long", 1], ["Minh Đường", 1], ["Thiên Hình", 0], ["Chu Tước", 0], ["Kim Quỹ", 1], ["Bảo Quang", 1],
    ["Bạch Hổ", 0], ["Ngọc Đường", 1], ["Thiên Lao", 0], ["Huyền Vũ", 0], ["Tư Mệnh", 1], ["Câu Trận", 0]];
  function gioSao(jd) {
    var chiDay = (jd + 1) % 12, start = [8, 10, 0, 2, 4, 6][chiDay % 6], out = [];
    for (var i = 0; i < 12; i++) {
      var s = SAO_GIO[(i - start + 12) % 12];
      out.push({ chi: CHI[i], i: i, khung: ((i * 2 + 23) % 24) + "–" + ((i * 2 + 1) % 24) + "h", sao: s[0], tot: !!s[1], xungNgay: (i - chiDay + 12) % 12 === 6 });
    }
    return out;
  }
  /* Thời điểm bắt đầu tiết khí (giờ VN) – theo kinh độ mặt trời, sai số vài phút */
  function lonDeg(x) { return sunLongitudeRad(x) * 180 / PI; }
  function crossAt(target, a, b) {
    function f(x) { var d = lonDeg(x) - target; d = ((d + 540) % 360) - 180; return d; }
    for (var k = 0; k < 50; k++) { var mid = (a + b) / 2; if (f(mid) >= 0) b = mid; else a = mid; }
    return (a + b) / 2;
  }
  function fromJdFrac(x) {
    var day = Math.floor(x), mins = Math.round((x - day) * 1440);
    if (mins >= 1440) { day++; mins -= 1440; }
    var d = jdToDate(day);
    return { d: d[0], m: d[1], y: d[2], h: Math.floor(mins / 60), mi: mins % 60 };
  }
  function tietKhiInfo(jd) {
    var lon = lonDeg(jd + 1), i = Math.floor(lon / 15) % 24;
    var st = crossAt(i * 15, jd - 18, jd + 1), nx = crossAt(((i + 1) % 24) * 15, jd, jd + 18);
    return { ten: TIETKHI[i], start: fromJdFrac(st), next: { ten: TIETKHI[(i + 1) % 24], at: fromJdFrac(nx) } };
  }
  function canChiHour(jd, hour) { // giờ Tý bắt đầu 23h
    var chiIdx = INT(((hour + 1) % 24) / 2);
    var d = hour >= 23 ? jd + 1 : jd; // 23h thuộc giờ Tý của ngày hôm sau
    var canIdx = (2 * ((d + 9) % 10) + chiIdx) % 10;
    return CAN[canIdx] + " " + CHI[chiIdx];
  }


  /* ---------- Xem ngày theo tuổi (lịch vạn niên truyền thống) ---------- */
  var NAP_AM = ["Hải Trung Kim", "Lư Trung Hỏa", "Đại Lâm Mộc", "Lộ Bàng Thổ", "Kiếm Phong Kim", "Sơn Đầu Hỏa",
    "Giản Hạ Thủy", "Thành Đầu Thổ", "Bạch Lạp Kim", "Dương Liễu Mộc", "Tuyền Trung Thủy", "Ốc Thượng Thổ",
    "Tích Lịch Hỏa", "Tùng Bách Mộc", "Trường Lưu Thủy", "Sa Trung Kim", "Sơn Hạ Hỏa", "Bình Địa Mộc",
    "Bích Thượng Thổ", "Kim Bạch Kim", "Phú Đăng Hỏa", "Thiên Hà Thủy", "Đại Trạch Thổ", "Thoa Xuyến Kim",
    "Tang Đố Mộc", "Đại Khê Thủy", "Sa Trung Thổ", "Thiên Thượng Hỏa", "Thạch Lựu Mộc", "Đại Hải Thủy"];
  var THAN = [["Thanh Long", 1], ["Minh Đường", 1], ["Thiên Hình", 0], ["Chu Tước", 0], ["Kim Quỹ", 1], ["Kim Đường", 1],
    ["Bạch Hổ", 0], ["Ngọc Đường", 1], ["Thiên Lao", 0], ["Huyền Vũ", 0], ["Tư Mệnh", 1], ["Câu Trần", 0]];
  var THAN_START = { 2: 0, 8: 0, 3: 2, 9: 2, 4: 4, 10: 4, 5: 6, 11: 6, 6: 8, 0: 8, 7: 10, 1: 10 };
  var TRUC = [["Kiến", 0, "Hợp xuất hành, gặp gỡ; kỵ động thổ"], ["Trừ", 1, "Hợp trừ bỏ việc cũ, chữa bệnh, dọn dẹp"],
    ["Mãn", 1, "Hợp cầu tài, mở cửa hàng, nhập kho"], ["Bình", 0, "Bình thường, hợp sửa sang, việc nhỏ"],
    ["Định", 1, "Hợp ký kết, giao dịch, nhập học"], ["Chấp", 1, "Hợp lập khế ước, xây dựng, tuyển người"],
    ["Phá", -1, "Kỵ việc lớn, chỉ hợp phá dỡ"], ["Nguy", -1, "Nên thận trọng, tránh việc mạo hiểm"],
    ["Thành", 1, "Hợp khai trương, cưới hỏi, nhập trạch"], ["Thâu", 0, "Hợp thu hoạch, thu nợ; kỵ khai trương"],
    ["Khai", 1, "Hợp khai trương, nhập trạch, cầu tài"], ["Bế", -1, "Kỵ khởi công, khai trương"]];
  var MUC = ["", "Xấu", "Kém", "Bình thường", "Khá", "Tốt"];

  function tietMonthChi(jd) { // tháng theo tiết khí: Lập xuân (315°) bắt đầu tháng Dần
    var deg = sunLongitudeRad(jd + 0.5) * 180 / PI;
    return (2 + INT(((deg - 315 + 360) % 360) / 30)) % 12;
  }
  function tuoi(dd, mm, yy) {
    var L = solar2Lunar(dd, mm, yy), y = L.year;
    return { lunarYear: y, canChi: canChiYear(y), chi: (y + 8) % 12, chiName: CHI[(y + 8) % 12],
      menh: NAP_AM[INT((((y - 4) % 60) + 60) % 60 / 2)], lunar: L };
  }
  function danhGia(dd, mm, yy, chiTuoi) {
    var L = solar2Lunar(dd, mm, yy), jd = L.jd, dchi = (jd + 1) % 12;
    var mchi = (L.month + 1) % 12, than = THAN[(dchi - THAN_START[mchi] + 12) % 12];
    var tr = TRUC[(dchi - tietMonthChi(jd) + 12) % 12];
    var score = 3, ly = [];
    score += than[1] ? 1 : -1;
    ly.push({ ok: than[1] ? 1 : -1, t: "Ngày " + (than[1] ? "Hoàng đạo" : "Hắc đạo") + " (" + than[0] + ")",
      n: than[1] ? "Ngày tốt, thuận cho nhiều việc" : "Không hợp việc lớn, khai trương" });
    score += tr[1];
    ly.push({ ok: tr[1], t: "Trực " + tr[0], n: tr[2] });
    var res = { L: L, canChiNgay: canChiDay(jd), than: than[0], hoangDao: !!than[1], truc: tr[0] };
    if (chiTuoi != null) {
      var diff = (dchi - chiTuoi + 12) % 12, ten = CHI[chiTuoi];
      if (diff === 6) { score -= 2; res.xung = true; ly.push({ ok: -1, t: "Xung tuổi " + ten, n: "Ngày " + CHI[dchi] + " xung " + ten + " – nên tránh việc quan trọng" }); }
      else if ((dchi + chiTuoi) % 12 === 1) { score += 1; ly.push({ ok: 1, t: "Lục hợp với tuổi " + ten, n: CHI[dchi] + " – " + ten + " hợp nhau" }); }
      else if (dchi % 4 === chiTuoi % 4 && dchi !== chiTuoi) { score += 1; ly.push({ ok: 1, t: "Tam hợp với tuổi " + ten, n: CHI[dchi] + " – " + ten + " cùng nhóm tam hợp" }); }
      else ly.push({ ok: 0, t: "Không xung tuổi " + ten, n: "Ngày " + CHI[dchi] + " – tuổi " + ten + " bình hòa" });
      res.gioTot = gioTotTheoTuoi(jd, chiTuoi);
    }
    if (res.xung) score = Math.min(score, 2);
    score = Math.max(1, Math.min(5, score));
    res.diem = score; res.muc = MUC[score]; res.lyDo = ly;
    return res;
  }
  function gioTotTheoTuoi(jd, chiTuoi) {
    var s = GIO_HD[((jd + 1) % 12) % 6], out = [];
    for (var i = 0; i < 12; i++) if (s.charAt(i) == "1" && (i - chiTuoi + 12) % 12 !== 6)
      out.push(CHI[i] + " (" + ((i * 2 + 23) % 24) + "–" + ((i * 2 + 1) % 24) + "h)");
    return out;
  }
  function isoWeek(dd, mm, yy) {
    var d = new Date(Date.UTC(yy, mm - 1, dd)), day = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - day);
    var y0 = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil(((d - y0) / 86400000 + 1) / 7);
  }

  root.Lunar = {
    jdFromDate: jdFromDate, jdToDate: jdToDate, solar2Lunar: solar2Lunar, lunar2Solar: lunar2Solar, nextTet: nextTet,
    canChiYear: canChiYear, canChiMonth: canChiMonth, canChiDay: canChiDay,
    canChiHour: canChiHour, tietKhi: tietKhi, gioHoangDao: gioHoangDao, gioSao: gioSao, tietKhiInfo: tietKhiInfo,
    tuoi: tuoi, danhGia: danhGia, isoWeek: isoWeek, CHI: CHI
  };
  if (typeof module !== "undefined") module.exports = root.Lunar;
})(typeof window !== "undefined" ? window : globalThis);
