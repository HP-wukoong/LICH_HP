/* Lịch Việt 3.8.1 — Kho tên Hán Việt gợi ý đặt tên con (Lịch Việt tự soạn).
 * Mỗi mục: [tên, hành theo nghĩa, giới (m: nam, f: nữ, a: cả hai), nghĩa ngắn]. Ngũ hành theo nghĩa chữ – cách xếp dân gian, mang tính tham khảo. */
(function (root) {
  root.TEN_HAY = [
    // ---- Kim: kim loại, đá quý, vật báu, mùa thu, phương Tây ----
    ["Kim", "Kim", "a", "vàng – quý giá, bền vững"], ["Ngân", "Kim", "f", "bạc – trong sáng, thanh nhã"], ["Châu", "Kim", "f", "ngọc trai – quý báu"],
    ["Bảo", "Kim", "a", "vật báu của gia đình"], ["Trâm", "Kim", "f", "cây trâm cài – đoan trang, nữ tính"], ["Xuyến", "Kim", "f", "vòng xuyến – duyên dáng"],
    ["Cương", "Kim", "m", "thép – cứng cỏi, kiên định"], ["Thiết", "Kim", "m", "sắt – mạnh mẽ, vững vàng"], ["Chung", "Kim", "m", "chuông lớn – tiếng thơm vang xa"],
    ["Ngọc", "Kim", "a", "ngọc quý – thuần khiết"], ["Thu", "Kim", "f", "mùa thu – dịu dàng, thanh mát"], ["Đoan", "Kim", "f", "ngay thẳng, đoan chính"],
    ["Khánh", "Kim", "a", "khánh đá – niềm vui, điều mừng"], ["Nghĩa", "Kim", "m", "sống có tình có nghĩa"], ["Tâm", "Kim", "a", "tấm lòng trong sáng"],
    // ---- Thủy: nước, sông biển, mây mưa, mùa đông, phương Bắc ----
    ["Hải", "Thủy", "m", "biển cả – rộng lượng, bao la"], ["Giang", "Thủy", "a", "dòng sông lớn – hiền hòa, bền bỉ"], ["Hà", "Thủy", "f", "dòng sông – mềm mại"],
    ["Thủy", "Thủy", "f", "nước – dịu dàng, linh hoạt"], ["Băng", "Thủy", "f", "băng tuyết – trong trẻo"], ["Tuyết", "Thủy", "f", "tuyết trắng – tinh khôi"],
    ["Sương", "Thủy", "f", "giọt sương – nhẹ nhàng"], ["Vân", "Thủy", "f", "mây – thanh thoát, tự do"], ["Uyên", "Thủy", "f", "vực sâu – hiểu biết sâu rộng"],
    ["Khê", "Thủy", "f", "suối nhỏ – trong lành"], ["Triều", "Thủy", "m", "thủy triều – mạnh mẽ, có lúc có thời"], ["Hồ", "Thủy", "m", "hồ nước – điềm tĩnh"],
    ["Hiếu", "Thủy", "m", "hiếu thảo với cha mẹ"], ["Trí", "Thủy", "m", "trí tuệ, thông minh"], ["Hạo", "Thủy", "m", "mênh mông, rộng lớn"],
    ["Nhuận", "Thủy", "a", "thấm nhuần – no đủ"], ["Duy", "Thủy", "m", "suy nghĩ thấu đáo"], ["Hòa", "Thủy", "a", "hòa thuận, êm ấm"],
    // ---- Mộc: cây cỏ, hoa lá, mùa xuân, phương Đông ----
    ["Lâm", "Mộc", "m", "rừng cây – vững chãi, che chở"], ["Tùng", "Mộc", "m", "cây tùng – kiên cường, ngay thẳng"], ["Bách", "Mộc", "m", "cây bách – bền bỉ, trường thọ"],
    ["Trúc", "Mộc", "a", "cây trúc – thanh cao, khiêm nhường"], ["Mai", "Mộc", "f", "hoa mai – xuân sang, phú quý"], ["Lan", "Mộc", "f", "hoa lan – thanh nhã, quý phái"],
    ["Cúc", "Mộc", "f", "hoa cúc – bền bỉ, hiền hậu"], ["Đào", "Mộc", "f", "hoa đào – tươi tắn"], ["Thảo", "Mộc", "f", "cỏ thơm – hiền hòa, hiếu thảo"],
    ["Quế", "Mộc", "a", "cây quế – thơm thảo, quý"], ["Phương", "Mộc", "a", "hương thơm – tiếng thơm"], ["Xuân", "Mộc", "a", "mùa xuân – tươi trẻ"],
    ["Diệp", "Mộc", "f", "lá xanh – tràn sức sống"], ["Liễu", "Mộc", "f", "cây liễu – mềm mại, duyên dáng"], ["Sâm", "Mộc", "m", "rừng rậm – sung túc"],
    ["Đông", "Mộc", "m", "phương Đông – nơi mặt trời mọc"], ["Nhân", "Mộc", "m", "lòng nhân ái"], ["Khôi", "Mộc", "m", "khôi ngô, đứng đầu"],
    ["Hương", "Mộc", "f", "hương thơm"], ["Vy", "Mộc", "f", "hoa tường vi – nhỏ nhắn xinh xắn"], ["Lê", "Mộc", "f", "hoa lê – trong trắng"],
    ["Thư", "Mộc", "f", "sách vở – hiền hòa, hiểu biết"], ["Đức", "Mộc", "m", "đạo đức, nhân hậu"], ["Phúc", "Mộc", "a", "phúc lành"],
    // ---- Hỏa: lửa, ánh sáng, mặt trời, mùa hạ, phương Nam ----
    ["Minh", "Hỏa", "a", "sáng suốt, thông minh"], ["Quang", "Hỏa", "m", "ánh sáng – rạng rỡ"], ["Huy", "Hỏa", "m", "rực rỡ, huy hoàng"],
    ["Nhật", "Hỏa", "m", "mặt trời – ấm áp, mạnh mẽ"], ["Dương", "Hỏa", "a", "ánh dương – tươi sáng"], ["Đăng", "Hỏa", "m", "ngọn đèn – soi đường"],
    ["Hồng", "Hỏa", "a", "màu đỏ – may mắn, hạnh phúc"], ["Đan", "Hỏa", "f", "màu son – tấm lòng son sắt"], ["Ánh", "Hỏa", "f", "ánh sáng dịu dàng"],
    ["Hạ", "Hỏa", "f", "mùa hạ – rực rỡ"], ["Nam", "Hỏa", "m", "phương Nam – nam nhi mạnh mẽ"], ["Hiển", "Hỏa", "m", "hiển đạt, vẻ vang"],
    ["Linh", "Hỏa", "a", "linh lợi, tinh anh"], ["Thịnh", "Hỏa", "m", "thịnh vượng"], ["Huân", "Hỏa", "m", "công lao, vẻ vang"],
    ["Cẩm", "Hỏa", "f", "gấm vóc – đẹp đẽ"], ["Diễm", "Hỏa", "f", "kiều diễm"], ["Thái", "Hỏa", "m", "to lớn, thái bình"],
    ["Hân", "Hỏa", "f", "vui vẻ, hân hoan"], ["Lâm", "Mộc", "a", "rừng – sung túc"],
    // ---- Thổ: đất, núi đá, trung tâm, ổn định ----
    ["Sơn", "Thổ", "m", "núi – vững chãi, che chở"], ["Kiên", "Thổ", "m", "kiên định, bền gan"], ["Thành", "Thổ", "m", "thành công, thành đạt"],
    ["Điền", "Thổ", "m", "ruộng đất – sung túc"], ["Trung", "Thổ", "m", "trung thực, trung tâm"], ["Thạch", "Thổ", "m", "đá – cứng cỏi"],
    ["Nham", "Thổ", "m", "núi đá – hiên ngang"], ["Lĩnh", "Thổ", "m", "đỉnh núi – vươn cao"], ["An", "Thổ", "a", "bình an, yên ổn"],
    ["Gia", "Thổ", "a", "gia đình – sum vầy"], ["Bích", "Thổ", "f", "ngọc bích – thanh khiết"], ["Anh", "Thổ", "a", "tinh anh, anh tài"],
    ["Hoàng", "Thổ", "m", "màu vàng – cao quý"], ["Cát", "Thổ", "a", "cát tường, may mắn"], ["Nghiệp", "Thổ", "m", "sự nghiệp vững vàng"],
    ["Ngân", "Kim", "a", "dòng bạc"], ["Khang", "Thổ", "m", "an khang, khỏe mạnh"], ["Viên", "Thổ", "f", "tròn đầy, viên mãn"],
    ["Bình", "Thổ", "a", "bình yên"], ["Trường", "Thổ", "m", "lâu dài, bền bỉ"], ["Thục", "Thổ", "f", "hiền thục, nết na"]
  ].filter(function (x, i, a) { return a.findIndex(function (y) { return y[0] === x[0]; }) === i; });
  // tên đệm hay dùng: [đệm, hành, giới]
  root.DEM_HAY = [
    ["Minh", "Hỏa", "a"], ["Gia", "Thổ", "a"], ["Bảo", "Kim", "a"], ["Anh", "Thổ", "a"], ["Đức", "Mộc", "m"], ["Quang", "Hỏa", "m"], ["Hoàng", "Thổ", "m"],
    ["Hữu", "Thổ", "m"], ["Đăng", "Hỏa", "m"], ["Trung", "Thổ", "m"], ["Hải", "Thủy", "m"], ["Phúc", "Mộc", "a"], ["An", "Thổ", "a"], ["Khánh", "Kim", "a"],
    ["Ngọc", "Kim", "f"], ["Thanh", "Thủy", "a"], ["Thu", "Kim", "f"], ["Phương", "Mộc", "f"], ["Diệu", "Thủy", "f"], ["Tuệ", "Thủy", "a"], ["Mai", "Mộc", "f"],
    ["Khả", "Hỏa", "f"], ["Hà", "Thủy", "f"], ["Bích", "Thổ", "f"], ["Cát", "Thổ", "a"], ["Thiên", "Hỏa", "a"], ["Nhật", "Hỏa", "a"], ["Xuân", "Mộc", "a"]
  ];
  function thanh(s) { // "bang" (không dấu, huyền) hoặc "trac" (sắc, hỏi, ngã, nặng)
    var n = s.normalize("NFD");
    return /[̣́̉̃]/.test(n) ? "trac" : "bang";
  }
  root.TEN_THANH = thanh;
  if (typeof module !== "undefined") module.exports = { TEN: root.TEN_HAY, DEM: root.DEM_HAY, thanh: thanh };
})(typeof window !== "undefined" ? window : globalThis);
