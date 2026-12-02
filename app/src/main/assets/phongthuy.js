/* Lịch Việt 3.8 — Bảng tra cổ truyền (thuần tính toán, kiểm thử được bằng Node):
 * nạp âm, cung phi Bát trạch, Kim Lâu – Hoang Ốc – Tam Tai, mượn tuổi, hợp tuổi vợ chồng, tháng cưới,
 * sao chiếu mệnh, xông đất, thước Lỗ Ban, 24 sơn, nhịp sinh học. Năm sinh hiểu là năm âm lịch. */
(function (root) {
  var CAN = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"];
  var CHI = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"];
  var CON = ["Chuột", "Trâu", "Hổ", "Mèo", "Rồng", "Rắn", "Ngựa", "Dê", "Khỉ", "Gà", "Chó", "Lợn"];
  function can(y) { return ((y - 4) % 10 + 10) % 10; }
  function chi(y) { return ((y - 4) % 12 + 12) % 12; }
  function canChi(y) { return CAN[can(y)] + " " + CHI[chi(y)]; }

  /* ---------- Ngũ hành ---------- */
  var HANH = ["Kim", "Thủy", "Mộc", "Hỏa", "Thổ"]; // vòng tương sinh: Kim→Thủy→Mộc→Hỏa→Thổ→Kim
  function sinh(a, b) { return (HANH.indexOf(a) + 1) % 5 === HANH.indexOf(b); }      // a sinh b
  function khac(a, b) { return (HANH.indexOf(a) + 2) % 5 === HANH.indexOf(b); }      // a khắc b
  function quanHe(a, b) {
    if (a === b) return "binh";
    if (sinh(a, b) || sinh(b, a)) return "sinh";
    if (khac(a, b) || khac(b, a)) return "khac";
    return "binh";
  }
  var NAPAM = ["Hải Trung Kim", "Lư Trung Hỏa", "Đại Lâm Mộc", "Lộ Bàng Thổ", "Kiếm Phong Kim", "Sơn Đầu Hỏa",
    "Giản Hạ Thủy", "Thành Đầu Thổ", "Bạch Lạp Kim", "Dương Liễu Mộc", "Tuyền Trung Thủy", "Ốc Thượng Thổ",
    "Tích Lịch Hỏa", "Tùng Bách Mộc", "Trường Lưu Thủy", "Sa Trung Kim", "Sơn Hạ Hỏa", "Bình Địa Mộc",
    "Bích Thượng Thổ", "Kim Bạch Kim", "Phú Đăng Hỏa", "Thiên Hà Thủy", "Đại Trạch Thổ", "Thoa Xuyến Kim",
    "Tang Đố Mộc", "Đại Khê Thủy", "Sa Trung Thổ", "Thiên Thượng Hỏa", "Thạch Lựu Mộc", "Đại Hải Thủy"];
  function napAm(y) {
    var name = NAPAM[Math.floor((((y - 4) % 60) + 60) % 60 / 2)], h = name.split(" ").pop();
    return { ten: name, hanh: h };
  }
  var MAU = {
    Kim: { hop: "trắng, xám, bạc; vàng, nâu đất (Thổ sinh Kim)", ky: "đỏ, hồng, tím (Hỏa khắc Kim)" },
    Thủy: { hop: "đen, xanh dương; trắng, xám (Kim sinh Thủy)", ky: "vàng, nâu đất (Thổ khắc Thủy)" },
    Mộc: { hop: "xanh lá; đen, xanh dương (Thủy sinh Mộc)", ky: "trắng, xám, bạc (Kim khắc Mộc)" },
    Hỏa: { hop: "đỏ, hồng, tím; xanh lá (Mộc sinh Hỏa)", ky: "đen, xanh dương (Thủy khắc Hỏa)" },
    Thổ: { hop: "vàng, nâu đất; đỏ, hồng, tím (Hỏa sinh Thổ)", ky: "xanh lá (Mộc khắc Thổ)" }
  };
  var CAN_HANH = ["Mộc", "Mộc", "Hỏa", "Hỏa", "Thổ", "Thổ", "Kim", "Kim", "Thủy", "Thủy"];

  /* ---------- Cung phi Bát trạch ---------- */
  var QUAI = { 1: "Khảm", 2: "Khôn", 3: "Chấn", 4: "Tốn", 6: "Càn", 7: "Đoài", 8: "Cấn", 9: "Ly" };
  var QUAI_HANH = { 1: "Thủy", 2: "Thổ", 3: "Mộc", 4: "Mộc", 6: "Kim", 7: "Kim", 8: "Thổ", 9: "Hỏa" };
  var QUAI_HUONG = { 1: "B", 2: "TN", 3: "Đ", 4: "ĐN", 6: "TB", 7: "T", 8: "ĐB", 9: "N" };
  var HUONG_TEN = { B: "Bắc", N: "Nam", "Đ": "Đông", T: "Tây", "ĐB": "Đông Bắc", "ĐN": "Đông Nam", TB: "Tây Bắc", TN: "Tây Nam" };
  var SAO8 = [
    { ten: "Sinh Khí", tot: true, y: "Tốt nhất: tài lộc, công danh, sức sống" },
    { ten: "Thiên Y", tot: true, y: "Sức khỏe, quý nhân giúp đỡ" },
    { ten: "Diên Niên", tot: true, y: "Hòa thuận vợ chồng, gia đạo bền lâu" },
    { ten: "Phục Vị", tot: true, y: "Bình yên, vững vàng, hợp bàn thờ – học tập" },
    { ten: "Họa Hại", tot: false, y: "Thị phi, hao tài vặt" },
    { ten: "Lục Sát", tot: false, y: "Bất hòa, rắc rối tình cảm – kiện tụng" },
    { ten: "Ngũ Quỷ", tot: false, y: "Tai tiếng, mất mát, lục đục" },
    { ten: "Tuyệt Mệnh", tot: false, y: "Xấu nhất: bệnh tật, tổn hại lớn" }
  ];
  // thứ tự: Sinh Khí, Thiên Y, Diên Niên, Phục Vị, Họa Hại, Lục Sát, Ngũ Quỷ, Tuyệt Mệnh
  var BAT = {
    1: ["ĐN", "Đ", "N", "B", "T", "TB", "ĐB", "TN"],
    2: ["ĐB", "T", "TB", "TN", "Đ", "N", "ĐN", "B"],
    3: ["N", "B", "ĐN", "Đ", "TN", "ĐB", "TB", "T"],
    4: ["B", "N", "Đ", "ĐN", "TB", "T", "ĐB", "TN"],
    6: ["T", "ĐB", "TN", "TB", "ĐN", "B", "Đ", "N"],
    7: ["TB", "TN", "ĐB", "T", "B", "ĐN", "N", "Đ"],
    8: ["TN", "TB", "T", "ĐB", "N", "Đ", "B", "ĐN"],
    9: ["Đ", "ĐN", "B", "N", "ĐB", "TN", "T", "TB"]
  };
  /** nam = true/false. Năm âm lịch. */
  function cungPhi(y, nam) {
    var d = y - 1900, k;
    if (nam) { k = ((1 - d) % 9 + 9) % 9; if (k === 0) k = 9; if (k === 5) k = 2; }
    else { k = ((5 + d) % 9 + 9) % 9; if (k === 0) k = 9; if (k === 5) k = 8; }
    var huong = BAT[k].map(function (h, i) { return { huong: h, ten: HUONG_TEN[h], sao: SAO8[i].ten, tot: SAO8[i].tot, y: SAO8[i].y }; });
    return { so: k, cung: QUAI[k], hanh: QUAI_HANH[k], nhom: [1, 3, 4, 9].indexOf(k) >= 0 ? "Đông tứ mệnh" : "Tây tứ mệnh", huong: huong };
  }
  /** Sao Bát trạch giữa cung phi của a và hướng h. */
  function saoCuaHuong(k, h) { var i = BAT[k].indexOf(h); return i < 0 ? null : SAO8[i]; }

  /* ---------- Tuổi làm nhà ---------- */
  function tuoiMu(y, nam_xem) { return nam_xem - y + 1; }
  var KIMLAU = { 1: "Kim Lâu Thân (kỵ bản thân)", 3: "Kim Lâu Thê (kỵ vợ/chồng)", 6: "Kim Lâu Tử (kỵ con cái)", 8: "Kim Lâu Lục Súc (kỵ chăn nuôi, làm ăn)" };
  function kimLau(t) { var r = t % 9; return KIMLAU[r] ? { pham: true, ten: KIMLAU[r] } : { pham: false, ten: "Không phạm" }; }
  var HOANGOC = [["Nhất Cát", true], ["Nhì Nghi", true], ["Tam Địa Sát", false], ["Tứ Tấn Tài", true], ["Ngũ Thọ Tử", false], ["Lục Hoang Ốc", false]];
  function hoangOc(t) {
    var p = (Math.floor(t / 10) - 1 + t % 10) % 6; if (p < 0) p += 6;
    return { pham: !HOANGOC[p][1], ten: HOANGOC[p][0] };
  }
  var TAMTAI = [[[8, 0, 4], [2, 3, 4]], [[2, 6, 10], [8, 9, 10]], [[5, 9, 1], [11, 0, 1]], [[11, 3, 7], [5, 6, 7]]];
  function tamTai(y, nam_xem) {
    var c = chi(y), cx = chi(nam_xem);
    for (var i = 0; i < 4; i++) if (TAMTAI[i][0].indexOf(c) >= 0) {
      var ys = TAMTAI[i][1];
      return { pham: ys.indexOf(cx) >= 0, nam: ys.map(function (x) { return CHI[x]; }), lan: ys.indexOf(cx) + 1 };
    }
  }
  function lamNha(y, nam_xem) {
    var t = tuoiMu(y, nam_xem), kl = kimLau(t), ho = hoangOc(t), tt = tamTai(y, nam_xem);
    return { tuoiMu: t, kimLau: kl, hoangOc: ho, tamTai: tt, duoc: !kl.pham && !ho.pham && !tt.pham };
  }
  /** Gợi ý người cho mượn tuổi: được tuổi năm xem, tuổi mụ 30–65, ưu tiên không xung và hợp mệnh với gia chủ. */
  function muonTuoi(y, nam_xem, n) {
    var out = [], me = napAm(y).hanh, cy = chi(y);
    for (var b = nam_xem - 64; b <= nam_xem - 29; b++) {
      var r = lamNha(b, nam_xem); if (!r.duoc) continue;
      var diem = 0, q = quanHe(napAm(b).hanh, me);
      if (q === "sinh") diem += 2; else if (q === "binh") diem += 1;
      var cb = chi(b);
      if ((cb - cy + 12) % 12 === 6) diem -= 3; // lục xung với gia chủ
      if ([4, 8].indexOf((cb - cy + 12) % 12) >= 0) diem += 2; // tam hợp
      out.push({ nam: b, canChi: canChi(b), tuoiMu: r.tuoiMu, menh: napAm(b).ten, diem: diem });
    }
    out.sort(function (a, b) { return b.diem - a.diem || Math.abs(a.tuoiMu - 45) - Math.abs(b.tuoiMu - 45); });
    return out.slice(0, n || 8);
  }
  /** Các năm sắp tới gia chủ tự đủ tuổi làm nhà. */
  function namDuocTuoi(y, tu, n) {
    var out = [];
    for (var x = tu; x < tu + 40 && out.length < (n || 4); x++) if (lamNha(y, x).duoc) out.push(x);
    return out;
  }

  /* ---------- Địa chi: hợp – xung ---------- */
  function chiQuanHe(a, b) {
    var d = ((b - a) % 12 + 12) % 12;
    if (a === b) return { ten: "Trùng tuổi", diem: 1 };
    if (d === 4 || d === 8) return { ten: "Tam hợp", diem: 2 };
    if ((a + b) % 12 === 1) return { ten: "Lục hợp", diem: 2 };
    if (d === 6) return { ten: "Lục xung", diem: 0 };
    if ((a + b) % 12 === 7) return { ten: "Lục hại", diem: 0 };
    if (d === 3 || d === 9) { // tứ hành xung (cùng nhóm Dần Thân Tỵ Hợi …) nhưng không xung trực tiếp
      return { ten: "Tứ hành xung", diem: 0.5 };
    }
    return { ten: "Bình hòa", diem: 1 };
  }
  function canQuanHe(a, b) {
    if (Math.abs(a - b) === 5) return { ten: "Thiên can hợp", diem: 2 };
    var ha = CAN_HANH[a], hb = CAN_HANH[b];
    if (khac(ha, hb) || khac(hb, ha)) return { ten: "Thiên can khắc", diem: 0 };
    return { ten: "Thiên can bình hòa", diem: 1 };
  }
  /** Hợp tuổi vợ chồng (thang 10 điểm). */
  function hopTuoi(yChong, yVo) {
    var na = napAm(yChong), nb = napAm(yVo), q = quanHe(na.hanh, nb.hanh);
    var cp = cungPhi(yChong, true), cv = cungPhi(yVo, false), sao = saoCuaHuong(cp.so, QUAI_HUONG[cv.so]);
    var parts = [
      { muc: "Ngũ hành nạp âm", kq: na.ten + " – " + nb.ten + (q === "sinh" ? " (tương sinh)" : q === "khac" ? " (tương khắc)" : " (bình hòa)"), diem: q === "sinh" ? 2 : q === "binh" ? 1 : 0 },
      (function () { var r = canQuanHe(can(yChong), can(yVo)); return { muc: "Thiên can", kq: CAN[can(yChong)] + " – " + CAN[can(yVo)] + ": " + r.ten, diem: r.diem }; })(),
      (function () { var r = chiQuanHe(chi(yChong), chi(yVo)); return { muc: "Địa chi", kq: CHI[chi(yChong)] + " – " + CHI[chi(yVo)] + ": " + r.ten, diem: r.diem }; })(),
      { muc: "Cung phi Bát trạch", kq: cp.cung + " – " + cv.cung + ": " + sao.ten, diem: sao.tot ? 2 : 0 }
    ];
    var sum = parts.reduce(function (s, p) { return s + p.diem; }, 0), diem = Math.round(sum / 8 * 100) / 10;
    return { parts: parts, diem: diem, ket: diem >= 7.5 ? "Rất hợp" : diem >= 5 ? "Khá hợp" : diem >= 3.5 ? "Trung bình" : "Kém hợp – nên xem kỹ" };
  }
  /** Tháng cưới theo tuổi cô dâu (Thọ Mai Gia Lễ) – tháng âm lịch. */
  var THANG_CUOI = { 0: [[6, 12], [1, 7]], 6: [[6, 12], [1, 7]], 1: [[5, 11], [4, 10]], 7: [[5, 11], [4, 10]], 2: [[2, 8], [3, 9]], 8: [[2, 8], [3, 9]],
    3: [[1, 7], [6, 12]], 9: [[1, 7], [6, 12]], 4: [[4, 10], [5, 11]], 10: [[4, 10], [5, 11]], 5: [[3, 9], [2, 8]], 11: [[3, 9], [2, 8]] };
  function thangCuoi(yVo, nam_xem) {
    var t = THANG_CUOI[chi(yVo)], kl = kimLau(tuoiMu(yVo, nam_xem));
    return { daiLoi: t[0], tieuLoi: t[1], kimLau: kl, tuoiMu: tuoiMu(yVo, nam_xem) };
  }

  /* ---------- Sao chiếu mệnh (Cửu diệu) ---------- */
  var CUU = {
    "La Hầu": ["xấu", "Dễ gặp chuyện thị phi, giấy tờ, kiện cáo; nam kỵ hơn nữ. Giữ lời ăn tiếng nói, cẩn thận xe cộ."],
    "Kế Đô": ["xấu", "Hay buồn phiền, hao tài; nữ kỵ hơn nam. Bù lại đi xa làm ăn có thể có lộc."],
    "Thái Bạch": ["xấu", "Dễ hao tán tiền bạc, phòng tiểu nhân; nên chi tiêu dè dặt, tránh cho vay lớn."],
    "Vân Hớn": ["trung", "Nóng nảy dễ va chạm, chú ý sức khỏe, lửa và miệng tiếng; làm ăn ở mức bình thường."],
    "Thổ Tú": ["trung", "Dễ gặp chuyện không vui trong nhà, tiểu nhân quấy phá; nên đi lại cẩn thận, giữ hòa khí."],
    "Thủy Diệu": ["trung", "Có lộc nhưng dễ thị phi do lời nói; nữ nên giữ sức khỏe, cẩn thận sông nước, đi xa."],
    "Thái Dương": ["tốt", "Sao tốt cho nam: công việc hanh thông, có quý nhân; nữ ở mức bình thường."],
    "Thái Âm": ["tốt", "Sao tốt cho nữ: tài lộc, êm ấm; nam cũng có lộc nhưng nên giữ sức khỏe tháng 9."],
    "Mộc Đức": ["tốt", "Sao phúc: gia đạo yên vui, hôn nhân thuận lợi; chú ý mắt và máu huyết."]
  };
  var CUU_NAM = ["Mộc Đức", "La Hầu", "Thổ Tú", "Thủy Diệu", "Thái Bạch", "Thái Dương", "Vân Hớn", "Kế Đô", "Thái Âm"];
  var CUU_NU = ["Thủy Diệu", "Kế Đô", "Vân Hớn", "Mộc Đức", "Thái Âm", "Thổ Tú", "La Hầu", "Thái Dương", "Thái Bạch"];
  function saoChieuMenh(y, nam, nam_xem) {
    var t = tuoiMu(y, nam_xem), ten = (nam ? CUU_NAM : CUU_NU)[t % 9];
    return { ten: ten, loai: CUU[ten][0], y: CUU[ten][1], tuoiMu: t };
  }
  /* Bát hạn (hạn niên) theo tuổi mụ & giới – bảng dân gian phổ biến (tuổi 11–98) */
  var HAN = {
    "Huỳnh Tuyền": [[18, 27, 36, 45, 54, 63, 72, 81, 89, 90, 98], [14, 23, 32, 41, 49, 50, 58, 67, 76, 85, 94], "đại hạn – phòng bệnh nặng, hao tài"],
    "Tam Kheo": [[11, 19, 20, 28, 37, 46, 55, 64, 73, 82, 91], [13, 22, 31, 39, 40, 48, 57, 66, 75, 84, 93], "tiểu hạn – tay chân nhức mỏi, cẩn thận té ngã"],
    "Ngũ Mộ": [[12, 21, 29, 30, 38, 47, 56, 65, 74, 83, 92], [12, 21, 29, 30, 38, 47, 56, 65, 74, 83, 92], "tiểu hạn – hao tiền tốn của"],
    "Thiên Tinh": [[13, 22, 31, 39, 40, 48, 57, 66, 75, 84, 93], [11, 19, 20, 28, 37, 46, 55, 64, 73, 82, 91], "phòng thưa kiện, thị phi, bị lừa"],
    "Toán Tận": [[14, 23, 32, 41, 49, 50, 58, 67, 76, 85, 94], [18, 27, 36, 45, 54, 63, 72, 81, 89, 90, 98], "đại hạn – dễ tai nạn, hao tán tiền bạc"],
    "Thiên La": [[15, 24, 33, 42, 51, 59, 60, 68, 77, 86, 95], [17, 26, 35, 44, 53, 62, 71, 79, 80, 88, 97], "bị phá rối, việc không thành, tinh thần bất an"],
    "Địa Võng": [[16, 25, 34, 43, 52, 61, 69, 70, 78, 87, 96], [16, 25, 34, 43, 52, 61, 69, 70, 78, 87, 96], "dễ dính tai tiếng, chuyện pháp lý"],
    "Diêm Vương": [[17, 26, 35, 44, 53, 62, 71, 79, 80, 88, 97], [15, 24, 33, 42, 51, 59, 60, 68, 77, 86, 95], "phòng bệnh, người thân đau ốm – nữ kỵ sinh nở xa"]
  };
  function hanNien(tuoiMu, nam) {
    for (var k in HAN) if (HAN[k][nam ? 0 : 1].indexOf(tuoiMu) >= 0) return { ten: k, y: HAN[k][2] };
    return null;
  }
  /** Thái tuế: năm tuổi / xung tuổi. */
  function thaiTue(y, nam_xem) {
    var d = ((chi(nam_xem) - chi(y)) % 12 + 12) % 12;
    if (d === 0) return "Năm tuổi (Trị Thái Tuế) – nên làm việc chắc chắn, tránh việc lớn vội vàng.";
    if (d === 6) return "Năm xung tuổi (Xung Thái Tuế) – dễ biến động, thay đổi; giữ sức khỏe và tiền bạc.";
    if ((chi(y) + chi(nam_xem)) % 12 === 7) return "Năm hại tuổi – phòng người trở mặt, tránh bảo lãnh.";
    return "";
  }
  function tuViNam(y, nam, nam_xem) {
    var na = napAm(y), nx = napAm(nam_xem), q = quanHe(na.hanh, nx.hanh);
    return {
      canChi: canChi(y), con: CON[chi(y)], napAm: na, mau: MAU[na.hanh], tuoiMu: tuoiMu(y, nam_xem),
      sao: saoChieuMenh(y, nam, nam_xem), han: hanNien(tuoiMu(y, nam_xem), nam), tamTai: tamTai(y, nam_xem), kimLau: kimLau(tuoiMu(y, nam_xem)), thaiTue: thaiTue(y, nam_xem),
      namXem: { canChi: canChi(nam_xem), napAm: nx, quanHe: q === "sinh" ? (sinh(nx.hanh, na.hanh) ? "Năm sinh mệnh (tốt)" : "Mệnh sinh năm (hao sức, vẫn khá)") : q === "khac" ? (khac(nx.hanh, na.hanh) ? "Năm khắc mệnh (cần thận trọng)" : "Mệnh khắc năm (vất vả mới thành)") : "Bình hòa" },
      chiNam: chiQuanHe(chi(y), chi(nam_xem))
    };
  }

  /* ---------- Xông đất ---------- */
  function xongDat(yChu, nam_xem, from, to) {
    var out = [], cu = chi(yChu), cn = chi(nam_xem), hm = napAm(yChu).hanh, hn = napAm(nam_xem).hanh;
    for (var b = from; b <= to; b++) {
      if (b === yChu) continue;
      var cb = chi(b), d = 0, why = [];
      var a = chiQuanHe(cu, cb), n = chiQuanHe(cn, cb);
      if (a.ten === "Lục xung" || n.ten === "Lục xung") continue;
      if (a.diem === 2) { d += 2; why.push(a.ten + " với gia chủ"); }
      if (n.diem === 2) { d += 2; why.push(n.ten + " với năm " + canChi(nam_xem)); }
      var hb = napAm(b).hanh;
      if (sinh(hb, hm)) { d += 2; why.push("mệnh " + hb + " sinh mệnh gia chủ (" + hm + ")"); }
      else if (hb === hm) { d += 1; why.push("cùng mệnh " + hm); }
      else if (khac(hb, hm)) d -= 2;
      if (sinh(hb, hn) || sinh(hn, hb)) d += 1;
      if (a.ten === "Lục hại" || a.ten === "Tứ hành xung") d -= 1;
      if (cb === cn) d -= 1; // tuổi phạm Thái tuế năm đó thường kiêng
      if (d >= 3) out.push({ nam: b, canChi: canChi(b), menh: napAm(b).ten, diem: d, why: why.join("; ") });
    }
    out.sort(function (a, b) { return b.diem - a.diem || b.nam - a.nam; });
    return out;
  }

  /* ---------- Thước Lỗ Ban ---------- */
  var LOBAN = {
    "52.2": { ten: "Thước 52,2 cm – thông thủy (cửa, cửa sổ, ô thoáng)", cung: [["Quý Nhân", 1], ["Hiểm Họa", 0], ["Thiên Tai", 0], ["Thiên Tài", 1], ["Nhân Lộc", 1], ["Cô Độc", 0], ["Thiên Tặc", 0], ["Tể Tướng", 1]] },
    "42.9": { ten: "Thước 42,9 cm – dương trạch (bếp, bệ, khối xây, nội thất)", cung: [["Tài", 1], ["Bệnh", 0], ["Ly", 0], ["Nghĩa", 1], ["Quan", 1], ["Kiếp", 0], ["Hại", 0], ["Bản", 1]] },
    "38.8": { ten: "Thước 38,8 cm – âm phần (bàn thờ, đồ thờ, mộ phần)", cung: [["Đinh", 1], ["Hại", 0], ["Vượng", 1], ["Khổ", 0], ["Nghĩa", 1], ["Quan", 1], ["Tử", 0], ["Hưng", 1], ["Thất", 0], ["Tài", 1]] }
  };
  function loBan(loai, cm) {
    var t = LOBAN[loai], L = parseFloat(loai) * 10, n = t.cung.length, w = L / n, mm = cm * 10;
    var r = ((mm % L) + L) % L, i = Math.floor(r / w) % n, c = t.cung[i];
    return { loai: loai, ten: t.ten, cung: c[0], tot: !!c[1], viTri: Math.round((r - i * w) / w * 100), i: i, n: n, w: w / 10 };
  }
  /** Kích thước tốt gần nhất (cm, bước 0,1) quanh cm. */
  function loBanGan(loai, cm) {
    for (var s = 0; s <= 400; s++) {
      var a = Math.round((cm - s / 10) * 10) / 10, b = Math.round((cm + s / 10) * 10) / 10;
      var ta = a > 0 && loBan(loai, a).tot && loBan(loai, a).viTri > 10 && loBan(loai, a).viTri < 90;
      var tb = loBan(loai, b).tot && loBan(loai, b).viTri > 10 && loBan(loai, b).viTri < 90;
      if (ta || tb) return { duoi: ta ? a : null, tren: tb ? b : null };
    }
    return null;
  }

  /* ---------- 24 sơn ---------- */
  var SON24 = ["Tý", "Quý", "Sửu", "Cấn", "Dần", "Giáp", "Mão", "Ất", "Thìn", "Tốn", "Tỵ", "Bính", "Ngọ", "Đinh", "Mùi", "Khôn", "Thân", "Canh", "Dậu", "Tân", "Tuất", "Càn", "Hợi", "Nhâm"];
  function son24(deg) {
    deg = ((deg % 360) + 360) % 360;
    var i = Math.floor(((deg + 7.5) % 360) / 15), h8 = ["B", "ĐB", "Đ", "ĐN", "N", "TN", "T", "TB"][Math.floor(((deg + 22.5) % 360) / 45)];
    return { son: SON24[i], tu: (i * 15 - 7.5 + 360) % 360, den: (i * 15 + 7.5) % 360, huong: h8, huongTen: HUONG_TEN[h8], toa: SON24[(i + 12) % 24] };
  }

  /* ---------- Nhịp sinh học ---------- */
  var NHIP = [["Sức khỏe", 23], ["Cảm xúc", 28], ["Trí tuệ", 33], ["Trực giác", 38]];
  function nhipSinhHoc(birth, day) {
    var n = Math.round((Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) - Date.UTC(birth.getFullYear(), birth.getMonth(), birth.getDate())) / 864e5);
    return NHIP.map(function (p) { return { ten: p[0], chuKy: p[1], v: Math.round(Math.sin(2 * Math.PI * n / p[1]) * 100) }; });
  }
  var HD = [["Ma Kết", 1, 19], ["Bảo Bình", 2, 18], ["Song Ngư", 3, 20], ["Bạch Dương", 4, 19], ["Kim Ngưu", 5, 20], ["Song Tử", 6, 20], ["Cự Giải", 7, 22], ["Sư Tử", 8, 22], ["Xử Nữ", 9, 22], ["Thiên Bình", 10, 22], ["Thiên Yết (Bọ Cạp)", 11, 21], ["Nhân Mã", 12, 21], ["Ma Kết", 12, 31]];
  function cungHoangDao(d, m) { for (var i = 0; i < HD.length; i++) if (m < HD[i][1] || (m === HD[i][1] && d <= HD[i][2])) return HD[i][0]; return "Ma Kết"; }

  root.PT = {
    CAN: CAN, CHI: CHI, CON: CON, can: can, chi: chi, canChi: canChi, napAm: napAm, MAU: MAU, quanHe: quanHe,
    cungPhi: cungPhi, saoCuaHuong: saoCuaHuong, HUONG_TEN: HUONG_TEN, QUAI_HUONG: QUAI_HUONG,
    tuoiMu: tuoiMu, hanNien: hanNien, kimLau: kimLau, hoangOc: hoangOc, tamTai: tamTai, lamNha: lamNha, muonTuoi: muonTuoi, namDuocTuoi: namDuocTuoi,
    chiQuanHe: chiQuanHe, hopTuoi: hopTuoi, thangCuoi: thangCuoi, saoChieuMenh: saoChieuMenh, tuViNam: tuViNam,
    xongDat: xongDat, LOBAN: LOBAN, loBan: loBan, loBanGan: loBanGan, son24: son24, nhipSinhHoc: nhipSinhHoc, cungHoangDao: cungHoangDao
  };
  if (typeof module !== "undefined") module.exports = root.PT;
})(typeof window !== "undefined" ? window : globalThis);
