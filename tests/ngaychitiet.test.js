const N = require("../app/src/main/assets/ngaychitiet.js"), L = require("../app/src/main/assets/lunar.js");
let f = 0; const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) { f++; console.error("FAIL", m, JSON.stringify(a), "!=", JSON.stringify(b)); } };
eq([[1,12,2026],[2,12,2026],[4,12,2026],[1,12,2027],[1,12,2028]].map(x => N.saoTu(...x).ten), ["Chủy","Sâm","Quỷ","Sâm","Quỷ"], "28 tú (baohatinh, xemlicham)");
const l = L.solar2Lunar(1, 12, 2026); eq([l.day, l.month], [23, 10], "âm 1/12/2026");
eq(N.huong(l.jd), { hy: "Đông Bắc", tai: "Chính Nam" }, "Kỷ Dậu hỷ/tài");
const x = N.xuatHanh(23, 10); eq([x[0].ten, x[1].ten, x[2].ten, x[3].ten, x[4].ten, x[5].ten], ["Tốc Hỷ","Lưu Niên","Xích Khẩu","Tiểu Cát","Tuyệt Lộ","Đại An"], "Lý Thuần Phong 23/10");
eq(N.ngayKy(5, 5).map(k => k.ten), ["Nguyệt Kỵ", "Dương Công Kỵ Nhật"], "ngày kỵ 5/5");
// thứ trong tuần khớp tú (Phòng = Chủ nhật)
let ok = true; for (let i = 0; i < 60; i++) { const d = new Date(2026, 0, 1 + i), s = N.saoTu(d.getDate(), d.getMonth() + 1, d.getFullYear()); const idx = N.TU.findIndex(t => t[0] === s.ten); if ((idx % 7 + 4) % 7 !== d.getDay()) ok = false; } eq(ok, true, "tú khớp thứ");
if (f) { console.error(f + " lỗi ngaychitiet"); process.exit(1); } console.log("ngaychitiet OK");
