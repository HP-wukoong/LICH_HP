/* Lịch Việt 3.7 — Chia sẻ tờ lịch thành ảnh · Xuất nhắc việc ra lịch (.ics) · Văn khấn */
(function () {
  var LV = window.LV, NB = LV.NB, $ = LV.$, esc = LV.esc, pad = LV.pad, toast = LV.toast;
  function call(fn, def) { try { return NB && NB[fn] ? NB[fn].apply(NB, [].slice.call(arguments, 2)) : def; } catch (e) { return def; } }
  var THU_UP = ["CHỦ NHẬT", "THỨ HAI", "THỨ BA", "THỨ TƯ", "THỨ NĂM", "THỨ SÁU", "THỨ BẢY"];

  /* =================== 1. Ảnh tờ lịch =================== */
  function wrap(ctx, text, maxW) {
    var words = text.split(" "), lines = [], cur = "";
    words.forEach(function (w) { var t = cur ? cur + " " + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur); return lines;
  }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  /* Vẽ tờ lịch của ngày n lên canvas 1080×1350 (tỉ lệ 4:5 hợp Facebook/Zalo) */
  function drawSheet(n) {
    var W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
    var x = c.getContext("2d"), d = n.getDate(), m = n.getMonth() + 1, y = n.getFullYear(), L = Lunar.solar2Lunar(d, m, y);
    var hol = LV.holidays ? LV.holidays(d, m, y, L) : [], sun = n.getDay() === 0, red = "#C8372B", navy = "#1F3F8F", ink = "#2A1A12";
    var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#F6E7D6"); g.addColorStop(1, "#EFD9C3"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.save(); x.shadowColor = "rgba(120,60,20,.35)"; x.shadowBlur = 50; x.shadowOffsetY = 18; rr(x, 70, 70, W - 140, H - 190, 56); x.fillStyle = "#FFFBF5"; x.fill(); x.restore();
    x.save(); rr(x, 70, 70, W - 140, H - 190, 56); x.clip();
    var bg = x.createLinearGradient(0, 70, 0, 200); bg.addColorStop(0, "#C8372B"); bg.addColorStop(1, "#A82A20"); x.fillStyle = bg; x.fillRect(70, 70, W - 140, 130);
    x.fillStyle = "#FFF4E6"; x.font = "700 40px system-ui, sans-serif"; x.textBaseline = "middle";
    x.fillText("THÁNG " + m + " · " + y, 120, 135); x.textAlign = "right"; x.fillText("TUẦN " + Lunar.isoWeek(d, m, y), W - 120, 135); x.textAlign = "left";
    x.fillStyle = "#E8D6C2"; [W / 2 - 90, W / 2 + 90].forEach(function (cx) { x.beginPath(); x.arc(cx, 235, 16, 0, 7); x.fill(); });
    x.textAlign = "center"; x.fillStyle = sun || hol.length ? red : navy;
    x.font = "800 360px 'Noto Serif', Georgia, serif"; x.fillText(String(L.day), W / 2, 470);
    x.font = "800 64px system-ui, sans-serif"; x.fillStyle = sun ? red : navy; x.fillText(THU_UP[n.getDay()], W / 2, 690);
    x.font = "600 38px system-ui, sans-serif"; x.fillStyle = "#8A6A55"; x.fillText("Tháng " + LV.THANG_AM[L.month] + (L.leap ? " nhuận" : "") + " · Âm lịch", W / 2, 755);
    x.strokeStyle = "#E3CDB6"; x.setLineDash([10, 10]); x.lineWidth = 3; x.beginPath(); x.moveTo(130, 805); x.lineTo(W - 130, 805); x.stroke(); x.setLineDash([]);
    var col = (W - 140) / 3;
    x.fillStyle = "#8A6A55"; x.font = "500 32px system-ui, sans-serif"; x.fillText("Tháng " + m, 70 + col / 2, 855);
    x.fillStyle = red; x.font = "800 110px 'Noto Serif', Georgia, serif"; x.fillText(String(d), 70 + col / 2, 945);
    x.fillStyle = "#8A6A55"; x.font = "500 32px system-ui, sans-serif"; x.fillText("Dương lịch", 70 + col / 2, 1030);
    x.fillStyle = ink; x.font = "600 34px system-ui, sans-serif";
    ["Năm " + Lunar.canChiYear(L.year), "Tháng " + Lunar.canChiMonth(L.month, L.year), "Ngày " + Lunar.canChiDay(L.jd)].forEach(function (s, i) { x.fillText(s, 70 + col * 1.5, 870 + i * 62); });
    var hd = Lunar.danhGia(d, m, y, null).hoangDao;
    x.fillText("Tiết", 70 + col * 2.5, 870); x.font = "700 34px system-ui, sans-serif"; x.fillText(Lunar.tietKhi(L.jd), 70 + col * 2.5, 932);
    x.fillStyle = hd ? "#16775A" : "#8A6A55"; x.fillText(hd ? "Hoàng đạo" : "Hắc đạo", 70 + col * 2.5, 994);
    x.fillStyle = "#FBF1E4"; x.fillRect(70, 1075, W - 140, 205);
    var raw = hol.length ? hol.join(" · ") : (call("getQuoteFor", "", d, m, y) || "Uống nước nhớ nguồn. — Tục ngữ");
    var k = raw.lastIndexOf(" — "), text = hol.length ? raw : (k > 0 ? raw.slice(0, k) : raw), who = hol.length || k < 0 ? "" : raw.slice(k + 3);
    x.fillStyle = hol.length ? red : "#6B4A36"; x.font = (hol.length ? "700 " : "italic 500 ") + "36px system-ui, sans-serif";
    var lines = wrap(x, hol.length ? text : "“" + text + "”", W - 260).slice(0, 3), y0 = 1170 - (lines.length - 1) * 24 - (who ? 18 : 0);
    lines.forEach(function (s, i) { x.fillText(s, W / 2, y0 + i * 48); });
    if (who) { x.font = "600 28px system-ui, sans-serif"; x.fillStyle = "#A0705A"; x.fillText("— " + who, W / 2, y0 + lines.length * 48 + 4); }
    x.restore();
    x.textAlign = "center"; x.fillStyle = "#8A6A55"; x.font = "600 30px system-ui, sans-serif"; x.fillText("Lịch Việt", W / 2, H - 70);
    return c;
  }
  LV.drawSheet = drawSheet;
  $("btnShare").onclick = function () {
    var n = LV.homeDate ? LV.homeDate() : new Date(), c = drawSheet(n);
    var b64 = c.toDataURL("image/png").split(",")[1], name = "to-lich-" + n.getFullYear() + pad(n.getMonth() + 1) + pad(n.getDate()) + ".png";
    if (!NB) { var a = document.createElement("a"); a.href = "data:image/png;base64," + b64; a.download = name; a.click(); return; }
    if (!call("shareFile", false, name, "image/png", b64, true, "Chia sẻ tờ lịch")) toast("Không tạo được ảnh");
  };

  /* =================== 2. Xuất nhắc việc ra lịch (.ics) =================== */
  function icsEsc(s) { return String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n"); }
  function ymd(dt) { return dt.getFullYear() + pad(dt.getMonth() + 1) + pad(dt.getDate()); }
  /* Mọi lần xuất hiện của nhắc việc trong [từ năm y0, y0+years) – theo đúng quy tắc của app (bỏ tháng nhuận, 30 thiếu -> 29) */
  function occurrences(r, y0, years) {
    var out = [], start = new Date(y0, 0, 1), end = new Date(y0 + years, 0, 1);
    for (var dt = new Date(start); dt < end; dt.setDate(dt.getDate() + 1)) {
      var L = Lunar.solar2Lunar(dt.getDate(), dt.getMonth() + 1, dt.getFullYear());
      if (L.leap || (r.every == 0 && L.month !== r.m)) continue;
      var hit = L.day === r.d;
      if (!hit && r.d === 30 && L.day === 29) { var t2 = new Date(dt); t2.setDate(t2.getDate() + 1); hit = Lunar.solar2Lunar(t2.getDate(), t2.getMonth() + 1, t2.getFullYear()).day === 1; }
      if (hit) out.push(new Date(dt));
    }
    return out;
  }
  function buildIcs(rems, y0, years) {
    var now = new Date(), stamp = now.getUTCFullYear() + pad(now.getUTCMonth() + 1) + pad(now.getUTCDate()) + "T" + pad(now.getUTCHours()) + pad(now.getUTCMinutes()) + "00Z";
    var out = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Lich Viet//Nhac viec am lich//VI", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Nhắc việc âm lịch"];
    rems.forEach(function (r, ri) {
      occurrences(r, y0, years).forEach(function (dt) {
        var e = new Date(dt); e.setDate(e.getDate() + 1);
        var L = Lunar.solar2Lunar(dt.getDate(), dt.getMonth() + 1, dt.getFullYear());
        out.push("BEGIN:VEVENT", "UID:lichviet-" + (r.id || ri) + "-" + ymd(dt) + "@lichviet", "DTSTAMP:" + stamp,
          "DTSTART;VALUE=DATE:" + ymd(dt), "DTEND;VALUE=DATE:" + ymd(e), "SUMMARY:" + icsEsc(r.title),
          "DESCRIPTION:" + icsEsc("Âm lịch " + L.day + "/" + L.month + " năm " + Lunar.canChiYear(L.year) + " – từ app Lịch Việt"), "TRANSP:TRANSPARENT");
        if (r.before > 0) out.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + icsEsc(r.title), "TRIGGER:-P" + r.before + "D", "END:VALARM");
        out.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + icsEsc(r.title), "TRIGGER:PT7H", "END:VALARM", "END:VEVENT");
      });
    });
    out.push("END:VCALENDAR");
    return out.join("\r\n") + "\r\n";
  }
  LV.buildIcs = buildIcs; LV.occurrences = occurrences;
  $("remIcs").onclick = function () {
    var rems = []; try { rems = JSON.parse(call("getReminders", null) || localStorage.getItem("rems") || "[]"); } catch (e) {}
    if (!rems.length) return toast("Chưa có nhắc việc nào để xuất");
    var y0 = new Date().getFullYear(), ics = buildIcs(rems, y0, 10);
    if (!NB) { var a = document.createElement("a"); a.href = "data:text/calendar;charset=utf-8," + encodeURIComponent(ics); a.download = "nhac-viec-am-lich.ics"; a.click(); return; }
    if (call("shareFile", false, "nhac-viec-am-lich.ics", "text/calendar", ics, false, "Thêm vào lịch (Google Lịch…)")) toast("Chọn Google Lịch hoặc app Lịch để nhập " + rems.length + " nhắc việc (10 năm)");
    else toast("Không tạo được file lịch");
  };

  /* In / lưu PDF khổ A4 */
  LV.printA4 = function (title, body, style) {
    if (style === "so") body = '<div class="so"><div class="so2">' + body + "</div></div>";
    var html = '<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>@page{size:A4;margin:16mm 16mm}' +
      '.so{border:3px double #8B1A10;padding:4mm;min-height:250mm}.so2{border:1px solid #8B1A10;padding:10mm 12mm;min-height:236mm}.so h1{color:#8B1A10;font-size:22pt;letter-spacing:2px}' +
      '.so .vk{text-align:justify;font-size:14pt;line-height:1.85}.so .ky{margin-top:10mm;text-align:right;font-style:italic}' +
      'body{font-family:"Noto Serif",Georgia,serif;font-size:13.5pt;line-height:1.7;color:#111}h1{text-align:center;font-size:18pt;margin:0 0 4mm;letter-spacing:.5px}' +
      '.sub{text-align:center;font-style:italic;color:#444;margin-bottom:8mm}.vk{white-space:pre-wrap}table{width:100%;border-collapse:collapse;font-size:12pt}' +
      'th,td{border:1px solid #999;padding:6px 8px;text-align:left;vertical-align:top}th{background:#f1e9df}.ft{margin-top:10mm;font-size:10pt;color:#666;text-align:center}</style></head><body>' +
      body + '<div class="ft">In từ app Lịch Việt</div></body></html>';
    if (NB && NB.printHtml) return call("printHtml", false, title, html);
    window.__printed = html; var w = window.open(""); if (w) { w.document.write(html); w.document.close(); w.print(); } return true;
  };

  /* =================== 3. Văn khấn =================== */
  function ngayAmText(L) {
    var ngay = L.day === 15 ? "ngày Rằm" : L.day <= 10 ? "ngày mùng " + L.day : "ngày " + L.day;
    return ngay + " tháng " + LV.THANG_AM[L.month] + (L.leap ? " nhuận" : "") + " năm " + Lunar.canChiYear(L.year);
  }
  var MO = "Nam mô A Di Đà Phật! (3 lần)\n\n";
  var LAY = "Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n" +
    "Con kính lạy Hoàng thiên Hậu thổ chư vị Tôn thần.\n" +
    "Con kính lạy ngài Bản cảnh Thành hoàng, ngài Bản xứ Thổ địa, ngài Bản gia Táo quân cùng chư vị Tôn thần.\n" +
    "Con kính lạy các cụ Tổ tiên, Hiển khảo, Hiển tỷ cùng chư vị Hương linh nội ngoại.\n\n";
  var TIN = "Tín chủ con là: {tinchu}\nNgụ tại: {diachi}\n\n";
  var KET = "\n\nTín chủ con lễ bạc tâm thành, trước án kính lễ, cúi xin chứng giám.\n\n" + MO.trim();
  var VK = [
    { id: "ram", ten: "Mùng 1 & Rằm", body: MO + LAY + TIN +
      "Hôm nay là {ngayam} (tức ngày {ngayduong}), tín chủ con thành tâm sắm sửa hương hoa, lễ vật, trà quả, thắp nén tâm hương dâng lên trước án.\n\n" +
      "Chúng con kính mời các ngài Thần linh, Thổ địa, Táo quân cùng các cụ Tổ tiên nội ngoại giáng lâm trước án, chứng giám lòng thành, thụ hưởng lễ vật.\n\n" +
      "Cúi xin phù hộ độ trì cho tín chủ chúng con cùng toàn gia mạnh khỏe, bình an, công việc hanh thông, gia đạo hưng long thịnh vượng." + KET },
    { id: "gio", ten: "Ngày giỗ", ask: "Người được giỗ (VD: Hiển khảo Nguyễn Văn A)", body: MO + LAY + TIN +
      "Hôm nay là {ngayam} (tức ngày {ngayduong}), chính ngày giỗ của {nguoigio}.\n\n" +
      "Nhớ ơn sinh thành, công đức sâu dày, hôm nay nhân ngày giỗ, con cháu chúng con thành tâm sắm sửa hương hoa, lễ vật, cơm canh, dâng lên trước án, kính cẩn thưa trình.\n\n" +
      "Kính mời hương linh {nguoigio} về chứng giám lòng thành, thụ hưởng lễ vật. Chúng con cũng kính mời các cụ Tổ tiên nội ngoại cùng về hâm hưởng.\n\n" +
      "Cúi xin phù hộ độ trì cho con cháu được bình an, khỏe mạnh, làm ăn thuận lợi, gia đình hòa thuận." + KET },
    { id: "tao", ten: "Ông Công ông Táo", body: MO + "Con kính lạy ngài Đông Trù Tư mệnh Táo phủ Thần quân.\n\n" + TIN +
      "Hôm nay là {ngayam} (tức ngày {ngayduong}), nhân tiết tiễn Táo quân về chầu trời, tín chủ con thành tâm sắm sửa hương hoa, lễ vật, xiêm hài áo mũ, kính dâng lên trước án.\n\n" +
      "Thần quân trông coi bếp lửa, chứng giám việc thiện việc ác trong gia đình. Năm qua có điều gì sơ suất, cúi xin Thần quân lượng thứ, tâu với Ngọc Hoàng ban phúc lộc.\n\n" +
      "Cúi xin Thần quân phù hộ cho toàn gia chúng con năm mới an khang thịnh vượng, vạn sự tốt lành." + KET },
    { id: "giaothua", ten: "Giao thừa (trong nhà)", body: MO + LAY + TIN +
      "Phút giao thừa đã đến, năm cũ qua đi, năm mới {namoi} đã tới. Tín chủ con thành tâm sắm sửa hương hoa, lễ vật, kính dâng lên trước án.\n\n" +
      "Kính mời các ngài Thần linh, Thổ công, Táo quân cùng các cụ Tổ tiên nội ngoại về ăn Tết cùng con cháu, chứng giám lòng thành.\n\n" +
      "Cúi xin phù hộ cho toàn gia chúng con năm mới sức khỏe dồi dào, bình an như ý, làm ăn phát đạt, vạn sự hanh thông." + KET },
    { id: "caogio", ten: "Cáo giỗ (Tiên thường)", ask: "Người được giỗ (VD: Hiển khảo Nguyễn Văn A)", body: MO + LAY + TIN +
      "Hôm nay là {ngayam} (tức ngày {ngayduong}), ngày Tiên thường trước ngày giỗ của {nguoigio}.\n\n" +
      "Con cháu chúng con thành tâm sửa lễ, trước là cáo với các ngài Thần linh, Thổ công cai quản trong nhà, sau là kính mời hương linh {nguoigio} cùng các cụ Tổ tiên nội ngoại ngày mai về dự lễ giỗ.\n\n" +
      "Cúi xin các ngài cho phép, các cụ chứng giám lòng thành của con cháu." + KET },
    { id: "thantai", ten: "Thần Tài – Thổ Địa", body: MO + "Con kính lạy Hoàng thiên Hậu thổ chư vị Tôn thần.\nCon kính lạy ngài Thần Tài, ngài Thổ Địa cùng chư vị Thần linh cai quản nơi này.\n\n" + TIN +
      "Hôm nay là {ngayam} (tức ngày {ngayduong}), tín chủ con thành tâm sắm lễ, hương hoa, trà quả, dâng lên trước án.\n\n" +
      "Cúi xin các ngài chứng giám, phù hộ cho việc buôn bán làm ăn của tín chủ được thuận lợi, khách đến đông vui, tiền tài vào ra êm ả, gia đạo bình an." + KET },
    { id: "nhaptrach", ten: "Nhập trạch (về nhà mới)", body: MO + LAY + TIN +
      "Hôm nay là {ngayam} (tức ngày {ngayduong}), là ngày lành tháng tốt, tín chủ con dọn đến ở ngôi nhà mới tại địa chỉ trên. Tín chủ con thành tâm sắm sửa hương hoa, lễ vật, kính cáo với các ngài.\n\n" +
      "Kính mời các ngài Thần linh, Thổ địa, Táo quân cai quản ngôi nhà này chứng giám, cho phép gia đình chúng con được dọn đến an cư lập nghiệp. Kính mời các cụ Tổ tiên nội ngoại cùng về nhà mới chứng giám.\n\n" +
      "Cúi xin phù hộ cho cả nhà mạnh khỏe, bình an, làm ăn thuận lợi, ra vào gặp điều lành." + KET },
    { id: "khaitruong", ten: "Khai trương", body: MO + "Con kính lạy Hoàng thiên Hậu thổ chư vị Tôn thần.\nCon kính lạy ngài Bản cảnh Thành hoàng, ngài Thổ Địa, ngài Thần Tài cùng chư vị Thần linh cai quản nơi này.\n\n" + TIN +
      "Hôm nay là {ngayam} (tức ngày {ngayduong}), nhằm ngày lành, tín chủ con khai trương cửa hàng (công ty) tại địa chỉ trên. Tín chủ con thành tâm sắm sửa hương hoa, lễ vật, dâng lên trước án.\n\n" +
      "Cúi xin các ngài giáng lâm chứng giám, phù hộ cho việc kinh doanh khai trương hồng phát, buôn may bán đắt, khách hàng tin cậy, mọi việc hanh thông." + KET },
    { id: "dongtho", ten: "Động thổ", body: MO + LAY + TIN +
      "Hôm nay là {ngayam} (tức ngày {ngayduong}), nhằm ngày lành, tín chủ con khởi công xây dựng (sửa chữa) ngôi nhà tại địa chỉ trên. Tín chủ con thành tâm sắm sửa hương hoa, lễ vật, kính cáo với các ngài.\n\n" +
      "Cúi xin các ngài Thần linh, Thổ thần cai quản khu đất này chứng giám, cho phép tín chủ được động thổ; phù hộ cho công việc thuận lợi, thợ thầy an toàn, công trình sớm hoàn thành tốt đẹp." + KET },
    { id: "daythang", ten: "Đầy tháng (cúng Mụ)", ask: "Tên bé (VD: bé Nguyễn Gia Bảo)", body: MO + "Con kính lạy chín phương Trời, mười phương Chư Phật.\nCon kính lạy Đức Ngọc Hoàng Thượng đế, Đức Thiên Tiên Thánh Mẫu, mười hai bà Mụ, ba Đức ông cùng chư vị Tôn thần.\nCon kính lạy các cụ Tổ tiên nội ngoại.\n\n" + TIN +
      "Hôm nay là {ngayam} (tức ngày {ngayduong}), là ngày đầy tháng của {nguoigio}. Gia đình chúng con thành tâm sắm sửa hương hoa, lễ vật, dâng lên trước án.\n\n" +
      "Đội ơn các Bà Mụ đã nặn hình, nuôi dạy cho cháu được mẹ tròn con vuông. Cúi xin các ngài phù hộ cho cháu hay ăn chóng lớn, ngoan ngoãn, khỏe mạnh, mẹ cháu sức khỏe dồi dào." + KET },
    { id: "ram7", ten: "Rằm tháng Bảy (gia tiên)", body: MO + LAY + TIN +
      "Hôm nay là {ngayam} (tức ngày {ngayduong}), nhân tiết Trung nguyên – Vu Lan báo hiếu, con cháu chúng con nhớ ơn tổ tiên, ông bà, cha mẹ sinh thành dưỡng dục, thành tâm sắm sửa hương hoa, lễ vật, dâng lên trước án.\n\n" +
      "Kính mời các cụ Tổ tiên nội ngoại, các vị Hương linh trong gia đình về chứng giám lòng thành, thụ hưởng lễ vật.\n\n" +
      "Cúi xin phù hộ cho con cháu bình an, mạnh khỏe, gia đình hòa thuận, làm ăn tấn tới." + KET }
  ];
  var vkCur = "ram";
  function tinchu() { try { return JSON.parse(call("getTinChu", null) || localStorage.getItem("tinchu") || "{}"); } catch (e) { return {}; } }
  function fill(v, dt, extra) {
    var L = Lunar.solar2Lunar(dt.getDate(), dt.getMonth() + 1, dt.getFullYear()), tc = tinchu();
    return v.body.replace(/\{ngayam\}/g, ngayAmText(L)).replace(/\{ngayduong\}/g, pad(dt.getDate()) + "/" + pad(dt.getMonth() + 1) + "/" + dt.getFullYear())
      .replace(/\{tinchu\}/g, tc.name || "……………………").replace(/\{diachi\}/g, tc.addr || "……………………")
      .replace(/\{nguoigio\}/g, extra || "……………………").replace(/\{namoi\}/g, Lunar.canChiYear(L.month >= 11 ? L.year + 1 : L.year));
  }
  LV.vanKhan = function (id, dt, extra) { var v = VK.filter(function (x) { return x.id === id; })[0] || VK[0]; return fill(v, dt || new Date(), extra); };
  function renderVK() {
    $("vkList").innerHTML = VK.map(function (v) { return '<button class="chp' + (v.id === vkCur ? " on" : "") + '" data-v="' + v.id + '">' + v.ten + "</button>"; }).join("");
    var v = VK.filter(function (x) { return x.id === vkCur; })[0], dv = $("vkDate").value, p = dv ? dv.split("-").map(Number) : null;
    var dt = p ? new Date(p[0], p[1] - 1, p[2]) : (LV.homeDate ? LV.homeDate() : new Date());
    $("vkAskWrap").hidden = !v.ask; if (v.ask) $("vkAskLab").textContent = v.ask;
    $("vkText").textContent = fill(v, dt, $("vkAsk").value.trim());
  }
  function openVK(id, when, extra) {
    if (typeof id === "string") vkCur = id;
    $("vkAsk").value = typeof extra === "string" ? extra : "";
    var tc = tinchu(), dt = when instanceof Date ? when : (LV.homeDate ? LV.homeDate() : new Date());
    $("vkName").value = tc.name || ""; $("vkAddr").value = tc.addr || "";
    $("vkDate").value = dt.getFullYear() + "-" + pad(dt.getMonth() + 1) + "-" + pad(dt.getDate());
    renderVK(); $("vkSheet").hidden = false; history.pushState({ sheet: 1, tab: LV.curTab() }, "");
  }
  $("vkOpen").onclick = function () { openVK(); };
  LV.openVK = openVK;
  $("vkList").onclick = function (e) { var b = e.target.closest("[data-v]"); if (b) { vkCur = b.getAttribute("data-v"); renderVK(); } };
  ["vkDate", "vkAsk"].forEach(function (id) { $(id).addEventListener("input", renderVK); });
  ["vkName", "vkAddr"].forEach(function (id) {
    $(id).addEventListener("change", function () {
      var s = JSON.stringify({ name: $("vkName").value.trim(), addr: $("vkAddr").value.trim() });
      if (NB) call("setTinChu", null, s); else localStorage.setItem("tinchu", s);
      renderVK();
    });
  });
  $("vkClose").onclick = function () { if (history.state && history.state.sheet) history.back(); else $("vkSheet").hidden = true; };
  $("vkPrint").onclick = function () {
    var v = VK.filter(function (x) { return x.id === vkCur; })[0], dv = $("vkDate").value, p = dv ? dv.split("-").map(Number) : null;
    var dt = p ? new Date(p[0], p[1] - 1, p[2]) : new Date(), L = Lunar.solar2Lunar(dt.getDate(), dt.getMonth() + 1, dt.getFullYear()), tc = tinchu();
    LV.printA4("Văn khấn " + v.ten, "<h1>VĂN KHẤN " + esc(v.ten.toUpperCase()) + '</h1><div class="sub">' + esc(ngayAmText(L)) + " – tức " + pad(dt.getDate()) + "/" + pad(dt.getMonth() + 1) + "/" + dt.getFullYear() +
      '</div><div class="vk">' + esc($("vkText").textContent) + '</div><div class="ky">' + (tc.name ? "Tín chủ " + esc(tc.name) + " kính bái" : "") + "</div>", "so");
  };
  $("vkShare").onclick = function () { call("shareText", null, "Văn khấn", $("vkText").textContent); };
  var oldClose = LV.closeSheet; LV.closeSheet = function () { if (oldClose) oldClose(); $("vkSheet").hidden = true; };
})();
