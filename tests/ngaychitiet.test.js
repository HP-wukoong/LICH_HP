const N = require("../app/src/main/assets/ngaychitiet.js"), L = require("../app/src/main/assets/lunar.js");
let f = 0; const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) { f++; console.error("FAIL", m, JSON.stringify(a), "!=", JSON.stringify(b)); } };
eq([[1,12,2026],[2,12,2026],[4,12,2026],[1,12,2027],[1,12,2028]].map(x => N.saoTu(...x).ten), ["Chủy","Sâm","Quỷ","Sâm","Quỷ"], "28 tú (baohatinh, xemlicham)");
const l = L.solar2Lunar(1, 12, 2026); eq([l.day, l.month], [23, 10], "âm 1/12/2026");
eq(N.huong(l.jd), { hy: "Đông Bắc", tai: "Chính Nam" }, "Kỷ Dậu hỷ/tài");
const x = N.xuatHanh(23, 10); eq([x[0].ten, x[1].ten, x[2].ten, x[3].ten, x[4].ten, x[5].ten], ["Tốc Hỷ","Lưu Niên","Xích Khẩu","Tiểu Cát","Tuyệt Lộ","Đại An"], "Lý Thuần Phong 23/10");
eq(N.ngayKy(5, 5).map(k => k.ten), ["Nguyệt Kỵ", "Dương Công Kỵ Nhật"], "ngày kỵ 5/5");
// thứ trong tuần khớp tú (Phòng = Chủ nhật)
let ok = true; for (let i = 0; i < 60; i++) { const d = new Date(2026, 0, 1 + i), s = N.saoTu(d.getDate(), d.getMonth() + 1, d.getFullYear()); const idx = N.TU.findIndex(t => t[0] === s.ten); if ((idx % 7 + 4) % 7 !== d.getDay()) ok = false; } eq(ok, true, "tú khớp thứ");
// Thụ Tử: 18/11/2026 (10/10 ÂL, ngày Thân); Sát Chủ Âm: 1/12/2026 (23/10 ÂL, ngày Dậu) – theo xemlicham
const a1 = L.solar2Lunar(18, 11, 2026); eq(N.ngayKy(a1.day, a1.month, (a1.jd + 1) % 12).map(k => k.ten).includes("Thụ Tử (Thọ Tử)"), true, "thụ tử 18/11/2026");
eq(N.ngayKy(l.day, l.month, (l.jd + 1) % 12).map(k => k.ten).includes("Sát Chủ Âm"), true, "sát chủ âm 1/12/2026");
const a3 = L.solar2Lunar(19, 11, 2026); eq(N.ngayKy(a3.day, a3.month, (a3.jd + 1) % 12).map(k => k.ten).includes("Sát Chủ Âm"), true, "sát chủ âm 19/11/2026 (xemlicham)");
const a2 = L.solar2Lunar(20, 11, 2026); eq(N.ngayKy(a2.day, a2.month, (a2.jd + 1) % 12).map(k => k.ten).some(t => /Thụ Tử|Sát Chủ/.test(t)), false, "20/11 không phạm");
if (f) { console.error(f + " lỗi ngaychitiet"); process.exit(1); } console.log("ngaychitiet OK");
