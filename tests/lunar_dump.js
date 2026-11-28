// In ra âm lịch (theo lunar.js) cho mọi ngày trong khoảng năm: "d m y|day month leap year"
global.window = global; require(require("path").join(__dirname, "../app/src/main/assets/lunar.js"));
const L = window.Lunar, y0 = +process.argv[2] || 1900, y1 = +process.argv[3] || 2100, out = [];
for (let y = y0; y <= y1; y++) for (let m = 1; m <= 12; m++) for (let d = 1; d <= new Date(y, m, 0).getDate(); d++) {
  const r = L.solar2Lunar(d, m, y); out.push(`${d} ${m} ${y}|${r.day} ${r.month} ${r.leap ? 1 : 0} ${r.year}`);
}
process.stdout.write(out.join("\n") + "\n");
