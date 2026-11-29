/* Lịch Việt 3.7 — Gia đình (nhiều hồ sơ tuổi) + Xem ngày tốt theo việc */
(function () {
  var LV = window.LV, NB = LV.NB, $ = LV.$, esc = LV.esc, pad = LV.pad, toast = LV.toast;
  function call(fn, def) { try { return NB && NB[fn] ? NB[fn].apply(NB, [].slice.call(arguments, 2)) : def; } catch (e) { return def; } }

  /* ---------- lưu danh sách ---------- */
  function load() {
    var s = NB ? call("getPeople", "[]") : localStorage.getItem("people");
    try { var a = JSON.parse(s || "[]"); return Array.isArray(a) ? a.filter(function (p) { return p && p.name && /^\d{4}-\d{2}-\d{2}$/.test(p.birth); }) : []; } catch (e) { return []; }
  }
  var list = load();
  function save() {
    var s = JSON.stringify(list);
    if (NB) { if (!call("setPeople", false, s)) toast("Không lưu được danh sách"); } else localStorage.setItem("people", s);
    render(); if (LV.refreshDay) LV.refreshDay(); renderViec();
  }
  LV.extraPeople = function () { return list.slice(); };

  /* ---------- Cài đặt › Gia đình ---------- */
  function render() {
    $("pplList").innerHTML = list.length ? list.map(function (p, i) {
      var b = p.birth.split("-").map(Number), t = Lunar.tuoi(b[2], b[1], b[0]);
      return '<div class="ord"><span><b>' + esc(p.name) + "</b> · " + pad(b[2]) + "/" + pad(b[1]) + "/" + b[0] + " · tuổi " + t.canChi +
        '</span><button class="small danger" data-del="' + i + '" aria-label="Xóa ' + esc(p.name) + '">Xóa</button></div>';
    }).join("") : '<div class="muted">Thêm bố mẹ, vợ chồng, con… để xem ngày tốt xấu cho cả nhà.</div>';
  }
  $("pplList").onclick = function (e) {
    var b = e.target.closest("[data-del]"); if (!b) return;
    var i = +b.getAttribute("data-del"), name = list[i] && list[i].name;
    list.splice(i, 1); save(); toast("Đã xóa " + name);
  };
  $("pplAdd").onclick = function () { $("pplForm").hidden = false; $("pplName").value = ""; $("pplBirth").value = ""; $("pplName").focus(); };
  $("pplCancel").onclick = function () { $("pplForm").hidden = true; };
  $("pplSave").onclick = function () {
    var name = $("pplName").value.trim(), birth = $("pplBirth").value;
    if (!name) { toast("Nhập tên gọi"); return $("pplName").focus(); }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(birth)) { toast("Chọn ngày sinh"); return $("pplBirth").focus(); }
    if (list.length >= 12) return toast("Tối đa 12 người");
    list.push({ name: name.slice(0, 24), birth: birth }); $("pplForm").hidden = true; save(); toast("Đã thêm " + name);
  };

  /* ---------- Lịch › Xem ngày tốt theo việc ---------- */
  var viec = "cuoi", vm, vy, all = false, chon = null; // chon: tên những người được xét (null = tất cả)
  (function () { var n = new Date(); vm = n.getMonth() + 1; vy = n.getFullYear(); })();
  function nguoiXet() {
    var ps = LV.people ? LV.people() : [];
    return ps.filter(function (p) { return !chon || chon.indexOf(p.name) >= 0; });
  }
  function renderViec() {
    $("viecList").innerHTML = Viec.LIST.map(function (v) { return '<button class="chp' + (v.id === viec ? " on" : "") + '" data-v="' + v.id + '">' + v.ten + "</button>"; }).join("");
    $("viecMonth").textContent = "Tháng " + vm + ", " + vy;
    var ps = LV.people ? LV.people() : [];
    $("viecPeopleLab").hidden = !ps.length;
    $("viecPeople").innerHTML = ps.map(function (p) {
      var on = !chon || chon.indexOf(p.name) >= 0;
      return '<button class="chp' + (on ? " on" : "") + '" data-p="' + esc(p.name) + '">' + esc(p.name) + " · " + p.chiName + "</button>";
    }).join("");
    var xet = nguoiXet().map(function (p) { return { name: p.name, chi: p.chi }; });
    var days = Viec.thang(vm, vy, viec, xet), t0 = new Date(); t0.setHours(0, 0, 0, 0);
    var shown = all ? days : days.filter(function (r) { return r.diem >= 4; });
    $("viecAll").textContent = all ? "Chỉ xem ngày tốt" : "Xem cả tháng (" + days.length + " ngày)";
    $("viecRes").innerHTML = shown.length ? shown.map(function (r) {
      var dt = new Date(r.y, r.m - 1, r.d), past = dt < t0;
      return '<button class="vday' + (past ? " past" : "") + '" data-d="' + r.d + '"><span class="vd"><b>' + pad(r.d) + "/" + pad(r.m) + "</b><small>" + LV.THU_N[dt.getDay()] +
        " · ÂL " + r.L.day + "/" + r.L.month + (r.L.leap ? "N" : "") + '</small></span><span class="vw">' +
        r.ly.map(function (x) { return '<i class="' + (x.ok > 0 ? "p" : x.ok < 0 ? "n" : "z") + '">' + esc(x.t) + "</i>"; }).join("") +
        '</span><span class="chip c' + r.diem + '">' + r.muc + "</span></button>";
    }).join("") : '<div class="muted" style="padding:8px 0">Tháng này không có ngày thật đẹp cho việc này – bấm "Xem cả tháng" hoặc sang tháng khác.</div>';
  }
  $("viecList").onclick = function (e) { var b = e.target.closest("[data-v]"); if (b) { viec = b.getAttribute("data-v"); renderViec(); } };
  $("viecPeople").onclick = function (e) {
    var b = e.target.closest("[data-p]"); if (!b) return;
    var name = b.getAttribute("data-p"), names = (LV.people ? LV.people() : []).map(function (p) { return p.name; });
    if (!chon) chon = names.slice();
    var i = chon.indexOf(name); if (i >= 0) chon.splice(i, 1); else chon.push(name);
    renderViec();
  };
  $("viecPrev").onclick = function () { vm--; if (vm < 1) { vm = 12; vy--; } renderViec(); };
  $("viecNext").onclick = function () { vm++; if (vm > 12) { vm = 1; vy++; } renderViec(); };
  $("viecAll").onclick = function () { all = !all; renderViec(); };
  $("viecRes").onclick = function (e) { var b = e.target.closest("[data-d]"); if (b) LV.gotoDate(+b.getAttribute("data-d"), vm, vy); };
  LV.renderViec = renderViec;

  render(); renderViec();
  if (LV.refreshDay) LV.refreshDay();

  /* ---- Châm ngôn của tôi ---- */
  (function () {
    var NB = LV.NB, $ = LV.$, mode = "mix";
    function load() { try { return JSON.parse(NB ? NB.getMyQuotes() : (localStorage.getItem("myq") || "{}")); } catch (e) { return {}; } }
    function count(t) { return t.split("\n").filter(function (s) { s = s.trim(); return s && s[0] !== "#"; }).length; }
    function paint() { [].forEach.call($("myQMode").children, function (b) { b.classList.toggle("on", b.getAttribute("data-v") === mode); }); }
    var o = load(); $("myQ").value = o.text || ""; mode = o.mode === "mine" ? "mine" : "mix"; paint();
    $("myQInfo").textContent = count($("myQ").value) + " câu";
    $("myQ").addEventListener("input", function () { $("myQInfo").textContent = count($("myQ").value) + " câu (chưa lưu)"; });
    $("myQMode").onclick = function (e) { var b = e.target.closest("[data-v]"); if (b) { mode = b.getAttribute("data-v"); paint(); } };
    /* Lấy câu từ một danh sách dán vào: ưu tiên phần trong ngoặc kép; câu chữ Hán thì dùng bản dịch trong ngoặc đơn. */
    LV.parseQuotes = function (text, auth) {
      var out = [], seen = {}, au = (auth || "").trim();
      text.split(/\r?\n/).forEach(function (line) {
        if ((line.match(/[“”"]/g) || []).length > 2) return; // dòng liệt kê nhiều câu (đoạn trích kết quả tìm kiếm) – bỏ
        var m = /[“"]([^”"]{4,400})[”"]/.exec(line), q = m ? m[1].trim() : "";
        if (q && /[\u3400-\u9fff]/.test(q)) { var tr = /\(([^()]{4,400})\)\s*$/.exec(line); q = tr ? tr[1].trim() : ""; }
        if (!q) return;
        q = q.replace(/\s+/g, " ").replace(/\s—\s/g, " - ");
        var key = q.toLowerCase();
        if (seen[key]) return; seen[key] = 1;
        out.push(q);
      });
      // câu ngắn là phần đầu của câu dài hơn -> giữ câu dài
      var base = function (s) { return s.toLowerCase().replace(/[.…!?;,\s]+$/, ""); };
      out = out.filter(function (s, i) { var b = base(s); return !out.some(function (o, j) { return j !== i && o.length > s.length && base(o).indexOf(b) === 0; }); });
      return out.map(function (q) { return au ? q + " — " + au : q; });
    };
    $("myQAdd").onclick = function () {
      var have = $("myQ").value.split("\n").map(function (s) { return s.trim().toLowerCase(); });
      var add = LV.parseQuotes($("myQPaste").value, $("myQAuth").value).filter(function (s) { return have.indexOf(s.toLowerCase()) < 0; });
      if (!add.length) return LV.toast("Không tìm thấy câu nào trong ngoặc kép");
      $("myQ").value = ($("myQ").value.trim() ? $("myQ").value.trim() + "\n" : "") + add.join("\n");
      $("myQPaste").value = ""; $("myQInfo").textContent = count($("myQ").value) + " câu (chưa lưu)";
      LV.toast("Đã thêm " + add.length + " câu – bấm Lưu");
    };
    $("myQSave").onclick = function () {
      var t = $("myQ").value;
      if (NB) NB.setMyQuotes(t, mode); else localStorage.setItem("myq", JSON.stringify({ text: t, mode: mode }));
      $("myQInfo").textContent = count(t) + " câu"; LV.toast("Đã lưu châm ngôn của bạn");
      if (LV.refreshDay) LV.refreshDay();
    };
  })();
})();
