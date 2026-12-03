/* Phông chữ: phông đọc (toàn app) + phông trang trí (ngày lớn, số lớn, tiêu đề). Có nạp phông riêng từ máy. */
(function () {
  "use strict";
  var NB = window.AndroidBridge;
  var LV = window.LV = window.LV || {};
  function call(fn, def) { try { return NB && NB[fn] ? NB[fn].apply(NB, [].slice.call(arguments, 2)) : def; } catch (e) { return def; } }
  function kvGet(k, d) { try { var s = NB ? call("getKV", "", k) : localStorage.getItem("kv_" + k); return s ? JSON.parse(s) : d; } catch (e) { return d; } }
  function kvSet(k, v) { var s = JSON.stringify(v); if (NB) call("setKV", null, k, s); else try { localStorage.setItem("kv_" + k, s); } catch (e) { } }
  var SYS = 'system-ui,-apple-system,"Roboto","Segoe UI",sans-serif';
  var BODY = [
    { id: "sys", name: "Hệ thống", css: SYS },
    { id: "roboto", name: "Roboto", css: "'LV Roboto'," + SYS },
    { id: "bvp", name: "Be Vietnam Pro", css: "'LV Be Vietnam Pro'," + SYS }
  ];
  var DISP = [
    { id: "same", name: "Như chữ thường", css: "" },
    { id: "playfair", name: "Playfair (kiểu Hatton)", css: "'LV Playfair',Georgia,serif" },
    { id: "dancing", name: "Dancing Script", css: "'LV Dancing Script',cursive" },
    { id: "vibes", name: "Great Vibes (chữ ký)", css: "'LV Great Vibes',cursive" },
    { id: "pacifico", name: "Pacifico (cọ dày)", css: "'LV Pacifico',cursive" },
    { id: "lobster", name: "Lobster", css: "'LV Lobster',cursive" },
    { id: "charm", name: "Charm", css: "'LV Charm',cursive" },
    { id: "roboto", name: "Roboto", css: "'LV Roboto'," + SYS }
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
    $("fBody").innerHTML = BODY.map(function (f) { return chip("body", f.id, f.name, f.css, cfg.body === f.id); }).join("") +
      us.map(function (u) { return chip("body", "u:" + u.id, u.name, "'" + uFam(u.id) + "'", cfg.body === "u:" + u.id); }).join("");
    $("fDisp").innerHTML = DISP.map(function (f) { return chip("disp", f.id, f.name, f.css, cfg.disp === f.id); }).join("") +
      us.map(function (u) { return chip("disp", "u:" + u.id, u.name, "'" + uFam(u.id) + "'", cfg.disp === "u:" + u.id); }).join("");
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
