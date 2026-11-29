/* Lịch Việt — Xem ngày tốt theo việc (tham khảo theo lịch pháp dân gian).
   Dựa trên: ngày Hoàng đạo/Hắc đạo, 12 trực, ngày xung tuổi (của các thành viên được chọn),
   ngày Tam nương (3, 7, 13, 18, 22, 27 âm) và Nguyệt kỵ (5, 14, 23 âm). Dùng được trong Node để kiểm thử. */
(function (root) {
  var L = root.Lunar;
  var LIST = [
    { id: "cuoi", ten: "Cưới hỏi", tot: ["Thành", "Khai", "Định"], kha: ["Mãn", "Bình"], ky: ["Phá", "Nguy", "Bế", "Kiến"] },
    { id: "dongtho", ten: "Động thổ, xây nhà", tot: ["Định", "Thành", "Khai"], kha: ["Chấp", "Mãn"], ky: ["Kiến", "Phá", "Nguy", "Bế"] },
    { id: "khaitruong", ten: "Khai trương", tot: ["Mãn", "Thành", "Khai"], kha: ["Định"], ky: ["Phá", "Bế", "Nguy", "Thâu"] },
    { id: "xuathanh", ten: "Xuất hành, đi xa", tot: ["Kiến", "Mãn", "Thành", "Khai"], kha: ["Trừ", "Định"], ky: ["Phá", "Bế", "Nguy"] },
    { id: "nhaptrach", ten: "Về nhà mới", tot: ["Thành", "Khai", "Định"], kha: ["Mãn"], ky: ["Phá", "Bế", "Nguy", "Kiến"] },
    { id: "kyket", ten: "Ký kết, giao dịch", tot: ["Định", "Chấp", "Thành"], kha: ["Khai", "Mãn"], ky: ["Phá", "Bế"] },
    { id: "muaxe", ten: "Mua xe, sắm đồ lớn", tot: ["Thành", "Khai", "Mãn"], kha: ["Định"], ky: ["Phá", "Nguy", "Bế"] },
    { id: "chuabenh", ten: "Khám chữa bệnh", tot: ["Trừ", "Phá"], kha: ["Bình"], ky: ["Mãn", "Bế"] }
  ];
  var TAM_NUONG = [3, 7, 13, 18, 22, 27], NGUYET_KY = [5, 14, 23];
  var MUC = ["", "Nên tránh", "Kém", "Được", "Tốt", "Rất tốt"];

  function find(id) { for (var i = 0; i < LIST.length; i++) if (LIST[i].id === id) return LIST[i]; return LIST[0]; }

  /* Chấm một ngày cho một việc. people: [{name, chi}] – ai bị xung tuổi ngày đó sẽ bị trừ điểm. */
  function cham(d, m, y, viecId, people) {
    var v = find(viecId), base = L.danhGia(d, m, y, null), lu = base.L, s = 0, ly = [];
    if (base.hoangDao) { s += 2; ly.push({ ok: 1, t: "Hoàng đạo (" + base.than + ")" }); }
    else { s -= 1; ly.push({ ok: -1, t: "Hắc đạo (" + base.than + ")" }); }
    if (v.tot.indexOf(base.truc) >= 0) { s += 2; ly.push({ ok: 1, t: "Trực " + base.truc + " – hợp " + v.ten.toLowerCase() }); }
    else if (v.kha.indexOf(base.truc) >= 0) { s += 1; ly.push({ ok: 0, t: "Trực " + base.truc + " – tạm được" }); }
    else if (v.ky.indexOf(base.truc) >= 0) { s -= 3; ly.push({ ok: -1, t: "Trực " + base.truc + " – kỵ " + v.ten.toLowerCase() }); }
    else ly.push({ ok: 0, t: "Trực " + base.truc });
    if (!lu.leap && TAM_NUONG.indexOf(lu.day) >= 0) { s -= 3; ly.push({ ok: -1, t: "Ngày Tam nương (" + lu.day + " âm)" }); }
    if (!lu.leap && NGUYET_KY.indexOf(lu.day) >= 0) { s -= 2; ly.push({ ok: -1, t: "Ngày Nguyệt kỵ (" + lu.day + " âm)" }); }
    var xung = [];
    (people || []).forEach(function (p) { if (p.chi != null && L.danhGia(d, m, y, p.chi).xung) xung.push(p.name); });
    if (xung.length) { s -= 4; ly.push({ ok: -1, t: "Xung tuổi " + xung.join(", ") }); }
    var diem = s >= 4 ? 5 : s >= 3 ? 4 : s >= 1 ? 3 : s >= -1 ? 2 : 1;
    return { d: d, m: m, y: y, L: lu, diem: diem, muc: MUC[diem], diemTho: s, ly: ly, truc: base.truc, hoangDao: base.hoangDao, canChiNgay: base.canChiNgay, xung: xung };
  }

  /* Cả tháng dương (m, y) */
  function thang(m, y, viecId, people) {
    var out = [], n = new Date(y, m, 0).getDate();
    for (var d = 1; d <= n; d++) out.push(cham(d, m, y, viecId, people));
    return out;
  }

  root.Viec = { LIST: LIST, MUC: MUC, cham: cham, thang: thang, find: find, TAM_NUONG: TAM_NUONG, NGUYET_KY: NGUYET_KY };
})(typeof window !== "undefined" ? window : global);
