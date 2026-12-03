/* Biểu tượng app (icon riêng), Lượt tải app, Hòm thư góp ý */
(function () {
  "use strict";
  var NB = window.AndroidBridge;
  function $(id) { return document.getElementById(id); }
  function call(fn, def) { try { return NB && NB[fn] ? NB[fn].apply(NB, [].slice.call(arguments, 2)) : def; } catch (e) { return def; } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function toast(s) { if (window.LV && LV.toast) LV.toast(s); }
  function fmt(n) { return Number(n).toLocaleString("vi-VN"); }
  function kvGet(k, d) { try { var v = call("getKV", "", k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function kvSet(k, v) { call("setKV", null, k, JSON.stringify(v)); }
  function chipsOn(box, v) { box.querySelectorAll(".chp").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-v") === v); }); }

  /* ---------- Cài đặt: nhóm đóng/mở (nhớ trạng thái) ---------- */
  var GRPS = [].slice.call(document.querySelectorAll(".sgrp"));
  var openSet = kvGet("setopen", []);
  function isOpen(g) { return openSet === "all" || (Array.isArray(openSet) && openSet.indexOf(g.dataset.g) >= 0); }
  function setGrp(g, on, save) {
    g.classList.toggle("open", on); g.querySelector(".sgh").setAttribute("aria-expanded", on ? "true" : "false");
    if (save) { openSet = GRPS.filter(function (x) { return x.classList.contains("open"); }).map(function (x) { return x.dataset.g; }); kvSet("setopen", openSet); }
    syncAll();
    if (on && g.dataset.g === "ungdung") maybeLoadDl();
    if (on && window.LV && LV.fitText) setTimeout(LV.fitText, 0);
  }
  function syncAll() { var all = GRPS.every(function (x) { return x.classList.contains("open"); }); $("sgAll").textContent = all ? "Thu gọn tất cả" : "Mở tất cả"; }
  GRPS.forEach(function (g) {
    g.classList.toggle("open", isOpen(g));
    g.querySelector(".sgh").onclick = function () {
      var on = !g.classList.contains("open"); setGrp(g, on, true);
      if (on) setTimeout(function () { g.scrollIntoView({ block: "start", behavior: "smooth" }); }, 30);
    };
  });
  $("sgAll").onclick = function () { var all = GRPS.every(function (x) { return x.classList.contains("open"); }); GRPS.forEach(function (g) { setGrp(g, !all, false); }); setGrp(GRPS[0], !all, true); };
  /** Mở nhóm chứa phần tử cài đặt rồi cuộn tới (dùng cho tìm kiếm, lối tắt). */
  LV.revealSetting = function (el) {
    if (typeof el === "string") el = $(el);
    if (!el) return;
    var g = el.closest && el.closest(".sgrp");
    if (g && !g.classList.contains("open")) setGrp(g, true, true);
    setTimeout(function () { el.scrollIntoView({ block: "center", behavior: "smooth" }); }, 60);
  };
  syncAll();

  /* ---------- bảng trượt ---------- */
  var SHEETS = ["dlSheet", "gySheet"];
  function openSheet(id) { $(id).hidden = false; history.pushState({ sheet: 1, cd: id }, ""); }
  function closeSheets() { SHEETS.forEach(function (id) { $(id).hidden = true; }); }
  SHEETS.forEach(function (id) {
    $(id).querySelector(".shClose").onclick = function () { if (history.state && history.state.cd) history.back(); else closeSheets(); };
  });
  window.addEventListener("popstate", function (e) { if (!e.state || !e.state.cd) closeSheets(); });

  /* ---------- biểu tượng app ---------- */
  var icKind = "vn";
  function icSel(k) {
    icKind = k;
    document.querySelectorAll(".icopt").forEach(function (b) { b.classList.toggle("on", b.dataset.k === k); });
    $("icPick").textContent = $("icImgCustom").hidden ? "Chọn ảnh…" : "Đổi ảnh…";
  }
  function icCustomShow(url) {
    var has = !!url;
    $("icImgCustom").hidden = !has; $("icPlus").hidden = has;
    if (has) $("icImgCustom").src = url;
  }
  var cp = call("iconPreview", "", "classic"); if (cp) $("icImgClassic").src = cp;
  icCustomShow(call("iconPreview", "", "custom"));
  document.querySelectorAll(".icopt").forEach(function (b) {
    b.onclick = function () {
      if (b.dataset.k === "custom" && $("icImgCustom").hidden) { icSel("custom"); call("pickIconImage"); return; }
      icSel(b.dataset.k);
    };
  });
  $("icPick").onclick = function () { icSel("custom"); call("pickIconImage"); };
  LV.onIconPicked = function (url) {
    if (!url) { toast("Chưa chọn được ảnh"); return; }
    icCustomShow(url); icSel("custom"); toast("Đã cắt ảnh vuông – bấm “Đặt ra màn hình chính”");
  };
  $("icPin").onclick = function () {
    if (icKind === "custom" && $("icImgCustom").hidden) { call("pickIconImage"); return; }
    var r = call("pinIcon", "unsupported", icKind, $("icLabel").value);
    var M = {
      ok: "Máy sẽ hỏi “Thêm vào màn hình chính” – bấm Thêm. Nếu không thấy hỏi, mở Cài đặt app › Quyền › bật “Lối tắt màn hình chính”.",
      unsupported: "Launcher của máy không cho app tự đặt icon. Hãy bật quyền “Lối tắt màn hình chính” cho Lịch Việt rồi thử lại.",
      noimage: "Chưa có ảnh – bấm “Chọn ảnh…”.", denied: "Máy từ chối tạo icon – bật quyền “Lối tắt màn hình chính” rồi thử lại."
    };
    $("icMsg").textContent = M[r] || ("Không tạo được icon: " + r);
  };

  /* ---------- lượt tải ---------- */
  var dlData = null;
  function renderDl(d) {
    dlData = d;
    var ok = d && d.total >= 0;
    $("dlTotal").textContent = $("dlTotal2").textContent = ok ? fmt(d.total) : "–";
    var sub = ok ? "lượt tải · " + (d.versions || []).length + " bản phát hành" + (d.latest ? " · mới nhất " + d.latest : "") : "Chưa tải được số liệu";
    if (d && !d.ok && d.err) sub += " (" + d.err + (ok ? ", số liệu cũ" : "") + ")";
    $("dlSub").textContent = $("dlSub2").textContent = sub;
    var vs = (d && d.versions) || [], mx = 1;
    vs.forEach(function (v) { if (v.n > mx) mx = v.n; });
    $("dlList").innerHTML = vs.map(function (v) {
      return '<div class="dlrow"><b>' + esc(v.v) + '</b><div><div class="dlbar"><i style="width:' + Math.max(2, Math.round(v.n * 100 / mx)) + '%"></i></div><div class="muted" style="font-size:12px;margin-top:2px">' + esc(v.date.split("-").reverse().join("/")) + '</div></div><span class="n">' + fmt(v.n) + "</span></div>";
    }).join("") || '<div class="muted">Chưa có dữ liệu.</div>';
  }
  LV.onDlStats = renderDl;
  function loadDl() { $("dlSub").textContent = "Đang tải số liệu…"; call("loadDownloadStats"); }
  $("dlMore").onclick = function () { openSheet("dlSheet"); if (!dlData || !dlData.ok) loadDl(); };
  $("dlReload").onclick = loadDl;
  var dlLoaded = false;
  function maybeLoadDl() { if (!dlLoaded && NB && $("dlCard").offsetParent) { dlLoaded = true; loadDl(); } }
  document.addEventListener("click", function () { setTimeout(maybeLoadDl, 80); }, true);

  /* ---------- hòm thư góp ý ---------- */
  function gyTab(v) {
    chipsOn($("gyTabs"), v);
    $("gyWritePane").hidden = v !== "write"; $("gyInboxPane").hidden = v !== "inbox";
    if (v === "inbox") loadGy();
  }
  $("gyTabs").onclick = function (e) { var b = e.target.closest(".chp"); if (b) gyTab(b.getAttribute("data-v")); };
  $("gyKind").onclick = function (e) { var b = e.target.closest(".chp"); if (b) chipsOn($("gyKind"), b.getAttribute("data-v")); };
  $("gyWrite").onclick = function () { openSheet("gySheet"); gyTab("write"); };
  $("gyInbox").onclick = function () { openSheet("gySheet"); gyTab("inbox"); };
  function kind() { var b = $("gyKind").querySelector(".chp.on"); return b ? b.getAttribute("data-v") : "Góp ý"; }
  function compose() {
    var title = $("gyTitle").value.trim(), body = $("gyBody").value.trim(), ct = $("gyContact").value.trim();
    if (!body && !title) { toast("Viết nội dung góp ý trước đã"); $("gyBody").focus(); return null; }
    if (!title) title = body.split("\n")[0].slice(0, 60);
    var txt = body + (ct ? "\n\nLiên hệ: " + ct : "");
    if ($("gyLog").checked) {
      var log = call("getCrashLog", "") || "";
      var lines = log.split("\n").filter(function (x) { return x; }).slice(-15).join("\n");
      txt += "\n\n---\n" + call("deviceInfo", "Lịch Việt") + (lines ? "\nNhật ký lỗi gần nhất:\n```\n" + lines + "\n```" : "");
    }
    return { kind: kind(), title: title, body: txt };
  }
  function remember(f, via) {
    var mine = kvGet("gy_sent", []);
    mine.unshift({ k: f.kind, t: f.title, d: new Date().toISOString().slice(0, 10), via: via });
    kvSet("gy_sent", mine.slice(0, 30));
  }
  $("gySendGh").onclick = function () {
    var f = compose(); if (!f) return;
    call("sendFeedbackGithub", null, f.kind, f.title, f.body); remember(f, "Hòm thư");
    toast("Đang mở trang góp ý – bấm Create/Submit để gửi");
  };
  $("gySendShare").onclick = function () {
    var f = compose(); if (!f) return;
    call("shareText", null, "Góp ý Lịch Việt – " + f.kind + ": " + f.title, "[" + f.kind + "] " + f.title + "\n\n" + f.body); remember(f, "Zalo/Email");
  };
  function renderMine() {
    var mine = kvGet("gy_sent", []);
    $("gyMine").innerHTML = mine.length ? '<div class="sec" style="margin:14px 2px 4px">BẠN ĐÃ GỬI</div>' + mine.map(function (m) {
      return '<div class="gyitem"><div class="t">' + esc(m.t) + '<span class="gytag">' + esc(m.k) + '</span></div><div class="m">' + esc(m.d.split("-").reverse().join("/")) + " · qua " + esc(m.via) + "</div></div>";
    }).join("") : "";
  }
  LV.onFeedback = function (d) {
    var it = (d && d.items) || [];
    $("gyState").textContent = (d && !d.ok ? (d.err || "Không tải được") + (it.length ? " – đang hiện bản lưu gần nhất. " : ". ") : "") +
      (it.length ? it.length + " góp ý · " + it.filter(function (x) { return x.state === "closed"; }).length + " đã xử lý" : "Chưa có góp ý nào trong hòm thư.");
    $("gyInfo").textContent = it.length ? "Hòm thư có " + it.length + " góp ý (" + it.filter(function (x) { return x.state === "open"; }).length + " đang chờ xử lý)." : "Gửi góp ý, báo lỗi, ý tưởng cho người làm app.";
    $("gyList").innerHTML = it.map(function (x) {
      return '<div class="gyitem" data-url="' + esc(x.url) + '"><div class="t">#' + x.n + " " + esc(x.title) + '<span class="gytag' + (x.state === "closed" ? " done" : "") + '">' + (x.state === "closed" ? "Đã xử lý" : "Đang chờ") + "</span></div>" +
        (x.body ? '<div class="b">' + esc(x.body) + "</div>" : "") + '<div class="m">' + esc(x.date.split("-").reverse().join("/")) + (x.comments ? " · 💬 " + x.comments + " phản hồi" : "") + " · chạm để xem</div></div>";
    }).join("");
    renderMine();
  };
  $("gyList").onclick = function (e) { var d = e.target.closest(".gyitem"); if (d && d.dataset.url) call("openUrl", null, d.dataset.url); };
  function loadGy() { $("gyState").textContent = "Đang tải hòm thư…"; renderMine(); call("loadFeedback"); }
  $("gyReload").onclick = loadGy;
  $("gyAll").onclick = function () { call("openUrl", null, "https://github.com/HP-wukoong/LICH_HP/issues"); };
})();
