"""Kiểm tra mọi phông: không cắt nét/dấu (so ảnh có/không cắt khung), không tràn ngang, không chữ chồng chữ.
Chạy: python3 tests/font_test.py [outdir]"""
import json, os, re, sys, io
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = ROOT + "/app/src/main/assets"; MOCK = open(ROOT + "/tests/mock-bridge.js").read()
OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/fonttest"; os.makedirs(OUT, exist_ok=True)
src = open(A + "/fontsel.js").read()
BODY = re.findall(r'F\("([a-z0-9]+)"', src[src.index("var BODY"):src.index("var DISP")])
DISP = re.findall(r'F\("([a-z0-9]+)"', src[src.index("var DISP"):src.index("var cfg")])
TABS = ["tab-today", "tab-cal", "tab-weather", "tab-set", "tab-giale"]
WX = json.load(open(ROOT + "/tests/sample-weather.json")) if os.path.exists(ROOT + "/tests/sample-weather.json") else None

FIND = r"""() => {
  const out = [], vw = innerWidth;
  const nav = document.querySelector('nav.bottom'), navTop = nav ? nav.getBoundingClientRect().top - 6 : innerHeight;
  const els = [...document.querySelectorAll('.tab.active *')];
  const path = e => { const p = []; for (let i = 0; e && i < 3 && e.tagName !== 'SECTION'; e = e.parentElement, i++) p.unshift(e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.classList.length ? '.' + [...e.classList].join('.') : '')); return p.join(' > '); };
  for (const el of els) {
    if (!el.offsetParent || !el.childNodes.length) continue;
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!own) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4 || r.top < 0 || r.bottom > navTop || r.right < 0 || r.left > vw) continue;
    const cs = getComputedStyle(el);
    const clips = el => { for (let e = el, i = 0; e && i < 3; e = e.parentElement, i++) { const c = getComputedStyle(e); if (/hidden|clip/.test(c.overflowX + c.overflowY)) { e.setAttribute('data-ftclip', '1'); return true; } if (/auto|scroll/.test(c.overflowX + c.overflowY)) return false; } return false; };
    const ell = cs.textOverflow === 'ellipsis';
    out.push({ i: els.indexOf(el), clip: clips(el), ell, sw: el.scrollWidth, cw: el.clientWidth, nowrap: cs.whiteSpace === 'nowrap',
      x: r.left, y: r.top + parseFloat(cs.paddingTop), w: r.width, h: r.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom), oy: r.top, oh: r.height, t: el.textContent.trim().slice(0, 30), fs: parseFloat(cs.fontSize), p: path(el) });
  }
  return out;
}"""

def run():
    errs = []
    with sync_playwright() as p:
        exe = next((x for x in ("/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser") if os.path.exists(x)), None)
        b = p.chromium.launch(executable_path=exe, args=["--allow-file-access-from-files"])
        combos = [("body", f, "same") for f in (["sys"] + BODY)[:int(os.environ.get("NB", "99"))]] + [("disp", "sys", d) for d in DISP[:int(os.environ.get("ND", "99"))]]
        for kind, body, disp in combos:
            ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True)
            ctx.add_init_script("window.__mock={};" + MOCK + ";sessionStorage.setItem('mockKV_font'," + json.dumps(json.dumps({"body": body, "disp": disp})) + ");sessionStorage.setItem('mockKV_setopen','\"all\"')")
            pg = ctx.new_page(); pe = []; pg.on("pageerror", lambda e: pe.append(str(e)))
            pg.goto("file://" + A + "/index.html"); pg.wait_for_timeout(900)
            pg.evaluate("document.fonts.ready")
            tabs = TABS if kind == "body" else ["tab-today", "tab-cal", "tab-weather"]
            name = body if kind == "body" else "disp-" + disp
            for tab in tabs:
                pg.evaluate(f"document.querySelector('nav.bottom button[data-tab=\"{tab}\"]').click()"); pg.wait_for_timeout(350)
                # ẩn lớp trang trí (ánh kính ::before/::after của thẻ) ở cả 2 lần chụp – chỉ so chữ
                pg.add_style_tag(content="#toast{display:none!important}.card::before,.card::after,.tile::before,.tile::after,.hero::before,.hero::after,.hint::before,.selday::before,.wx::before,.ehero::before,.sgrp::before{display:none!important}")
                settle = "document.fonts.ready.then(() => { if (window.LV && LV.fitText) LV.fitText(); return 1; })"
                pg.evaluate(settle); pg.wait_for_timeout(250); pg.evaluate(settle); pg.wait_for_timeout(150)   # phông nạp xong + chữ đã tự co xong
                items = pg.evaluate(FIND)
                # 1) tràn ngang không có dấu "…"
                for it in items:
                    if it["nowrap"] and not it["ell"] and it["clip"] and it["sw"] > it["cw"] + 2 and it["cw"] > 0:
                        errs.append(f"[{name}/{tab}] tràn ngang, bị cắt chữ: “{it['t']}” ({it['sw']}>{it['cw']}) @ {it['p']}")
                # 2) cắt nét/dấu theo chiều dọc: so ảnh khi bỏ cắt khung
                cand = [it for it in items if it["clip"]]
                if cand:
                    full1 = Image.open(io.BytesIO(pg.screenshot()))
                    if ImageChops.difference(full1.convert("L"), Image.open(io.BytesIO(pg.screenshot())).convert("L")).getbbox():   # màn còn đang đổi → chờ thêm
                        pg.wait_for_timeout(600); pg.evaluate(settle); full1 = Image.open(io.BytesIO(pg.screenshot()))
                    pg.add_style_tag(content="[data-ftclip]{overflow:visible!important}")
                    pg.wait_for_timeout(120)
                    full2 = Image.open(io.BytesIO(pg.screenshot()))
                    # vị trí sau khi mở khung – phần tử nào bị xê dịch (do bố cục đổi) thì so ảnh vô nghĩa → bỏ qua
                    moved = pg.evaluate("(idx)=>{const e=[...document.querySelectorAll('.tab.active *')];return idx.map(([i,y,h])=>{const r=e[i]&&e[i].getBoundingClientRect();return !r||Math.abs(r.top-y)>1||Math.abs(r.height-h)>1})}",
                                        [[it["i"], it["oy"], it["oh"]] for it in cand])
                    for it, mv in zip(cand, moved):
                        if mv: continue
                        pad = max(4, it["fs"] * 0.6)
                        for (x0, y0, x1, y1, side) in ((it["x"], it["y"] - pad, it["x"] + it["w"], it["y"] + 1, "trên"), (it["x"], it["y"] + it["h"] - 1, it["x"] + it["w"], it["y"] + it["h"] + pad, "dưới")):
                            box = tuple(int(v * 2) for v in (max(0, x0), max(0, y0), min(393, x1), min(852, y1)))
                            if box[2] - box[0] < 2 or box[3] - box[1] < 2: continue
                            d = ImageChops.difference(full1.crop(box).convert("L"), full2.crop(box).convert("L")).point(lambda v: 255 if v > 60 else 0)
                            n = sum(d.histogram()[255:])
                            if n > 25 and os.environ.get("DUMP"):
                                bx = (box[0], max(0, box[1] - 60), box[2], min(full1.height, box[3] + 60))
                                o = Image.new("RGB", ((bx[2] - bx[0]) * 2 + 10, bx[3] - bx[1]), "red"); o.paste(full1.crop(bx), (0, 0)); o.paste(full2.crop(bx), (bx[2] - bx[0] + 10, 0)); o.save(f"{OUT}/dump_{name}_{tab}_{it['i']}_{side}.png")
                            if n > 25:
                                errs.append(f"[{name}/{tab}] nét chữ bị cắt phía {side}: “{it['t']}” ({n} px) @ {it['p']}")
                    pg.reload(); pg.wait_for_timeout(700)
                    pg.evaluate(f"document.querySelector('nav.bottom button[data-tab=\"{tab}\"]').click()"); pg.wait_for_timeout(300)
                # 3) chữ chồng chữ
                items = pg.evaluate(FIND)
                for a in range(len(items)):
                    for c in range(a + 1, len(items)):
                        A_, C_ = items[a], items[c]
                        ix = min(A_["x"] + A_["w"], C_["x"] + C_["w"]) - max(A_["x"], C_["x"]); iy = min(A_["y"] + A_["h"], C_["y"] + C_["h"]) - max(A_["y"], C_["y"])
                        if ix > 3 and iy > 3 and ix * iy > 0.25 * min(A_["w"] * A_["h"], C_["w"] * C_["h"]):
                            nest = pg.evaluate(f"(()=>{{const e=[...document.querySelectorAll('.tab.active *')];return e[{A_['i']}].contains(e[{C_['i']}])||e[{C_['i']}].contains(e[{A_['i']}])}})()")
                            if not nest: errs.append(f"[{name}/{tab}] chữ chồng nhau: “{A_['t']}” ↔ “{C_['t']}” @ {A_['p']} | {C_['p']}")
                if tab == "tab-today": pg.screenshot(path=f"{OUT}/{name}_{tab}.png")
            errs += [f"[{name}] lỗi JS: {e}" for e in pe]
            ctx.close()
        b.close()
    errs = list(dict.fromkeys(errs))
    open(OUT + "/report.txt", "w").write("\n".join(errs))
    print(f"{len(combos)} tổ hợp phông, {len(errs)} vấn đề")
    print("\n".join(errs[:80]))
    return errs

if __name__ == "__main__":
    sys.exit(1 if run() else 0)
