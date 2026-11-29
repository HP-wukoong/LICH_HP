// Kiểm thử xem ngày theo việc. Chạy: node tests/viec.test.js
global.window = global;
const path = require("path");
require(path.join(__dirname, "../app/src/main/assets/lunar.js"));
require(path.join(__dirname, "../app/src/main/assets/viec.js"));
const L = window.Lunar, V = window.Viec; let fail = 0;
function ok(c, msg) { if (!c) { fail++; console.error("SAI:", msg); } }
const me = { name: "Tôi", chi: L.tuoi(12, 5, 1990).chi };          // Canh Ngọ
for (const v of V.LIST) {
  for (let y = 2025; y <= 2028; y++) for (let m = 1; m <= 12; m++) {
    const days = V.thang(m, y, v.id, [me]);
    ok(days.length === new Date(y, m, 0).getDate(), `${v.id} ${m}/${y}: số ngày`);
    for (const r of days) {
      ok(r.diem >= 1 && r.diem <= 5 && V.MUC[r.diem] === r.muc, "điểm hợp lệ");
      if (!r.L.leap && V.TAM_NUONG.includes(r.L.day)) ok(r.diem <= 3, `${v.id} Tam nương ${r.d}/${r.m}/${r.y} không được xếp Tốt`);
      if (r.xung.length) ok(r.diem <= 3, `${v.id} ngày xung tuổi ${r.d}/${r.m}/${r.y} không được xếp Tốt`);
      if (v.ky.includes(r.truc)) ok(r.diem <= 3, `${v.id} trực kỵ ${r.truc} không được xếp Tốt`);
      if (r.diem === 5) ok(r.hoangDao && v.tot.includes(r.truc), `${v.id} Rất tốt phải là hoàng đạo + trực tốt`);
    }
  }
  const good = V.thang(12, 2026, v.id, []).filter(r => r.diem >= 4).length;
  ok(good > 0, `${v.id}: tháng 12/2026 phải có ít nhất 1 ngày tốt`);
}
// xung tuổi: ngày Tý xung tuổi Ngọ
const xungDay = V.thang(12, 2026, "cuoi", [me]).find(r => r.xung.length);
ok(xungDay && xungDay.xung[0] === "Tôi" && /Tý/.test(xungDay.canChiNgay), "Ngày Tý phải xung tuổi Ngọ");
if (fail) { console.error(fail + " lỗi"); process.exit(1); }
console.log("viec.js OK");
