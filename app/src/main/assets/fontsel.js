/* Phông chữ: phông đọc (toàn app) + phông trang trí (ngày lớn, số lớn, tiêu đề). Có nạp phông riêng từ máy. */
(function () {
  "use strict";
  var NB = window.AndroidBridge;
  var LV = window.LV = window.LV || {};
  function call(fn, def) { try { return NB && NB[fn] ? NB[fn].apply(NB, [].slice.call(arguments, 2)) : def; } catch (e) { return def; } }
  function kvGet(k, d) { try { var s = NB ? call("getKV", "", k) : localStorage.getItem("kv_" + k); return s ? JSON.parse(s) : d; } catch (e) { return d; } }
  function kvSet(k, v) { var s = JSON.stringify(v); if (NB) call("setKV", null, k, s); else try { localStorage.setItem("kv_" + k, s); } catch (e) { } }
  var SYS = 'system-ui,-apple-system,"Roboto","Segoe UI",sans-serif';
  function F(id, name, fam, fb, grp) { return { id: id, name: name, css: "'LV " + fam + "'," + fb, grp: grp }; }
  var SERIF = 'Georgia,"Times New Roman",serif', CUR = "cursive";
  var BODY = [
    { id: "sys", name: "Hệ thống", css: SYS, grp: "Không chân (dễ đọc)" },
    F("roboto", "Roboto", "Roboto", SYS, "Không chân (dễ đọc)"), F("bvp", "Be Vietnam Pro", "Be Vietnam Pro", SYS, "Không chân (dễ đọc)"),
    F("inter", "Inter", "Inter", SYS, "Không chân (dễ đọc)"), F("notosans", "Noto Sans", "Noto Sans", SYS, "Không chân (dễ đọc)"),
    F("opensans", "Open Sans", "Open Sans", SYS, "Không chân (dễ đọc)"), F("sourcesans", "Source Sans 3", "Source Sans 3", SYS, "Không chân (dễ đọc)"),
    F("arimo", "Arimo (kiểu Arial)", "Arimo", SYS, "Không chân (dễ đọc)"), F("lexend", "Lexend", "Lexend", SYS, "Không chân (dễ đọc)"),
    F("mulish", "Mulish", "Mulish", SYS, "Không chân (dễ đọc)"), F("worksans", "Work Sans", "Work Sans", SYS, "Không chân (dễ đọc)"),
    F("manrope", "Manrope", "Manrope", SYS, "Hiện đại"), F("jakarta", "Plus Jakarta Sans", "Plus Jakarta Sans", SYS, "Hiện đại"),
    F("montserrat", "Montserrat", "Montserrat", SYS, "Hiện đại"), F("raleway", "Raleway", "Raleway", SYS, "Hiện đại"),
    F("barlow", "Barlow", "Barlow", SYS, "Hiện đại"), F("signika", "Signika", "Signika", SYS, "Hiện đại"),
    F("condensed", "Roboto Condensed (hẹp)", "Roboto Condensed", SYS, "Hiện đại"), F("josefin", "Josefin Sans", "Josefin Sans", SYS, "Hiện đại"),
    F("nunito", "Nunito", "Nunito", SYS, "Tròn, thân thiện"), F("quicksand", "Quicksand", "Quicksand", SYS, "Tròn, thân thiện"),
    F("comfortaa", "Comfortaa", "Comfortaa", SYS, "Tròn, thân thiện"), F("baloo", "Baloo 2", "Baloo 2", SYS, "Tròn, thân thiện"),
    F("notoserif", "Noto Serif", "Noto Serif", SERIF, "Có chân (kiểu sách báo)"), F("lora", "Lora", "Lora", SERIF, "Có chân (kiểu sách báo)"),
    F("merriweather", "Merriweather", "Merriweather", SERIF, "Có chân (kiểu sách báo)"), F("robotoslab", "Roboto Slab", "Roboto Slab", SERIF, "Có chân (kiểu sách báo)")
  ];
  var DISP = [
    { id: "same", name: "Như chữ thường", css: "", grp: "" },
    F("playfair", "Playfair (kiểu Hatton)", "Playfair", SERIF, "Sang trọng"), F("notoserif", "Noto Serif", "Noto Serif", SERIF, "Sang trọng"),
    F("lora", "Lora", "Lora", SERIF, "Sang trọng"), F("merriweather", "Merriweather", "Merriweather", SERIF, "Sang trọng"),
    F("montserrat", "Montserrat", "Montserrat", SYS, "Mạnh, hiện đại"), F("baloo", "Baloo 2", "Baloo 2", SYS, "Mạnh, hiện đại"),
    F("condensed", "Roboto Condensed", "Roboto Condensed", SYS, "Mạnh, hiện đại"), F("comfortaa", "Comfortaa", "Comfortaa", SYS, "Mạnh, hiện đại"),
    F("dancing", "Dancing Script", "Dancing Script", CUR, "Viết tay"), F("vibes", "Great Vibes (chữ ký)", "Great Vibes", CUR, "Viết tay"),
    F("pacifico", "Pacifico (cọ dày)", "Pacifico", CUR, "Viết tay"), F("lobster", "Lobster", "Lobster", CUR, "Viết tay"),
    F("charm", "Charm", "Charm", CUR, "Viết tay")
  ];
  var cfg = kvGet("font", { body: "sys", disp: "same" });
  var loaded = {};
  function uFam(id) { return "LVU " + id.replace(/[^A-Za-z0-9_-]/g, "_"); }
  function loadUser(id) {
    if (loaded[id]) return loaded[id];
    var b64 = call("fontData", "", id);
    if (!b64 || !window.FontFace) return (loaded[id] = Promise.resolve(false));
    try {
      var bin = atob(b64), buf = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      var ff = new FontFace(uFam(id), buf.buffer);
      loaded[id] = ff.load().then(function (f) { document.fonts.add(f); return true; }, function () { return false; });
    } catch (e) { loaded[id] = Promise.resolve(false); }
    return loaded[id];
  }
  function cssOf(v, list, fallback) {
    if (v && v.indexOf("u:") === 0) { loadUser(v.slice(2)); return "'" + uFam(v.slice(2)) + "'," + fallback; }
    for (var i = 0; i < list.length; i++) if (list[i].id === v) return list[i].css;
    return list[0].css;
  }
  function apply() {
    var r = document.documentElement.style, body = cssOf(cfg.body, BODY, SYS);
    r.setProperty("--f-body", body);
    var d = cfg.disp === "same" ? "" : cssOf(cfg.disp, DISP, body);
    if (d) r.setProperty("--f-disp", d); else r.removeProperty("--f-disp");
    document.body.classList.toggle("has-fdisp", !!d);
    if (window.LV && LV.fitText) setTimeout(function () { document.fonts && document.fonts.ready.then(function () { LV.fitText(); }); }, 0);
  }
  apply();
  // Phông nạp xong (thường chậm hơn lần vẽ đầu) → đo lại để chữ lớn tự co cho vừa, không tràn/cắt
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { if (window.LV && LV.fitText) LV.fitText(); });

  /* ---------- giao diện trong Cài đặt ---------- */
  var box = document.getElementById("fontCard"); if (!box) return;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function users() { try { return JSON.parse(call("listFonts", "[]") || "[]"); } catch (e) { return []; } }
  function chip(slot, id, name, css, on) {
    return '<button class="chp fchip' + (on ? " on" : "") + '" data-slot="' + slot + '" data-v="' + esc(id) + '" style="font-family:' + esc(css || "inherit") + '">' + esc(name) + "</button>";
  }
  function render() {
    var us = users();
    us.forEach(function (u) { loadUser(u.id); });
    function grouped(slot, list) {
      var html = "", g = null;
      list.forEach(function (f) {
        if (f.grp !== g) { if (g !== null) html += "</div>"; g = f.grp; html += (g ? '<div class="fgh">' + esc(g) + "</div>" : "") + '<div class="chips fchips">'; }
        html += chip(slot, f.id, f.name, f.css, cfg[slot] === f.id);
      });
      html += "</div>";
      if (us.length) html += '<div class="fgh">Phông của bạn</div><div class="chips fchips">' +
        us.map(function (u) { return chip(slot, "u:" + u.id, u.name, "'" + uFam(u.id) + "'", cfg[slot] === "u:" + u.id); }).join("") + "</div>";
      return html;
    }
    $("fBody").innerHTML = grouped("body", BODY);
    $("fDisp").innerHTML = grouped("disp", DISP);
    var cur = function (slot, list) { var v = cfg[slot]; if (v && v.indexOf("u:") === 0) { var u = us.filter(function (x) { return "u:" + x.id === v; })[0]; return u ? u.name : "Phông của bạn"; } for (var i = 0; i < list.length; i++) if (list[i].id === v) return list[i].name; return list[0].name; };
    $("fBodyCur").textContent = cur("body", BODY); $("fDispCur").textContent = cur("disp", DISP);
    $("fMine").innerHTML = us.length ? '<div class="muted" style="margin:10px 2px 4px">Phông đã nạp (chạm ✕ để xóa):</div>' + us.map(function (u) {
      return '<div class="frow"><span style="font-family:\'' + uFam(u.id) + "'\">" + esc(u.name) + '</span><small>' + u.kb + ' KB</small><button class="small fdel" data-id="' + esc(u.id) + '" aria-label="Xóa">✕</button></div>';
    }).join("") : "";
  }
  function pick(e) {
    var b = e.target.closest(".fchip"); if (!b) return;
    cfg[b.dataset.slot] = b.dataset.v; kvSet("font", cfg); apply(); render();
  }
  $("fBody").onclick = pick; $("fDisp").onclick = pick;
  $("fAdd").onclick = function () { call("pickFont"); };
  $("fMine").onclick = function (e) {
    var b = e.target.closest(".fdel"); if (!b) return;
    var id = b.dataset.id; call("deleteFont", false, id);
    if (cfg.body === "u:" + id) cfg.body = "sys";
    if (cfg.disp === "u:" + id) cfg.disp = "same";
    kvSet("font", cfg); apply(); render();
  };
  LV.onFontPicked = function (r) {
    if (!r || (!r.id && !r.err)) return;
    if (r.err) { if (LV.toast) LV.toast(r.err); return; }
    delete loaded[r.id];
    loadUser(r.id).then(function (ok) {
      if (!ok) { if (LV.toast) LV.toast("Phông này không đọc được – thử file .ttf/.otf khác"); call("deleteFont", false, r.id); render(); return; }
      cfg.disp = "u:" + r.id; kvSet("font", cfg); apply(); render();
      if (LV.toast) LV.toast("Đã thêm “" + r.name + "” – đang dùng cho ngày lớn & tiêu đề");
    });
  };
  render();
})();
