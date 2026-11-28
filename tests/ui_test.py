"""Kiểm thử giao diện trong Chrome headless với bridge Android giả lập.
Chạy: python3 tests/ui_test.py [thư_mục_ảnh]  (cần: pip install playwright; Chrome/Chromium)"""
import json, math, os, sys, time, datetime, shutil
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "app/src/main/assets")
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "build/ui-shots")
os.makedirs(OUT, exist_ok=True)
MOCK = open(os.path.join(ROOT, "tests/mock-bridge.js"), encoding="utf-8").read()

def weather_payload():
    now = datetime.datetime.now().replace(minute=0, second=0, microsecond=0)
    H = [now + datetime.timedelta(hours=i - now.hour) for i in range(168)]
    codes = [0, 1, 2, 3, 61, 80, 95, 2, 1, 0, 3, 63]
    w = {"current": {"time": now.strftime("%Y-%m-%dT%H:00"), "temperature_2m": 24.6, "relative_humidity_2m": 78, "apparent_temperature": 26.1,
                     "weather_code": 2, "wind_speed_10m": 9.4, "is_day": 0, "precipitation": 0},
         "hourly": {"time": [h.strftime("%Y-%m-%dT%H:00") for h in H], "temperature_2m": [22 + 4 * math.sin(i / 24 * 6.28) for i in range(168)],
                    "weather_code": [codes[i % 12] for i in range(168)], "precipitation_probability": [(i * 13) % 100 for i in range(168)],
                    "precipitation": [0.2] * 168, "is_day": [1 if 6 <= h.hour < 18 else 0 for h in H]},
         "daily": {"time": [(now + datetime.timedelta(days=k)).strftime("%Y-%m-%d") for k in range(7)], "weather_code": [2, 61, 80, 3, 1, 95, 0],
                   "temperature_2m_max": [29, 28, 27, 30, 31, 26, 28], "temperature_2m_min": [21, 22, 20, 21, 23, 22, 20],
                   "precipitation_probability_max": [20, 80, 60, 10, 5, 90, 0], "precipitation_sum": [0, 5, 3, 0, 0, 12, 0],
                   "sunrise": ["2026-11-28T06:05"] * 7, "sunset": ["2026-11-28T17:22"] * 7, "uv_index_max": [7, 5, 6, 8, 9, 3, 7]}}
    return json.dumps({"w": w, "place": "Phường Hội Phú, Pleiku", "ts": int(time.time() * 1000)})

errors = []
def chrome():
    for p in ("/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"):
        if os.path.exists(p): return p
    return None

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome(), args=["--allow-file-access-from-files"])
    def page(dark=False, width=393, extra=None):
        ctx = b.new_context(viewport={"width": width, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True)
        m = {"dark": dark, "payload": weather_payload()}
        if extra: m.update(extra)
        ctx.add_init_script("window.__mock=" + json.dumps(m) + ";" + MOCK)
        pg = ctx.new_page(); tag = f"{'dark' if dark else 'light'}{width}"
        pg.on("pageerror", lambda e: errors.append(f"[{tag}] pageerror: {e}"))
        pg.on("console", lambda msg: errors.append(f"[{tag}] console.{msg.type}: {msg.text}") if msg.type == "error" else None)
        pg.goto("file://" + ASSETS + "/index.html"); pg.wait_for_timeout(900)
        return ctx, pg, tag
    def check_overflow(pg, tag, where):
        ov = pg.evaluate("document.documentElement.scrollWidth - innerWidth")
        if ov > 0: errors.append(f"[{tag}] {where}: tràn ngang {ov}px")
    def expect(cond, msg):
        if not cond: errors.append(msg)

    for dark in (False, True):
        for width in (393, 360):
            ctx, pg, tag = page(dark, width)
            for tab in ("tab-today", "tab-cal", "tab-weather", "tab-set"):
                pg.click(f'nav.bottom button[data-tab="{tab}"]'); pg.wait_for_timeout(500)
                check_overflow(pg, tag, tab)
                pg.screenshot(path=f"{OUT}/{tag}_{tab}.png")
                if width == 393: pg.screenshot(path=f"{OUT}/{tag}_{tab}_full.png", full_page=True)
            ctx.close()

    # ---- luồng chức năng ----
    ctx, pg, tag = page(extra={"update": {"ok": True, "has": True, "current": "3.3.0", "version": "3.4.0", "url": "https://github.com/HP-wukoong/LICH_HP/releases/download/v3.4.0/a.apk"}})
    pg.wait_for_timeout(2800)
    expect(pg.is_visible("#updBanner"), "Banner cập nhật không hiện")
    pg.click("#updGo"); expect(any(x.startswith("open:https://github.com/HP-wukoong") for x in pg.evaluate("__log")), "Nút tải bản mới không mở link")
    expect(pg.is_visible("#tet"), "Không hiện đếm ngược Tết")
    pg.click("#tet"); pg.wait_for_timeout(300)
    expect(pg.evaluate("document.querySelector('.tab.active').id") == "tab-cal", "Bấm Tết không mở lịch")
    # nhắc việc: thêm
    pg.click("#remAdd"); pg.wait_for_timeout(450)
    expect(pg.is_visible("#remSheet"), "Không mở bảng thêm nhắc việc")
    pg.fill("#remText", "Giỗ ông nội"); pg.select_option("#remD", "30"); pg.select_option("#remM", "12")
    pg.click('#remBefore .chp[data-v="3"]'); pg.screenshot(path=f"{OUT}/flow_reminder_sheet.png")
    pg.click("#remSave"); pg.wait_for_timeout(400)
    expect(not pg.is_visible("#remSheet"), "Bảng nhắc việc không đóng sau khi lưu")
    rems = json.loads(pg.evaluate("AndroidBridge.getReminders()"))
    expect(len(rems) == 1 and rems[0]["d"] == 30 and rems[0]["m"] == 12 and rems[0]["before"] == 3, f"Lưu nhắc việc sai: {rems}")
    expect("Giỗ ông nội" in pg.inner_text("#remList"), "Danh sách nhắc việc không hiện mục mới")
    # back đóng bảng
    pg.click("#remList .rem"); pg.wait_for_timeout(400); pg.go_back(); pg.wait_for_timeout(300)
    expect(not pg.is_visible("#remSheet"), "Nút Back không đóng bảng nhắc việc")
    # xóa
    pg.click("#remList .rem"); pg.wait_for_timeout(400); pg.click("#remDel"); pg.wait_for_timeout(300)
    expect(json.loads(pg.evaluate("AndroidBridge.getReminders()")) == [], "Xóa nhắc việc không thành công")
    # đổi ngày âm -> dương
    pg.click('#convMode .chp[data-v="l2s"]'); pg.fill("#convLd", "1"); pg.fill("#convLm", "1"); pg.fill("#convLy", "2027"); pg.wait_for_timeout(100)
    expect("06/02/2027" in pg.inner_text("#convRes"), "Đổi 1/1/2027 ÂL sai: " + pg.inner_text("#convRes"))
    pg.fill("#convLd", "30"); pg.fill("#convLm", "12"); pg.fill("#convLy", "2026"); pg.wait_for_timeout(100)
    res = pg.inner_text("#convRes"); pg.screenshot(path=f"{OUT}/flow_convert.png")
    expect(("không có" in res) or ("Dương lịch" in res), "Đổi ngày 30 tháng Chạp không có kết quả")
    pg.click('#convMode .chp[data-v="s2l"]'); pg.fill("#convSolar", "2026-09-25"); pg.wait_for_timeout(100)
    expect("15/8" in pg.inner_text("#convRes"), "25/9/2026 phải là rằm tháng 8")
    # cài đặt
    pg.click('nav.bottom button[data-tab="tab-set"]'); pg.wait_for_timeout(400)
    pg.click('#locMode .chp[data-v="fixed"]'); pg.fill("#placeQ", "Pleiku"); pg.click("#placeGo"); pg.wait_for_timeout(300)
    pg.click("#placeRes .place >> nth=0"); pg.wait_for_timeout(200)
    expect(any(x.startswith("fixed:Pleiku") for x in pg.evaluate("__log")), "Chọn vị trí cố định không gửi về app")
    expect("Pleiku" in pg.inner_text("#locInfo"), "Không hiện vị trí cố định đã chọn")
    pg.click("#nRain"); pg.wait_for_timeout(100)
    expect(json.loads(pg.evaluate("AndroidBridge.getNotif()"))["rain"] is False, "Tắt cảnh báo mưa không lưu")
    pg.click('#nHour .chp[data-v="20"]')
    expect(json.loads(pg.evaluate("AndroidBridge.getNotif()"))["hour"] == 20, "Đổi giờ nhắc không lưu")
    pg.click('#zoom .chp[data-v="115"]'); pg.wait_for_timeout(100)
    expect(pg.evaluate("AndroidBridge.getTextZoom()") == 115, "Đổi cỡ chữ không lưu")
    pg.click('#zoom .chp[data-v="100"]')
    pg.click("#bkImport"); pg.fill("#bkText", '{"app":"LichViet","reminders":[{"title":"Sinh nhật mẹ","d":5,"m":3,"every":0,"before":1}]}')
    pg.click("#bkApply"); pg.wait_for_timeout(200)
    expect("Sinh nhật mẹ" in pg.inner_text("#remList"), "Khôi phục sao lưu không nạp nhắc việc")
    pg.click("#bkImport"); pg.fill("#bkText", "rác"); pg.click("#bkApply"); pg.wait_for_timeout(100)
    expect("không hợp lệ" in pg.inner_text("#toast"), "Dữ liệu sao lưu sai không báo lỗi")
    pg.evaluate("setTimeout(function(){ undefinedFn(); }, 0)"); pg.wait_for_timeout(200)
    pg.click("#logView"); pg.wait_for_timeout(100)
    expect("undefinedFn" in pg.inner_text("#logText"), "Lỗi JS không được ghi vào nhật ký")
    pg.screenshot(path=f"{OUT}/flow_settings.png", full_page=True)
    errors[:] = [e for e in errors if "undefinedFn" not in e]   # lỗi cố ý ở trên
    ctx.close()

    # chế độ tiết kiệm pin
    ctx, pg, tag = page(extra={"lite": True})
    expect(pg.evaluate("document.body.classList.contains('lite')"), "Không bật chế độ nhẹ khi tiết kiệm pin")
    expect(pg.evaluate("getComputedStyle(document.querySelector('.card')).backdropFilter") in ("none", ""), "Chế độ nhẹ vẫn còn hiệu ứng mờ")
    ctx.close()

    # trang tùy chỉnh widget
    ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True)
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errors.append(f"[cfg] {e}"))
    for ty in ("summaryq", "clock", "date", "compact", "map", "art"):
        pg.goto(f"file://{ASSETS}/widget-config.html?type={ty}"); pg.wait_for_timeout(500)
        pg.screenshot(path=f"{OUT}/cfg_{ty}.png")
    b.close()

if errors:
    print("\n".join(errors)); sys.exit(1)
print("UI OK – ảnh ở", OUT)
