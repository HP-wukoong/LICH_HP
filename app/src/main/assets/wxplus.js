/* Thời tiết chi tiết: đồng thuận nhiều mô hình (chống "báo ảo"), số thực đo trạm gần nhất,
   nhận định theo buổi, gió – nắng – mây, quanh bạn ~20 km, toàn quốc theo khu vực. */
(function () {
  "use strict";
  var NB = window.AndroidBridge, LV = window.LV = window.LV || {};
  function $(id) { return document.getElementById(id); }
  function call(fn, def) { try { return NB && NB[fn] ? NB[fn].apply(NB, [].slice.call(arguments, 2)) : def; } catch (e) { return def; } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function n(v, d) { return v == null || isNaN(v) ? d : +v; }
  function R(v) { return Math.round(v); }
  function ic(code, day) { return '<i class="ic">' + WX.icon(code, day) + "</i>"; }
  function hr(s) { return parseInt(String(s).slice(11, 13), 10); }
  var DIR8 = ["Bắc", "Đông Bắc", "Đông", "Đông Nam", "Nam", "Tây Nam", "Tây", "Tây Bắc"];
  function dirName(deg) { return deg == null || isNaN(deg) ? "" : DIR8[Math.round(((+deg % 360) + 360) % 360 / 45) % 8]; }
  function arrow(deg) { return deg == null ? "" : '<span class="warr" style="transform:rotate(' + (R(deg) + 180) + 'deg)">↑</span>'; }
  function windWord(k) { return k < 6 ? "lặng gió" : k < 20 ? "gió nhẹ" : k < 39 ? "gió vừa" : k < 50 ? "gió khá mạnh" : k < 62 ? "gió mạnh" : "gió rất mạnh"; }
  function skyWord(cc) { return cc < 20 ? "nắng, trời quang" : cc < 50 ? "nắng xen mây" : cc < 80 ? "nhiều mây, râm mát" : "âm u"; }
  function uvWord(u) { return u >= 11 ? "cực cao" : u >= 8 ? "rất cao" : u >= 6 ? "cao" : u >= 3 ? "trung bình" : "thấp"; }

  /* ---------- đồng thuận mô hình ---------- */
  function consIndex(cons) {
    var m = {};
    if (!cons || !cons.hourly || !cons.hourly.time) return null;
    var h = cons.hourly, models = cons.models || [];
    h.time.forEach(function (t, i) {
      var yes = 0, tot = 0, mm = [];
      models.forEach(function (md) {
        var arr = h["precipitation_" + md];
        if (!arr || arr[i] == null) return;
        tot++; mm.push(arr[i]); if (arr[i] >= 0.1) yes++;   // ≥0,1 mm: tính cả mưa phùn
      });
      if (tot) m[t.slice(0, 13)] = { yes: yes, tot: tot, mm: mm.sort(function (a, b) { return a - b; })[Math.floor(mm.length / 2)] };
    });
    return m;
  }
  /** Mức mưa của giờ i: 0 khô · 1 khả năng thấp (chỉ 1 nguồn) · 2 có mưa (đa số đồng ý) · 3 mưa to/dông */
  function rainAt(h, i, ci) {
    var p = h.precipitation_probability ? n(h.precipitation_probability[i], null) : null, mm = n(h.precipitation && h.precipitation[i], 0);
    var code = n(h.weather_code[i], 0), c = ci && ci[h.time[i].slice(0, 13)];
    var lvl = 0, agree = c ? c.yes + "/" + c.tot : "";
    if (c) {
      var r = c.yes / c.tot;
      if (r >= 0.5 && (mm >= 0.1 || (p != null && p >= 30) || r >= 0.75)) lvl = 2;
      else if (p != null && p >= 70 && (mm >= 0.1 || code >= 51)) lvl = 2;   // mô hình chính rất chắc chắn (mưa phùn, mưa nhỏ)
      else if (c.yes >= 1 || (p != null && p >= 50) || mm >= 0.5) lvl = 1;
    } else {
      if ((p != null && p >= 60) || mm >= 0.5) lvl = 2; else if ((p != null && p >= 35) || mm >= 0.1) lvl = 1;
    }
    if (lvl === 2 && (code >= 95 || mm >= 4 || (c && c.mm >= 4))) lvl = 3;
    return { lvl: lvl, p: p, mm: Math.max(mm, c ? c.mm : 0), agree: agree, code: code };
  }
  LV.wxRainAt = rainAt; LV.wxConsIndex = consIndex;

  function dayRange(h, key, a, b) { var out = []; for (var i = 0; i < h.time.length; i++) { if (h.time[i].slice(0, 10) !== key) continue; var x = hr(h.time[i]); if (x >= a && x < b) out.push(i); } return out; }
  function windows(h, idx, ci, min) {
    var w = [], cur = null;
    idx.forEach(function (i) {
      var r = rainAt(h, i, ci);
      if (r.lvl >= min) { if (cur && cur.end === hr(h.time[i])) { cur.end++; cur.mm += r.mm; cur.max = Math.max(cur.max, r.lvl); cur.ag = r.agree || cur.ag; cur.p = Math.max(cur.p, n(r.p, 0)); } else { cur = { start: hr(h.time[i]), end: hr(h.time[i]) + 1, mm: r.mm, max: r.lvl, ag: r.agree, p: n(r.p, 0) }; w.push(cur); } }
      else cur = null;
    });
    return w;
  }
  function winText(w) { return w.map(function (x) { return x.end - x.start <= 1 ? "khoảng " + x.start + "h" : x.end >= 24 ? "từ " + x.start + "h tới hết ngày" : x.start + "h–" + x.end + "h"; }).join(", "); }
  function rainKind(code, mm) { return code >= 95 ? "dông" : code >= 51 && code <= 57 ? "mưa phùn" : mm >= 4 ? "mưa to" : mm >= 1 ? "mưa vừa" : "mưa nhỏ"; }

  /* ---------- METAR: mô tả hiện tượng ---------- */
  function wxDecode(s) {
    if (!s) return "";
    var t = [];
    if (/TS/.test(s)) t.push("có dông");
    if (/SHRA/.test(s)) t.push(/\+SHRA/.test(s) ? "mưa rào to" : "mưa rào");
    else if (/RA/.test(s)) t.push(/\+RA/.test(s) ? "mưa to" : /-RA/.test(s) ? "mưa nhỏ" : "mưa");
    if (/DZ/.test(s)) t.push("mưa phùn");
    if (/FG/.test(s)) t.push("sương mù"); else if (/BR/.test(s)) t.push("mù nhẹ");
    if (/HZ|FU/.test(s)) t.push("khói mù");
    if (/VC/.test(s) && !t.length) t.push("mưa/dông ở vùng lân cận");
    return t.join(", ");
  }
  function cloudWord(cl) {
    if (!cl || !cl.length) return "";
    var c = cl.map(function (x) { return x.cover; }).join(" ");
    return /OVC/.test(c) ? "trời u ám" : /BKN/.test(c) ? "nhiều mây" : /SCT/.test(c) ? "mây rải rác" : /FEW/.test(c) ? "ít mây" : /CLR|SKC|CAVOK|NSC/.test(c) ? "trời quang" : "";
  }

  /* ---------- hiển thị chính ---------- */
  var last = null;
  LV.wxPlus = function (o) {
    if (!o || !o.w || !o.w.hourly) return;
    last = o;
    var w = o.w, h = w.hourly, d = w.daily, c = w.current, ci = consIndex(o.cons), i0 = WX.hourIndex(w), key = (h.time[i0] || "").slice(0, 10);

    // thực đo
    var ob = o.obs, obHtml = "";
    if (ob && ob.ts && Date.now() - ob.ts < 3 * 3600e3) {
      var t = new Date(ob.ts), hh = ("0" + t.getHours()).slice(-2) + ":" + ("0" + t.getMinutes()).slice(-2);
      var wxs = wxDecode(ob.wx), cw = cloudWord(ob.clouds);
      var diff = R(ob.t) - R(c.temperature_2m);
      obHtml = '<div class="obs"><b>Thực đo lúc ' + hh + "</b> · " + esc(ob.name) + " (cách " + ob.km + " km)<br>" + R(ob.t) + "°C" +
        (wxs ? " · " + wxs : (cw ? " · " + cw : " · không mưa")) + (ob.wspd != null ? " · gió " + (dirName(ob.wdir) ? dirName(ob.wdir) + " " : "") + ob.wspd + " km/h" : "") +
        (ob.wgst ? ", giật " + ob.wgst : "") + (Math.abs(diff) >= 3 ? '<br><span class="muted">Dự báo đang lệch ' + (diff > 0 ? "thấp" : "cao") + " " + Math.abs(diff) + "° so với trạm đo – nhiệt độ thực có thể " + (diff > 0 ? "cao" : "thấp") + " hơn.</span>" : "") + "</div>";
    }
    if (!obHtml && ob && ob.none) obHtml = '<div class="obs muted">Không có trạm đo (sân bay) nào trong vòng ' + (ob.r || 150) + " km báo số liệu gần đây.</div>";
    else if (ob && ob.km > 90 && obHtml) obHtml = obHtml.replace("</div>", '<br><span class="muted">Trạm khá xa – chỉ để tham khảo.</span></div>');
    $("wxObs").innerHTML = obHtml; $("wxObs").hidden = !obHtml;

    // nhận định hôm nay
    var today = dayRange(h, key, 0, 24), rest = today.filter(function (i) { return i >= i0; });
    var tmax = -99, tmaxH = 0, tmin = 99, ccSum = 0, ccN = 0, wmax = 0, gmax = 0, wdir = null, uvmax = 0, uvH = 0, visMin = 1e9, visH = 0, appMax = -99;
    today.forEach(function (i) {
      var x = hr(h.time[i]), te = n(h.temperature_2m[i], 0);
      if (te > tmax) { tmax = te; tmaxH = x; } if (te < tmin) tmin = te;
      if (h.apparent_temperature) appMax = Math.max(appMax, n(h.apparent_temperature[i], -99));
      if (x >= 7 && x <= 17 && h.cloud_cover) { ccSum += n(h.cloud_cover[i], 0); ccN++; }
      if (h.wind_speed_10m && n(h.wind_speed_10m[i], 0) > wmax) { wmax = n(h.wind_speed_10m[i], 0); wdir = h.wind_direction_10m ? h.wind_direction_10m[i] : null; }
      if (h.wind_gusts_10m) gmax = Math.max(gmax, n(h.wind_gusts_10m[i], 0));
      if (h.uv_index && n(h.uv_index[i], 0) > uvmax) { uvmax = n(h.uv_index[i], 0); uvH = x; }
      if (h.visibility && x >= 4 && x <= 10 && n(h.visibility[i], 1e9) < visMin) { visMin = n(h.visibility[i], 1e9); visH = x; }
    });
    var wins = windows(h, rest, ci, 2), weak = windows(h, rest, ci, 1).filter(function (x) { return x.max === 1; });
    var obsRain = ob && ob.ts && Date.now() - ob.ts < 2 * 3600e3 && /RA|DZ|TS/.test(ob.wx || "") && !/^VC/.test(ob.wx || "");
    var nowRain = n(c.weather_code, 0) >= 51 || n(c.precipitation, 0) >= 0.1 || obsRain;
    var lines = [];
    lines.push("🌡 Nhiệt độ " + R(tmin) + "–" + R(tmax) + "°C, nóng nhất khoảng " + tmaxH + "h" + (appMax > tmax + 2 ? " (cảm giác tới " + R(appMax) + "°)" : "") + ".");
    if (wins.length || nowRain) {
      var mm = wins.reduce(function (s, x) { return s + x.mm; }, 0), big = wins.some(function (x) { return x.max === 3; });
      var kind = big ? "mưa to/dông" : rainKind(n(c.weather_code, 0) >= 51 ? n(c.weather_code, 0) : (rest.length ? n(h.weather_code[rest[0]], 0) : 0), wins.length ? mm / Math.max(1, wins.reduce(function (s, x) { return s + x.end - x.start; }, 0)) : 0);
      var nowH = rest.length ? hr(h.time[rest[0]]) : 0, w0 = wins[0];
      var when = !wins.length ? "" : nowRain && w0.start <= nowH + 1
        ? (w0.end >= 24 ? "kéo dài tới hết ngày" : "tạnh khoảng " + w0.end + "h") + (wins.length > 1 ? ", sau đó mưa lại " + winText(wins.slice(1)) : "")
        : winText(wins);
      var sure = !w0 ? "" : (function () { var f = (w0.ag || "").split("/"); return f.length === 2 && +f[0] * 2 >= +f[1] ? " – " + w0.ag + " mô hình cùng cho mưa" : w0.p ? " – khả năng " + w0.p + "%" : ""; })();
      lines.push("🌧 " + (nowRain ? "Đang " + kind + (obsRain ? " (trạm đo xác nhận)" : "") + (wins.length ? ", " : ".") : kind.charAt(0).toUpperCase() + kind.slice(1) + " ") +
        (wins.length ? when + sure + (mm >= 0.5 ? ", tổng khoảng " + (mm >= 10 ? R(mm) : mm.toFixed(1)) + " mm" : ", lượng mưa nhỏ") + "." : ""));
    } else if (weak.length) {
      lines.push("🌦 Chỉ một nguồn báo mưa nhỏ " + winText(weak) + " – khả năng thấp, chưa chắc có mưa.");
    } else if (rest.length) {
      lines.push("☀️ Không mưa từ giờ tới hết ngày" + (ci ? " – các mô hình đều cho khô ráo" : "") + ".");
    }
    if (ccN) lines.push("⛅ Ban ngày " + skyWord(ccSum / ccN) + ".");
    if (wmax) lines.push("💨 " + windWord(wmax).charAt(0).toUpperCase() + windWord(wmax).slice(1) + (dirName(wdir) ? " hướng " + dirName(wdir) : "") + ", mạnh nhất ~" + R(wmax) + " km/h" + (gmax >= wmax + 10 ? ", giật " + R(gmax) + " km/h" : "") + ".");
    if (uvmax >= 6) lines.push("🧴 UV " + uvWord(uvmax) + " (" + R(uvmax) + ") quanh " + uvH + "h – hạn chế nắng trực tiếp.");
    if (visMin < 1000) lines.push("🌫 Sương mù/mù dày khoảng " + visH + "h sáng (tầm nhìn ~" + (visMin < 1000 ? R(visMin) + " m" : "") + ") – đi đường cẩn thận.");
    // gợi ý mưa 12 giờ tới theo cùng quy tắc đồng thuận
    var next12 = []; for (var q = i0; q < Math.min(i0 + 12, h.time.length); q++) next12.push(q);
    var w12 = windows(h, next12, ci, 2), wk12 = windows(h, next12, ci, 1).filter(function (x) { return x.max === 1; });
    var hintTx = nowRain ? "Đang mưa" + (w12.length && w12[0].start <= hr(h.time[i0]) + 1 ? (w12[0].end >= 24 || w12[0].end - w12[0].start >= 10 ? " · kéo dài nhiều giờ" : " · tạnh khoảng " + w12[0].end + "h") : "") : w12.length ? (w12.some(function (x) { return x.max === 3; }) ? "Mưa to/dông " : "Có mưa ") + winText(w12) + (w12[0].ag ? " · " + w12[0].ag + " mô hình đồng ý" : "")
      : wk12.length ? "Ít khả năng mưa (chỉ 1 nguồn báo " + winText(wk12) + ")" : "Không mưa trong 12 giờ tới";
    var hintHtml = '<div class="ic">' + ((window.WX_ICONS || {}).umbrella || "") + "</div><span>" + esc(hintTx) + "</span>";
    var oldHint = $("hint2").innerHTML;
    $("hint2").innerHTML = hintHtml;
    if ($("hint1") && $("hint1").innerHTML === oldHint) $("hint1").innerHTML = hintHtml;
    $("wxSumTx").innerHTML = lines.map(function (s) { return "<div>" + esc(s) + "</div>"; }).join("");

    // theo buổi
    var PARTS = [["Sáng", 6, 11], ["Trưa", 11, 14], ["Chiều", 14, 18], ["Tối", 18, 23]], ph = "";
    PARTS.forEach(function (P) {
      var idx = dayRange(h, key, P[1], P[2]); if (!idx.length) return;
      var lo = 99, hi = -99, cc = 0, wm = 0, wd = null, worst = 0, rr = null, code = 0, dayf = 1;
      idx.forEach(function (i) {
        var te = n(h.temperature_2m[i], 0); lo = Math.min(lo, te); hi = Math.max(hi, te);
        cc += h.cloud_cover ? n(h.cloud_cover[i], 0) : 0;
        if (h.wind_speed_10m && n(h.wind_speed_10m[i], 0) >= wm) { wm = n(h.wind_speed_10m[i], 0); wd = h.wind_direction_10m ? h.wind_direction_10m[i] : null; }
        var r = rainAt(h, i, ci); if (r.lvl > worst || !rr) { worst = Math.max(worst, r.lvl); rr = r.lvl >= worst ? r : rr; }
        code = Math.max(code, worst >= 2 ? n(h.weather_code[i], 0) : 0); dayf = h.is_day ? h.is_day[i] : 1;
      });
      cc /= idx.length;
      if (worst < 2) code = cc < 20 ? 0 : cc < 50 ? 2 : 3;
      var past = idx[idx.length - 1] < i0;
      ph += '<div class="' + (past ? "past" : "") + (worst >= 2 ? " rain" : "") + '"><b>' + P[0] + "</b>" + ic(code, P[0] === "Tối" ? 0 : dayf) +
        '<div class="t">' + R(lo) + (R(hi) !== R(lo) ? "–" + R(hi) : "") + '°</div><div class="r">' +
        (worst >= 2 ? "Mưa" + (rr && rr.p != null ? " " + rr.p + "%" : "") : worst === 1 ? "Ít mưa" : (cc < 50 ? "Nắng" : cc < 80 ? "Râm mát" : "Âm u")) +
        '</div><div class="s">' + arrow(wd) + " " + R(wm) + " km/h</div></div>";
    });
    $("wxParts").innerHTML = ph;

    // 24 giờ: thêm mưa mm, độ đồng thuận, gió
    var hh24 = "";
    for (var j = i0; j < Math.min(i0 + 24, h.time.length); j++) {
      var r = rainAt(h, j, ci);
      hh24 += '<div class="' + (r.lvl >= 2 ? "rain" : "") + '">' + (j === i0 ? "Giờ này" : hr(h.time[j]) + "h") + ic(h.weather_code[j], h.is_day[j]) + "<b>" + R(h.temperature_2m[j]) +
        '°</b><div class="p">' + (r.lvl >= 1 ? (r.p != null ? r.p + "%" : "") + (r.mm >= 0.1 ? " " + (r.mm >= 10 ? R(r.mm) : r.mm.toFixed(1)) + "mm" : "") : "") + "</div>" +
        (r.agree && r.lvl >= 1 ? '<div class="ag">' + r.agree + "</div>" : "") +
        (h.wind_speed_10m ? '<div class="wd">' + arrow(h.wind_direction_10m && h.wind_direction_10m[j]) + R(h.wind_speed_10m[j]) + "</div>" : "") + "</div>";
    }
    $("h24").innerHTML = hh24;

    // gió, nắng, không khí (hiện tại)
    // giờ nắng tự tính từ mây & mưa từng giờ (ban ngày, mây < 40%, không mưa) – tránh số liệu mâu thuẫn
    var sunH = 0, hasCC = !!h.cloud_cover;
    today.forEach(function (i) { if (h.is_day[i] && hasCC && n(h.cloud_cover[i], 100) < 40 && rainAt(h, i, ci).lvl === 0) sunH++; });
    if (!hasCC) sunH = null;
    var uvToday = d.uv_index_max && d.uv_index_max[0] != null ? n(d.uv_index_max[0], null) : (uvmax > 0 ? uvmax : null);
    var rainHrs = today.filter(function (i) { return rainAt(h, i, ci).lvl >= 2; }).length;
    var cells = [
      ["Gió", (c.wind_speed_10m != null ? R(c.wind_speed_10m) + " km/h" : "–"), (dirName(c.wind_direction_10m) ? "hướng " + dirName(c.wind_direction_10m) : "")],
      ["Gió giật", c.wind_gusts_10m != null ? R(c.wind_gusts_10m) + " km/h" : "–", d.wind_gusts_10m_max ? "max hôm nay " + R(d.wind_gusts_10m_max[0]) : ""],
      ["Mây", c.cloud_cover != null ? R(c.cloud_cover) + "%" : "–", c.cloud_cover != null ? skyWord(c.cloud_cover).split(",")[0] : ""],
      ["Độ ẩm", c.relative_humidity_2m + "%", c.relative_humidity_2m >= 85 ? "oi, ẩm" : c.relative_humidity_2m <= 45 ? "hanh khô" : "dễ chịu"],
      ["UV max", uvToday != null ? R(uvToday) : "–", uvToday != null ? uvWord(uvToday) : "không có số liệu"],
      ["Giờ nắng", sunH != null ? "≈ " + sunH + " giờ" : "–", rainHrs ? rainHrs + " giờ có mưa" : "không mưa"],
      ["Tầm nhìn", h.visibility && h.visibility[i0] != null ? (h.visibility[i0] >= 10000 ? "≥10 km" : (h.visibility[i0] / 1000).toFixed(1) + " km") : "–", ""],
      ["Mọc / lặn", ((d.sunrise && d.sunrise[0]) || "").slice(11) + " / " + ((d.sunset && d.sunset[0]) || "").slice(11), ""]
    ];
    $("wxDet").innerHTML = cells.map(function (x) { return "<div><span>" + x[0] + "</span><b>" + esc(x[1]) + "</b><small>" + esc(x[2]) + "</small></div>"; }).join("");

    // 7 ngày: thêm lượng mưa & gió
    document.querySelectorAll("#d7 .d7").forEach(function (row, k) {
      if (row.querySelector(".x")) return;
      var extra = [];
      if (d.precipitation_sum && n(d.precipitation_sum[k], 0) >= 0.5) extra.push("💧" + (d.precipitation_sum[k] >= 10 ? R(d.precipitation_sum[k]) : (+d.precipitation_sum[k]).toFixed(1)) + "mm");
      if (d.wind_speed_10m_max) extra.push("💨" + R(d.wind_speed_10m_max[k]) + (d.wind_direction_10m_dominant ? " " + dirName(d.wind_direction_10m_dominant[k]) : ""));
      if (extra.length) { var x = document.createElement("div"); x.className = "x"; x.textContent = extra.join(" · "); row.querySelector(".n").appendChild(x); }
    });

    var mdl = $("src").textContent.replace(/ · Đối chiếu.*$/, "");
    $("src").textContent = mdl + (o.cons ? " · Đối chiếu " + (o.cons.models || []).length + " mô hình (ECMWF, GFS, ICON, JMA)" : "") + (ob ? " · Thực đo METAR (NOAA)" : "");
    if (curTabIsWx()) loadRegs(false);
  };

  /* ---------- theo khu vực ---------- */
  function curTabIsWx() { var t = $("tab-weather"); return t && t.classList.contains("active"); }
  var regTs = { near: 0, vn: 0 }, regData = { near: null, vn: null }, vnDay = 0;
  function loadRegs(force) {
    if (!NB || !NB.loadRegional) return;
    ["near", "vn"].forEach(function (k) {
      if (!force && Date.now() - regTs[k] < 30 * 60e3) return;
      regTs[k] = Date.now();
      if (!regData[k]) $(k === "near" ? "wxNear" : "wxVnList").innerHTML = '<div class="muted">Đang tải…</div>';
      call("loadRegional", null, k, !!force);
    });
  }
  LV.onRegional = function (r) {
    if (!r) return;
    var k = r.kind || (r.pts && r.pts.length === 9 ? "near" : "vn");
    if (!r.data) { $(k === "near" ? "wxNear" : "wxVnList").innerHTML = '<div class="muted">' + esc(r.err || "Không tải được") + "</div>"; return; }
    regData[k] = r;
    if (k === "near") renderNear(r); else renderVN(r);
  };
  function rainWindow(hd, dayIdx) {
    if (!hd || !hd.time) return "";
    var key = hd.time[0].slice(0, 10), start = dayIdx * 24, from = dayIdx === 0 ? new Date().getHours() : 0, hrs = [];
    for (var i = start + from; i < Math.min(start + 24, hd.time.length); i++) {
      var p = n(hd.precipitation_probability && hd.precipitation_probability[i], 0), mm = n(hd.precipitation[i], 0);
      if (mm >= 0.3 && p >= 40) hrs.push(hr(hd.time[i]));
    }
    if (!hrs.length) return "";
    return hrs.length === 1 ? "~" + hrs[0] + "h" : hrs[0] + "–" + (hrs[hrs.length - 1] + 1) + "h";
  }
  function renderNear(r) {
    var html = "";
    r.data.forEach(function (x, i) {
      var p = r.pts[i], cu = x.current || {}, rw = rainWindow(x.hourly, 0);
      html += '<div class="' + (i === 4 ? "me" : "") + (rw ? " rain" : "") + '"><span>' + esc(p.name) + "</span>" + ic(cu.weather_code, cu.is_day) + "<b>" + R(cu.temperature_2m) + "°</b>" +
        '<small class="r">' + (rw ? "Mưa " + rw : "Không mưa") + "</small><small>" + arrow(cu.wind_direction_10m) + R(cu.wind_speed_10m) + " km/h</small></div>";
    });
    $("wxNear").innerHTML = '<div class="near9">' + html + '</div><div class="muted" style="margin-top:6px">Mỗi ô cách vị trí của bạn khoảng 20 km theo hướng ghi trên ô.</div>';
  }
  function tColor(t) {
    var stops = [[10, [70, 110, 220]], [18, [70, 170, 230]], [24, [90, 190, 120]], [29, [240, 190, 60]], [33, [240, 120, 50]], [37, [210, 40, 40]]];
    if (t <= stops[0][0]) return "rgb(" + stops[0][1] + ")";
    for (var i = 1; i < stops.length; i++) if (t <= stops[i][0]) {
      var a = stops[i - 1], b = stops[i], f = (t - a[0]) / (b[0] - a[0]);
      return "rgb(" + a[1].map(function (v, k) { return R(v + (b[1][k] - v) * f); }).join(",") + ")";
    }
    return "rgb(" + stops[stops.length - 1][1] + ")";
  }
  // nhãn trên bản đồ: chỉ các điểm chính, đặt trái/phải để không chồng nhau
  var MAJOR = { "Hà Nội": "L", "Sa Pa": "L", "Lạng Sơn": "R", "Hạ Long": "R", "Vinh": "L", "Huế": "L", "Đà Nẵng": "R",
    "Pleiku": "L", "Quy Nhơn": "R", "Buôn Ma Thuột": "L", "Nha Trang": "R", "Đà Lạt": "L", "TP Hồ Chí Minh": "R", "Cà Mau": "R", "Phú Quốc": "L",
    "Cao Bằng": "R", "Quần đảo Hoàng Sa": "L", "Quần đảo Trường Sa": "L" };
  function renderVN(r) {
    var k = vnDay, rows = r.data.map(function (x, i) {
      var p = r.pts[i], dd = x.daily || {};
      return { p: p, lo: n(dd.temperature_2m_min && dd.temperature_2m_min[k], 0), hi: n(dd.temperature_2m_max && dd.temperature_2m_max[k], 0), code: dd.weather_code ? dd.weather_code[k] : 3,
        pp: dd.precipitation_probability_max ? dd.precipitation_probability_max[k] : null, mm: n(dd.precipitation_sum && dd.precipitation_sum[k], 0),
        wind: n(dd.wind_speed_10m_max && dd.wind_speed_10m_max[k], 0), gust: n(dd.wind_gusts_10m_max && dd.wind_gusts_10m_max[k], 0), rw: rainWindow(x.hourly, k) };
    });
    // bản đồ chấm (không vẽ đường biên, chỉ các điểm đo)
    var W = 340, H = 470, x0 = 101.2, x1 = 113.0, y0 = 23.6, y1 = 8.2;
    function X(lon) { return 12 + (lon - x0) / (x1 - x0) * (W - 24); }
    function Y(lat) { return 10 + (y0 - lat) / (y0 - y1) * (H - 20); }
    var svg = '<svg class="vnmap" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Nhiệt độ cao nhất theo khu vực">', labels = "";
    rows.forEach(function (o) {
      var cx = X(o.p.lon), cy = Y(o.p.lat), rain = o.mm >= 1 && (o.pp == null || o.pp >= 40);
      svg += '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (MAJOR[o.p.name] ? 7 : 5) + '" fill="' + tColor(o.hi) + '"' + (rain ? ' stroke="#2f6fe0" stroke-width="2.2"' : ' stroke="#fff" stroke-width="1"') + "><title>" + esc(o.p.name) + " " + R(o.lo) + "–" + R(o.hi) + "°</title></circle>";
      if (MAJOR[o.p.name]) {
        var right = MAJOR[o.p.name] === "R";
        labels += '<text x="' + (cx + (right ? 10 : -10)).toFixed(1) + '" y="' + (cy + 3.5).toFixed(1) + '" text-anchor="' + (right ? "start" : "end") + '">' + esc(o.p.name.replace("Quần đảo ", "QĐ ").replace("TP Hồ Chí Minh", "TP.HCM")) + " " + R(o.hi) + "°</text>";
      }
    });
    svg += labels + "</svg>";
    var leg = '<div class="tleg"><span>≤10°</span><i style="background:linear-gradient(90deg,' + [10, 18, 24, 29, 33, 37].map(tColor).join(",") + ')"></i><span>≥37°</span><em><b class="rdot"></b>viền xanh: có mưa</em></div>';
    $("wxVnMap").innerHTML = svg + leg;
    // danh sách theo vùng
    var regs = [], byReg = {};
    rows.forEach(function (o) { if (!byReg[o.p.reg]) { byReg[o.p.reg] = []; regs.push(o.p.reg); } byReg[o.p.reg].push(o); });
    var html = regs.map(function (g, gi) {
      var L = byReg[g], lo = Math.min.apply(null, L.map(function (o) { return o.lo; })), hi = Math.max.apply(null, L.map(function (o) { return o.hi; }));
      var wet = L.filter(function (o) { return o.rw || (o.mm >= 1 && (o.pp == null || o.pp >= 40)); }).length;
      return '<details class="vreg"' + (gi === 0 && false ? " open" : "") + '><summary><b>' + esc(g) + '</b><span class="rng">' + R(lo) + "–" + R(hi) + '°</span><span class="rw">' + (wet ? "🌧 " + wet + "/" + L.length + " nơi mưa" : "☀️ khô ráo") + "</span></summary>" +
        L.map(function (o) {
          return '<div class="vrow"><div class="nm"><b>' + esc(o.p.name) + "</b><small>" + esc(o.p.prov) + "</small></div>" + ic(o.code, 1) +
            '<div class="tt">' + R(o.lo) + "–" + R(o.hi) + '°</div><div class="info">' + (o.rw ? "Mưa " + o.rw + (o.pp != null ? " (" + o.pp + "%)" : "") : o.mm >= 1 ? "Mưa rải rác" : "Không mưa") +
            "<br>" + windWord(o.wind) + " " + R(o.wind) + (o.gust >= 40 ? ", giật " + R(o.gust) : "") + " km/h</div></div>";
        }).join("") + "</details>";
    }).join("");
    $("wxVnList").innerHTML = html + (r.ok === false && r.err ? '<div class="muted">' + esc(r.err) + "</div>" : "");
  }
  $("wxVnDay").onclick = function (e) {
    var b = e.target.closest(".chp"); if (!b) return;
    vnDay = +b.getAttribute("data-v");
    $("wxVnDay").querySelectorAll(".chp").forEach(function (x) { x.classList.toggle("on", x === b); });
    if (regData.vn) renderVN(regData.vn);
  };
  $("wxRegReload").onclick = function () { loadRegs(true); };
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest('nav.bottom button[data-tab="tab-weather"]'); if (b) setTimeout(function () { loadRegs(false); }, 300); }, true);
  // app.js đã vẽ phần cơ bản từ bộ nhớ đệm trước khi file này nạp → vẽ phần chi tiết ngay
  try { var c0 = NB ? call("getCachedWeather", "") : localStorage.getItem("wcache"); if (c0) LV.wxPlus(JSON.parse(c0)); } catch (e) { if (window.console) console.error("wxPlus init", e); }
})();
