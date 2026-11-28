// Kiểm thử lunar.js: mốc đã biết + đổi âm↔dương khứ hồi. Chạy: node tests/lunar.test.js
global.window = global; require(require("path").join(__dirname, "../app/src/main/assets/lunar.js"));
const L = window.Lunar; let fail = 0;
function eq(a, b, msg) { if (JSON.stringify(a) !== JSON.stringify(b)) { fail++; console.error("SAI:", msg, "=>", JSON.stringify(a), "≠", JSON.stringify(b)); } }
// Tết Nguyên đán các năm (nguồn: lịch Việt Nam chính thức)
const TET = { 2020: [25, 1], 2021: [12, 2], 2022: [1, 2], 2023: [22, 1], 2024: [10, 2], 2025: [29, 1], 2026: [17, 2], 2027: [6, 2], 2028: [26, 1], 2029: [13, 2], 2030: [2, 2] }; // 2030: VN 2/2 (TQ 3/2) do múi giờ UTC+7
for (const y in TET) { const [d, m] = TET[y]; const r = L.solar2Lunar(d, m, +y); eq([r.day, r.month, r.leap ? 1 : 0], [1, 1, 0], "Tết " + y); eq(L.lunar2Solar(1, 1, +y, 0), { day: d, month: m, year: +y }, "lunar2Solar Tết " + y); }
eq(L.solar2Lunar(25, 9, 2026).day, 15, "Trung thu 2026");
eq(L.canChiYear(2026), "Bính Ngọ", "can chi 2026");
// năm 2025 nhuận tháng 6 (âm): 25/7/2025 là 1/6 nhuận
const n = L.solar2Lunar(25, 7, 2025); eq([n.day, n.month, !!n.leap], [1, 6, true], "nhuận 6/2025");
eq(L.lunar2Solar(1, 6, 2025, 1), { day: 25, month: 7, year: 2025 }, "âm→dương tháng nhuận");
eq(L.lunar2Solar(1, 7, 2025, 1), null, "tháng nhuận không tồn tại");
// Không có "30 Tết" từ năm âm 2025 (Ất Tỵ) đến 2031; năm âm 2032 có lại (Tết 2033) — theo Ban Lịch Nhà nước
for (let y = 2025; y <= 2031; y++) eq(L.lunar2Solar(30, 12, y, 0), null, "không có 30 tháng Chạp năm âm " + y);
eq(L.lunar2Solar(30, 12, 2032, 0) !== null, true, "có 30 tháng Chạp năm âm 2032");
// khứ hồi 1900–2100
let bad = 0;
for (let y = 1900; y <= 2100; y++) for (let m = 1; m <= 12; m++) for (let d = 1; d <= new Date(y, m, 0).getDate(); d++) {
  const r = L.solar2Lunar(d, m, y), s = L.lunar2Solar(r.day, r.month, r.year, r.leap);
  if (!s || s.day !== d || s.month !== m || s.year !== y) bad++;
}
eq(bad, 0, "khứ hồi 1900–2100");
const t = L.nextTet(28, 11, 2026); eq([t.days, t.lunarYear], [70, 2027], "đếm ngược Tết");
if (fail) { console.error(fail + " lỗi"); process.exit(1); } console.log("lunar.js OK");
