const PT = require("../app/src/main/assets/phongthuy.js");
let fail = 0; const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) { fail++; console.error("FAIL", m, JSON.stringify(a), "!=", JSON.stringify(b)); } };
// nạp âm
eq(PT.napAm(1984).ten, "Hải Trung Kim", "1984"); eq(PT.napAm(1990).ten, "Lộ Bàng Thổ", "1990"); eq(PT.napAm(1974).ten, "Đại Khê Thủy", "1974");
eq(PT.napAm(1997).ten, "Giản Hạ Thủy", "1997"); eq(PT.napAm(2026).ten, "Thiên Hà Thủy", "2026"); eq(PT.canChi(1986), "Bính Dần", "1986");
// cung phi
eq([PT.cungPhi(1984, true).cung, PT.cungPhi(1984, false).cung], ["Đoài", "Cấn"], "cp1984");
eq([PT.cungPhi(1990, true).cung, PT.cungPhi(1990, false).cung], ["Khảm", "Cấn"], "cp1990");
eq([PT.cungPhi(2000, true).cung, PT.cungPhi(2000, false).cung], ["Ly", "Càn"], "cp2000");
eq([PT.cungPhi(1986, true).cung, PT.cungPhi(1986, false).cung], ["Khôn", "Khảm"], "cp1986");
eq(PT.cungPhi(1990, true).huong[0].ten, "Đông Nam", "Khảm sinh khí");
// hoang ốc / kim lâu / tam tai
eq([30, 31, 33, 34, 26, 37].map(t => PT.hoangOc(t).ten), ["Tam Địa Sát", "Tứ Tấn Tài", "Lục Hoang Ốc", "Nhất Cát", "Nhì Nghi", "Tứ Tấn Tài"], "hoang oc");
eq([37, 39, 42, 44, 34].map(t => PT.kimLau(t).pham), [true, true, true, true, false], "kim lau");
eq(PT.tamTai(1974, 2034).pham, false, "tt dần 2034 (Dần)"); eq(PT.tamTai(1974, 2028).pham, true, "tt dần 2028 Thân");
eq(PT.tamTai(1984, 2034).nam, ["Dần", "Mão", "Thìn"], "tt tý");
const r = PT.lamNha(1997, 2030); eq([r.tuoiMu, r.kimLau.pham, r.hoangOc.ten, r.tamTai.pham, r.duoc], [34, false, "Nhất Cát", false, true], "1997/2030 (chogia)");
eq(PT.muonTuoi(1990, 2026).every(x => PT.lamNha(x.nam, 2026).duoc), true, "mượn tuổi đều được tuổi");
// thước lỗ ban
eq(PT.loBan("52.2", 3).cung, "Quý Nhân", "lb 3cm"); eq(PT.loBan("52.2", 7).cung, "Hiểm Họa", "lb 7cm"); eq(PT.loBan("38.8", 127).cung, PT.LOBAN["38.8"].cung[Math.floor((1270 % 388) / 38.8)][0], "lb 38.8");
const g = PT.loBanGan("52.2", 81); eq(!!(g && (g.duoi || g.tren)), true, "lb gan");
// 24 sơn
eq([0, 15, 45, 90, 180, 225, 352, 337.6].map(d => PT.son24(d).son), ["Tý", "Quý", "Cấn", "Mão", "Ngọ", "Khôn", "Nhâm", "Nhâm"], "24 son");
// hợp tuổi, sao chiếu mệnh
const h = PT.hopTuoi(1990, 1992); eq(h.parts.length, 4, "hop tuoi parts"); eq(h.diem >= 0 && h.diem <= 10, true, "hop tuoi range");
eq(PT.saoChieuMenh(2017, true, 2026).ten, "La Hầu", "nam 10t La Hầu"); eq(PT.saoChieuMenh(2017, false, 2026).ten, "Kế Đô", "nữ 10t Kế Đô");
eq(PT.thangCuoi(1996, 2026).daiLoi, [6, 12], "Tý cưới 6,12");
eq(PT.xongDat(1980, 2027, 1960, 2005).every(x => PT.chiQuanHe(PT.chi(1980), PT.chi(x.nam)).ten !== "Lục xung"), true, "xông đất không xung");
eq(PT.cungHoangDao(15, 8), "Sư Tử", "hoang dao");
// bát hạn (đối chiếu: 1997/2029 nam Thiên La – nữ Diêm Vương; 1949/2029 nam Huỳnh Tuyền – nữ Toán Tận; 1984/2024 nam Toán Tận – nữ Huỳnh Tuyền)
eq([PT.hanNien(33, true).ten, PT.hanNien(33, false).ten], ["Thiên La", "Diêm Vương"], "han 33");
eq([PT.hanNien(81, true).ten, PT.hanNien(81, false).ten], ["Huỳnh Tuyền", "Toán Tận"], "han 81");
eq([PT.hanNien(41, true).ten, PT.hanNien(41, false).ten], ["Toán Tận", "Huỳnh Tuyền"], "han 41");
eq([PT.hanNien(21, true).ten, PT.hanNien(79, true).ten, PT.hanNien(79, false).ten], ["Ngũ Mộ", "Diêm Vương", "Thiên La"], "han 21/79");
let cover = true; for (let a = 11; a <= 98; a++) { if (!PT.hanNien(a, true) || !PT.hanNien(a, false)) cover = false; } eq(cover, true, "han phủ 11-98");
if (fail) { console.error(fail + " lỗi phongthuy"); process.exit(1); } else console.log("phongthuy OK");
