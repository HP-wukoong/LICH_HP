/* Lịch Việt 3.8 — Tab Gia lễ: sổ giỗ, tuổi làm nhà, hợp tuổi, tử vi năm, Bát trạch, la bàn, Lỗ Ban, xông đất,
 * nhịp sinh học, xưng hô, sắm lễ, sổ hiếu hỷ. Tính toán ở phongthuy.js. */
(function () {
  var LV = window.LV, NB = LV.NB, $ = LV.$, esc = LV.esc, pad = LV.pad, toast = LV.toast;
  function call(fn, def) { try { return NB && NB[fn] ? NB[fn].apply(NB, [].slice.call(arguments, 2)) : def; } catch (e) { return def; } }
  function kvGet(k, def) { try { var s = NB ? call("getKV", "", k) : localStorage.getItem("kv_" + k); return s ? JSON.parse(s) : def; } catch (e) { return def; } }
  function kvSet(k, v) { var s = JSON.stringify(v); if (NB) call("setKV", false, k, s); else localStorage.setItem("kv_" + k, s); }
  var NOW = new Date(), NAM = NOW.getFullYear(), LNOW = Lunar.solar2Lunar(NOW.getDate(), NOW.getMonth() + 1, NAM);
  var NAM_AM = LNOW.year;

  /* ---------- khung chung ---------- */
  var TOOLS = [
    { id: "sogio", ic: "🕯️", ten: "Sổ giỗ gia tộc", mo: "Nội · ngoại · nhắc cáo giỗ" },
    { id: "phahe", ic: "🌳", ten: "Phả hệ gia đình", mo: "Cây nhiều đời · nối sổ giỗ" },
    { id: "lamnha", ic: "🏠", ten: "Tuổi làm nhà", mo: "Kim Lâu · Hoang Ốc · Tam Tai" },
    { id: "hoptuoi", ic: "💞", ten: "Hợp tuổi vợ chồng", mo: "Điểm hợp · tháng cưới" },
    { id: "tuvi", ic: "⭐", ten: "Sao hạn năm", mo: "Sao chiếu mệnh · màu hợp" },
    { id: "battrach", ic: "🧭", ten: "Hướng hợp tuổi", mo: "Bát trạch · cửa, bếp, bàn thờ" },
    { id: "laban", ic: "🪬", ten: "La bàn 24 sơn", mo: "Đo hướng nhà bằng máy" },
    { id: "loban", ic: "📏", ten: "Thước Lỗ Ban", mo: "52,2 · 42,9 · 38,8 cm" },
    { id: "xongdat", ic: "🧧", ten: "Tuổi xông đất", mo: "Người hợp mở hàng đầu năm" },
    { id: "vankhan", ic: "🙏", ten: "Văn khấn", mo: "Tự điền ngày, tín chủ" },
    { id: "samle", ic: "🧺", ten: "Sắm lễ", mo: "Danh sách tích chọn" },
    { id: "hieuhy", ic: "🎁", ten: "Sổ hiếu hỷ", mo: "Ghi nhớ đi – nhận" },
    { id: "xungho", ic: "👪", ten: "Xưng hô họ hàng", mo: "Bắc · Trung · Nam" },
    { id: "datten", ic: "👶", ten: "Đặt tên con", mo: "Hợp mệnh con, bố mẹ" },
    { id: "nhip", ic: "📈", ten: "Nhịp sinh học", mo: "Sức khỏe · cảm xúc · trí tuệ" },
    { id: "ngaytot", ic: "📅", ten: "Ngày tốt theo việc", mo: "Cưới, động thổ, khai trương…" }
  ];
  $("glGrid").innerHTML = TOOLS.map(function (t) {
    return '<button class="gltile" data-t="' + t.id + '"><span class="ic">' + t.ic + "</span><b>" + t.ten + "</b><small>" + t.mo + "</small></button>";
  }).join("");
  $("glGrid").onclick = function (e) { var b = e.target.closest("[data-t]"); if (b) open(b.getAttribute("data-t")); };
  var cur = null, stopFns = [];
  function open(id, arg) {
    if (id === "vankhan") return LV.openVK && LV.openVK();
    var t = TOOLS.filter(function (x) { return x.id === id; })[0]; cur = id;
    if ($("viecCard").parentNode !== $("viecHolder")) $("viecHolder").appendChild($("viecCard"));
    $("toolTitle").textContent = t.ten; $("toolBody").innerHTML = ""; R[id]($("toolBody"), arg);
    $("scrTool").classList.add("show"); $("scrTool").scrollTop = 0;
    if (!(history.state && history.state.tool)) history.pushState({ tool: 1, tab: LV.curTab() }, "");
  }
  function closeTool() { $("scrTool").classList.remove("show"); if ($("viecCard").parentNode !== $("viecHolder")) $("viecHolder").appendChild($("viecCard")); stopFns.forEach(function (f) { try { f(); } catch (e) {} }); stopFns = []; cur = null; }
  LV.openTool = open; LV.closeTool = closeTool;
  var goto0 = LV.gotoDate; // mở ngày trên lịch từ trong công cụ: đóng công cụ trước
  LV.gotoDate = function (d, m, y) { if (cur) { if (history.state && history.state.tool) history.replaceState({ tab: "tab-cal" }, ""); closeTool(); } goto0(d, m, y); };
  $("toolBack").onclick = function () { if (history.state && history.state.tool) history.back(); else closeTool(); };
  window.addEventListener("popstate", function () { if (!(history.state && history.state.tool) && cur) closeTool(); });

  /* ---------- nhập liệu dùng chung ---------- */
  function yearOpts(from, to, val) { var s = ""; for (var y = to; y >= from; y--) s += '<option value="' + y + '"' + (y === val ? " selected" : "") + ">" + y + " · " + PT.canChi(y) + "</option>"; return s; }
  function people() { try { return LV.people ? LV.people() : []; } catch (e) { return []; } }
  /** Ô chọn người: chips người trong gia đình + ô chọn năm + giới tính. key: nơi nhớ lựa chọn. */
  function personBox(key, label, withGender, onChange) {
    var st = kvGet("p_" + key, null), ps = people();
    if (!st) st = { y: ps[0] ? ps[0].lunarYear : 1990, nam: true };
    var id = "pb_" + key, h = '<div class="pbox"><div class="lab2">' + label + "</div>";
    if (ps.length) h += '<div class="chips" id="' + id + 'P">' + ps.map(function (p, i) { return '<button class="chp' + (p.lunarYear === st.y ? " on" : "") + '" data-i="' + i + '">' + esc(p.name) + " · " + p.lunarYear + "</button>"; }).join("") + "</div>";
    h += '<div class="row2" style="margin-top:8px"><select id="' + id + 'Y" aria-label="' + label + '">' + yearOpts(1920, NAM, st.y) + "</select>";
    if (withGender) h += '<div class="chips" id="' + id + 'G"><button class="chp' + (st.nam ? " on" : "") + '" data-g="1">Nam</button><button class="chp' + (!st.nam ? " on" : "") + '" data-g="0">Nữ</button></div>';
    h += '</div><label class="field soldate">Hoặc nhập ngày sinh dương lịch (tự đổi năm âm)<input type="date" id="' + id + 'S"></label><div class="muted" id="' + id + 'H"></div>';
    h += "</div>";
    return { html: h, bind: function () {
      function fire() { kvSet("p_" + key, st); onChange(st); }
      if ($(id + "P")) $(id + "P").onclick = function (e) { var b = e.target.closest("[data-i]"); if (!b) return; st.y = ps[+b.getAttribute("data-i")].lunarYear; $(id + "Y").value = st.y; mark(); fire(); };
      $(id + "Y").onchange = function () { st.y = +this.value; mark(); fire(); };
      $(id + "S").onchange = function () {
        var v = this.value; if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return;
        var q = v.split("-").map(Number), L = Lunar.solar2Lunar(q[2], q[1], q[0]);
        if (L.year < 1920 || L.year > NAM) return;
        st.y = L.year; $(id + "Y").value = st.y; mark();
        $(id + "H").innerHTML = "→ Âm lịch: ngày " + L.day + " tháng " + LV.THANG_AM[L.month] + (L.leap ? " nhuận" : "") + " năm <b>" + PT.canChi(L.year) + " (" + L.year + ")</b>" +
          (L.year !== q[0] ? " – sinh trước Tết nên tính tuổi năm " + L.year : "");
        fire();
      };
      if (withGender) $(id + "G").onclick = function (e) { var b = e.target.closest("[data-g]"); if (!b) return; st.nam = b.getAttribute("data-g") === "1"; [].forEach.call(this.children, function (c) { c.classList.toggle("on", c === b); }); fire(); };
      function mark() { if ($(id + "P")) [].forEach.call($(id + "P").children, function (c, i) { c.classList.toggle("on", ps[i].lunarYear === st.y); }); }
      onChange(st);
    }, get: function () { return st; } };
  }
  function yearView(id, val, n) { return '<select id="' + id + '">' + (function () { var s = ""; for (var y = NAM - 1; y <= NAM + (n || 12); y++) s += '<option value="' + y + '"' + (y === val ? " selected" : "") + ">Năm " + y + " · " + PT.canChi(y) + "</option>"; return s; })() + "</select>"; }
  function row(k, v, cls) { return '<div class="glrow"><span>' + k + '</span><b class="' + (cls || "") + '">' + v + "</b></div>"; }
  function badge(ok, t) { return '<span class="chip ' + (ok ? "c5" : "c1") + '">' + t + "</span>"; }
  function note(t) { return '<div class="note" style="text-align:left;padding:8px 2px 0">' + t + "</div>"; }
  var CAN_CHU = "Thông tin mang tính tham khảo theo lịch pháp – phong tục dân gian.";

  var R = {};
  R.ngaytot = function (box) { box.appendChild($("viecCard")); if (LV.renderViec) LV.renderViec(); };

  /* =================== Sổ giỗ gia tộc =================== */
  var VAI = ["Cụ ông", "Cụ bà", "Ông nội", "Bà nội", "Ông ngoại", "Bà ngoại", "Bố", "Mẹ", "Bác", "Chú", "Thím", "Cô", "Dì", "Cậu", "Mợ", "Anh", "Chị", "Em", "Chồng", "Vợ", "Con", "Thủy tổ dòng họ", "Khác"];
  var HIEU = { "Cụ ông": "Hiển tằng tổ khảo", "Cụ bà": "Hiển tằng tổ tỷ", "Ông nội": "Hiển tổ khảo", "Bà nội": "Hiển tổ tỷ", "Ông ngoại": "Hiển ngoại tổ khảo", "Bà ngoại": "Hiển ngoại tổ tỷ", "Bố": "Hiển khảo", "Mẹ": "Hiển tỷ" };
  var BEN = [["noi", "Bên Nội"], ["ngoai", "Bên Ngoại"], ["rieng", "Gia đình / riêng"]];
  function gioList() { return LV.rems ? LV.rems.all() : []; }
  function hieu(g) { return (HIEU[g.vai] || g.vai || "") + " " + (g.ten || ""); }
  R.sogio = function (box, preset) {
    var all = gioList(), items = all.map(function (r, i) { return { r: r, i: i, n: LV.rems.next(r) }; }).filter(function (x) { return x.r.gio; });
    items.sort(function (a, b) { return (a.n ? a.n.k : 999) - (b.n ? b.n.k : 999); });
    var h = '<div class="card"><div class="secrow"><div class="sec">Ngày giỗ trong sổ (' + items.length + ')</div><button class="small primary" id="sgAdd">+ Ghi thêm</button></div>';
    var near = items[0] && items[0].n;
    if (near) h += '<div class="glhero">' + (near.k === 0 ? "🕯️ Hôm nay giỗ " : near.k === 1 ? "🔔 Ngày mai giỗ – hôm nay cáo giỗ: " : "Sắp tới: ") + "<b>" + esc(hieu(items[0].r.gio)) + "</b><small>" + LV.rems.when(near) + "</small></div>";
    BEN.forEach(function (b) {
      var g = items.filter(function (x) { return (x.r.gio.ben || "rieng") === b[0]; }); if (!g.length) return;
      h += '<div class="lab2">' + b[1] + "</div>" + g.map(function (x) {
        var G = x.r.gio;
        return '<div class="sgrow" data-i="' + x.i + '"><div class="dd"><b>' + x.r.d + "</b><small>th " + x.r.m + '</small></div><div class="tx"><b>' + esc((G.vai ? G.vai + " " : "") + (G.ten || x.r.title)) + "</b><small>" +
          LV.rems.when(x.n) + (G.nam ? " · mất năm " + esc(G.nam) : "") + (x.r.before ? " · nhắc trước " + x.r.before + " ngày" : "") + '</small><div class="row2 sgbtn"><button class="small" data-a="vk">Văn khấn giỗ</button><button class="small" data-a="cao">Cáo giỗ</button><button class="small" data-a="sua">Sửa</button></div></div></div>';
      }).join("");
    });
    if (!items.length) h += '<div class="muted">Chưa có ngày giỗ nào. Bấm “Ghi thêm” để thêm ông bà, cha mẹ, tổ tiên… App tự đổi sang ngày dương mỗi năm và nhắc trước (cáo giỗ).</div>';
    h += '<div class="row2" style="margin-top:10px"><button class="small" id="sgShare">Gửi cho người thân</button><button class="small" id="sgPrint">In / PDF (A4)</button></div>' +
      '<div class="row2" style="margin-top:8px"><button class="small" id="sgFile">Gửi file (người thân nhập vào app)</button><button class="small" id="sgImport">Nhập file từ người thân</button></div></div>';
    h += '<div class="card" id="sgForm" hidden></div>' + note("Ngày giỗ lưu chung với Nhắc việc âm lịch (có trong sao lưu và xuất ra Google Lịch). Tháng nhuận cúng theo tháng thường; tháng thiếu không có ngày 30 thì cúng ngày 29.");
    box.innerHTML = h;
    $("sgAdd").onclick = function () { form(-1); };
    if (preset && preset.add) setTimeout(function () { form(-1, preset); }, 50);
    box.querySelectorAll(".sgrow").forEach(function (el) {
      el.onclick = function (e) {
        var b = e.target.closest("[data-a]"); if (!b) return;
        var i = +el.getAttribute("data-i"), r = gioList()[i], n = LV.rems.next(r), a = b.getAttribute("data-a");
        if (a === "sua") return form(i);
        var dt = n ? new Date(n.y, n.m - 1, n.d) : new Date();
        if (a === "cao") dt.setDate(dt.getDate() - 1);
        LV.openVK(a === "cao" ? "caogio" : "gio", dt, hieu(r.gio));
      };
    });
    $("sgFile").onclick = function () { shareFamily(); };
    $("sgImport").onclick = function () { pickFamily(); };
    $("sgPrint").onclick = function () {
      if (!items.length) return toast("Sổ giỗ đang trống");
      var rows = BEN.map(function (b) {
        var g = items.filter(function (x) { return (x.r.gio.ben || "rieng") === b[0]; }); if (!g.length) return "";
        return '<tr><th colspan="4">' + b[1] + "</th></tr>" + g.map(function (x) {
          var G = x.r.gio; return "<tr><td>" + esc((G.vai ? G.vai + " " : "") + (G.ten || "")) + "</td><td>" + x.r.d + "/" + x.r.m + " âm lịch</td><td>" + (x.n ? pad(x.n.d) + "/" + pad(x.n.m) + "/" + x.n.y : "") + "</td><td>" + esc(G.nam || "") + "</td></tr>";
        }).join("");
      }).join("");
      LV.printA4("Sổ giỗ gia đình", '<h1>SỔ GIỖ GIA ĐÌNH</h1><div class="sub">Lập ngày ' + pad(NOW.getDate()) + "/" + pad(NOW.getMonth() + 1) + "/" + NAM + '</div><table><tr><th>Người</th><th>Ngày giỗ</th><th>Lần tới (dương lịch)</th><th>Năm mất</th></tr>' + rows + "</table>");
    };
    $("sgShare").onclick = function () {
      var t = "SỔ GIỖ GIA ĐÌNH\n" + items.map(function (x) {
        var G = x.r.gio; return "• " + (G.vai ? G.vai + " " : "") + (G.ten || "") + ": ngày " + x.r.d + "/" + x.r.m + " âm lịch" + (x.n ? " – năm nay " + pad(x.n.d) + "/" + pad(x.n.m) + "/" + x.n.y : "");
      }).join("\n") + "\n(Gửi từ app Lịch Việt)";
      if (!items.length) return toast("Sổ giỗ đang trống");
      if (NB) call("shareText", null, "Sổ giỗ gia đình", t); else { window.__sharedText = t; toast("Đã chuẩn bị nội dung"); }
    };
    function form(i, pre) {
      var all = gioList(), r = i >= 0 ? JSON.parse(JSON.stringify(all[i])) : { d: pre && pre.d || 1, m: pre && pre.m || 1, every: 0, before: 1, gio: { ben: "noi", vai: "Ông nội", nam: pre && pre.nam ? String(pre.nam) : "" } };
      var G = r.gio || {}, f = $("sgForm"), dOpt = "", mOpt = "";
      for (var d = 1; d <= 30; d++) dOpt += '<option value="' + d + '"' + (d === r.d ? " selected" : "") + ">Ngày " + d + "</option>";
      for (var m = 1; m <= 12; m++) mOpt += '<option value="' + m + '"' + (m === r.m ? " selected" : "") + ">Tháng " + LV.THANG_AM[m] + "</option>";
      f.innerHTML = '<div class="sec">' + (i >= 0 ? "Sửa ngày giỗ" : "Ghi ngày giỗ mới") + '</div>' +
        '<div class="chips" id="sgBen">' + BEN.map(function (b) { return '<button class="chp' + ((G.ben || "noi") === b[0] ? " on" : "") + '" data-b="' + b[0] + '">' + b[1] + "</button>"; }).join("") + "</div>" +
        '<div class="row2" style="margin-top:8px"><select id="sgVai" aria-label="Vai vế">' + VAI.map(function (v) { return "<option" + (v === G.vai ? " selected" : "") + ">" + v + "</option>"; }).join("") + "</select>" +
        '<label class="field"><input id="sgTen" maxlength="60" placeholder="Họ tên (VD: Nguyễn Văn An)" value="' + esc(G.ten || "") + '"></label></div>' +
        '<div class="lab2">Ngày mất (âm lịch)</div><div class="row2"><select id="sgD">' + dOpt + '</select><select id="sgM">' + mOpt + "</select></div>" +
        '<label class="field soldate">Chỉ nhớ ngày dương lịch? Chọn ở đây, app tự đổi sang âm<input type="date" id="sgSolar"></label><div class="muted" id="sgSolarH"></div>' +
        '<div class="row2" style="margin-top:8px"><label class="field">Năm mất (không bắt buộc)<input id="sgNam" maxlength="20" inputmode="numeric" value="' + esc(G.nam || "") + '"></label>' +
        '<label class="field">Nhắc trước<select id="sgBefore">' + [[0, "Đúng ngày"], [1, "1 ngày (cáo giỗ)"], [3, "3 ngày"], [7, "7 ngày"]].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === r.before ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select></label></div>" +
        '<div class="muted" id="sgNext" style="margin-top:6px"></div>' +
        '<div class="row2" style="margin-top:10px"><button class="small primary" id="sgSave">Lưu vào sổ</button>' + (i >= 0 ? '<button class="small" id="sgDel">Xóa</button>' : "") + '<button class="small" id="sgCancel">Hủy</button></div>';
      f.hidden = false; f.scrollIntoView({ block: "start", behavior: "smooth" });
      var ben = G.ben || "noi";
      $("sgBen").onclick = function (e) { var b = e.target.closest("[data-b]"); if (!b) return; ben = b.getAttribute("data-b"); [].forEach.call(this.children, function (c) { c.classList.toggle("on", c === b); }); };
      function nx() { var n = LV.rems.next({ d: +$("sgD").value, m: +$("sgM").value, every: 0 }); $("sgNext").textContent = n ? "Lần giỗ tới: " + LV.rems.when(n) : ""; }
      $("sgD").onchange = nx; $("sgM").onchange = nx; nx();
      $("sgSolar").onchange = function () {
        var v = this.value; if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return;
        var q = v.split("-").map(Number), L = Lunar.solar2Lunar(q[2], q[1], q[0]);
        $("sgD").value = L.day; $("sgM").value = L.month; if (!$("sgNam").value) $("sgNam").value = L.year;
        $("sgSolarH").innerHTML = "→ Ngày mất " + pad(q[2]) + "/" + pad(q[1]) + "/" + q[0] + " là <b>ngày " + L.day + " tháng " + LV.THANG_AM[L.month] + (L.leap ? " nhuận" : "") + " năm " + PT.canChi(L.year) + "</b> âm lịch" +
          (L.leap ? ". Tháng nhuận: giỗ cúng theo tháng " + LV.THANG_AM[L.month] + " thường." : "");
        nx();
      };
      $("sgCancel").onclick = function () { f.hidden = true; };
      $("sgSave").onclick = function () {
        var ten = $("sgTen").value.trim(), vai = $("sgVai").value;
        if (!ten && vai === "Khác") { toast("Nhập họ tên người được giỗ"); return; }
        r.d = +$("sgD").value; r.m = +$("sgM").value; r.every = 0; r.before = +$("sgBefore").value;
        r.gio = { ben: ben, vai: vai === "Khác" ? "" : vai, ten: ten, nam: $("sgNam").value.trim() };
        r.title = ("Giỗ " + (r.gio.vai ? r.gio.vai + " " : "") + ten).trim().slice(0, 80);
        if (!r.id) r.id = "g" + Date.now().toString(36);
        var list = gioList(); if (i >= 0) list[i] = r; else list.push(r);
        LV.rems.save(list); toast("Đã ghi vào sổ giỗ"); R.sogio(box);
      };
      if ($("sgDel")) $("sgDel").onclick = function () { var list = gioList(); list.splice(i, 1); LV.rems.save(list); toast("Đã xóa khỏi sổ"); R.sogio(box); };
    }
  };

  /* =================== Phả hệ =================== */
  function ph() { return kvGet("phahe", []); }
  function phSave(L) { kvSet("phahe", L); }
  function phYears(p) { return (p.sinh ? p.sinh : "?") + (p.mat || p.matAm ? " – " + (p.matNam || "†") : ""); }
  function phTree(L) {
    var byId = {}; L.forEach(function (p) { byId[p.id] = p; });
    var kids = {}; L.forEach(function (p) { [p.cha, p.me].forEach(function (pid) { if (pid && byId[pid]) { (kids[pid] = kids[pid] || []).push(p.id); } }); });
    var roots = L.filter(function (p) { return !(p.cha && byId[p.cha]) && !(p.me && byId[p.me]); });
    // vợ/chồng của người có cha mẹ trong cây không làm gốc riêng
    roots = roots.filter(function (p) { return !(p.vc && byId[p.vc] && ((byId[p.vc].cha && byId[byId[p.vc].cha]) || (byId[p.vc].me && byId[byId[p.vc].me]))); });
    var seen = {}, out = [];
    function walk(id, depth) {
      if (seen[id]) return; seen[id] = 1; var p = byId[id]; if (!p) return;
      var sp = p.vc && byId[p.vc] ? byId[p.vc] : null; if (sp) seen[sp.id] = 1;
      out.push({ p: p, sp: sp, depth: depth });
      var ch = (kids[id] || []).concat(sp ? (kids[sp.id] || []) : []);
      ch = ch.filter(function (x, i) { return ch.indexOf(x) === i; });
      ch.sort(function (a, b) { return (parseInt(byId[a].sinh) || 9999) - (parseInt(byId[b].sinh) || 9999); });
      ch.forEach(function (c) { walk(c, depth + 1); });
    }
    roots.sort(function (a, b) { return (parseInt(a.sinh) || 9999) - (parseInt(b.sinh) || 9999); });
    roots.forEach(function (r) { walk(r.id, 0); });
    L.forEach(function (p) { if (!seen[p.id]) walk(p.id, 0); });
    return out;
  }
  R.phahe = function (box) {
    var L = ph(), rows = phTree(L);
    var h = '<div class="card"><div class="secrow"><div class="sec">Cây gia đình (' + L.length + ' người)</div><button class="small primary" id="phAdd">+ Thêm người</button></div>';
    if (!L.length) h += '<div class="muted">Bắt đầu từ cụ / ông bà cao nhất bạn biết, rồi thêm con cháu (chọn cha, mẹ). Người đã mất có ngày mất sẽ được nối sang Sổ giỗ.</div>';
    h += rows.map(function (r) {
      var p = r.p, s = r.sp;
      return '<div class="phrow" style="margin-left:' + Math.min(r.depth, 6) * 16 + 'px"><span class="phdoi">Đời ' + (r.depth + 1) + '</span><button class="phn' + (p.gioi === "nu" ? " nu" : "") + (p.mat || p.matAm ? " mat" : "") + '" data-id="' + p.id + '">' + esc(p.ten) + "<small>" + phYears(p) + "</small></button>" +
        (s ? '<span class="phvc">⚭</span><button class="phn' + (s.gioi === "nu" ? " nu" : "") + (s.mat || s.matAm ? " mat" : "") + '" data-id="' + s.id + '">' + esc(s.ten) + "<small>" + phYears(s) + "</small></button>" : "") + "</div>";
    }).join("");
    h += '<div class="row2" style="margin-top:10px"><button class="small" id="phPrint">In / PDF (A4)</button><button class="small" id="phShare">Gửi file cho người thân</button><button class="small" id="phImport">Nhập file</button></div></div>';
    h += '<div class="card" id="phForm" hidden></div>' + note("Lưu trên máy bạn (có trong sao lưu). Gửi file để người thân nhập vào app Lịch Việt của họ – không qua máy chủ nào.");
    box.innerHTML = h;
    $("phAdd").onclick = function () { form(null); };
    box.querySelectorAll(".phn").forEach(function (b) { b.onclick = function () { form(b.getAttribute("data-id")); }; });
    $("phPrint").onclick = function () {
      if (!L.length) return toast("Phả hệ đang trống");
      var byId = {}; L.forEach(function (p) { byId[p.id] = p; });
      var tr = rows.map(function (r) {
        var p = r.p, s = r.sp;
        return "<tr><td>" + (r.depth + 1) + "</td><td style=\"padding-left:" + (8 + r.depth * 14) + "px\"><b>" + esc(p.ten) + "</b>" + (s ? " ⚭ " + esc(s.ten) : "") + "</td><td>" + esc(phYears(p)) + (s ? " / " + esc(phYears(s)) : "") +
          "</td><td>" + [p, s].filter(Boolean).map(function (x) { return x.matAm ? esc(x.ten.split(" ").pop()) + ": " + x.matAm.d + "/" + x.matAm.m + " ÂL" : ""; }).filter(Boolean).join("; ") + "</td></tr>";
      }).join("");
      LV.printA4("Phả hệ gia đình", '<h1>PHẢ HỆ GIA ĐÌNH</h1><div class="sub">Lập ngày ' + pad(NOW.getDate()) + "/" + pad(NOW.getMonth() + 1) + "/" + NAM + "</div><table><tr><th>Đời</th><th>Họ tên (⚭ vợ/chồng)</th><th>Năm sinh – mất</th><th>Ngày giỗ</th></tr>" + tr + "</table>");
    };
    $("phShare").onclick = function () { shareFamily(); };
    $("phImport").onclick = function () { pickFamily(); };
    function opts(sel, filter) {
      return '<option value="">— Không rõ —</option>' + L.filter(filter).map(function (p) { return '<option value="' + p.id + '"' + (p.id === sel ? " selected" : "") + ">" + esc(p.ten) + " (" + phYears(p) + ")</option>"; }).join("");
    }
    function form(id) {
      var p = id ? JSON.parse(JSON.stringify(L.filter(function (x) { return x.id === id; })[0])) : { id: "p" + Date.now().toString(36), gioi: "nam" };
      var f = $("phForm"), notSelf = function (x) { return x.id !== p.id; };
      f.innerHTML = '<div class="sec">' + (id ? "Sửa thông tin" : "Thêm người vào phả hệ") + "</div>" +
        '<label class="field">Họ tên<input id="phTen" maxlength="60" value="' + esc(p.ten || "") + '"></label>' +
        '<div class="chips" id="phG" style="margin-top:8px"><button class="chp' + (p.gioi !== "nu" ? " on" : "") + '" data-g="nam">Nam</button><button class="chp' + (p.gioi === "nu" ? " on" : "") + '" data-g="nu">Nữ</button></div>' +
        '<div class="row2" style="margin-top:8px"><label class="field">Năm sinh<input id="phSinh" inputmode="numeric" maxlength="10" value="' + esc(p.sinh || "") + '"></label>' +
        '<label class="field">Cha<select id="phCha">' + opts(p.cha, function (x) { return notSelf(x) && x.gioi !== "nu"; }) + "</select></label></div>" +
        '<div class="row2" style="margin-top:8px"><label class="field">Mẹ<select id="phMe">' + opts(p.me, function (x) { return notSelf(x) && x.gioi === "nu"; }) + "</select></label>" +
        '<label class="field">Vợ / chồng<select id="phVc">' + opts(p.vc, notSelf) + "</select></label></div>" +
        '<div class="tg" style="margin-top:8px">Đã mất <input type="checkbox" id="phDaMat"' + (p.mat || p.matAm ? " checked" : "") + "></div>" +
        '<div id="phMatBox"' + (p.mat || p.matAm ? "" : " hidden") + '><label class="field soldate">Ngày mất (dương lịch – app tự đổi âm)<input type="date" id="phMat" value="' + esc(p.mat || "") + '"></label><div class="muted" id="phMatH"></div>' +
        '<div class="tg">Ghi vào Sổ giỗ & nhắc hằng năm <input type="checkbox" id="phGio"' + (p.gioId || !id ? " checked" : "") + "></div></div>" +
        '<label class="field" style="margin-top:8px">Ghi chú (quê quán, chức vụ, nơi an táng…)<input id="phGhi" maxlength="160" value="' + esc(p.ghi || "") + '"></label>' +
        '<div class="row2" style="margin-top:10px"><button class="small primary" id="phSave">Lưu</button>' + (id ? '<button class="small" id="phDel">Xóa</button>' : "") + '<button class="small" id="phCancel">Hủy</button></div>';
      f.hidden = false; f.scrollIntoView({ block: "start", behavior: "smooth" });
      var g = p.gioi || "nam";
      $("phG").onclick = function (e) { var b = e.target.closest("[data-g]"); if (!b) return; g = b.getAttribute("data-g"); [].forEach.call(this.children, function (c) { c.classList.toggle("on", c === b); }); };
      $("phDaMat").onchange = function () { $("phMatBox").hidden = !this.checked; };
      function matH() { var v = $("phMat").value; if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) { $("phMatH").textContent = ""; return null; } var q = v.split("-").map(Number), A = Lunar.solar2Lunar(q[2], q[1], q[0]); $("phMatH").textContent = "→ Giỗ ngày " + A.day + " tháng " + LV.THANG_AM[A.month] + " âm lịch (năm " + PT.canChi(A.year) + ")"; return { d: A.day, m: A.month, y: A.year, nam: q[0] }; }
      $("phMat").onchange = matH; matH();
      $("phCancel").onclick = function () { f.hidden = true; };
      $("phSave").onclick = function () {
        var ten = $("phTen").value.trim(); if (!ten) { toast("Nhập họ tên"); return; }
        p.ten = ten; p.gioi = g; p.sinh = $("phSinh").value.trim(); p.cha = $("phCha").value; p.me = $("phMe").value; p.ghi = $("phGhi").value.trim();
        var oldVc = p.vc; p.vc = $("phVc").value;
        if ($("phDaMat").checked) { var A = matH(); p.mat = $("phMat").value || p.mat; if (A) { p.matAm = { d: A.d, m: A.m }; p.matNam = A.nam; } }
        else { delete p.mat; delete p.matAm; delete p.matNam; }
        var list = ph().filter(function (x) { return x.id !== p.id; });
        list.forEach(function (x) { if (x.id === oldVc && oldVc !== p.vc) delete x.vc; if (x.id === p.vc) x.vc = p.id; });
        // nối sổ giỗ
        var rems = LV.rems.all();
        if (p.matAm && $("phGio") && $("phGio").checked) {
          var r = { id: p.gioId || "g" + Date.now().toString(36), title: ("Giỗ " + ten).slice(0, 80), d: p.matAm.d, m: p.matAm.m, every: 0, before: 1, gio: { ben: "noi", vai: "", ten: ten, nam: String(p.matNam || "") } };
          var i = rems.findIndex(function (x) { return x.id === p.gioId; });
          if (i >= 0) { r.gio = rems[i].gio || r.gio; r.gio.ten = ten; r.gio.nam = String(p.matNam || ""); r.before = rems[i].before; r.title = rems[i].title; rems[i] = r; } else rems.push(r);
          p.gioId = r.id; LV.rems.save(rems);
        } else if (p.gioId && !p.matAm) { LV.rems.save(rems.filter(function (x) { return x.id !== p.gioId; })); delete p.gioId; }
        list.push(p); phSave(list); toast("Đã lưu"); R.phahe(box);
      };
      if ($("phDel")) $("phDel").onclick = function () {
        var list = ph().filter(function (x) { return x.id !== p.id; });
        list.forEach(function (x) { if (x.cha === p.id) x.cha = ""; if (x.me === p.id) x.me = ""; if (x.vc === p.id) delete x.vc; });
        phSave(list); toast("Đã xóa khỏi phả hệ (ngày giỗ trong Sổ giỗ vẫn giữ)"); R.phahe(box);
      };
    }
  };
  /* Gửi / nhập file gia đình (sổ giỗ + phả hệ) qua Zalo, Messenger… */
  function shareFamily() {
    var gio = LV.rems.all().filter(function (r) { return r.gio; });
    var data = JSON.stringify({ app: "LichViet", type: "giadinh", v: 1, at: Date.now(), sogio: gio, phahe: ph() });
    if (NB && NB.shareFile) call("shareFile", false, "LichViet-giadinh.json", "application/json", data, false, "Gửi sổ giỗ & phả hệ");
    else { window.__sharedFamily = data; toast("Đã tạo file"); }
  }
  function pickFamily() { LV._pickTarget = "giadinh"; if (NB) call("pickBackup", null); else toast("Chỉ dùng được trong app"); }
  LV.importFamily = function (s) {
    var o; try { o = JSON.parse(s); } catch (e) { return toast("File không hợp lệ"); }
    if (!o || o.app !== "LichViet" || o.type !== "giadinh") return toast("Không phải file gia đình của Lịch Việt");
    var rems = LV.rems.all(), add = 0;
    (o.sogio || []).forEach(function (r) {
      if (!r || !r.gio || !(r.d >= 1 && r.d <= 30 && r.m >= 1 && r.m <= 12)) return;
      if (rems.some(function (x) { return x.gio && x.d === r.d && x.m === r.m && (x.gio.ten || "") === (r.gio.ten || ""); })) return;
      rems.push({ id: "g" + Date.now().toString(36) + add, title: String(r.title || "Giỗ").slice(0, 80), d: r.d, m: r.m, every: 0, before: r.before || 1, gio: r.gio }); add++;
    });
    if (add) LV.rems.save(rems);
    var L = ph(), addP = 0;
    (o.phahe || []).forEach(function (p) { if (p && p.id && p.ten && !L.some(function (x) { return x.id === p.id || (x.ten === p.ten && x.sinh === p.sinh); })) { L.push(p); addP++; } });
    if (addP) phSave(L);
    toast("Đã nhập " + add + " ngày giỗ, " + addP + " người phả hệ");
    if (cur === "sogio") R.sogio($("toolBody")); if (cur === "phahe") R.phahe($("toolBody"));
  };
  LV.shareFamily = shareFamily; LV.pickFamily = pickFamily;

  /* =================== Tuổi làm nhà =================== */
  R.lamnha = function (box) {
    var st = kvGet("lamnha", { nam: NAM_AM >= NAM ? NAM : NAM });
    var pb = personBox("chu", "Năm sinh gia chủ (âm lịch)", false, draw);
    box.innerHTML = '<div class="card">' + pb.html + '<div class="lab2">Năm định làm nhà</div>' + yearView("lnNam", st.nam) + '</div><div id="lnRes"></div>' +
      '<div class="card"><div class="sec">Mượn tuổi làm nhà – 5 bước</div><ol class="glol">' +
      "<li>Chọn người được tuổi trong năm (danh sách bên trên), nên là người thân, khỏe mạnh, gia đình êm ấm.</li>" +
      "<li>Làm giấy “bán nhà” tượng trưng cho người được mượn tuổi.</li>" +
      "<li>Người mượn tuổi đứng ra làm lễ động thổ; gia chủ tạm tránh mặt lúc khấn.</li>" +
      "<li>Đến lễ đổ mái/cất nóc, người mượn tuổi tiếp tục đứng lễ.</li>" +
      "<li>Xây xong, gia chủ làm lễ “chuộc lại nhà” rồi mới làm lễ nhập trạch.</li></ol>" + note(CAN_CHU) + "</div>";
    $("lnNam").onchange = function () { st.nam = +this.value; kvSet("lamnha", st); draw(pb.get()); };
    pb.bind();
    function draw(p) {
      if (!$("lnNam")) return;
      var y = p.y, nx = +$("lnNam").value, r = PT.lamNha(y, nx);
      var h = '<div class="card"><div class="glhero ' + (r.duoc ? "ok" : "bad") + '">' + (r.duoc ? "ĐƯỢC TUỔI làm nhà năm " + nx : "CHƯA ĐƯỢC TUỔI năm " + nx + " – nên mượn tuổi hoặc chờ năm khác") +
        "<small>Tuổi " + PT.canChi(y) + " · tuổi mụ " + r.tuoiMu + " · mệnh " + PT.napAm(y).ten + "</small></div>" +
        row("Kim Lâu (tuổi mụ chia 9)", r.kimLau.ten, r.kimLau.pham ? "bad" : "ok") +
        row("Hoang Ốc (6 cung)", r.hoangOc.ten + (r.hoangOc.pham ? " – xấu" : " – tốt"), r.hoangOc.pham ? "bad" : "ok") +
        row("Tam Tai (năm " + r.tamTai.nam.join(", ") + ")", r.tamTai.pham ? "Phạm – năm thứ " + r.tamTai.lan : "Không phạm", r.tamTai.pham ? "bad" : "ok");
      var ns = PT.namDuocTuoi(y, nx + (r.duoc ? 1 : 0), 4);
      h += '<div class="lab2">Các năm gia chủ tự đủ tuổi gần nhất</div><div class="chips">' + ns.map(function (n) { return '<span class="chip c5">' + n + " · " + PT.canChi(n) + "</span>"; }).join("") + "</div></div>";
      if (!r.duoc) {
        var mt = PT.muonTuoi(y, nx, 8);
        h += '<div class="card"><div class="sec">Gợi ý người cho mượn tuổi năm ' + nx + "</div>" + mt.map(function (m) {
          return row(m.nam + " · " + m.canChi, "tuổi mụ " + m.tuoiMu + " · " + m.menh, m.diem >= 3 ? "ok" : "");
        }).join("") + '<div class="muted" style="margin-top:6px">Đều không phạm Kim Lâu, Hoang Ốc, Tam Tai; ưu tiên tuổi tam hợp, mệnh hợp với gia chủ.</div></div>';
      }
      $("lnRes").innerHTML = h;
    }
  };

  /* =================== Hợp tuổi vợ chồng =================== */
  R.hoptuoi = function (box) {
    var a = personBox("chong", "Năm sinh chồng (âm lịch)", false, draw), b = personBox("vo", "Năm sinh vợ / cô dâu (âm lịch)", false, draw);
    var nx = kvGet("htNam", NAM);
    box.innerHTML = '<div class="card">' + a.html + b.html + '<div class="lab2">Năm định cưới</div>' + yearView("htNam", nx) + '</div><div id="htRes"></div>';
    var ready = false; a.bind(); b.bind(); ready = true;
    $("htNam").onchange = function () { kvSet("htNam", +this.value); draw(); };
    draw();
    function draw() {
      if (!ready || !$("htNam")) return;
      var yc = a.get().y, yv = b.get().y, r = PT.hopTuoi(yc, yv), tc = PT.thangCuoi(yv, +$("htNam").value);
      var cls = r.diem >= 7.5 ? "c5" : r.diem >= 5 ? "c3" : r.diem >= 3.5 ? "c2" : "c1";
      var h = '<div class="card"><div class="glscore"><b>' + r.diem + '</b><small>/10</small><span class="chip ' + cls + '">' + r.ket + '</span></div><div class="glbar"><i style="width:' + r.diem * 10 + '%"></i></div>' +
        r.parts.map(function (p) { return row(p.muc, esc(p.kq), p.diem >= 2 ? "ok" : p.diem === 0 ? "bad" : ""); }).join("") + "</div>";
      h += '<div class="card"><div class="sec">Tháng cưới theo tuổi cô dâu (' + PT.canChi(yv) + ")</div>" +
        row("Tháng Đại lợi (tốt nhất)", "tháng " + tc.daiLoi.join(" và ") + " âm lịch", "ok") + row("Tháng Tiểu lợi (khá)", "tháng " + tc.tieuLoi.join(" và ") + " âm lịch") +
        row("Kim Lâu cô dâu năm " + $("htNam").value + " (tuổi mụ " + tc.tuoiMu + ")", tc.kimLau.pham ? "Phạm – " + tc.kimLau.ten : "Không phạm", tc.kimLau.pham ? "bad" : "ok") +
        note("Theo Thọ Mai Gia Lễ. Chọn ngày cụ thể: dùng “Ngày tốt theo việc” → Cưới hỏi. " + CAN_CHU) + "</div>";
      $("htRes").innerHTML = h;
    }
  };

  /* =================== Sao hạn năm =================== */
  R.tuvi = function (box) {
    var nx = kvGet("tvNam", NAM_AM);
    var pb = personBox("tv", "Năm sinh (âm lịch)", true, draw);
    box.innerHTML = '<div class="card">' + pb.html + '<div class="lab2">Xem cho năm</div>' + yearView("tvNam", nx, 5) + '</div><div id="tvRes"></div>';
    $("tvNam").onchange = function () { kvSet("tvNam", +this.value); draw(pb.get()); };
    pb.bind();
    function draw(p) {
      if (!$("tvNam")) return;
      var x = PT.tuViNam(p.y, p.nam, +$("tvNam").value), s = x.sao;
      $("tvRes").innerHTML = '<div class="card"><div class="glhero"><b>' + x.canChi + " · tuổi " + x.con + "</b><small>Mệnh " + x.napAm.ten + " · tuổi mụ " + x.tuoiMu + " năm " + x.namXem.canChi + "</small></div>" +
        row("Màu hợp", x.mau.hop, "ok") + row("Màu nên tránh", x.mau.ky, "bad") +
        row("Mệnh năm " + x.namXem.canChi + " (" + x.namXem.napAm.ten + ")", x.namXem.quanHe) + row("Tuổi với năm", x.chiNam.ten, x.chiNam.diem >= 2 ? "ok" : x.chiNam.diem === 0 ? "bad" : "") + "</div>" +
        '<div class="card"><div class="sec">Sao chiếu mệnh</div><div class="glhero ' + (s.loai === "tốt" ? "ok" : s.loai === "xấu" ? "bad" : "") + '"><b>' + s.ten + "</b><small>Sao " + s.loai + "</small></div><div class=\"muted\">" + s.y + "</div>" +
        (s.loai === "xấu" ? '<div class="muted" style="margin-top:6px">Dân gian thường làm lễ dâng sao giải hạn đầu năm (rằm tháng Giêng) và sống điềm đạm, làm việc thiện.</div>' : "") + "</div>" +
        '<div class="card"><div class="sec">Hạn năm</div>' + (x.han ? row("Hạn niên (bát hạn)", x.han.ten + " – " + x.han.y, /Huỳnh Tuyền|Toán Tận|Diêm Vương|Thiên La|Địa Võng/.test(x.han.ten) ? "bad" : "") : "") + row("Tam Tai", x.tamTai.pham ? "Phạm – năm thứ " + x.tamTai.lan + " (" + x.tamTai.nam.join(", ") + ")" : "Không phạm", x.tamTai.pham ? "bad" : "ok") +
        row("Kim Lâu", x.kimLau.pham ? x.kimLau.ten : "Không phạm", x.kimLau.pham ? "bad" : "ok") + (x.thaiTue ? row("Thái tuế", x.thaiTue, "bad") : row("Thái tuế", "Không phạm", "ok")) + note(CAN_CHU) + "</div>";
    }
  };

  /* =================== Bát trạch =================== */
  R.battrach = function (box) {
    var pb = personBox("bt", "Năm sinh gia chủ (âm lịch)", true, draw);
    box.innerHTML = '<div class="card">' + pb.html + '</div><div id="btRes"></div>';
    pb.bind();
    function draw(p) {
      var c = PT.cungPhi(p.y, p.nam), pos = { B: [50, 8], ĐB: [80, 20], Đ: [92, 50], ĐN: [80, 80], N: [50, 92], TN: [20, 80], T: [8, 50], TB: [20, 20] };
      var svg = '<svg viewBox="0 0 100 100" class="btsvg"><circle cx="50" cy="50" r="46" class="ring"/><circle cx="50" cy="50" r="15" class="core"/><text x="50" y="49" class="ct">' + c.cung + '</text><text x="50" y="57" class="cs">' + c.hanh + "</text>" +
        c.huong.map(function (h) { var q = pos[h.huong]; return '<g class="' + (h.tot ? "ok" : "bad") + '"><circle cx="' + q[0] + '" cy="' + q[1] + '" r="9"/><text x="' + q[0] + '" y="' + (q[1] - 0.5) + '" class="hd">' + h.huong + '</text><text x="' + q[0] + '" y="' + (q[1] + 4.5) + '" class="hs">' + h.sao.split(" ")[0] + "</text></g>"; }).join("") + "</svg>";
      var tot = c.huong.filter(function (h) { return h.tot; }), xau = c.huong.filter(function (h) { return !h.tot; });
      $("btRes").innerHTML = '<div class="card"><div class="glhero"><b>Cung ' + c.cung + " (" + c.hanh + ")</b><small>" + c.nhom + " · " + PT.canChi(p.y) + " · " + (p.nam ? "nam" : "nữ") + "</small></div>" + svg + "</div>" +
        '<div class="card"><div class="sec">4 hướng tốt</div>' + tot.map(function (h) { return row(h.ten + " – " + h.sao, h.y, "ok"); }).join("") + "</div>" +
        '<div class="card"><div class="sec">4 hướng xấu</div>' + xau.map(function (h) { return row(h.ten + " – " + h.sao, h.y, "bad"); }).join("") + "</div>" +
        '<div class="card"><div class="sec">Cách dùng</div><ul class="glol">' +
        "<li><b>Cửa chính / hướng nhà:</b> ưu tiên " + tot[0].ten + " (Sinh Khí) hoặc " + tot[1].ten + " (Thiên Y).</li>" +
        "<li><b>Bếp:</b> “tọa hung hướng cát” – đặt bếp ở phía xấu (" + xau.map(function (h) { return h.ten; }).join(", ") + "), lưng người nấu/miệng bếp nhìn về hướng tốt.</li>" +
        "<li><b>Bàn thờ:</b> nhìn về hướng tốt, hay chọn Phục Vị (" + tot[3].ten + ") hoặc Sinh Khí.</li>" +
        "<li><b>Giường, bàn làm việc:</b> đầu giường / mặt ngồi quay về " + tot[1].ten + " hoặc " + tot[2].ten + ".</li></ul>" +
        note("Đo hướng nhà: đứng trong nhà nhìn thẳng ra cửa chính, dùng công cụ La bàn 24 sơn. " + CAN_CHU) + "</div>";
    }
  };

  /* =================== La bàn =================== */
  R.laban = function (box) {
    var deg = null, manual = false, pb = personBox("bt", "Xét theo tuổi gia chủ (Bát trạch)", true, function () { show(); });
    var ticks = "";
    for (var i = 0; i < 24; i++) { var a = i * 15, rad = (a - 90) * Math.PI / 180, x = 50 + 40 * Math.cos(rad), y = 50 + 40 * Math.sin(rad); ticks += '<text x="' + x.toFixed(1) + '" y="' + (y + 1.3).toFixed(1) + '" transform="rotate(' + a + " " + x.toFixed(1) + " " + y.toFixed(1) + ')" class="' + (i % 2 ? "s2" : "s1") + '">' + ["Tý", "Quý", "Sửu", "Cấn", "Dần", "Giáp", "Mão", "Ất", "Thìn", "Tốn", "Tỵ", "Bính", "Ngọ", "Đinh", "Mùi", "Khôn", "Thân", "Canh", "Dậu", "Tân", "Tuất", "Càn", "Hợi", "Nhâm"][i] + "</text>"; }
    for (var j = 0; j < 72; j++) { var b = j * 5, r1 = (b - 90) * Math.PI / 180, L = j % 3 ? 2 : 4; ticks += '<line x1="' + (50 + 47 * Math.cos(r1)).toFixed(2) + '" y1="' + (50 + 47 * Math.sin(r1)).toFixed(2) + '" x2="' + (50 + (47 - L) * Math.cos(r1)).toFixed(2) + '" y2="' + (50 + (47 - L) * Math.sin(r1)).toFixed(2) + '"/>'; }
    ["B", "Đ", "N", "T"].forEach(function (h, k) { var r2 = (k * 90 - 90) * Math.PI / 180; ticks += '<text x="' + (50 + 29 * Math.cos(r2)).toFixed(1) + '" y="' + (51.5 + 29 * Math.sin(r2)).toFixed(1) + '" class="' + (k === 0 ? "nb" : "nh") + '">' + h + "</text>"; });
    box.innerHTML = '<div class="card lbcard"><div class="lbwrap"><div class="lbneedle"></div><svg viewBox="0 0 100 100" id="lbDial" class="lbdial"><circle cx="50" cy="50" r="48" class="o"/><circle cx="50" cy="50" r="34" class="i"/>' + ticks + '</svg></div>' +
      '<div class="lbread" id="lbRead">Đang chờ cảm biến hướng…</div><div class="muted" id="lbHint">Đặt máy nằm ngang, đầu máy chĩa ra hướng cần đo. Xa vật kim loại, nam châm; lắc hình số 8 vài lần để hiệu chỉnh.</div>' +
      '<div class="lab2">Hoặc nhập độ (đọc từ la bàn khác)</div><input type="range" id="lbMan" min="0" max="359" value="0" aria-label="Độ hướng" style="width:100%"></div>' +
      '<div class="card">' + pb.html + '<div id="lbSao" style="margin-top:8px"></div></div>';
    pb.bind();
    function show() {
      if (deg === null || !$("lbDial")) return;
      $("lbDial").style.transform = "rotate(" + (-deg) + "deg)";
      var s = PT.son24(deg), p = pb.get(), c = PT.cungPhi(p.y, p.nam), sao = PT.saoCuaHuong(c.so, s.huong);
      $("lbRead").innerHTML = "<b>" + Math.round(deg) + "°</b> · hướng <b>" + s.huongTen + "</b> · sơn <b>" + s.son + "</b><small>Nhà hướng " + s.son + " thì tọa " + s.toa + " (" + s.son + " " + Math.round(s.tu) + "°–" + Math.round(s.den) + "°)</small>";
      $("lbSao").innerHTML = row("Hướng " + s.huongTen + " với cung " + c.cung, sao.ten + " – " + (sao.tot ? "hợp" : "không hợp"), sao.tot ? "ok" : "bad") + '<div class="muted">' + sao.y + "</div>";
    }
    var sm = null;
    function onOri(e) {
      if (manual) return;
      var h = null;
      if (typeof e.webkitCompassHeading === "number") h = e.webkitCompassHeading;
      else if (e.absolute && e.alpha !== null) h = 360 - e.alpha;
      if (h === null) return;
      var scr = (screen.orientation && screen.orientation.angle) || 0; h = (h + scr + 360) % 360;
      if (sm === null) sm = h; else { var d = ((h - sm + 540) % 360) - 180; sm = (sm + d * 0.25 + 360) % 360; }
      deg = sm; $("lbMan").value = Math.round(deg); show();
    }
    var ev = "ondeviceorientationabsolute" in window ? "deviceorientationabsolute" : "deviceorientation";
    window.addEventListener(ev, onOri, true);
    stopFns.push(function () { window.removeEventListener(ev, onOri, true); });
    setTimeout(function () { if (deg === null && $("lbRead")) { $("lbRead").textContent = "Không đọc được cảm biến hướng – kéo thanh bên dưới để nhập độ."; deg = 0; show(); } }, 2500);
    $("lbMan").oninput = function () { manual = true; deg = +this.value; show(); $("lbHint").textContent = "Đang dùng độ nhập tay. Thoát ra vào lại để dùng cảm biến."; };
  };

  /* =================== Thước Lỗ Ban =================== */
  R.loban = function (box) {
    var v = kvGet("lbCm", 81);
    box.innerHTML = '<div class="card"><label class="field">Kích thước cần xem (cm)<input type="number" id="lbCm" inputmode="decimal" min="1" max="2000" step="0.1" value="' + v + '"></label>' +
      '<div class="chips" style="margin-top:8px" id="lbQuick">' + [[81, "Cửa sổ 81"], [107, "Cửa đơn 107"], [126, "Cửa sổ lớn 126"], [178, "Cửa 2 cánh 178"], [217, "Cao cửa 217"], [127, "Bàn thờ 127"], [61, "Sâu bàn thờ 61"], [88, "Bếp cao 88"]].map(function (q) { return '<button class="chp" data-v="' + q[0] + '">' + q[1] + "</button>"; }).join("") + "</div></div>" +
      '<div id="lbRes"></div><div class="card"><div class="sec">Dùng thước nào?</div><ul class="glol"><li><b>52,2 cm</b>: khoảng thông thủy – lọt lòng cửa, cửa sổ, ô thoáng.</li><li><b>42,9 cm</b>: khối đặc – bếp, bệ, móng, tủ, giường, nội thất.</li><li><b>38,8 cm</b>: âm phần – bàn thờ, khám thờ, bát hương, mộ.</li></ul>' + note(CAN_CHU) + "</div>";
    function draw() {
      var cm = parseFloat($("lbCm").value); if (!(cm > 0)) { $("lbRes").innerHTML = ""; return; }
      kvSet("lbCm", cm);
      $("lbRes").innerHTML = ["52.2", "42.9", "38.8"].map(function (k) {
        var r = PT.loBan(k, cm), g = r.tot ? null : PT.loBanGan(k, cm), t = PT.LOBAN[k];
        var bar = '<div class="lbbar">' + t.cung.map(function (c, i) { return '<span class="' + (c[1] ? "ok" : "bad") + (i === r.i ? " cur" : "") + '">' + c[0] + "</span>"; }).join("") + '<i style="left:' + ((r.i + r.viTri / 100) / r.n * 100).toFixed(1) + '%"></i></div>';
        return '<div class="card"><div class="secrow"><div class="sec">' + t.ten + "</div>" + badge(r.tot, r.cung) + "</div>" + bar +
          (g ? '<div class="muted" style="margin-top:6px">Gần nhất rơi cung tốt: ' + [g.duoi, g.tren].filter(Boolean).map(function (x) { return "<b>" + String(x).replace(".", ",") + " cm</b>"; }).join(" hoặc ") + "</div>" : "") + "</div>";
      }).join("");
    }
    $("lbCm").addEventListener("input", draw);
    $("lbQuick").onclick = function (e) { var b = e.target.closest("[data-v]"); if (b) { $("lbCm").value = b.getAttribute("data-v"); draw(); } };
    draw();
  };

  /* =================== Xông đất =================== */
  R.xongdat = function (box) {
    var nx = NAM_AM < NAM || LNOW.month >= 10 ? NAM_AM + 1 : NAM_AM;
    var pb = personBox("chu", "Năm sinh gia chủ (âm lịch)", false, draw);
    box.innerHTML = '<div class="card">' + pb.html + '<div class="lab2">Tết năm</div>' + yearView("xdNam", nx, 3) + '</div><div id="xdRes"></div>';
    $("xdNam").onchange = function () { draw(pb.get()); };
    pb.bind();
    function draw(p) {
      if (!$("xdNam")) return;
      var n = +$("xdNam").value, list = PT.xongDat(p.y, n, n - 65, n - 18).slice(0, 12);
      $("xdRes").innerHTML = '<div class="card"><div class="sec">Tuổi hợp xông đất Tết ' + PT.canChi(n) + "</div>" + (list.length ? list.map(function (x) {
        return '<div class="glrow col"><span><b>' + x.nam + " · " + x.canChi + "</b> – " + x.menh + "</span><small>" + esc(x.why) + "</small></div>";
      }).join("") : '<div class="muted">Không tìm thấy tuổi đạt điểm cao – chọn người vui vẻ, đức độ, gia đình êm ấm cũng tốt.</div>') +
        note("Loại trừ tuổi xung với gia chủ và với năm mới. Người xông đất nên khỏe mạnh, vui vẻ, không có tang. " + CAN_CHU) + "</div>";
    }
  };

  /* =================== Đặt tên con =================== */
  function hanhDiem(e, c) { return PT.quanHe(e, c) === "binh" && e === c ? 2 : sinhH(e, c) ? 3 : sinhH(c, e) ? 0 : khacH(e, c) ? -3 : khacH(c, e) ? -1 : 0; }
  var HV = ["Kim", "Thủy", "Mộc", "Hỏa", "Thổ"];
  function sinhH(a, b) { return (HV.indexOf(a) + 1) % 5 === HV.indexOf(b); }
  function khacH(a, b) { return (HV.indexOf(a) + 2) % 5 === HV.indexOf(b); }
  /** Gợi ý tên: trả danh sách {ten, dem, hanh, nghia, diem} đã xếp hạng. */
  LV.goiYTen = function (o) {
    var C = PT.napAm(o.namCon).hanh, B = o.namBo ? PT.napAm(o.namBo).hanh : null, M = o.namMe ? PT.napAm(o.namMe).hanh : null, g = o.nam ? "m" : "f";
    var tens = TEN_HAY.filter(function (x) { return x[2] === "a" || x[2] === g; }), dems = DEM_HAY.filter(function (x) { return x[2] === "a" || x[2] === g; });
    var out = [];
    tens.forEach(function (x) {
      var s = hanhDiem(x[1], C) * 2;
      [B, M].forEach(function (p) { if (p) { if (khacH(x[1], p)) s -= 1; else if (sinhH(x[1], p) || x[1] === p) s += 0.5; } });
      if (s < 3) return;
      var best = dems.filter(function (d) { return d[0] !== x[0]; }).map(function (d) {
        var ds = hanhDiem(d[1], C) + (sinhH(d[1], x[1]) ? 1.5 : khacH(d[1], x[1]) || khacH(x[1], d[1]) ? -2 : 0) + (TEN_THANH(d[0]) !== TEN_THANH(x[0]) ? 1 : 0);
        return { d: d[0], s: ds };
      }).sort(function (a, b) { return b.s - a.s; }).slice(0, 3).map(function (d) { return d.d; });
      out.push({ ten: x[0], hanh: x[1], nghia: x[3], dem: best, diem: s });
    });
    out.sort(function (a, b) { return b.diem - a.diem || a.ten.localeCompare(b.ten, "vi"); });
    return { menhCon: PT.napAm(o.namCon), tot: HV.filter(function (e) { return sinhH(e, C); })[0], cung: C, tranh: HV.filter(function (e) { return khacH(e, C); })[0], list: out };
  };
  R.datten = function (box) {
    var st = kvGet("datten", { ho: "", nam: true, con: NAM_AM, bo: 0, me: 0, fav: [] });
    function yopt(id, v, opt) { var s = opt ? '<option value="0">— Không xét —</option>' : ""; for (var y = (opt ? NAM - 15 : NAM + 4); y >= (opt ? 1950 : NAM - 2); y--) s += '<option value="' + y + '"' + (y === v ? " selected" : "") + ">" + y + " · " + PT.canChi(y) + "</option>"; return '<select id="' + id + '">' + s + "</select>"; }
    box.innerHTML = '<div class="card"><div class="row2"><label class="field">Họ (có thể ghép họ bố – mẹ)<input id="dtHo" maxlength="30" placeholder="VD: Nguyễn" value="' + esc(st.ho) + '"></label></div>' +
      '<div class="row2" style="margin-top:8px;align-items:end"><label class="field">Năm sinh của bé (âm lịch)' + yopt("dtCon", st.con) + '</label><div class="chips" id="dtG"><button class="chp' + (st.nam ? " on" : "") + '" data-g="1">Bé trai</button><button class="chp' + (!st.nam ? " on" : "") + '" data-g="0">Bé gái</button></div></div>' +
      '<label class="field soldate">Hoặc ngày sinh / dự sinh (dương lịch)<input type="date" id="dtSolar"></label><div class="muted" id="dtSolarH"></div>' +
      '<div class="row2" style="margin-top:8px"><label class="field">Năm sinh bố' + yopt("dtBo", st.bo, 1) + '</label><label class="field">Năm sinh mẹ' + yopt("dtMe", st.me, 1) + "</label></div>" +
      '<input id="dtQ" class="xhq" placeholder="Lọc tên: chữ cái đầu hoặc nghĩa (VD: m, sông, sáng)…" aria-label="Lọc tên"></div><div id="dtRes"></div>';
    function save() { kvSet("datten", st); }
    function draw() {
      var r = LV.goiYTen({ namCon: st.con, nam: st.nam, namBo: st.bo, namMe: st.me }), ho = st.ho.trim(), q = $("dtQ").value.trim().toLowerCase();
      var list = r.list.filter(function (x) { return !q || (q.length === 1 ? x.ten.toLowerCase()[0] === q : (x.ten + " " + x.nghia).toLowerCase().indexOf(q) >= 0); });
      var fav = st.fav.filter(function (f) { return f.nam === st.nam; });
      var h = '<div class="card"><div class="glhero"><b>Bé ' + PT.canChi(st.con) + " – mệnh " + r.menhCon.ten + "</b><small>Nên chọn tên hành <b>" + r.tot + "</b> (sinh " + r.cung + ") hoặc <b>" + r.cung + "</b>; tránh hành <b>" + r.tranh + "</b> (khắc " + r.cung + ")</small></div>";
      if (fav.length) h += '<div class="lab2">Tên đã lưu</div><div class="chips">' + fav.map(function (f, i) { return '<span class="chip c5">' + esc(f.full) + ' <button class="link dtun" data-f="' + esc(f.full) + '">✕</button></span>'; }).join("") + "</div>";
      h += '<div class="lab2">' + list.length + " tên hợp (xếp từ hợp nhất)</div>" + list.slice(0, 40).map(function (x) {
        return '<div class="glrow col dtrow"><span><b>' + esc(ho ? ho + " " : "") + x.dem[0] + " " + x.ten + '</b> <span class="chip ' + (x.hanh === r.tot ? "c5" : "c3") + '">' + x.hanh + "</span></span><small>" + esc(x.ten) + ": " + esc(x.nghia) + "</small>" +
          '<div class="chips dtdem">' + x.dem.map(function (d) { var full = (ho ? ho + " " : "") + d + " " + x.ten; var on = st.fav.some(function (f) { return f.full === full; }); return '<button class="chp' + (on ? " on" : "") + '" data-full="' + esc(full) + '">' + (on ? "★ " : "☆ ") + d + " " + x.ten + "</button>"; }).join("") + "</div></div>";
      }).join("") + note("Xếp theo ngũ hành nạp âm năm sinh của bé (ưu tiên hành sinh mệnh bé), không khắc mệnh bố mẹ, tên đệm hợp hành và hài hòa thanh bằng – trắc. Bấm ☆ để lưu tên thích. Nên tránh trùng tên ông bà, người lớn trong họ. " + CAN_CHU) + "</div>";
      $("dtRes").innerHTML = h;
      $("dtRes").querySelectorAll("[data-full]").forEach(function (b) { b.onclick = function () { var f = b.getAttribute("data-full"); if (st.fav.some(function (x) { return x.full === f; })) st.fav = st.fav.filter(function (x) { return x.full !== f; }); else st.fav.push({ full: f, nam: st.nam }); save(); draw(); }; });
      $("dtRes").querySelectorAll(".dtun").forEach(function (b) { b.onclick = function () { var f = b.getAttribute("data-f"); st.fav = st.fav.filter(function (x) { return x.full !== f; }); save(); draw(); }; });
    }
    $("dtHo").oninput = function () { st.ho = this.value; save(); draw(); };
    $("dtCon").onchange = function () { st.con = +this.value; save(); draw(); };
    $("dtSolar").onchange = function () {
      var v = this.value; if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return;
      var q = v.split("-").map(Number), L = Lunar.solar2Lunar(q[2], q[1], q[0]);
      if (L.year < NAM - 2 || L.year > NAM + 4) { toast("Chọn ngày trong khoảng " + (NAM - 2) + "–" + (NAM + 4)); return; }
      st.con = L.year; $("dtCon").value = st.con; save();
      $("dtSolarH").innerHTML = "→ Âm lịch: " + L.day + "/" + L.month + " năm <b>" + PT.canChi(L.year) + "</b>" + (L.year !== q[0] ? " – sinh trước Tết nên bé tuổi " + PT.canChi(L.year) : "");
      draw();
    };
    $("dtBo").onchange = function () { st.bo = +this.value; save(); draw(); };
    $("dtMe").onchange = function () { st.me = +this.value; save(); draw(); };
    $("dtG").onclick = function (e) { var b = e.target.closest("[data-g]"); if (!b) return; st.nam = b.getAttribute("data-g") === "1"; [].forEach.call(this.children, function (c) { c.classList.toggle("on", c === b); }); save(); draw(); };
    $("dtQ").oninput = draw;
    draw();
  };

  /* =================== Nhịp sinh học =================== */
  R.nhip = function (box) {
    var ps = people().filter(function (p) { return p.birth; }), st = kvGet("nhip", null);
    var b = st || (ps[0] ? ps[0].birth.split("/").reverse().join("-") : "1990-01-01");
    box.innerHTML = '<div class="card">' + (ps.length ? '<div class="chips" id="nhP">' + ps.map(function (p, i) { return '<button class="chp" data-i="' + i + '">' + esc(p.name) + "</button>"; }).join("") + "</div>" : "") +
      '<label class="field" style="margin-top:8px">Ngày sinh (dương lịch)<input type="date" id="nhB" value="' + b + '"></label></div><div id="nhRes"></div>';
    function draw() {
      var v = $("nhB").value; if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return; kvSet("nhip", v);
      var p = v.split("-").map(Number), birth = new Date(p[0], p[1] - 1, p[2]), today = new Date(), now = PT.nhipSinhHoc(birth, today);
      var COL = ["#E0565B", "#E7A23B", "#3E7BE0", "#8A63D2"], W = 300, H = 120, lines = "";
      now.forEach(function (c, k) {
        var pts = []; for (var d = -3; d <= 27; d++) { var t = new Date(today); t.setDate(t.getDate() + d); var v2 = PT.nhipSinhHoc(birth, t)[k].v; pts.push(((d + 3) / 30 * W).toFixed(1) + "," + (H / 2 - v2 / 100 * (H / 2 - 6)).toFixed(1)); }
        lines += '<polyline fill="none" stroke="' + COL[k] + '" stroke-width="2" points="' + pts.join(" ") + '"/>';
      });
      var x0 = (3 / 30 * W).toFixed(1);
      $("nhRes").innerHTML = '<div class="card"><div class="sec">Hôm nay ' + pad(today.getDate()) + "/" + pad(today.getMonth() + 1) + "</div>" + now.map(function (c, k) {
        return '<div class="glrow"><span><i class="ldot" style="background:' + COL[k] + '"></i>' + c.ten + " (" + c.chuKy + ' ngày)</span><b class="' + (c.v >= 30 ? "ok" : c.v <= -30 ? "bad" : "") + '">' + (c.v > 0 ? "+" : "") + c.v + "%</b></div>";
      }).join("") + '<svg viewBox="0 0 ' + W + " " + H + '" class="nhsvg"><line x1="0" y1="' + H / 2 + '" x2="' + W + '" y2="' + H / 2 + '" class="ax"/><line x1="' + x0 + '" y1="0" x2="' + x0 + '" y2="' + H + '" class="td"/>' + lines + "</svg>" +
        '<div class="muted">30 ngày tới. Cung hoàng đạo: <b>' + PT.cungHoangDao(p[2], p[1]) + "</b></div>" + note("Nhịp sinh học là mô hình giải trí, không có cơ sở y khoa.") + "</div>";
    }
    $("nhB").addEventListener("input", draw);
    if ($("nhP")) $("nhP").onclick = function (e) { var bt = e.target.closest("[data-i]"); if (bt) { $("nhB").value = ps[+bt.getAttribute("data-i")].birth.split("/").reverse().join("-"); draw(); } };
    draw();
  };

  /* =================== Xưng hô =================== */
  var XH = [
    ["Cha", "Bố, Thầy", "Cha, Ba, Bọ", "Ba, Tía"], ["Mẹ", "Mẹ, U, Bu", "Mẹ, Mạ, Mệ", "Má, Mẹ"],
    ["Anh trai của cha", "Bác", "Bác (O, Dượng tùy nơi)", "Bác, Bác Hai…"], ["Vợ anh trai của cha", "Bác (gái)", "Bác (gái)", "Bác (gái)"],
    ["Em trai của cha", "Chú", "Chú", "Chú"], ["Vợ em trai của cha", "Thím", "Thím, Mệ (Huế)", "Thím"],
    ["Chị/em gái của cha", "Bác (chị) / Cô (em)", "O", "Cô"], ["Chồng chị/em gái của cha", "Bác / Chú", "Dượng", "Dượng"],
    ["Anh trai của mẹ", "Bác", "Cậu", "Cậu"], ["Em trai của mẹ", "Cậu", "Cậu", "Cậu"], ["Vợ của cậu", "Mợ", "Mợ", "Mợ"],
    ["Chị/em gái của mẹ", "Bác (chị) / Dì (em)", "Dì", "Dì"], ["Chồng chị/em gái của mẹ", "Bác / Chú", "Dượng", "Dượng"],
    ["Cha mẹ của ông bà", "Cụ, Cố", "Cố", "Cố, Sơ"], ["Anh/chị cả trong nhà", "Anh cả, Chị cả", "Anh/chị Cả, Hai", "Anh Hai, Chị Hai"],
    ["Cha mẹ của vợ/chồng", "Bố mẹ vợ/chồng", "Ba mạ vợ/chồng", "Ba má vợ/chồng, Tía má"], ["Bố mẹ hai bên gọi nhau", "Ông bà thông gia, Ông bà sui", "Ông bà sui", "Ông bà sui, Anh chị sui"],
    ["Chồng của chị/em gái mình", "Anh rể / Em rể", "Anh rể / Em rể", "Anh rể / Em rể"], ["Vợ của anh/em trai mình", "Chị dâu / Em dâu", "Chị dâu / Em dâu", "Chị dâu / Em dâu"],
    ["Con của anh chị em", "Cháu (gọi mình là bác/chú/cô/cậu/dì)", "Cháu", "Cháu"]
  ];
  R.xungho = function (box) {
    var mien = kvGet("mien", 1);
    box.innerHTML = '<div class="card"><div class="chips" id="xhM">' + ["Miền Bắc", "Miền Trung", "Miền Nam"].map(function (m, i) { return '<button class="chp' + (i + 1 === mien ? " on" : "") + '" data-m="' + (i + 1) + '">' + m + "</button>"; }).join("") +
      '</div><input id="xhQ" class="xhq" placeholder="Tìm: cậu, dì, dượng…" aria-label="Tìm xưng hô"></div><div class="card" id="xhRes"></div>';
    function draw() {
      var q = $("xhQ").value.trim().toLowerCase();
      $("xhRes").innerHTML = XH.filter(function (r) { return !q || r.join(" ").toLowerCase().indexOf(q) >= 0; }).map(function (r) { return row(r[0], r[mien]); }).join("") +
        note("Cách gọi thay đổi theo từng làng, từng nhà; bảng chỉ là cách gọi phổ biến. Miền Nam thường gọi con cả là “Hai”.");
    }
    $("xhM").onclick = function (e) { var b = e.target.closest("[data-m]"); if (!b) return; mien = +b.getAttribute("data-m"); kvSet("mien", mien); [].forEach.call(this.children, function (c) { c.classList.toggle("on", c === b); }); draw(); };
    $("xhQ").oninput = draw; draw();
  };

  /* =================== Sắm lễ =================== */
  var SL = [
    { id: "ram", ten: "Rằm & Mùng 1", ds: ["Hương (nhang)", "Hoa tươi (cúc, hồng, huệ…)", "Đĩa trái cây", "Trầu cau", "Nước sạch hoặc rượu", "Đèn/nến", "Vàng mã (tùy gia đình)", "Xôi, chè hoặc mâm cơm chay/mặn (tùy)"] },
    { id: "gio", ten: "Ngày giỗ", ds: ["Hương, nến", "Hoa tươi", "Trái cây", "Trầu cau, rượu, nước", "Xôi, gà luộc", "Mâm cỗ mặn (canh, xào, giò chả…)", "Vàng mã, quần áo giấy (tùy nơi)", "Mời họ hàng trước 3–7 ngày", "Lễ cáo giỗ (Tiên thường) hôm trước"] },
    { id: "tao", ten: "Ông Công ông Táo", ds: ["Cá chép (sống để phóng sinh hoặc cá giấy)", "Mũ ông Công (2 mũ ông, 1 mũ bà), áo, hài", "Hương, hoa, đèn nến", "Trái cây, trầu cau, rượu", "Mâm cỗ hoặc xôi gà", "Cúng trước 12h trưa ngày 23 tháng Chạp"] },
    { id: "tet", ten: "Tất niên – Giao thừa", ds: ["Mâm ngũ quả", "Bánh chưng / bánh tét", "Gà luộc, xôi", "Giò chả, nem, canh măng/khổ qua", "Hương, hoa (đào, mai, cúc)", "Rượu, trà, bánh mứt", "Lễ ngoài trời đêm Giao thừa (cúng Hành khiển)", "Dọn bàn thờ, bao sái trước 23 tháng Chạp"] },
    { id: "nhaptrach", ten: "Nhập trạch", ds: ["Bếp lửa hoặc bếp than nhỏ (mang vào đầu tiên)", "Gạo, muối, nước đầy", "Hương, hoa, nến", "Trái cây, trầu cau, rượu", "Mâm lễ mặn hoặc chay", "Bát hương mới (nếu chuyển bát hương)", "Chọn giờ hoàng đạo, người hợp tuổi bước vào trước"] },
    { id: "khaitruong", ten: "Khai trương", ds: ["Hương, hoa, nến", "Mâm ngũ quả", "Heo quay / gà luộc, xôi", "Rượu, trà, trầu cau", "Vàng mã, giấy tiền", "Bàn thờ Thần Tài – Thổ Địa sẵn sàng", "Mời người hợp tuổi mở hàng"] },
    { id: "daythang", ten: "Đầy tháng", ds: ["Mâm cúng 12 bà Mụ (12 đĩa xôi/chè nhỏ hoặc 12 phần)", "Mâm 3 Đức ông", "Hương, hoa, trái cây", "Gà luộc, xôi", "Bộ đồ hàng mã cho Mụ", "Quần áo mới cho bé"] }
  ];
  R.samle = function (box) {
    var curL = kvGet("slCur", "ram");
    function draw() {
      var L = SL.filter(function (x) { return x.id === curL; })[0], done = kvGet("sl_" + curL, []);
      box.innerHTML = '<div class="card"><div class="chips" id="slL">' + SL.map(function (x) { return '<button class="chp' + (x.id === curL ? " on" : "") + '" data-l="' + x.id + '">' + x.ten + "</button>"; }).join("") + "</div></div>" +
        '<div class="card"><div class="secrow"><div class="sec">' + L.ten + " – " + done.length + "/" + L.ds.length + '</div><button class="small" id="slReset">Bỏ chọn hết</button></div>' +
        L.ds.map(function (d, i) { return '<label class="slitem"><input type="checkbox" data-i="' + i + '"' + (done.indexOf(i) >= 0 ? " checked" : "") + "><span>" + d + "</span></label>"; }).join("") +
        note("Danh sách gợi ý phổ biến; mỗi vùng, mỗi nhà có thể khác. Lễ vật cốt ở lòng thành, không cần cầu kỳ.") + "</div>";
      $("slL").onclick = function (e) { var b = e.target.closest("[data-l]"); if (b) { curL = b.getAttribute("data-l"); kvSet("slCur", curL); draw(); } };
      box.querySelectorAll(".slitem input").forEach(function (c) { c.onchange = function () { var d = kvGet("sl_" + curL, []), i = +c.getAttribute("data-i"); d = d.filter(function (x) { return x !== i; }); if (c.checked) d.push(i); kvSet("sl_" + curL, d); draw(); }; });
      $("slReset").onclick = function () { kvSet("sl_" + curL, []); draw(); };
    }
    draw();
  };

  /* =================== Sổ hiếu hỷ =================== */
  R.hieuhy = function (box) {
    function fmt(n) { return (n || 0).toLocaleString("vi-VN") + "đ"; }
    function draw() {
      var L = kvGet("hieuhy", []), di = 0, nhan = 0;
      L.forEach(function (x) { if (x.chieu === "di") di += x.tien || 0; else nhan += x.tien || 0; });
      L.sort(function (a, b) { return (b.ngay || "").localeCompare(a.ngay || ""); });
      box.innerHTML = '<div class="card"><div class="row2"><div class="glsum"><small>Đã đi</small><b>' + fmt(di) + '</b></div><div class="glsum"><small>Đã nhận</small><b>' + fmt(nhan) + "</b></div></div>" +
        '<input id="hhQ" class="xhq" placeholder="Tìm theo tên, việc…" aria-label="Tìm trong sổ"></div>' +
        '<div class="card"><div class="sec">Ghi mới</div><div class="chips" id="hhC"><button class="chp on" data-c="di">Mình đi</button><button class="chp" data-c="nhan">Mình nhận</button></div>' +
        '<div class="row2" style="margin-top:8px"><label class="field"><input id="hhTen" maxlength="60" placeholder="Người (VD: Anh Tuấn – cơ quan)"></label><label class="field"><input id="hhViec" maxlength="60" placeholder="Việc (cưới, tân gia, đầy tháng, viếng…)"></label></div>' +
        '<div class="row2" style="margin-top:8px"><label class="field"><input id="hhTien" inputmode="numeric" placeholder="Số tiền (VD: 500000)"></label><label class="field"><input type="date" id="hhNgay" value="' + NAM + "-" + pad(NOW.getMonth() + 1) + "-" + pad(NOW.getDate()) + '"></label></div>' +
        '<label class="field" style="margin-top:8px"><input id="hhGhi" maxlength="120" placeholder="Ghi chú (quà, phong bì chung…)"></label><button class="small primary" id="hhAdd" style="margin-top:8px">Lưu vào sổ</button></div>' +
        '<div class="card" id="hhList"></div>';
      var chieu = "di";
      $("hhC").onclick = function (e) { var b = e.target.closest("[data-c]"); if (!b) return; chieu = b.getAttribute("data-c"); [].forEach.call(this.children, function (c) { c.classList.toggle("on", c === b); }); };
      $("hhAdd").onclick = function () {
        var ten = $("hhTen").value.trim(); if (!ten) { toast("Nhập tên người"); return; }
        var L2 = kvGet("hieuhy", []); L2.push({ id: Date.now().toString(36), chieu: chieu, ten: ten, viec: $("hhViec").value.trim(), tien: parseInt(($("hhTien").value || "0").replace(/\D/g, ""), 10) || 0, ngay: $("hhNgay").value, ghi: $("hhGhi").value.trim() });
        kvSet("hieuhy", L2); toast("Đã ghi sổ"); draw();
      };
      function list() {
        var q = ($("hhQ").value || "").toLowerCase(), f = L.filter(function (x) { return !q || (x.ten + " " + x.viec + " " + x.ghi).toLowerCase().indexOf(q) >= 0; });
        $("hhList").innerHTML = '<div class="sec">Sổ (' + f.length + ")</div>" + (f.length ? f.map(function (x) {
          return '<div class="glrow col"><span><b>' + (x.chieu === "di" ? "↗ Đi" : "↙ Nhận") + " · " + esc(x.ten) + "</b> – " + esc(x.viec || "") + '</span><small>' + (x.ngay ? x.ngay.split("-").reverse().join("/") : "") + " · " + fmt(x.tien) + (x.ghi ? " · " + esc(x.ghi) : "") + ' <button class="link hhdel" data-id="' + x.id + '">Xóa</button></small></div>';
        }).join("") : '<div class="muted">Chưa có ghi chép.</div>');
        $("hhList").querySelectorAll(".hhdel").forEach(function (b) { b.onclick = function () { kvSet("hieuhy", kvGet("hieuhy", []).filter(function (x) { return x.id !== b.getAttribute("data-id"); })); draw(); }; });
      }
      $("hhQ").oninput = list; list();
    }
    draw();
  };
})();
