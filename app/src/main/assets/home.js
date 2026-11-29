/* Lịch Việt 3.4 — trang chủ: 2 kiểu (A Kính lỏng / B Tờ lịch xé), hoán đổi, nhấn giữ & kéo để sắp xếp. */
(function () {
  var LV = window.LV, NB = LV.NB, $ = LV.$, pad = LV.pad, esc = LV.esc;
  var KEYS = ["date", "tet", "wx", "hint", "hours", "age", "info"];
  var DEF = { A: KEYS.slice(), B: ["date", "tet", "wx", "hint", "age", "hours", "info"] };
  var list = $("homeList");
  var QUOTES = ["Có công mài sắt, có ngày nên kim.", "Uống nước nhớ nguồn.", "Một cây làm chẳng nên non, ba cây chụm lại nên hòn núi cao.",
    "Đi một ngày đàng, học một sàng khôn.", "Lá lành đùm lá rách.", "Ăn quả nhớ kẻ trồng cây."];

  /* ---------- lưu cấu hình ---------- */
  var cfg = { mode: "A", order: { A: DEF.A.slice(), B: DEF.B.slice() }, tip: false };
  try {
    var s = NB && NB.getHomeCfg ? NB.getHomeCfg() : localStorage.getItem("homeCfg");
    var o = s ? JSON.parse(s) : null;
    if (o) {
      if (o.mode === "A" || o.mode === "B") cfg.mode = o.mode;
      ["A", "B"].forEach(function (m) { if (o.order && Array.isArray(o.order[m])) cfg.order[m] = clean(o.order[m], DEF[m]); });
      cfg.tip = !!o.tip; cfg.flipTip = !!o.flipTip;
    }
  } catch (e) {}
  function clean(arr, def) { // bỏ khóa lạ / trùng, thêm khóa mới (khi app có mục mới)
    var out = [];
    arr.forEach(function (k) { if (KEYS.indexOf(k) >= 0 && out.indexOf(k) < 0) out.push(k); });
    def.forEach(function (k) { if (out.indexOf(k) < 0) out.push(k); });
    return out;
  }
  function save() {
    var s = JSON.stringify(cfg);
    try { if (NB && NB.setHomeCfg) NB.setHomeCfg(s); else localStorage.setItem("homeCfg", s); } catch (e) {}
  }

  /* ---------- áp dụng kiểu + thứ tự ---------- */
  function applyOrder() {
    var items = {};
    [].forEach.call(list.children, function (el) { items[el.getAttribute("data-k")] = el; });
    cfg.order[cfg.mode].forEach(function (k) { if (items[k]) list.appendChild(items[k]); });
  }
  function syncBg() { // nền gốc (phía sau lớp màu loang) theo kiểu đang dùng
    try { document.documentElement.style.backgroundColor = getComputedStyle(document.body).getPropertyValue("--bg").trim(); } catch (e) {}
  }
  function apply(animate) {
    document.body.classList.toggle("home-b", cfg.mode === "B");
    applyOrder(); syncBg(); renderB();
    document.querySelectorAll("#homeMode .chp").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-v") === cfg.mode); });
    if (LV.renderHomeOrder) LV.renderHomeOrder();
    if (animate) { list.classList.remove("swap"); void list.offsetWidth; list.classList.add("swap"); }
  }
  function setMode(m) { if (m === cfg.mode) return; cfg.mode = m; off = 0; lastDay = ""; save(); apply(true); syncDay(); LV.toast(m === "B" ? "Trang chủ: Tờ lịch xé" : "Trang chủ: Kính lỏng"); }
  $("btnLayout").onclick = function () { setMode(cfg.mode === "A" ? "B" : "A"); };
  $("homeMode").onclick = function (e) { var b = e.target.closest(".chp"); if (b) setMode(b.getAttribute("data-v")); };
  $("homeReset").onclick = function () { cfg.order[cfg.mode] = DEF[cfg.mode].slice(); save(); apply(false); LV.toast("Đã đặt lại thứ tự"); };
  var oldSetDark = window.setDark;
  window.setDark = function (d) { oldSetDark(d); syncBg(); };

  /* ---------- nội dung tờ lịch (kiểu B) ---------- */
  var THU_UP = ["CHỦ NHẬT", "THỨ HAI", "THỨ BA", "THỨ TƯ", "THỨ NĂM", "THỨ SÁU", "THỨ BẢY"];
  var lastDay = "";
  function quote() {
    try { var q = NB && NB.getQuote ? NB.getQuote() : ""; if (q) return q; } catch (e) {}
    var n = new Date(); return QUOTES[(n.getFullYear() * 400 + n.getMonth() * 31 + n.getDate()) % QUOTES.length];
  }
  function greet(h) { return h < 5 ? "Khuya rồi" : h < 11 ? "Chào buổi sáng" : h < 13 ? "Chào buổi trưa" : h < 18 ? "Chào buổi chiều" : "Chào buổi tối"; }
  var off = 0; // số ngày đang lật so với hôm nay (kiểu B)
  function viewDate() { var n = new Date(); n.setHours(12, 0, 0, 0); n.setDate(n.getDate() + off); return n; }
  function renderB() {
    var now = new Date(), n = viewDate(), d = n.getDate(), m = n.getMonth() + 1, y = n.getFullYear();
    $("tlClock").textContent = pad(now.getHours()) + ":" + pad(now.getMinutes());
    $("tlClock").hidden = off !== 0; $("tlToday").hidden = off === 0;
    $("hbSub").textContent = greet(now.getHours()) + " · " + LV.THU[now.getDay()];
    var key = d + "/" + m + "/" + y;
    if (key === lastDay) return;
    lastDay = key;
    var L = Lunar.solar2Lunar(d, m, y), sun = n.getDay() === 0, hol = LV.holidays ? LV.holidays(d, m, y, L) : [];
    $("tlMonth").textContent = "THÁNG " + m + " · " + y + " · TUẦN " + Lunar.isoWeek(d, m, y);
    // ô lớn phía trên: ngày ÂM lịch; ô nhỏ phía dưới: ngày DƯƠNG lịch
    $("tlDay").textContent = L.day; $("tlDay").classList.toggle("sun", sun || hol.length > 0);
    $("tlWd").textContent = (off === 0 ? "" : off === 1 ? "NGÀY MAI · " : off === -1 ? "HÔM QUA · " : "") + THU_UP[n.getDay()];
    $("tlWd").classList.toggle("sun", sun);
    $("tlTopSub").textContent = "Tháng " + LV.THANG_AM[L.month] + (L.leap ? " nhuận" : "") + " · Âm lịch";
    $("tlSMonth").textContent = "Tháng " + m;
    $("tlSDay").textContent = d;
    $("tlCanChi").innerHTML = "Năm <b>" + Lunar.canChiYear(L.year) + "</b><br>Tháng <b>" + Lunar.canChiMonth(L.month, L.year) + "</b><br>Ngày <b>" + Lunar.canChiDay(L.jd) + "</b>";
    var hd = Lunar.danhGia(d, m, y, null).hoangDao;
    $("tlTiet").innerHTML = "Tiết<br><b>" + Lunar.tietKhi(L.jd) + "</b><br>" + (hd ? '<span class="hd">Hoàng đạo</span>' : '<span class="hk">Hắc đạo</span>');
    var q = $("tlQuote");
    if (hol.length) { q.classList.add("hol"); q.textContent = hol.join(" · "); }
    else {
      q.classList.remove("hol");
      var raw = "";
      try { if (NB && NB.getQuoteFor) raw = NB.getQuoteFor(d, m, y); } catch (e) {}
      if (!raw) raw = off === 0 ? quote() : QUOTES[((y * 372 + m * 31 + d) % QUOTES.length + QUOTES.length) % QUOTES.length];
      var k = raw.lastIndexOf(" — "), text = k > 0 ? raw.slice(0, k) : raw, who = k > 0 ? raw.slice(k + 3) : "";
      q.innerHTML = "“" + esc(text.replace(/^["“]|["”]$/g, "")) + "”" + (who ? '<span class="tl-auth">— ' + esc(who) + "</span>" : "");
    }
  }
  /* lật tờ lịch: dir = +1 ngày sau (vuốt trái), -1 ngày trước (vuốt phải) */
  function flip(dir) {
    var sheet = $("tlSheet"), ghost = sheet.cloneNode(true);
    ghost.removeAttribute("id"); ghost.querySelectorAll("[id]").forEach(function (e) { e.removeAttribute("id"); });
    ghost.className = "tl-sheet tl-ghost " + (dir > 0 ? "tear-next" : "tear-prev");
    ghost.setAttribute("aria-hidden", "true");
    sheet.parentNode.insertBefore(ghost, sheet.nextSibling);
    off += dir; lastDay = ""; renderB(); syncDay();
    sheet.classList.remove("enter-next", "enter-prev"); void sheet.offsetWidth; sheet.classList.add(dir > 0 ? "enter-next" : "enter-prev");
    setTimeout(function () { ghost.remove(); }, 520);
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
    if (LV.fx && LV.fx.flip) LV.fx.flip(dir, $("tlDay"));
    if (!cfg.flipTip) { cfg.flipTip = true; save(); $("tlHint").hidden = true; }
  }
  function goToday() { if (off === 0) return; var dir = off > 0 ? -1 : 1; off = dir > 0 ? -1 : 1; flip(dir); }
  $("tlToday").onclick = function (e) { e.stopPropagation(); goToday(); };
  (function () { // nhận vuốt ngang trên tờ lịch (không đụng tới nhấn giữ để kéo)
    var card = document.querySelector(".tolich"), sx = null, sy = 0, st = 0;
    function s(x, y) { sx = x; sy = y; st = Date.now(); }
    function e(x, y) {
      if (sx === null) return; var dx = x - sx, dy = y - sy, dt = Date.now() - st; sx = null;
      if (document.body.classList.contains("dragging") || dt > 700) return;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) { lastSwipe = Date.now(); flip(dx < 0 ? 1 : -1); }
      else if (Math.abs(dx) > 10 || Math.abs(dy) > 10) lastSwipe = Date.now();
    }
    var lastSwipe = 0;
    card.addEventListener("click", function (ev) {
      if (Date.now() - lastSwipe < 450 || document.body.classList.contains("dragging")) return;   // vừa vuốt / vừa kéo
      if (ev.target.closest("#tlToday")) return;
      var v = viewDate();
      LV.gotoDate(v.getDate(), v.getMonth() + 1, v.getFullYear());
    });
    card.addEventListener("touchstart", function (ev) { if (ev.touches.length === 1) s(ev.touches[0].clientX, ev.touches[0].clientY); }, { passive: true });
    card.addEventListener("touchend", function (ev) { var t0 = ev.changedTouches[0]; if (t0) e(t0.clientX, t0.clientY); });
    card.addEventListener("mousedown", function (ev) { s(ev.clientX, ev.clientY); });
    document.addEventListener("mouseup", function (ev) { e(ev.clientX, ev.clientY); });
  })();
  LV.flipDay = flip; LV.dayOffset = function () { return off; };
  LV.homeDate = function () { return cfg.mode === "B" ? viewDate() : new Date(); };
  function syncDay() { if (LV.refreshDay) LV.refreshDay(); }
  setInterval(renderB, 1000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { off = 0; lastDay = ""; renderB(); syncDay(); } });

  /* ---------- nhấn giữ & kéo để sắp xếp ---------- */
  var HOLD = 420, drag = null, holdT = 0, startX = 0, startY = 0, cand = null, justDragged = 0, scrollRaf = 0, lastY = 0;
  function relY(clientY) { return clientY - list.getBoundingClientRect().top; }
  function begin(el, clientY) {
    drag = { el: el, grab: relY(clientY) - el.offsetTop };
    el.classList.remove("pressing", "settle"); el.classList.add("lifted");
    document.body.classList.add("dragging");
    try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}
    if (LV.fx) LV.fx.lift(el);
    lastY = clientY; autoScroll();
  }
  function move(clientY) {
    if (!drag) return;
    lastY = clientY;
    var el = drag.el, want = relY(clientY) - drag.grab, prev = el.previousElementSibling, next = el.nextElementSibling;
    while (prev && prev.offsetHeight === 0) prev = prev.previousElementSibling;   // bỏ qua mục đang ẩn
    while (next && next.offsetHeight === 0) next = next.nextElementSibling;
    if (prev && want < prev.offsetTop + prev.offsetHeight / 2 - el.offsetHeight / 4) list.insertBefore(el, prev);
    else if (next && want + el.offsetHeight > next.offsetTop + next.offsetHeight / 2 + el.offsetHeight / 4) list.insertBefore(next, el);
    el.style.transform = "translateY(" + (want - el.offsetTop) + "px)";
  }
  function end() {
    clearTimeout(holdT); holdT = 0;
    if (cand) { cand.classList.remove("pressing"); cand = null; }
    if (!drag) return;
    var el = drag.el; drag = null;
    cancelAnimationFrame(scrollRaf);
    el.classList.remove("lifted"); el.classList.add("settle"); el.style.transform = "";
    setTimeout(function () { el.classList.remove("settle"); }, 320);
    document.body.classList.remove("dragging");
    cfg.order[cfg.mode] = [].map.call(list.children, function (x) { return x.getAttribute("data-k"); });
    if (!cfg.tip) { cfg.tip = true; $("dragTip").hidden = true; }
    save(); justDragged = Date.now(); renderHomeOrder();
    setTimeout(function () { if (LV.fx) LV.fx.drop(el); }, 200);
  }
  function autoScroll() { // gần mép màn hình thì tự cuộn
    if (!drag) return;
    var h = window.innerHeight, v = lastY < 110 ? -9 : lastY > h - 150 ? 9 : 0;
    if (v) { window.scrollBy(0, v); move(lastY); }
    scrollRaf = requestAnimationFrame(autoScroll);
  }
  function down(target, x, y) {
    var el = target.closest && target.closest("#homeList > .hitem");
    if (!el || drag) return;
    cand = el; startX = x; startY = y;
    el.classList.add("pressing");
    holdT = setTimeout(function () { holdT = 0; if (cand === el) { cand = null; begin(el, startY); } }, HOLD);
  }
  function premove(x, y) { // nhích tay trước khi đủ thời gian giữ = đang cuộn, hủy
    if (holdT && (Math.abs(x - startX) > 8 || Math.abs(y - startY) > 8)) { clearTimeout(holdT); holdT = 0; if (cand) { cand.classList.remove("pressing"); cand = null; } }
  }
  // cảm ứng
  list.addEventListener("touchstart", function (e) { if (e.touches.length === 1) down(e.target, e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  document.addEventListener("touchmove", function (e) {
    var t = e.touches[0]; if (!t) return;
    if (drag) { e.preventDefault(); move(t.clientY); } else premove(t.clientX, t.clientY);
  }, { passive: false });
  document.addEventListener("touchend", end); document.addEventListener("touchcancel", end);
  // chuột (máy tính / kiểm thử)
  list.addEventListener("mousedown", function (e) { if (e.button === 0) down(e.target, e.clientX, e.clientY); });
  document.addEventListener("mousemove", function (e) { if (drag) { e.preventDefault(); move(e.clientY); } else premove(e.clientX, e.clientY); });
  document.addEventListener("mouseup", end);
  // vừa thả xong thì không tính là bấm (tránh mở chi tiết ngoài ý muốn)
  list.addEventListener("click", function (e) { if (Date.now() - justDragged < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
  list.addEventListener("contextmenu", function (e) { e.preventDefault(); });

  /* ---------- mẹo lần đầu ---------- */
  $("dragTip").hidden = cfg.tip;
  $("tlHint").hidden = !!cfg.flipTip;
  $("dragTipOk").onclick = function () { cfg.tip = true; save(); $("dragTip").hidden = true; };

  /* Sắp xếp bằng nút ↑↓ trong Cài đặt (thay cho nhấn giữ – dễ dùng hơn, hỗ trợ trình đọc màn hình) */
  var NAMES = { date: "Ngày giờ / Tờ lịch", tet: "Đếm ngược Tết", wx: "Thời tiết", hint: "Gợi ý mưa", hours: "Thời tiết 5 mốc giờ", age: "Tốt xấu theo tuổi", info: "Thông tin ngày" };
  function renderHomeOrder() {
    var o = cfg.order[cfg.mode], box = $("homeOrder");
    if (!box) return;
    box.innerHTML = o.map(function (k, i) {
      return '<div class="ord"><span>' + (i + 1) + ". " + NAMES[k] + '</span><button class="small" data-k="' + k + '" data-d="-1" aria-label="Đưa ' + NAMES[k] + ' lên"' + (i === 0 ? " disabled" : "") +
        '>↑</button><button class="small" data-k="' + k + '" data-d="1" aria-label="Đưa ' + NAMES[k] + ' xuống"' + (i === o.length - 1 ? " disabled" : "") + ">↓</button></div>";
    }).join("");
  }
  $("homeOrder").onclick = function (e) {
    var b = e.target.closest("button[data-k]"); if (!b) return;
    var o = cfg.order[cfg.mode], i = o.indexOf(b.getAttribute("data-k")), j = i + (+b.getAttribute("data-d"));
    if (i < 0 || j < 0 || j >= o.length) return;
    o.splice(j, 0, o.splice(i, 1)[0]); save(); applyOrder(); renderHomeOrder();
  };
  LV.renderHomeOrder = renderHomeOrder;
  LV.homeCfg = function () { return JSON.parse(JSON.stringify(cfg)); };
  apply(false);
})();
