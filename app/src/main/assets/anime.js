/* Lịch Việt 3.5 — nút & hiệu ứng kiểu anime, dựng trên Sakuga VFX (MIT, © Justin Finkelman,
   github.com/finktheartist/sakuga-vfx). Mỗi nút: nhấn thì nén, thả thì bật nảy (lò xo); kèm hiệu ứng vẽ
   theo loại nút. Tắt được trong Cài đặt; tự tắt khi máy tiết kiệm pin hoặc bật "giảm chuyển động". */
(function () {
  var LV = window.LV, FX = window.SakugaFX, $ = LV.$;
  if (!FX) return;
  var KEY = "animeFx";
  function enabled() { try { return localStorage.getItem(KEY) !== "0"; } catch (e) { return true; } }
  function quiet() { return !enabled() || document.body.classList.contains("lite") || FX.calm; }
  function apply() { document.body.classList.toggle("anime", enabled()); var cb = $("animeOn"); if (cb) cb.checked = enabled(); }

  /* ---------- lò xo cho mọi nút ---------- */
  var SEL = "button.small, .chp, .round, nav.bottom button, .wbtn, .navb, .sh button, .updbar button, .tet, .cell, .tl-today, .place";
  var live = new Map(), raf = 0, last = 0;
  function spring(el) {
    var s = live.get(el);
    if (!s) { s = { y: new FX.Spring(1, 520, 15), pop: new FX.Spring(1, 300, 12), tilt: new FX.Spring(0, 260, 10) }; live.set(el, s); }
    return s;
  }
  function loop(t) {
    var dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    live.forEach(function (s, el) {
      var y = s.y.step(dt), p = s.pop.step(dt), r = s.tilt.step(dt);
      var still = Math.abs(y - 1) < 0.001 && Math.abs(s.y.v) < 0.01 && Math.abs(p - 1) < 0.001 && Math.abs(s.pop.v) < 0.01 && Math.abs(r) < 0.02;
      if (still || !el.isConnected) { el.style.transform = ""; live.delete(el); return; }
      el.style.transform = "rotate(" + r.toFixed(2) + "deg) scale(" + ((1 + (1 - y) * 0.5) * p).toFixed(4) + "," + (y * p).toFixed(4) + ")";
    });
    raf = live.size ? requestAnimationFrame(loop) : 0; if (!raf) last = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  function target(e) { var el = e.target.closest && e.target.closest(SEL); return el && !el.disabled && enabled() ? el : null; }
  document.addEventListener("pointerdown", function (e) {
    var el = target(e); if (!el) return;
    var s = spring(el); s.y.to = el.matches(".cell, nav.bottom button") ? 0.88 : 0.8; kick();
  }, true);
  ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) {
    document.addEventListener(ev, function (e) { var el = target(e); if (el && live.has(el)) { live.get(el).y.to = 1; kick(); } }, true);
  });

  /* ---------- hiệu ứng vẽ theo loại nút ---------- */
  function at(el, fx, fy) { return FX.at(el, fx == null ? 0.5 : fx, fy == null ? 0.5 : fy); }
  function pop(el, amt, tilt) { var s = spring(el); s.y.to = 1; s.pop.x = amt || 1.12; if (tilt) s.tilt.x = tilt; kick(); }
  function big(el, word) { // hành động chính: nổ + mây + chữ ドン!
    var c = at(el); pop(el, 1.16, -4);
    FX.burst(c.x, c.y, { r: Math.min(70, c.w * 0.45), life: 0.3 });
    FX.shards(c.x, c.y - c.h / 2, { n: 8, speed: 170 });
    FX.later(90, function () { FX.puff(c.x - c.w / 2, c.y - c.h / 2, { n: 3, size: 9, vx: -16 }); FX.puff(c.x + c.w / 2, c.y - c.h / 2, { n: 3, size: 9, vx: 16 }); });
    FX.sfx(word || "don", c.x + c.w * 0.25, c.y - c.h / 2 - 34, { size: 72, ...FX.hollow() });
  }
  function small(el) { var c = at(el, 0.85, 0.1); pop(el, 1.08); FX.ticks(c.x, c.y, { n: 3, r: 12, len: 8 }); }
  document.addEventListener("click", function (e) {
    if (quiet()) return;
    var el = e.target.closest && e.target.closest(SEL + ", .tg input"); if (!el) return;
    try {
      if (el.matches(".tg input")) {
        var c = at(el, el.checked ? 0.8 : 0.2);
        if (el.checked) { FX.splash(c.x, c.y + c.h / 2, { w: 26, h: 18 }); FX.sfx("kachi", c.x + 30, c.y - 30, { size: 46, ...FX.dotted() }); }
        else FX.puff(c.x, c.y, { n: 3, size: 7 });
        return;
      }
      if (el.matches(".small.primary, #remSave, #bkApply, #nAsk")) return big(el);
      if (el.matches(".tet")) { var t = at(el, 0.9); pop(el, 1.06); FX.kira(t.x - 30, t.y - 8); FX.kira(t.x + 2, t.y + 6, { r: 6 }); FX.sfx("pon", t.x - 20, t.y - 40, { size: 56, ...FX.hollow() }); return; }
      if (el.matches("#btnLayout")) { var a = at(el); pop(el, 1.2, 12); FX.slash(a.x, a.y, { len: 120, ang: -0.5 }); FX.sfx("zuza", a.x - 60, a.y + 48, { size: 60, ...FX.dotted() }); return; }
      if (el.matches(".btnRefresh")) { var r = at(el); pop(el, 1.15); FX.ring(r.x, r.y + r.h / 2, { rx: 30, ry: 8 }); FX.sfx("gogo", r.x - 50, r.y + 46, { size: 54, ...FX.hollow() }); return; }
      if (el.matches("nav.bottom button")) { var n = at(el, 0.5, 0.15); pop(el, 1.1); FX.ticks(n.x, n.y, { n: 3, r: 14, len: 8, dir: -Math.PI / 2, fan: 0.5 }); FX.puff(n.x, n.y + 6, { n: 2, size: 6, vy: -10 }); return; }
      if (el.matches(".cell")) { var d = at(el); FX.puff(d.x, d.y + d.h / 2, { n: 3, size: 6, vy: -8 }); return; }
      if (el.matches(".round, .navb, .sh button")) { var o = at(el); pop(el, 1.14); FX.wob(o.x + o.w / 2 + 4, o.y, { r: 12 }); return; }
      small(el);
    } catch (err) { /* hiệu ứng không bao giờ được làm hỏng thao tác */ }
  }, true);

  /* ---------- hiệu ứng cho trang chủ ---------- */
  LV.fx = {
    flip: function (dir, el) { // lật tờ lịch: vệt chém + đường tốc độ + シュッ
      if (quiet() || !el) return;
      var c = at(el);
      FX.lines(c.x - dir * 30, c.y, { n: 7, dir: dir > 0 ? 0 : Math.PI, len: 54, spread: 70 });
      FX.slash(c.x, c.y - 20, { len: 150, ang: dir > 0 ? -0.35 : 0.35 + Math.PI });
      FX.sfx("shu", c.x + dir * 60, c.y - 70, { size: 62, rot: dir * -0.12, ...FX.hollow() });
    },
    lift: function (el) { if (quiet() || !el) return; var c = at(el, 0.5, 0); FX.ticks(c.x, c.y, { n: 4, r: 16, len: 10, dir: -Math.PI / 2, fan: 0.6 }); },
    drop: function (el) { if (quiet() || !el) return; var c = at(el, 0.5, 1); FX.puff(c.x - c.w / 3, c.y, { n: 3, size: 9, vx: -14, vy: -6 }); FX.puff(c.x + c.w / 3, c.y, { n: 3, size: 9, vx: 14, vy: -6 }); }
  };

  /* ---------- bật / tắt ---------- */
  var cb = $("animeOn");
  if (cb) cb.onchange = function () { try { localStorage.setItem(KEY, this.checked ? "1" : "0"); } catch (e) {} apply(); LV.toast(this.checked ? "Đã bật nút & hiệu ứng anime" : "Đã tắt hiệu ứng anime"); };
  apply();
})();
