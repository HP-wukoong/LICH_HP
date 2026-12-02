/* Lịch Việt 3.9 — Chi tiết ngày: Nhị thập bát tú, hướng Hỷ thần/Tài thần, giờ xuất hành Lý Thuần Phong, ngày kỵ.
 * Đã đối chiếu: 1/12/2026 (23/10 ÂL, Kỷ Dậu) = sao Chủy; Hỷ thần Đông Bắc, Tài thần Nam; giờ Tý = Tốc Hỷ, Tỵ = Đại An. */
(function (root) {
  // [tên, ngũ hành – con vật, tốt?, gợi ý ngắn]
  var TU = [
    ["Giác", "Mộc Giao", 1, "Tốt cho cưới hỏi, xây dựng, thi cử; kỵ chôn cất, sửa mộ"],
    ["Cang", "Kim Long", 0, "Kỵ cưới hỏi, xây dựng, chôn cất; dễ hao tổn"],
    ["Đê", "Thổ Lạc", 0, "Kỵ khởi công, cưới hỏi, đi thuyền"],
    ["Phòng", "Nhật Thố", 1, "Tốt mọi việc: xây nhà, cưới hỏi, xuất hành; riêng chôn cất nên cân nhắc"],
    ["Tâm", "Nguyệt Hồ", 0, "Xấu cho khởi tạo, cưới hỏi, kiện tụng"],
    ["Vĩ", "Hỏa Hổ", 1, "Tốt cho khởi công, cưới hỏi, chôn cất, khai trương"],
    ["Cơ", "Thủy Báo", 1, "Tốt cho xây dựng, khai trương, ruộng vườn; kỵ đóng giường"],
    ["Đẩu", "Mộc Giải", 1, "Tốt cho xây dựng, sửa mộ, cầu tài, may mặc; kỵ đi thuyền"],
    ["Ngưu", "Kim Ngưu", 0, "Xấu cho cưới hỏi, xây dựng; chỉ hợp đi thuyền, cắt may"],
    ["Nữ", "Thổ Bức", 0, "Xấu cho cưới hỏi, chôn cất, kiện tụng; hợp may mặc"],
    ["Hư", "Nhật Thử", 0, "Xấu cho phần lớn việc lớn, nhất là cưới hỏi, xây dựng"],
    ["Nguy", "Nguyệt Yến", 0, "Kỵ dựng nhà, trổ cửa, đi thuyền"],
    ["Thất", "Hỏa Trư", 1, "Rất tốt: xây nhà, cưới hỏi, chôn cất, khai trương"],
    ["Bích", "Thủy Du", 1, "Tốt cho cưới hỏi, xây dựng, khai trương, chôn cất"],
    ["Khuê", "Mộc Lang", 0, "Hợp học hành, may mặc; kỵ khai trương, trổ cửa, chôn cất"],
    ["Lâu", "Kim Cẩu", 1, "Tốt cho dựng cột, cưới hỏi, trổ cửa, may mặc"],
    ["Vị", "Thổ Trĩ", 1, "Tốt cho khởi công, cưới hỏi, chôn cất"],
    ["Mão", "Nhật Kê", 0, "Kỵ xây dựng, cưới hỏi, chôn cất, trổ cửa"],
    ["Tất", "Nguyệt Ô", 1, "Tốt cho xây dựng, cưới hỏi, ruộng vườn, chôn cất"],
    ["Chủy", "Hỏa Hầu", 0, "Không nên khởi sự việc lớn, kỵ nhất chôn cất, sửa mộ"],
    ["Sâm", "Thủy Viên", 1, "Tốt cho xây dựng, học hành, buôn bán; kỵ cưới hỏi, chôn cất"],
    ["Tỉnh", "Mộc Can", 1, "Tốt cho xây dựng, đào giếng, thi cử, khai trương"],
    ["Quỷ", "Kim Dương", 0, "Kỵ xây dựng, cưới hỏi, khai trương; chỉ hợp chôn cất"],
    ["Liễu", "Thổ Chương", 0, "Xấu cho khởi công, cưới hỏi, chôn cất"],
    ["Tinh", "Nhật Mã", 0, "Hợp xây phòng mới; kỵ cưới hỏi, chôn cất"],
    ["Trương", "Nguyệt Lộc", 1, "Tốt cho cưới hỏi, xây dựng, khai trương, chôn cất"],
    ["Dực", "Hỏa Xà", 0, "Kỵ xây dựng, cưới hỏi, chôn cất"],
    ["Chẩn", "Thủy Dẫn", 1, "Tốt mọi việc: xây dựng, cưới hỏi, xuất hành; kỵ đi thuyền"]
  ];
  var TU_OFF = 0; // hiệu chỉnh để 1/12/2026 rơi vào Chủy (19)
  function jd(d, m, y) { var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3; return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045; }
  TU_OFF = ((19 - jd(1, 12, 2026)) % 28 + 28) % 28;
  function saoTu(d, m, y) { var t = TU[(jd(d, m, y) + TU_OFF) % 28]; return { ten: t[0], day: t[0] + " " + t[1], tot: !!t[2], y: t[3] }; }

  // Hỷ thần & Tài thần theo can ngày (Giáp..Quý)
  var HY = ["Đông Bắc", "Tây Bắc", "Tây Nam", "Chính Nam", "Đông Nam", "Đông Bắc", "Tây Bắc", "Tây Nam", "Chính Nam", "Đông Nam"];
  var TAI = ["Đông Nam", "Đông Nam", "Chính Đông", "Chính Đông", "Chính Bắc", "Chính Nam", "Tây Nam", "Tây Nam", "Chính Tây", "Tây Bắc"];
  function huong(jdn) { var c = (jdn + 9) % 10; return { hy: HY[c], tai: TAI[c] }; }

  // Giờ xuất hành Lý Thuần Phong: đếm từ Đại An theo tháng âm + ngày âm + giờ (Tý = 1)
  var LTP = [
    ["Đại An", 1, "Mọi việc yên ổn, cầu tài nên đi hướng Tây Nam"],
    ["Tốc Hỷ", 1, "Có tin vui sớm, cầu tài nên đi hướng Nam"],
    ["Lưu Niên", 0, "Việc khó thành, dễ chậm trễ, nên hoãn kiện cáo"],
    ["Xích Khẩu", 0, "Dễ cãi cọ, thị phi; nên tránh hội họp, đi xa"],
    ["Tiểu Cát", 1, "Rất tốt: buôn bán có lời, gặp người giúp đỡ"],
    ["Tuyệt Lộ", 0, "Cầu tài khó, hay trái ý, đi đường dễ gặp trở ngại"]
  ];
  var GIO = ["Tý & Ngọ", "Sửu & Mùi", "Dần & Thân", "Mão & Dậu", "Thìn & Tuất", "Tỵ & Hợi"];
  var KHUNG = ["23–1h · 11–13h", "1–3h · 13–15h", "3–5h · 15–17h", "5–7h · 17–19h", "7–9h · 19–21h", "9–11h · 21–23h"];
  function xuatHanh(ld, lm) {
    return GIO.map(function (g, h) { var t = LTP[(lm + ld + h + 1 - 3) % 6]; return { gio: g, khung: KHUNG[h], ten: t[0], tot: !!t[1], y: t[2] }; });
  }

  // Ngày kỵ theo âm lịch
  var DUONG_CONG = { "1/13": 1, "2/11": 1, "3/9": 1, "4/7": 1, "5/5": 1, "6/3": 1, "7/1": 1, "7/29": 1, "8/27": 1, "9/25": 1, "10/23": 1, "11/21": 1, "12/19": 1 };
  // Theo tháng âm & chi ngày (Tý=0). Nguồn: Ngọc Hạp Chính Tông (theo đối chiếu xemlicham.com)
  var SAT_CHU_AM = [5, 0, 7, 3, 8, 10, 11, 1, 6, 9, 2, 4];       // th1 Tỵ, th2 Tý, th3 Mùi, th4 Mão, th5 Thân, th6 Tuất, th7 Hợi, th8 Sửu, th9 Ngọ, th10 Dậu, th11 Dần, th12 Thìn
  var SAT_CHU_DUONG = [0, 1, 1, 10, 4, 4, 1, 4, 1, 4, 7, 4];    // th1 Tý; 2,3,7,9 Sửu; 4 Tuất; 11 Mùi; 5,6,8,10,12 Thìn
  var THU_TU = [10, 4, 11, 5, 0, 6, 1, 7, 2, 8, 3, 9];           // th1 Tuất, 2 Thìn, 3 Hợi, 4 Tỵ, 5 Tý, 6 Ngọ, 7 Sửu, 8 Mùi, 9 Dần, 10 Thân, 11 Mão, 12 Dậu
  function ngayKy(ld, lm, chiDay) {
    var out = [];
    if (chiDay !== undefined && chiDay !== null && lm >= 1 && lm <= 12) {
      if (THU_TU[lm - 1] === chiDay) out.push({ ten: "Thụ Tử (Thọ Tử)", y: "xấu mọi việc lớn: cưới hỏi, khởi công, khai trương, xuất hành" });
      if (SAT_CHU_DUONG[lm - 1] === chiDay) out.push({ ten: "Sát Chủ Dương", y: "kỵ cất nhà, cưới gả, mua bán lớn" });
      if (SAT_CHU_AM[lm - 1] === chiDay) out.push({ ten: "Sát Chủ Âm", y: "kỵ mai táng, sửa mộ, cất nhà, cưới gả" });
    }
    if ([3, 7, 13, 18, 22, 27].indexOf(ld) >= 0) out.push({ ten: "Tam Nương", y: "kỵ cưới hỏi, khai trương, xuất hành, khởi công" });
    if ([5, 14, 23].indexOf(ld) >= 0) out.push({ ten: "Nguyệt Kỵ", y: "dân gian kiêng đi xa, làm việc lớn" });
    if (DUONG_CONG[lm + "/" + ld]) out.push({ ten: "Dương Công Kỵ Nhật", y: "kỵ khởi công, cưới hỏi, đi xa" });
    return out;
  }
  root.NCT = { saoTu: saoTu, huong: huong, xuatHanh: xuatHanh, ngayKy: ngayKy, TU: TU };
  if (typeof module !== "undefined") module.exports = root.NCT;
})(typeof window !== "undefined" ? window : globalThis);
