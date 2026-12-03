"""Rà soát bố cục TOÀN BỘ giao diện sau mỗi lần sửa.
Chạy qua: 2 kiểu trang chủ, 5 tab, 16 công cụ Gia lễ, mọi nhóm Cài đặt, các bảng trượt chính;
ở khổ 360 & 411 px, cỡ chữ 100% & 140% (mô phỏng WebView.setTextZoom như trên máy thật).
Bắt: chữ trong nút/nhãn bị xuống dòng, tràn ngang trang, chữ lòi khỏi thẻ, chữ đè chữ.
Chạy: python3 tests/layout_test.py [outdir]   (biến LT_QUICK=1 để chạy nhanh 1 cấu hình)"""
import json, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = ROOT + "/app/src/main/assets"
MOCK = open(ROOT + "/tests/mock-bridge.js").read()
OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/layouttest"; os.makedirs(OUT, exist_ok=True)
sys.argv = sys.argv[:1]
__file__ = ROOT + "/tests/ui_test.py"
_OUT = OUT
exec(open(__file__, encoding="utf-8").read().split("errors = []")[0])   # weather_payload(), vn_points()
OUT = _OUT

# Mô phỏng setTextZoom: nhân mọi cỡ chữ px trong CSS & style nội tuyến, KHÔNG đổi khung/khoảng cách
ZOOM_JS = r"""(z) => {
  if (z === 1) return;
  const scale = s => s.replace(/(-?\d*\.?\d+)px/g, (m, v) => (parseFloat(v) * z).toFixed(2) + "px");
  if (!window.__zoomed) for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch (e) { continue; }
    const walk = list => { for (const r of list) { if (r.style && r.style.fontSize && /px/.test(r.style.fontSize)) r.style.fontSize = scale(r.style.fontSize);
      if (r.style && r.style.font && /px/.test(r.style.font)) r.style.font = scale(r.style.font); if (r.cssRules) walk(r.cssRules); } };
    walk(rs); }
  const fix = el => { if (el.style && el.style.fontSize && /px/.test(el.style.fontSize) && !el.__z) { el.style.fontSize = scale(el.style.fontSize); el.__z = 1; } };
  document.querySelectorAll("[style]").forEach(fix);
  window.__zoomed = z;
}"""

CHECK = r"""(where) => {
  const out = [], vw = innerWidth, nav = document.querySelector("nav.bottom"), navTop = nav && nav.offsetParent ? nav.getBoundingClientRect().top : innerHeight;
  const root = document.querySelector(".screen[style*='block'], .screen.on, .sheet:not([hidden])") || document.querySelector(".tab.active");
  const vis = el => { if (!el.offsetParent && getComputedStyle(el).position !== "fixed") return false;
    const d = el.closest("details:not([open])"); if (d && !el.closest("summary")) return false;   // nội dung mục đang thu gọn
    if (el.closest("[hidden]")) return false;
    const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
  const path = e => { const p = []; for (let i = 0; e && i < 3 && !/^(SECTION|BODY)$/.test(e.tagName); e = e.parentElement, i++) p.unshift(e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (e.classList.length ? "." + [...e.classList].slice(0, 2).join(".") : "")); return p.join(" > "); };
  // số dòng của CHỮ RIÊNG phần tử (chỉ các nút văn bản con trực tiếp) – nút nhiều tầng (tiêu đề + mô tả) không bị tính là xuống dòng
  const lines = el => { const tops = new Set(); for (const n of el.childNodes) { if (n.nodeType !== 3 || !n.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n);
    for (const r of rg.getClientRects()) if (r.width > 1) tops.add(Math.round((r.top + r.height / 2) / 6)); } return tops.size; };
  // 1) Nút, chip, nhãn ngắn: không được xuống dòng
  const SINGLE = "button, .chp, .small, .round, .tl-band > *, nav.bottom button span, .sec, .grp, .sgh b, .calhead b, .tile .l, .hbtns, .wxparts b, .dtl > span, .vreg summary b, .near9 span, .h24 > div > b, .met b, .d7 .n b, .fdet summary b";
  const seen = new Set();
  for (const host of root.querySelectorAll(SINGLE)) {
    if (!vis(host) || host.closest("[data-multiline]")) continue;
    for (const el of [host, ...host.querySelectorAll("*")]) {
      if (seen.has(el) || !vis(el)) continue; seen.add(el);
      if (el.matches("small, .muted, .gltile b, .wbtn b, .dtl > span") ) continue;   // mô tả / tên ô lớn: được phép 2 dòng
      const own = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join("").trim();
      if (!own || own.length > 60) continue;
      const r = el.getBoundingClientRect(); if (r.bottom > navTop || r.top < 0) continue;
      if (lines(el) > 1) out.push(`[${where}] chữ xuống dòng: “${own.replace(/\s+/g, " ").slice(0, 40)}” @ ${path(el)}`);
    }
  }
  // 2) Trang tràn ngang
  const sw = Math.max(document.documentElement.scrollWidth, root.scrollWidth);
  if (sw > vw + 1) out.push(`[${where}] trang tràn ngang ${sw}>${vw}`);
  // 3) Chữ lòi ra khỏi thẻ chứa (không tính vùng cuộn ngang)
  for (const el of root.querySelectorAll("*")) {
    if (!vis(el) || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    let box = el.parentElement, scroll = false;
    while (box && getComputedStyle(box).display === "contents") box = box.parentElement;   // khung "ảo" không có kích thước
    for (let e = el.parentElement; e && e !== root.parentElement; e = e.parentElement) { const cs = getComputedStyle(e); if (/auto|scroll/.test(cs.overflowX)) { scroll = true; break; } if (e.matches(".card,.tile,.hero,.sgrp,.wx,.hint,.selday,.calhead,.tolich,.sheetbox,.gltile")) { box = e; break; } }
    if (scroll || !box) continue;
    const ell = e => { for (let x = e, i = 0; x && i < 3; x = x.parentElement, i++) { const c = getComputedStyle(x); if (c.textOverflow === "ellipsis" && c.overflowX !== "visible") return true; } return false; };
    if (ell(el)) continue;   // chữ cố ý rút gọn bằng "…"
    const rg = document.createRange(); rg.selectNodeContents(el); const tr = rg.getBoundingClientRect(), br = box.getBoundingClientRect();
    if (tr.bottom > navTop) continue;
    if (tr.right > br.right + 2 || tr.left < br.left - 2) out.push(`[${where}] chữ lòi khỏi khung: “${el.textContent.trim().slice(0, 30)}” @ ${path(el)}`);
  }
  // 4) Chữ đè chữ (vùng nội dung, phần tử không lồng nhau)
  const items = [];
  for (const el of root.querySelectorAll("*")) {
    if (!vis(el) || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const cs0 = getComputedStyle(el); const rg = document.createRange(); rg.selectNodeContents(el); let r0 = rg.getBoundingClientRect();
    if (cs0.textOverflow === "ellipsis" && cs0.overflowX !== "visible") { const b = el.getBoundingClientRect(); r0 = { left: b.left, right: Math.min(r0.right, b.right), top: r0.top, bottom: r0.bottom, width: Math.min(r0.right, b.right) - b.left, height: r0.height }; }
    if (r0.top < 0 || r0.bottom > navTop || r0.width < 3) continue;
    // chỉ phần lõi nét chữ (≈ 0,7 cỡ chữ quanh giữa dòng), bỏ khoảng đệm trên/dưới của khung dòng
    const fs = parseFloat(getComputedStyle(el).fontSize), lines = Math.max(1, Math.round(r0.height / (fs * 1.25))), core = fs * 0.7;
    const r = { left: r0.left, right: r0.right, width: r0.width, top: r0.top + (r0.height / lines - core) / 2, bottom: r0.bottom - (r0.height / lines - core) / 2 };
    r.height = r.bottom - r.top;
    items.push({ el, r });
  }
  for (let a = 0; a < items.length; a++) for (let b = a + 1; b < items.length; b++) {
    const A = items[a], B = items[b];
    if (A.el.contains(B.el) || B.el.contains(A.el)) continue;
    const ix = Math.min(A.r.right, B.r.right) - Math.max(A.r.left, B.r.left), iy = Math.min(A.r.bottom, B.r.bottom) - Math.max(A.r.top, B.r.top);
    if (ix > 3 && iy > 3 && ix * iy > 0.3 * Math.min(A.r.width * A.r.height, B.r.width * B.r.height))
      out.push(`[${where}] chữ đè chữ: “${A.el.textContent.trim().slice(0, 20)}” ↔ “${B.el.textContent.trim().slice(0, 20)}” @ ${path(A.el)}`);
  }
  return out;
}"""

TOOLS = ["sogio", "phahe", "lamnha", "hoptuoi", "tuvi", "battrach", "laban", "loban", "xongdat", "vankhan", "samle", "hieuhy", "xungho", "datten", "nhip", "ngaytot"]

def run():
    errs = []
    quick = os.environ.get("LT_QUICK")
    widths = [411] if quick else [360, 411]
    zooms = [1.4] if quick else [1.0, 1.4]
    with sync_playwright() as p:
        exe = next((x for x in ("/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser") if os.path.exists(x)), None)
        b = p.chromium.launch(executable_path=exe, args=["--allow-file-access-from-files"])
        for W in widths:
            for z in zooms:
                tag = f"{W}px·{int(z * 100)}%"
                ctx = b.new_context(viewport={"width": W, "height": 860}, device_scale_factor=2, is_mobile=True, has_touch=True)
                ctx.add_init_script("window.__mock=" + json.dumps({"payload": weather_payload(), "vnpts": vn_points()}) + ";" + MOCK +
                                    ";sessionStorage.setItem('mockKV_onboard','\"1\"');sessionStorage.setItem('mockKV_setopen','\"all\"')")
                pg = ctx.new_page(); pe = []; pg.on("pageerror", lambda e: pe.append(str(e)))
                pg.goto("file://" + A + "/index.html"); pg.wait_for_timeout(700)
                # phông rộng (như phông riêng của hãng điện thoại) – kết quả giống nhau trên mọi máy, thử trường hợp xấu nhất
                pg.add_style_tag(content="#toast{display:none!important}html,body,button,input,select,textarea{font-family:'DejaVu Sans',sans-serif!important}")
                def zoom(): pg.evaluate(ZOOM_JS, z); pg.evaluate("window.LV && LV.fitText && LV.fitText()"); pg.wait_for_timeout(150)
                def check(where):
                    zoom()
                    # cuộn từng màn để soát cả phần dưới (nav che phần cuối mỗi màn)
                    h = pg.evaluate("Math.max(document.documentElement.scrollHeight, (document.querySelector('.screen[style*=block]')||{}).scrollHeight||0)")
                    y = 0
                    while True:
                        errs.extend(f"[{tag}]" + m for m in pg.evaluate(CHECK, where))
                        y += 600
                        if y >= h - 200 or y > 9000: break
                        pg.evaluate(f"(document.querySelector('.screen[style*=block]')||document.scrollingElement).scrollTo(0,{y})"); pg.wait_for_timeout(80)
                    pg.evaluate("(document.querySelector('.screen[style*=block]')||document.scrollingElement).scrollTo(0,0)")
                for mode in ("A", "B"):
                    if mode == "B": pg.evaluate("window.scrollTo(0,0);document.getElementById('btnLayout').click()"); pg.wait_for_timeout(400)
                    pg.evaluate("document.querySelector('nav.bottom button[data-tab=tab-today]').click()"); pg.wait_for_timeout(300)
                    check("Hôm nay-" + mode)
                    if mode == "B":   # lật sang ngày khác để hiện nút "Về hôm nay"
                        for _ in range(3): pg.evaluate("LV.flipDay(1)"); pg.wait_for_timeout(450)
                        check("Tờ lịch-ngày khác"); pg.screenshot(path=f"{OUT}/tolich_{W}_{int(z*100)}.png")
                        pg.evaluate("window.scrollTo(0,0);document.getElementById('btnLayout').click()"); pg.wait_for_timeout(300)
                for t in ("tab-cal", "tab-weather", "tab-set", "tab-giale"):
                    pg.evaluate(f"window.scrollTo(0,0);document.querySelector('nav.bottom button[data-tab={t}]').click()"); pg.wait_for_timeout(400); check(t)
                for tool in ([] if quick else TOOLS):
                    pg.evaluate(f"LV.openTool('{tool}')"); pg.wait_for_timeout(350); check("công cụ " + tool)
                    pg.evaluate("history.back()"); pg.wait_for_timeout(250)
                errs.extend(f"[{tag}] lỗi JS: {e}" for e in pe)
                ctx.close()
        b.close()
    errs = list(dict.fromkeys(errs))
    open(OUT + "/report.txt", "w").write("\n".join(errs))
    print(f"Rà soát bố cục: {len(errs)} vấn đề")
    print("\n".join(errs[:120]))
    return errs

if __name__ == "__main__":
    sys.exit(1 if run() else 0)
