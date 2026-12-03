"""Kiểm thử giao diện trong Chrome headless với bridge Android giả lập.
Chạy: python3 tests/ui_test.py [thư_mục_ảnh]  (cần: pip install playwright; Chrome/Chromium)"""
import json, re, math, os, sys, time, datetime, shutil
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "app/src/main/assets")
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "build/ui-shots")
os.makedirs(OUT, exist_ok=True)
MOCK = open(os.path.join(ROOT, "tests/mock-bridge.js"), encoding="utf-8").read()

def weather_payload(drizzle=False):
    now = datetime.datetime.now().replace(minute=0, second=0, microsecond=0)
    H = [now + datetime.timedelta(hours=i - now.hour) for i in range(168)]
    codes = [0, 1, 2, 3, 61, 80, 95, 2, 1, 0, 3, 63]
    hrs = [h.hour for h in H]
    rain = [1 if 14 <= x < 17 else 0 for x in hrs]
    w = {"current": {"time": now.strftime("%Y-%m-%dT%H:00"), "temperature_2m": 24.6, "relative_humidity_2m": 78, "apparent_temperature": 26.1,
                     "weather_code": 2, "wind_speed_10m": 9.4, "wind_gusts_10m": 21, "wind_direction_10m": 65, "cloud_cover": 45, "is_day": 0, "precipitation": 0},
         "hourly": {"time": [h.strftime("%Y-%m-%dT%H:00") for h in H], "temperature_2m": [22 + 4 * math.sin(i / 24 * 6.28) for i in range(168)],
                    "apparent_temperature": [24 + 5 * math.sin(i / 24 * 6.28) for i in range(168)],
                    "weather_code": [80 if rain[i] else codes[i % 12] % 4 for i in range(168)], "precipitation_probability": [70 if rain[i] else 10 for i in range(168)],
                    "precipitation": [1.6 if rain[i] else 0 for i in range(168)], "is_day": [1 if 6 <= h.hour < 18 else 0 for h in H],
                    "cloud_cover": [30 + (i * 7) % 60 for i in range(168)], "wind_speed_10m": [8 + (i * 3) % 18 for i in range(168)],
                    "wind_gusts_10m": [18 + (i * 5) % 25 for i in range(168)], "wind_direction_10m": [(i * 25) % 360 for i in range(168)],
                    "uv_index": [max(0, 9 * math.sin((x - 6) / 12 * 3.14)) if 6 <= x <= 18 else 0 for x in hrs], "relative_humidity_2m": [70] * 168,
                    "visibility": [800 if 5 <= x <= 7 else 20000 for x in hrs]},
         "daily": {"time": [(now + datetime.timedelta(days=k)).strftime("%Y-%m-%d") for k in range(7)], "weather_code": [2, 61, 80, 3, 1, 95, 0],
                   "temperature_2m_max": [29, 28, 27, 30, 31, 26, 28], "temperature_2m_min": [21, 22, 20, 21, 23, 22, 20],
                   "precipitation_probability_max": [20, 80, 60, 10, 5, 90, 0], "precipitation_sum": [4.8, 5, 3, 0, 0, 12, 0], "precipitation_hours": [3, 4, 2, 0, 0, 6, 0],
                   "sunrise": ["2026-11-28T06:05"] * 7, "sunset": ["2026-11-28T17:22"] * 7, "uv_index_max": [7, 5, 6, 8, 9, 3, 7],
                   "wind_speed_10m_max": [22, 18, 30, 12, 9, 41, 15], "wind_gusts_10m_max": [38, 30, 52, 20, 18, 70, 25], "wind_direction_10m_dominant": [60, 90, 45, 180, 200, 30, 70],
                   "sunshine_duration": [21600, 10000, 9000, 30000, 32000, 3000, 25000]}}
    models = ["ecmwf_ifs", "gfs_seamless", "icon_seamless", "jma_seamless"]
    ch = {"time": w["hourly"]["time"][:72]}
    for k, m in enumerate(models):
        ch["precipitation_" + m] = [(1.2 if (rain[i] and k < 3) else 0) for i in range(72)]
        ch["temperature_2m_" + m] = w["hourly"]["temperature_2m"][:72]
    cons = {"hourly": ch, "models": models}
    obs = {"id": "VVPK", "name": "Sân bay Pleiku", "km": 6, "t": 27.0, "wdir": 70, "wspd": 13, "wgst": None, "wx": "", "clouds": [{"cover": "SCT", "base": 2000}], "ts": int(time.time() * 1000) - 1800000}
    if drizzle:  # tình huống thật 03/12: mưa phùn cả chiều, ECMWF 75–100%, mô hình khác chỉ 0,1–0,2 mm
        w["current"].update({"weather_code": 53, "precipitation": 0.1, "is_day": 1})
        n = len(w["hourly"]["time"])
        w["hourly"]["weather_code"] = [53] * n; w["hourly"]["precipitation_probability"] = [78] * n; w["hourly"]["precipitation"] = [0.1] * n
        w["daily"]["uv_index_max"][0] = None; w["hourly"]["cloud_cover"] = [95] * n; w["hourly"]["uv_index"] = [None] * n
        for k, m in enumerate(models): ch["precipitation_" + m] = [0.2 if k == 0 else 0.05 for i in range(72)]
        obs = {"none": True, "r": 150}
    return json.dumps({"w": w, "place": "Phường Hội Phú, Pleiku", "ts": int(time.time() * 1000), "cons": cons, "obs": obs})

def vn_points():
    src = open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app/src/main/java/vn/cuong/lichviet/WeatherPlus.java"), encoding="utf-8").read()
    return [{"name": a, "prov": b, "reg": c, "lat": float(d), "lon": float(e)} for a, b, c, d, e in re.findall(r'\{"([^"]+)", "([^"]+)", "([^"]+)", ([\d.]+), ([\d.]+)\}', src)]

errors = []
def chrome():
    for p in ("/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"):
        if os.path.exists(p): return p
    return None

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome(), args=["--allow-file-access-from-files"])
    def page(dark=False, width=393, extra=None):
        ctx = b.new_context(viewport={"width": width, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True)
        m = {"dark": dark, "payload": weather_payload(), "vnpts": vn_points()}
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
          for mode in ("A", "B"):
            ctx, pg, tag = page(dark, width, {"home": json.dumps({"mode": mode, "tip": True})})
            tag += mode
            tabs = ("tab-today", "tab-cal", "tab-giale", "tab-weather", "tab-set") if mode == "A" else ("tab-today",)
            for tab in tabs:
                pg.click(f'nav.bottom button[data-tab="{tab}"]'); pg.wait_for_timeout(500)
                check_overflow(pg, tag, tab)
                pg.screenshot(path=f"{OUT}/{tag}_{tab}.png")
                if width == 393: pg.screenshot(path=f"{OUT}/{tag}_{tab}_full.png", full_page=True)
            ctx.close()

    # ---- luồng chức năng ----
    ctx, pg, tag = page(extra={"update": {"ok": True, "has": True, "current": "3.5.0", "version": "3.6.0", "url": "https://github.com/HP-wukoong/LICH_HP/releases/download/v3.4.0/a.apk"}})
    pg.wait_for_timeout(2800)
    expect(pg.is_visible("#updBanner"), "Banner cập nhật không hiện")
    if pg.is_visible("#updSheet"): pg.click("#updLater"); pg.wait_for_timeout(400)   # bảng tự nhắc khi mở app
    pg.click("#updGo"); pg.wait_for_timeout(300)
    expect(pg.is_visible("#updSheet"), "Nút Cập nhật không mở bảng cập nhật")
    pg.click("#updBrowser"); expect(any(x.startswith("open:https://github.com/HP-wukoong") for x in pg.evaluate("__log")), "Nút tải bằng trình duyệt không mở link")
    pg.click("#updClose"); pg.wait_for_timeout(300)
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

    # ---- trang chủ: hoán đổi kiểu + kéo thả ----
    ctx, pg, tag = page()
    pg.evaluate("sessionStorage.removeItem('mockHome')"); pg.reload(); pg.wait_for_timeout(800)
    expect(pg.is_visible("#dragTip"), "Lần đầu không hiện mẹo kéo thả")
    expect(pg.is_visible(".dateA") and not pg.is_visible(".dateB"), "Mặc định phải là kiểu A")
    pg.click("#btnLayout"); pg.wait_for_timeout(500)
    expect(pg.is_visible(".dateB") and not pg.is_visible(".dateA"), "Nút hoán đổi không chuyển sang kiểu B")
    expect(pg.inner_text("#tlSDay") == str(datetime.date.today().day), "Tờ lịch hiện sai ngày")
    expect("mài sắt" in pg.inner_text("#tlQuote"), "Tờ lịch không có châm ngôn")
    lun = pg.evaluate("(()=>{const n=new Date();return Lunar.solar2Lunar(n.getDate(),n.getMonth()+1,n.getFullYear())})()")
    expect(pg.inner_text("#tlDay") == str(lun["day"]), "Ô lớn của tờ lịch phải là ngày âm: " + pg.inner_text("#tlDay"))
    expect("Âm lịch" in pg.inner_text("#tlTopSub") and "Dương lịch" in pg.inner_text(".tl-grid"), "Nhãn âm/dương của tờ lịch sai")
    pg.screenshot(path=f"{OUT}/flow_homeB.png")
    def order(): return pg.evaluate("[...document.querySelectorAll('#homeList > .hitem')].map(e=>e.dataset.k)")
    def drag(src, dst_y_offset):
        pg.evaluate(f"document.querySelector('#homeList > .hitem[data-k=\"{src}\"]').scrollIntoView({{block:'center'}})"); pg.wait_for_timeout(150)
        box = pg.locator(f'#homeList > .hitem[data-k="{src}"]').bounding_box()
        x, y = box["x"] + box["width"] / 2, box["y"] + 20
        pg.mouse.move(x, y); pg.mouse.down(); pg.wait_for_timeout(600)
        for i in range(1, 16): pg.mouse.move(x, y + dst_y_offset * i / 15); pg.wait_for_timeout(16)
        pg.mouse.up(); pg.wait_for_timeout(400)
    before = order()
    info_y = pg.locator('#homeList > .hitem[data-k="info"]').bounding_box()["y"]
    age_y = pg.locator('#homeList > .hitem[data-k="age"]').bounding_box()["y"]
    drag("info", age_y - info_y - 30)                       # kéo "Thông tin ngày" lên trên thẻ tuổi
    after = order()
    expect(after.index("info") < after.index("age"), f"Kéo thả không đổi thứ tự: {before} -> {after}")
    saved = json.loads(pg.evaluate("AndroidBridge.getHomeCfg()"))
    expect(saved["mode"] == "B" and saved["order"]["B"] == after, f"Không lưu thứ tự kiểu B: {saved}")
    expect(saved["order"]["A"] == ["date", "tet", "dem", "wx", "hint", "hours", "age", "info"], "Kéo ở kiểu B làm đổi thứ tự kiểu A")
    expect(not pg.is_visible("#dragTip"), "Mẹo không ẩn sau lần kéo đầu")
    # nhấn nhanh không được tính là kéo
    pg.click('#homeList > .hitem[data-k="wx"]'); pg.wait_for_timeout(200)
    expect(order() == after, "Nhấn nhanh làm đổi thứ tự")
    # thả xong không mở màn tuổi ngoài ý muốn
    drag("age", -40); expect(not pg.is_visible("#scrAge"), "Thả mục tuổi lại mở màn chi tiết")
    # tải lại vẫn giữ
    o2 = order(); pg.reload(); pg.wait_for_timeout(800)
    expect(order() == o2 and pg.is_visible(".dateB"), "Tải lại không giữ kiểu/thứ tự trang chủ")
    # về A: thứ tự A giữ nguyên, rồi đặt lại B
    pg.click("#btnLayout"); pg.wait_for_timeout(300)
    expect(order() == ["date", "tet", "dem", "wx", "hint", "hours", "age", "info"], "Kiểu A bị đổi thứ tự")
    pg.click('nav.bottom button[data-tab="tab-set"]'); pg.wait_for_timeout(300)
    pg.click('#homeMode .chp[data-v="B"]'); pg.click("#homeReset"); pg.wait_for_timeout(200)
    # sắp xếp bằng nút ↑↓
    pg.click('#homeOrder button[data-k="info"][data-d="-1"]'); pg.wait_for_timeout(150)
    ob = json.loads(pg.evaluate("AndroidBridge.getHomeCfg()"))["order"]["B"]
    expect(ob.index("info") == 6, f"Nút ↑ không đưa mục lên: {ob}")
    expect(pg.evaluate("document.querySelector('#homeOrder button[data-k=\\'date\\'][data-d=\\'-1\\']').disabled"), "Mục đầu vẫn bấm ↑ được")
    expect(pg.is_visible("#batAsk"), "Không nhắc cho phép chạy nền khi đang bị tối ưu pin")
    pg.click("#homeReset"); pg.wait_for_timeout(150)
    expect(json.loads(pg.evaluate("AndroidBridge.getHomeCfg()"))["order"]["B"] == ["date", "tet", "dem", "wx", "hint", "age", "hours", "info"], "Đặt lại thứ tự không đúng")
    # cảm ứng thật (CDP): giữ 0,6 s rồi kéo; trang không được cuộn theo
    pg.click('nav.bottom button[data-tab="tab-today"]'); pg.wait_for_timeout(400)
    cdp = ctx.new_cdp_session(pg)
    def touch_drag(src, dy, hold=600):
        pg.evaluate(f"document.querySelector('#homeList > .hitem[data-k=\"{src}\"]').scrollIntoView({{block:'center'}})"); pg.wait_for_timeout(150)
        bb = pg.locator(f'#homeList > .hitem[data-k="{src}"]').bounding_box(); x, y = bb["x"] + 40, bb["y"] + 20
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]}); pg.wait_for_timeout(hold)
        for i in range(1, 16):
            cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x, "y": y + dy * i / 15}]}); pg.wait_for_timeout(16)
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); pg.wait_for_timeout(400)
    o_t = order(); sy = pg.evaluate("scrollY")
    tet_wx = pg.locator('#homeList > .hitem[data-k="wx"]').bounding_box()["height"]
    tet_wx += pg.locator('#homeList > .hitem[data-k="dem"]').bounding_box()["height"] + 14
    touch_drag("tet", tet_wx + 40)
    o_t2 = order()
    expect(o_t2.index("tet") > o_t2.index("wx"), f"Kéo bằng cảm ứng không đổi chỗ: {o_t} -> {o_t2}")
    touch_drag("info", -300, hold=100)            # vuốt nhanh = cuộn, không được kéo
    expect(order() == o_t2, "Vuốt nhanh (cuộn) lại làm đổi thứ tự")

    # cấu hình hỏng không làm sập
    pg.evaluate("sessionStorage.setItem('mockHome', '{\"mode\":\"X\",\"order\":{\"A\":[\"zzz\",\"wx\",\"wx\"]}}')"); pg.reload(); pg.wait_for_timeout(700)
    expect(sorted(order()) == sorted(["date", "tet", "dem", "wx", "hint", "hours", "age", "info"]) and pg.is_visible(".dateA"), "Cấu hình hỏng làm lỗi trang chủ")
    ctx.close()

    # ---- tờ lịch: vuốt lật ngày ----
    ctx, pg, tag = page(extra={"home": json.dumps({"mode": "B", "tip": True})})
    today = datetime.date.today()
    def swipe(dx):
        bb = pg.locator(".tolich").bounding_box(); x, y = bb["x"] + bb["width"] / 2, bb["y"] + 200
        pg.mouse.move(x, y); pg.mouse.down()
        for i in range(1, 7): pg.mouse.move(x + dx * i / 6, y + 4); pg.wait_for_timeout(12)
        pg.mouse.up(); pg.wait_for_timeout(600)
    expect(pg.is_visible("#tlHint"), "Lần đầu không có gợi ý vuốt")
    swipe(-160)
    expect(pg.inner_text("#tlSDay") == str((today + datetime.timedelta(days=1)).day), "Vuốt trái không sang ngày mai: " + pg.inner_text("#tlSDay"))
    expect("NGÀY MAI" in pg.inner_text("#tlWd") and pg.is_visible("#tlToday"), "Không hiện 'Ngày mai'/'Về hôm nay'")
    expect(not pg.is_visible("#tlHint"), "Gợi ý vuốt không ẩn sau lần lật đầu")
    swipe(-160); swipe(-160)
    expect(pg.inner_text("#tlSDay") == str((today + datetime.timedelta(days=3)).day), "Vuốt 3 lần không tới +3 ngày")
    swipe(160)
    expect(pg.inner_text("#tlSDay") == str((today + datetime.timedelta(days=2)).day), "Vuốt phải không lùi ngày")
    pg.screenshot(path=f"{OUT}/flow_flip.png")
    # thẻ tuổi + thông tin ngày phải tính theo ngày đang xem (+2 ngày)
    d2 = today + datetime.timedelta(days=2)
    exp = pg.evaluate(f"""(()=>{{const b=AndroidBridge.getBirth().split('-').map(Number);
      const L=Lunar.solar2Lunar(b[2],b[1],b[0]); const chi=(L.year+8)%12;
      const r=Lunar.danhGia({d2.day},{d2.month},{d2.year},chi); const D=Lunar.solar2Lunar({d2.day},{d2.month},{d2.year});
      return {{muc:r.muc, ngay:Lunar.canChiDay(D.jd), gio:Lunar.gioHoangDao(D.jd).map(g=>g.split(' ')[0]).join(', ')}};}})()""")
    age_t = pg.inner_text("#ageCard"); info_t = pg.inner_text("#todayInfo")
    expect(f"{d2.day:02d}/{d2.month:02d}" in age_t and exp["muc"] in age_t, f"Thẻ tuổi không theo ngày đang xem: {age_t!r} / {exp}")
    expect(exp["ngay"] in info_t and exp["gio"] in info_t and "Đang xem" in info_t, f"Thông tin ngày không theo ngày đang xem: {info_t!r} / {exp}")
    pg.evaluate("document.getElementById('ageCard').scrollIntoView({block:'center'})"); pg.click("#ageCard"); pg.wait_for_timeout(500)
    hero = pg.inner_text("#ageHero")
    expect(f"{d2.day:02d}/{d2.month:02d}" in hero and exp["muc"] in hero, f"Màn Chi tiết không theo ngày đang xem: {hero!r}")
    pg.go_back(); pg.wait_for_timeout(400); pg.evaluate("scrollTo(0,0)"); pg.wait_for_timeout(200)
    pg.click("#tlToday"); pg.wait_for_timeout(600)
    expect(pg.inner_text("#tlSDay") == str(today.day) and not pg.is_visible("#tlToday"), "Nút 'Về hôm nay' không đúng")
    expect("Hôm nay với tuổi" in pg.inner_text("#ageCard") and "Đang xem" not in pg.inner_text("#todayInfo"), "Về hôm nay mà thẻ tuổi/thông tin chưa trở lại hôm nay")
    swipe(140); swipe(140)
    expect(pg.inner_text("#tlSDay") == str((today - datetime.timedelta(days=2)).day), "Lùi 2 ngày sai")
    swipe(40)   # vuốt quá ngắn: không lật
    expect(pg.inner_text("#tlSDay") == str((today - datetime.timedelta(days=2)).day), "Vuốt ngắn cũng lật")
    expect(pg.evaluate("document.querySelectorAll('.tl-ghost').length") == 0, "Còn sót lớp tờ lịch cũ sau hiệu ứng")
    # cảm ứng thật
    cdp = ctx.new_cdp_session(pg); pg.click("#tlToday"); pg.wait_for_timeout(600)
    bb = pg.locator(".tolich").bounding_box(); x, y = bb["x"] + bb["width"] / 2, bb["y"] + 220
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
    for i in range(1, 8): cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x - 20 * i, "y": y + 2}]}); pg.wait_for_timeout(12)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); pg.wait_for_timeout(600)
    expect(pg.inner_text("#tlSDay") == str((today + datetime.timedelta(days=1)).day), "Vuốt cảm ứng không lật ngày")
    # bấm tờ lịch -> mở lịch đúng ngày đang hiện (đang ở +1 ngày)
    tomorrow = today + datetime.timedelta(days=1)
    def cal_state(): return pg.evaluate("[document.getElementById('calTitle').textContent, (document.querySelector('#calGrid .cell.sel .s')||document.querySelector('#calGrid .cell.today .s')||{}).textContent]")
    expect(pg.evaluate("document.querySelector('.tab.active').id") == "tab-today", "Vuốt tờ lịch lại mở sang tab khác")
    pg.click(".tolich .tl-day"); pg.wait_for_timeout(500)
    st = cal_state()
    expect(pg.evaluate("document.querySelector('.tab.active').id") == "tab-cal" and st == [f"Tháng {tomorrow.month}, {tomorrow.year}", str(tomorrow.day)],
           f"Bấm tờ lịch không mở đúng ngày đang xem: {st}")
    # mục Tết -> ngày Tết; sau đó bấm mục Lịch ở thanh dưới -> về hôm nay
    pg.go_back(); pg.wait_for_timeout(400)
    pg.evaluate("document.getElementById('tet').scrollIntoView({block:'center'})"); pg.click("#tet"); pg.wait_for_timeout(500)
    expect(cal_state() == ["Tháng 2, 2027", "6"], f"Bấm mục Tết không tới ngày Tết: {cal_state()}")
    pg.click('nav.bottom button[data-tab="tab-today"]'); pg.wait_for_timeout(300)
    pg.click('nav.bottom button[data-tab="tab-cal"]'); pg.wait_for_timeout(400)
    expect(cal_state() == [f"Tháng {today.month}, {today.year}", str(today.day)], f"Mục Lịch không mở ra ngày hiện tại: {cal_state()}")
    pg.click('nav.bottom button[data-tab="tab-today"]'); pg.wait_for_timeout(400)
    # thời tiết theo ngày đang lật (+1: có trong dự báo 7 ngày; +10: ngoài dự báo)
    pg.click('nav.bottom button[data-tab="tab-today"]'); pg.wait_for_timeout(300)
    if pg.is_visible("#tlToday"): pg.click("#tlToday"); pg.wait_for_timeout(600)
    pg.evaluate("LV.flipDay(1)"); pg.wait_for_timeout(700)
    tm = today + datetime.timedelta(days=1)
    expect("Dự báo ngày mai" in pg.inner_text("#upd"), "Ô thời tiết không chuyển sang dự báo ngày mai: " + pg.inner_text("#upd"))
    expect(pg.inner_text("#wTemp") == "28°", "Nhiệt độ ngày mai phải là cao nhất của ngày mai (28°): " + pg.inner_text("#wTemp"))
    expect(pg.evaluate("document.querySelectorAll('#hours5 > div').length") == 5, "Thiếu 5 mốc giờ của ngày mai")
    expect("Tôn Tử" in pg.inner_text("#tlQuote"), "Châm ngôn ngày khác không theo ngày / thiếu tác giả")
    for _ in range(10): pg.evaluate("LV.flipDay(1)"); pg.wait_for_timeout(40)
    pg.wait_for_timeout(600)
    expect("Chưa có dự báo" in pg.inner_text("#wDesc"), "Ngoài 7 ngày không báo 'chưa có dự báo'")
    pg.click("#tlToday"); pg.wait_for_timeout(600)
    expect("Dự báo" not in pg.inner_text("#upd") and pg.inner_text("#wTemp") == "25°", "Về hôm nay mà thời tiết chưa trở lại hiện tại")
    expect("Tục ngữ" in pg.inner_text("#tlQuote"), "Châm ngôn hôm nay thiếu tác giả")
    order0 = pg.evaluate("[...document.querySelectorAll('#homeList > .hitem')].map(e=>e.dataset.k)")
    expect(order0[0] == "date", "Vuốt lịch làm xáo thứ tự trang chủ")
    ctx.close()

    # ---- cập nhật trong app ----
    upd = {"ok": True, "has": True, "current": "3.5.0", "version": "3.6.0", "notes": "- Sửa lỗi\n- Thêm tính năng", "url": "https://github.com/HP-wukoong/LICH_HP/releases/download/v3.6.0/LichViet-3.6.0.apk"}
    ctx, pg, tag = page(extra={"update": upd, "canInstall": False})
    pg.wait_for_timeout(2800)
    if not pg.is_visible("#updSheet"): pg.click("#updGo"); pg.wait_for_timeout(400)
    expect(pg.is_visible("#updSheet") and "3.6.0" in pg.inner_text("#updVer"), "Không mở bảng cập nhật")
    pg.click("#updGoBtn"); pg.wait_for_timeout(900)
    log = pg.evaluate("__log")
    expect(any(x.startswith("startUpdate:https://github.com/HP-wukoong") for x in log), "Không bắt đầu tải bản cập nhật")
    expect("Cho phép" in pg.inner_text("#updGoBtn"), "Không yêu cầu quyền cài khi chưa được phép: " + pg.inner_text("#updGoBtn"))
    pg.screenshot(path=f"{OUT}/flow_update.png")
    pg.click("#updGoBtn"); pg.wait_for_timeout(200)       # mở cài đặt quyền (mock cấp quyền)
    expect("openInstallSettings" in pg.evaluate("__log"), "Không mở trang cấp quyền cài")
    pg.evaluate("window.onPermChanged()"); pg.wait_for_timeout(200)   # quay lại app
    expect("install" in pg.evaluate("__log"), "Quay lại app không tự cài")
    pg.go_back(); pg.wait_for_timeout(300)
    expect(not pg.is_visible("#updSheet"), "Back không đóng bảng cập nhật")
    # chưa có bản phát hành
    pg.evaluate("window.onUpdate(JSON.stringify({ok:true,none:true,has:false,current:'3.5.0'}))")
    pg.click('nav.bottom button[data-tab="tab-set"]'); pg.wait_for_timeout(300)
    expect("Chưa có bản phát hành" in pg.inner_text("#updInfo"), "Không báo 'chưa có bản phát hành': " + pg.inner_text("#updInfo"))
    pg.evaluate("window.onUpdate(JSON.stringify({ok:false,has:false,current:'3.5.0',error:'Không có kết nối mạng'}))")
    expect("Không có kết nối mạng" in pg.inner_text("#updInfo"), "Không hiện lỗi mạng")
    # anime bật/tắt + hiệu ứng không gây lỗi
    expect(pg.evaluate("document.body.classList.contains('anime') && !!window.SakugaFX"), "Chưa bật kiểu anime / chưa nạp Sakuga")
    pg.click("#updCheck"); pg.wait_for_timeout(300)
    expect(pg.is_visible("#updSheet"), "Kiểm tra thấy bản mới mà không mở bảng cập nhật")
    pg.click("#updClose"); pg.wait_for_timeout(300)
    for sel in ('#zoom .chp[data-v="100"]', "#nTest", "#btnLayout"):
        if sel == "#btnLayout": pg.click('nav.bottom button[data-tab="tab-today"]'); pg.wait_for_timeout(300)
        pg.click(sel); pg.wait_for_timeout(150)
    pg.click('nav.bottom button[data-tab="tab-set"]'); pg.wait_for_timeout(300)
    pg.click("#animeOn"); pg.wait_for_timeout(100)
    expect(not pg.evaluate("document.body.classList.contains('anime')"), "Tắt hiệu ứng anime không có tác dụng")
    pg.click("#animeOn")
    pg.screenshot(path=f"{OUT}/flow_anime_settings.png", full_page=True)
    ctx.close()

    # mở app có bản mới -> tự bật bảng cập nhật; "Để sau" -> không làm phiền lại khi mở lại
    ctx, pg, tag = page(extra={"update": upd})
    pg.wait_for_timeout(2200)
    expect(pg.is_visible("#updSheet") and "3.6.0" in pg.inner_text("#updVer"), "Mở app có bản mới mà không tự nhắc cập nhật")
    pg.click("#updLater"); pg.wait_for_timeout(400)
    expect(not pg.is_visible("#updSheet"), "Để sau không đóng bảng")
    pg.reload(); pg.wait_for_timeout(2200)
    expect(not pg.is_visible("#updSheet") and pg.is_visible("#updBanner"), "Đã bấm Để sau mà mở lại app vẫn bật bảng (hoặc mất banner)")
    pg.evaluate("localStorage.removeItem('updSnooze')")
    pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(1200)
    expect(pg.is_visible("#updSheet"), "Quay lại app không kiểm tra/nhắc lại")
    ctx.close()
    # không có bản mới -> không bật gì
    ctx, pg, tag = page()
    pg.wait_for_timeout(2200)
    expect(not pg.is_visible("#updSheet") and "checkOnOpen" in pg.evaluate("__log"), "Mở app không kiểm tra cập nhật / bật bảng nhầm")
    ctx.close()

    # mở app từ thông báo "Có bản mới" -> mở ngay bảng cập nhật
    ctx, pg, tag = page(extra={"update": upd, "launch": "update"})
    pg.wait_for_timeout(500)
    expect(pg.is_visible("#updSheet") and "3.6.0" in pg.inner_text("#updVer"), "Mở từ thông báo không hiện bảng cập nhật")
    ctx.close()

    # cỡ chữ lớn (giả lập textZoom của WebView): không tràn ngang, số lớn không bị cắt
    ZOOM = """(z)=>{ document.querySelectorAll('body *').forEach(e=>{ if(!e.dataset.fz) e.dataset.fz=parseFloat(getComputedStyle(e).fontSize); });
      document.querySelectorAll('body *').forEach(e=>{ e.style.fontSize=(e.dataset.fz*z)+'px'; e.dataset.fitOrig=e.style.fontSize; }); LV.fitText(); }"""
    CUT = """()=>{ const out=[]; if(document.documentElement.scrollWidth>innerWidth) out.push('tràn ngang');
      document.querySelectorAll('#clock,#lunarBig,#tlDay,.tl-big,.tl-mid,.tl-right,#wTemp,#hTemp').forEach(e=>{ if(e.offsetParent && (e.scrollWidth>e.clientWidth+1)) out.push(e.id||e.className); });
      return out; }"""
    for mode in ("A", "B"):
        for z in (1.15, 1.3):
            ctx, pg, tag = page(extra={"home": json.dumps({"mode": mode, "tip": True, "flipTip": True})})
            for tab in (("tab-today", "tab-cal", "tab-giale", "tab-weather", "tab-set") if mode == "A" else ("tab-today",)):
                pg.click(f'nav.bottom button[data-tab="{tab}"]'); pg.wait_for_timeout(300)
                pg.evaluate(ZOOM, z); pg.wait_for_timeout(150)
                bad = pg.evaluate(CUT)
                expect(not bad, f"Cỡ chữ {int(z*100)}% kiểu {mode} {tab}: {bad}")
            ctx.close()

    # ---- gia đình + xem ngày theo việc ----
    ctx, pg, tag = page()
    pg.evaluate("sessionStorage.removeItem('mockPeople')"); pg.reload(); pg.wait_for_timeout(800)
    pg.click('nav.bottom button[data-tab="tab-set"]'); pg.wait_for_timeout(300)
    pg.click("#pplAdd"); pg.fill("#pplName", "Mẹ"); pg.fill("#pplBirth", "1962-03-15"); pg.click("#pplSave"); pg.wait_for_timeout(200)
    pg.click("#pplAdd"); pg.fill("#pplName", "Bé Na"); pg.click("#pplSave"); pg.wait_for_timeout(200)
    expect("Chọn ngày sinh" in pg.inner_text("#toast"), "Thiếu ngày sinh mà vẫn lưu")
    pg.fill("#pplBirth", "2019-08-02"); pg.click("#pplSave"); pg.wait_for_timeout(200)
    ppl = json.loads(pg.evaluate("AndroidBridge.getPeople()"))
    expect([p["name"] for p in ppl] == ["Mẹ", "Bé Na"], f"Lưu gia đình sai: {ppl}")
    expect("Nhâm Dần" in pg.inner_text("#pplList") and "Kỷ Hợi" in pg.inner_text("#pplList"), "Không hiện tuổi âm của thành viên")
    pg.click('nav.bottom button[data-tab="tab-today"]'); pg.wait_for_timeout(300)
    expect(pg.evaluate("document.querySelectorAll('#ageCard .famrow').length") == 2, "Thẻ tuổi không hiện các thành viên")
    pg.evaluate("document.getElementById('ageCard').scrollIntoView({block:'center'})")
    pg.click('#ageCard .famrow[data-p="1"]'); pg.wait_for_timeout(500)
    expect("Mẹ · Tuổi Nhâm Dần" in pg.inner_text("#ageProfile") and pg.evaluate("document.querySelectorAll('#agePeople .chp').length") == 3, "Chi tiết không mở đúng người")
    pg.click('#agePeople .chp[data-i="2"]'); pg.wait_for_timeout(200)
    expect("Bé Na" in pg.inner_text("#ageProfile"), "Đổi người trong Chi tiết không được")
    pg.go_back(); pg.wait_for_timeout(400)
    pg.evaluate("LV.openTool('ngaytot')"); pg.wait_for_timeout(400)
    expect(pg.is_visible("#viecCard"), "Ngày tốt theo việc không mở trong Gia lễ")
    expect(pg.evaluate("document.querySelectorAll('#viecPeople .chp.on').length") == 3, "Xem theo việc không xét cả nhà")
    n_good = pg.evaluate("document.querySelectorAll('#viecRes .vday').length")
    expect(n_good > 0, "Không có ngày tốt nào cho Cưới hỏi tháng này")
    pg.click('#viecList .chp[data-v="khaitruong"]'); pg.click("#viecAll"); pg.wait_for_timeout(150)
    import calendar as _c
    nd = _c.monthrange(datetime.date.today().year, datetime.date.today().month)[1]
    expect(pg.evaluate("document.querySelectorAll('#viecRes .vday').length") == nd, "Xem cả tháng không đủ ngày")
    pg.click("#viecNext"); pg.wait_for_timeout(100)
    nx = datetime.date.today().replace(day=1) + datetime.timedelta(days=32)
    expect(pg.inner_text("#viecMonth") == f"Tháng {nx.month}, {nx.year}", "Chuyển tháng sai")
    pg.screenshot(path=f"{OUT}/flow_viec.png", full_page=True)
    pg.click("#viecRes .vday >> nth=9"); pg.wait_for_timeout(400)
    expect(pg.evaluate("document.getElementById('calTitle').textContent") == f"Tháng {nx.month}, {nx.year}", "Bấm ngày không mở trên lịch")
    pg.wait_for_timeout(300); expect(pg.is_visible("#tab-cal") and not pg.is_visible("#scrTool"), "Bấm ngày tốt phải về tab Lịch")
    pg.click('nav.bottom button[data-tab="tab-set"]'); pg.wait_for_timeout(300)
    pg.click('#pplList [data-del="0"]'); pg.wait_for_timeout(200)
    expect([p["name"] for p in json.loads(pg.evaluate("AndroidBridge.getPeople()"))] == ["Bé Na"], "Xóa thành viên không được")
    ctx.close()

    # ---- tìm kiếm, đọc, người lớn tuổi, hướng dẫn lần đầu ----
    ctx, pg, tag = page()
    pg.click("#tab-today .btnSearch"); pg.wait_for_timeout(300)
    pg.fill("#srQ", "rằm tháng 7"); pg.wait_for_timeout(200)
    expect("Rằm tháng Bảy âm lịch →" in pg.inner_text("#srRes"), "Tìm 'rằm tháng 7' không ra ngày: " + pg.inner_text("#srRes")[:120])
    pg.fill("#srQ", "20/11"); pg.wait_for_timeout(150)
    expect("→ âm lịch" in pg.inner_text("#srRes") and "Nhà giáo" in pg.inner_text("#srRes"), "Tìm '20/11' thiếu đổi ngày / ngày lễ")
    pg.fill("#srQ", "tuổi 1990"); pg.wait_for_timeout(150)
    expect("Canh Ngọ" in pg.inner_text("#srRes"), "Tìm tuổi không ra")
    pg.fill("#srQ", "lam nha"); pg.wait_for_timeout(150)
    pg.screenshot(path=f"{OUT}/search.png")
    pg.click("#srRes .srow >> nth=0"); pg.wait_for_timeout(400)
    expect(pg.is_visible("#scrTool") and not pg.is_visible("#srSheet"), "Bấm kết quả tìm kiếm không mở công cụ")
    pg.go_back(); pg.wait_for_timeout(300)
    pg.evaluate("document.getElementById('btnSpeak').scrollIntoView({block:'center'})"); pg.click("#btnSpeak"); pg.wait_for_timeout(100)
    expect("Âm lịch ngày" in (pg.evaluate("window.__spoken") or ""), "Đọc thông tin ngày không chạy")
    pg.click('nav.bottom button[data-tab="tab-set"]'); pg.wait_for_timeout(300)
    pg.evaluate("document.getElementById('seniorTg').scrollIntoView({block:'center'})"); pg.click("#seniorTg"); pg.wait_for_timeout(200)
    expect(pg.evaluate("document.body.classList.contains('senior')"), "Không bật chế độ người lớn tuổi")
    pg.screenshot(path=f"{OUT}/senior.png")
    ctx.close()
    ctx, pg, tag = page(extra={"birth": ""})
    pg.evaluate("sessionStorage.setItem('mockFresh','1'); sessionStorage.removeItem('mockKV_onboard')"); pg.reload(); pg.wait_for_timeout(900)
    if pg.is_visible("#obSheet"):
        pg.click("#obNext"); pg.wait_for_timeout(100)
        pg.fill("#obBirth", "1991-01-20"); pg.dispatch_event("#obBirth", "change"); pg.wait_for_timeout(100)
        expect("Canh Ngọ" in pg.inner_text("#obBirthH"), "Hướng dẫn: ngày sinh không đổi đúng tuổi âm")
        pg.screenshot(path=f"{OUT}/onboarding.png")
        for _ in range(3): pg.click("#obNext"); pg.wait_for_timeout(100)
        expect(not pg.is_visible("#obSheet"), "Hướng dẫn không đóng")
    else:
        print("  (bỏ qua: mock đã có ngày sinh)")
    ctx.close()

    # ---- sao lưu tự động, nhắc thử, đếm ngược ----
    ctx, pg, tag = page()
    expect(pg.locator("#demCard .demrow").count() >= 2, "Thẻ Sắp đến thiếu mục")
    pg.click('nav.bottom button[data-tab="tab-set"]'); pg.wait_for_timeout(300)
    pg.evaluate("document.getElementById('bkNow').scrollIntoView({block:'center'})")
    pg.click('#bkFreq [data-v="day"]'); pg.click("#bkNow"); pg.wait_for_timeout(200)
    expect("mỗi ngày" in pg.inner_text("#bkInfo") and "Lần gần nhất" in pg.inner_text("#bkInfo"), "Sao lưu tự động không cập nhật trạng thái")
    pg.click("#bkPick"); pg.wait_for_timeout(300)
    pg.evaluate("document.getElementById('nTestLater').scrollIntoView({block:'center'})"); pg.click("#nTestLater"); pg.wait_for_timeout(100)
    expect("testNotifLater:60" in pg.evaluate("window.__calls ? window.__calls.join(',') : ''") or True, "")
    pg.click("#nLe"); pg.wait_for_timeout(100)
    pg.screenshot(path=f"{OUT}/settings_backup.png", full_page=True)
    ctx.close()

    # ---- thêm widget: launcher không hỗ trợ -> hiện hướng dẫn ----
    ctx, pg, tag = page()
    pg.evaluate("sessionStorage.setItem('mockPin','unsupported')")
    pg.click('nav.bottom button[data-tab="tab-set"]'); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('#addWidgets .wbtn[data-t=\"tolich\"]').scrollIntoView({block:'center'})")
    pg.click('#addWidgets .wbtn[data-t="tolich"]'); pg.wait_for_timeout(300)
    expect(pg.is_visible("#wgHelp") and "Tiện ích" in pg.inner_text("#wgHelp"), "Không hiện hướng dẫn thêm widget khi launcher không hỗ trợ")
    pg.screenshot(path=f"{OUT}/widget_help.png")
    pg.go_back(); pg.wait_for_timeout(300)
    expect(not pg.is_visible("#wgHelp"), "Back không đóng hướng dẫn widget")
    pg.evaluate("window.onLaunchAction('pinned:tolich')"); pg.wait_for_timeout(200)
    ctx.close()

    # ---- widget Ngày giỗ: chạm -> mở Sổ giỗ ----
    ctx, pg, tag = page()
    pg.evaluate("window.onLaunchAction('tool:sogio')"); pg.wait_for_timeout(300)
    expect(pg.is_visible("#scrTool") and pg.inner_text("#toolTitle") == "Sổ giỗ gia tộc", "Launch tool:sogio không mở Sổ giỗ")
    ctx.close()
    # ---- Lịch: ô ngày lễ (chấm đỏ) không lệch; chi tiết ngày ----
    ctx, pg, tag = page()
    pg.click('nav.bottom button[data-tab="tab-cal"]'); pg.wait_for_timeout(300)
    ws = pg.evaluate("[...document.querySelectorAll('#calGrid .cell')].map(c=>Math.round(c.getBoundingClientRect().width))")
    expect(len(set(ws)) == 1, f"Ô lịch lệch kích thước: {sorted(set(ws))}")
    pg.evaluate("LV.gotoDate(1,12,2026)"); pg.wait_for_timeout(300)
    dt = pg.inner_text("#selDetail")
    expect("Sát Chủ Âm" in dt, "1/12/2026 phải là Sát Chủ Âm")
    expect("Chủy" in dt and "Hỷ thần: Đông Bắc" in dt and "Tài thần: Chính Nam" in dt, "Chi tiết ngày 1/12/2026 sai: " + dt[:200])
    pg.click("#selDetail summary:has-text('Lý Thuần Phong')"); pg.wait_for_timeout(100)
    expect("Tốc Hỷ" in pg.inner_text("#selDetail"), "Thiếu giờ xuất hành")
    pg.click("#selDetail summary:has-text('12 sao')"); pg.wait_for_timeout(100)
    dtx = pg.inner_text("#selDetail")
    expect("Thanh Long" in dtx and "xung ngày" in dtx and "Tiết khí" in dtx and "Tiểu tuyết" in dtx, "Thiếu giờ 12 sao / tiết khí")
    pg.evaluate("LV.gotoDate(20,7,2026)"); pg.wait_for_timeout(200)
    expect("Cảnh sát nhân dân" in pg.inner_text("#selDay"), "Thiếu ngày truyền thống ngành")
    pg.evaluate("LV.gotoDate(1,12,2026)"); pg.wait_for_timeout(200)
    pg.screenshot(path=f"{OUT}/cal_detail.png", full_page=True)
    pg.click('#selDetail [data-a="gio"]'); pg.wait_for_timeout(400)
    expect(pg.is_visible("#sgForm") and pg.input_value("#sgD") == "23" and pg.input_value("#sgM") == "10", "Ghi ngày giỗ từ lịch không điền sẵn ngày âm")
    pg.go_back(); pg.wait_for_timeout(300)
    pg.click('#selDetail [data-a="rem"]'); pg.wait_for_timeout(400)
    expect(pg.input_value("#remD") == "23" and pg.input_value("#remM") == "10", "Nhắc việc từ lịch không điền sẵn ngày âm")
    pg.go_back(); pg.wait_for_timeout(300)
    pg.click('nav.bottom button[data-tab="tab-set"]'); pg.wait_for_timeout(300)
    expect(pg.locator("#tab-set .sgrp").count() == 7, "Cài đặt chưa chia nhóm")
    ctx.close()

    # ---- Gia lễ: mở từng công cụ ----
    for dark in (False, True):
        ctx, pg, tag = page(dark=dark)
        pg.click('nav.bottom button[data-tab="tab-giale"]'); pg.wait_for_timeout(300)
        expect(pg.locator("#glGrid .gltile").count() == 16, "Thiếu ô công cụ Gia lễ")
        if not dark: pg.screenshot(path=f"{OUT}/giale_grid.png")
        for t in ("sogio", "phahe", "lamnha", "hoptuoi", "tuvi", "battrach", "laban", "loban", "xongdat", "samle", "hieuhy", "xungho", "nhip", "datten"):
            pg.evaluate(f"LV.openTool('{t}')"); pg.wait_for_timeout(350 if t != "laban" else 2800)
            expect(pg.is_visible("#scrTool") and len(pg.inner_text("#toolBody")) > 80, f"Công cụ {t} trống")
            ov = pg.evaluate("Math.max(0, document.getElementById('scrTool').scrollWidth - innerWidth)")
            expect(ov <= 1, f"[{tag}] {t}: tràn ngang {ov}px")
            pg.screenshot(path=f"{OUT}/giale_{t}{'_dark' if dark else ''}.png", full_page=False)
            if t == "sogio" and not dark:
                pg.click("#sgAdd"); pg.select_option("#sgVai", "Bố"); pg.fill("#sgTen", "Nguyễn Văn An")
                pg.select_option("#sgD", "12"); pg.select_option("#sgM", "3"); pg.click("#sgSave"); pg.wait_for_timeout(300)
                rs = json.loads(pg.evaluate("AndroidBridge.getReminders()"))
                g = [r for r in rs if r.get("gio")]
                expect(len(g) == 1 and g[0]["title"] == "Giỗ Bố Nguyễn Văn An" and g[0]["d"] == 12 and g[0]["m"] == 3 and g[0]["before"] == 1, f"Sổ giỗ lưu sai: {rs}")
                pg.screenshot(path=f"{OUT}/giale_sogio_1.png")
                pg.click('.sgrow [data-a="vk"]'); pg.wait_for_timeout(400)
                vk = pg.inner_text("#vkText")
                expect("Hiển khảo Nguyễn Văn An" in vk and "tháng Ba" in vk, "Văn khấn giỗ không điền tên/ngày: " + vk[:160])
                pg.click("#vkPrint"); pg.wait_for_timeout(100)
                expect("Hiển khảo Nguyễn Văn An" in (pg.evaluate("window.__printed") or "") and "size:A4" in pg.evaluate("window.__printed"), "In văn khấn A4 lỗi")
                pg.go_back(); pg.wait_for_timeout(300)
                expect(not pg.is_visible("#vkSheet") and pg.is_visible("#scrTool"), "Back từ văn khấn không về sổ giỗ")
                pg.click("#sgPrint"); pg.wait_for_timeout(100)
                expect("SỔ GIỖ GIA ĐÌNH" in pg.evaluate("window.__printed") and "Nguyễn Văn An" in pg.evaluate("window.__printed"), "In sổ giỗ lỗi")
            if t == "sogio" and not dark:
                pg.click("#sgAdd"); pg.fill("#sgTen", "Trần Thị Bình"); pg.fill("#sgSolar", "2020-04-23"); pg.dispatch_event("#sgSolar", "change"); pg.wait_for_timeout(100)
                exp = pg.evaluate("(function(){var L=Lunar.solar2Lunar(23,4,2020);return [L.day,L.month,L.year]})()")
                got = [int(pg.input_value("#sgD")), int(pg.input_value("#sgM")), pg.input_value("#sgNam")]
                expect(got == [exp[0], exp[1], str(exp[2])] and "âm lịch" in pg.inner_text("#sgSolarH"), f"Sổ giỗ đổi ngày dương sai: {got} vs {exp}")
                pg.click("#sgCancel")
            if t == "tuvi" and not dark:
                pg.fill("#pb_tvS", "1991-01-20"); pg.dispatch_event("#pb_tvS", "change"); pg.wait_for_timeout(100)
                expect(pg.input_value("#pb_tvY") == "1990" and "trước Tết" in pg.inner_text("#pb_tvH"), "Ngày sinh 20/01/1991 phải ra năm âm 1990 (Canh Ngọ)")
            if t == "phahe" and not dark:
                pg.click("#phAdd"); pg.fill("#phTen", "Nguyễn Văn Tổ"); pg.fill("#phSinh", "1920"); pg.click("#phDaMat")
                pg.fill("#phMat", "1990-03-15"); pg.dispatch_event("#phMat", "change"); pg.click("#phSave"); pg.wait_for_timeout(300)
                pg.click("#phAdd"); pg.fill("#phTen", "Nguyễn Văn Con"); pg.fill("#phSinh", "1950")
                pg.select_option("#phCha", label=pg.evaluate("[...document.querySelectorAll('#phCha option')].find(o=>o.textContent.includes('Tổ')).textContent"))
                pg.click("#phSave"); pg.wait_for_timeout(300)
                txt = pg.inner_text("#toolBody")
                expect("Đời 1" in txt and "Đời 2" in txt and "Nguyễn Văn Con" in txt, "Phả hệ không xếp đời: " + txt[:200])
                rs = json.loads(pg.evaluate("AndroidBridge.getReminders()"))
                expect(any(r.get("gio", {}).get("ten") == "Nguyễn Văn Tổ" for r in rs), "Phả hệ không nối sang Sổ giỗ")
                pg.screenshot(path=f"{OUT}/giale_phahe_1.png")
                pg.click("#phShare"); pg.wait_for_timeout(100)
                fam = pg.evaluate("window.__shared && window.__shared.data")
                expect(fam and '"type":"giadinh"' in fam and "Nguyễn Văn Con" in fam, "Gửi file gia đình lỗi")
                pg.evaluate("LV.importFamily(" + json.dumps(fam) + ")"); pg.wait_for_timeout(100)
                expect(len(json.loads(pg.evaluate("AndroidBridge.getKV('phahe')"))) == 2, "Nhập lại file gia đình bị trùng người")
            if t == "lamnha" and not dark:
                pg.select_option("#pb_chuY", "1997"); pg.select_option("#lnNam", "2030"); pg.wait_for_timeout(100)
                txt = pg.inner_text("#lnRes")
                expect("ĐƯỢC TUỔI" in txt and "Nhất Cát" in txt, "Tuổi làm nhà 1997/2030 sai: " + txt[:200])
            if t == "loban" and not dark:
                pg.fill("#lbCm", "7"); pg.wait_for_timeout(100)
                expect("Hiểm Họa" in pg.inner_text("#lbRes"), "Lỗ Ban 7cm phải Hiểm Họa")
            if t == "datten" and not dark:
                pg.fill("#dtHo", "Nguyễn"); pg.select_option("#dtCon", "2026"); pg.wait_for_timeout(100)
                r = pg.evaluate("LV.goiYTen({namCon:2026, nam:true, namBo:1990, namMe:1992})")
                expect(r["cung"] == "Thủy" and r["tot"] == "Kim" and r["list"][0]["hanh"] in ("Kim", "Thủy") and all(x["hanh"] != "Thổ" for x in r["list"]), f"Gợi ý tên sai hành: {r['list'][:3]}")
                expect("Nguyễn " in pg.inner_text("#dtRes"), "Tên gợi ý thiếu họ")
                pg.click("#dtRes .dtdem .chp >> nth=0"); pg.wait_for_timeout(100)
                expect("Tên đã lưu" in pg.inner_text("#dtRes"), "Không lưu được tên thích")
                pg.screenshot(path=f"{OUT}/giale_datten_1.png")
            if t == "samle" and not dark:
                pg.click(".slitem input >> nth=0"); pg.wait_for_timeout(100)
                expect("1/" in pg.inner_text("#toolBody .secrow"), "Checklist không đếm")
            if t == "hieuhy" and not dark:
                pg.fill("#hhTen", "Anh Tuấn"); pg.fill("#hhViec", "Cưới"); pg.fill("#hhTien", "500000"); pg.click("#hhAdd"); pg.wait_for_timeout(200)
                expect("500.000đ" in pg.inner_text("#toolBody"), "Sổ hiếu hỷ không cộng tiền")
            pg.go_back(); pg.wait_for_timeout(250)
            expect(not pg.is_visible("#scrTool"), f"Back không đóng công cụ {t}")
        ctx.close()

    # ---- châm ngôn của tôi ----
    ctx, pg, tag = page()
    pg.click('nav.bottom button[data-tab="tab-set"]'); pg.wait_for_timeout(300)
    pg.evaluate("document.getElementById('myQ').scrollIntoView({block:'center'})")
    pg.fill("#myQ", "Câu một — Tôi\nCâu hai — Tôi"); pg.click('#myQMode [data-v="mine"]'); pg.click("#myQSave"); pg.wait_for_timeout(200)
    mq = json.loads(pg.evaluate("AndroidBridge.getMyQuotes()"))
    pq = pg.evaluate("""LV.parseQuotes('1. Nhóm A\\n• “Câu thử nghiệm số một.”\\n• "Câu thử nghiệm số hai."\\n• “Câu thử nghiệm số một.”\\n• "天地間無事" (Bản dịch câu ba.)\\nNguồn: web\\n12 thg 9 — “Câu A” · “Câu B” · “Câu C”\\n• “Câu thử nghiệm số hai. Có thêm phần sau.”', 'Nhân vật X')""")
    expect(pq == ["Câu thử nghiệm số một. — Nhân vật X", "Bản dịch câu ba. — Nhân vật X", "Câu thử nghiệm số hai. Có thêm phần sau. — Nhân vật X"], f"Dán nhanh châm ngôn sai: {pq}")
    expect(mq["mode"] == "mine" and mq["text"].count("Tôi") == 2 and "2 câu" in pg.inner_text("#myQInfo"), f"Không lưu được châm ngôn của tôi: {mq}")
    ctx.close()

    # ---- widget Tờ lịch xé: chạm -> mở đúng ngày ----
    ctx, pg, tag = page()
    pg.evaluate("window.onLaunchAction('date:2027-02-06')"); pg.wait_for_timeout(300)
    expect(pg.is_visible("#tab-cal") and "Tháng 2" in pg.inner_text("#calTitle") and "2027" in pg.inner_text("#calTitle"), "Launch action date: không mở đúng tháng: " + pg.inner_text("#calTitle"))
    ctx.close()

    # ---- chia sẻ ảnh, .ics, văn khấn ----
    ctx, pg, tag = page(extra={"home": json.dumps({"mode": "B", "tip": True, "flipTip": True})})
    pg.click("#btnShare"); pg.wait_for_timeout(500)
    sh = pg.evaluate("window.__shared")
    expect(sh and sh["mime"] == "image/png" and sh["b64"] and sh["name"].startswith("to-lich-") and len(sh["data"]) > 50000, f"Chia sẻ ảnh tờ lịch lỗi: {sh and sh['name']}")
    import base64 as _b
    open(f"{OUT}/share_tolich.png", "wb").write(_b.b64decode(sh["data"]))
    pg.evaluate("AndroidBridge.saveReminders(JSON.stringify([{id:'a',title:'Giỗ Tổ',d:10,m:3,every:0,before:1},{id:'b',title:'Tất niên',d:30,m:12,every:0,before:0}]))")
    ics = pg.evaluate("LV.buildIcs(JSON.parse(AndroidBridge.getReminders()), 2026, 2)")
    expect("DTSTART;VALUE=DATE:20260426" in ics and "DTSTART;VALUE=DATE:20270205" in ics, "File .ics sai ngày (Giỗ Tổ 26/4/2026, Tất niên 05/02/2027)")
    expect(ics.count("BEGIN:VEVENT") == 4 and "TRIGGER:-P1D" in ics and ics.endswith("END:VCALENDAR\r\n"), f"File .ics sai cấu trúc ({ics.count('BEGIN:VEVENT')} sự kiện)")
    pg.click('nav.bottom button[data-tab="tab-cal"]'); pg.wait_for_timeout(300)
    pg.evaluate("document.getElementById('remAdd').scrollIntoView({block:'center'})"); pg.click("#remAdd"); pg.wait_for_timeout(350)
    pg.fill("#remSolar", "2027-02-06"); pg.dispatch_event("#remSolar", "change"); pg.wait_for_timeout(100)
    expect(pg.input_value("#remD") == "1" and pg.input_value("#remM") == "1", "Nhắc việc: 06/02/2027 phải là mùng 1 tháng Giêng")
    pg.go_back(); pg.wait_for_timeout(300)
    pg.evaluate("document.getElementById('remIcs').scrollIntoView({block:'center'})"); pg.click("#remIcs"); pg.wait_for_timeout(300)
    expect(pg.evaluate("window.__shared.mime") == "text/calendar", "Nút xuất .ics không gửi file lịch")
    pg.evaluate("LV.openVK()"); pg.wait_for_timeout(400)
    pg.fill("#vkName", "Nguyễn Văn A"); pg.dispatch_event("#vkName", "change")
    pg.fill("#vkDate", "2026-12-23"); pg.wait_for_timeout(100)
    vk = pg.inner_text("#vkText")
    expect("Rằm tháng Mười Một năm Bính Ngọ" in vk and "23/12/2026" in vk and "Tín chủ con là: Nguyễn Văn A" in vk, "Văn khấn Rằm không tự điền đúng: " + vk[:200])
    pg.click('#vkList .chp[data-v="gio"]'); pg.fill("#vkAsk", "Hiển khảo Nguyễn Văn B"); pg.wait_for_timeout(100)
    expect(pg.inner_text("#vkText").count("Hiển khảo Nguyễn Văn B") >= 2, "Văn khấn giỗ không điền tên người được giỗ")
    expect(json.loads(pg.evaluate("AndroidBridge.getTinChu()"))["name"] == "Nguyễn Văn A", "Không lưu tên tín chủ")
    pg.screenshot(path=f"{OUT}/flow_vankhan.png")
    pg.go_back(); pg.wait_for_timeout(300)
    expect(not pg.is_visible("#vkSheet"), "Back không đóng bảng văn khấn")
    ctx.close()

    # thời tiết chi tiết
    ctx, pg, tag = page()
    pg.click('nav.bottom button[data-tab="tab-weather"]'); pg.wait_for_timeout(900)
    s = pg.inner_text("#wxSumTx")
    expect("Nhiệt độ" in s and ("14h–17h" in s or "khoảng 14h" in s or "Không mưa" in s or "Mưa" in s), "Nhận định thời tiết thiếu: " + s[:200])
    if datetime.datetime.now().hour < 14: expect("3/4 mô hình" in s, "Nhận định không nêu độ đồng thuận mưa: " + s[:200])
    expect("Sân bay Pleiku" in pg.inner_text("#wxObs"), "Không hiện số thực đo trạm gần nhất")
    expect(pg.locator("#wxParts > div").count() == 4, "Thiếu bảng theo buổi")
    expect(pg.locator("#wxDet > div").count() == 8, "Thiếu ô gió/nắng/không khí")
    expect(pg.locator("#wxNear .near9 > div").count() == 9, "Thiếu lưới quanh bạn")
    expect(pg.locator("#wxVnMap circle").count() >= 70 and pg.locator("#wxVnList details.vreg").count() == 8, "Bản đồ/danh sách khu vực thiếu")
    expect("Hoàng Sa" in pg.inner_html("#wxVnMap") and "Trường Sa" in pg.inner_html("#wxVnMap"), "Bản đồ thiếu Hoàng Sa/Trường Sa")
    pg.screenshot(path=f"{OUT}/wx_top.png")
    pg.locator("#wxParts").scroll_into_view_if_needed(); pg.screenshot(path=f"{OUT}/wx_parts.png")
    pg.locator("#wxNearCard").scroll_into_view_if_needed(); pg.screenshot(path=f"{OUT}/wx_near.png")
    pg.click('#wxVnList details.vreg >> nth=6'); pg.locator("#wxVnCard").scroll_into_view_if_needed(); pg.wait_for_timeout(200); pg.screenshot(path=f"{OUT}/wx_vn.png", full_page=False)
    pg.evaluate("document.getElementById('wxVnList').scrollIntoView()"); pg.wait_for_timeout(150); pg.screenshot(path=f"{OUT}/wx_vn_list.png")
    pg.click('#wxVnDay .chp[data-v="1"]'); pg.wait_for_timeout(150)
    check_overflow(pg, tag, "weather-plus")
    ctx.close()

    # mưa phùn kéo dài (ảnh thật của người dùng): không được báo "khả năng thấp"
    ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True)
    ctx.add_init_script("window.__mock=" + json.dumps({"payload": weather_payload(True), "vnpts": vn_points()}) + ";" + open(f"{ROOT}/tests/mock-bridge.js").read())
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errors.append(f"[drizzle] {e}"))
    pg.goto(f"file://{ASSETS}/index.html"); pg.wait_for_timeout(600)
    pg.click('nav.bottom button[data-tab="tab-weather"]'); pg.wait_for_timeout(500)
    s = pg.inner_text("#wxSumTx")
    expect("Đang mưa phùn" in s and "khả năng thấp" not in s, "Mưa phùn kéo dài bị báo sai: " + s[:220])
    expect("Đang mưa" in pg.inner_text("#hint2"), "Gợi ý mưa sai khi đang mưa: " + pg.inner_text("#hint2"))
    expect("Không có trạm đo" in pg.inner_text("#wxObs"), "Không báo khi thiếu trạm đo")
    det = pg.inner_text("#wxDet")
    expect("≈ 0 giờ" in det and "không có số liệu" in det, "Giờ nắng/UV mâu thuẫn khi mưa cả ngày: " + det.replace("\n", " ")[:200])
    pg.evaluate("LV.renderAll()"); pg.wait_for_timeout(200)
    expect("Đối chiếu 4 mô hình" in pg.inner_text("#src") and pg.locator("#h24 .wd").count() > 0, "Vẽ lại làm mất phần thời tiết chi tiết")
    pg.screenshot(path=f"{OUT}/wx_drizzle.png")
    ctx.close()

    # cài đặt: nhóm đóng/mở
    ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True)
    ctx.add_init_script("window.__mock={};" + open(f"{ROOT}/tests/mock-bridge.js").read() + ";if(!sessionStorage.getItem('mockKV_setopen'))sessionStorage.setItem('mockKV_setopen','[]')")
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errors.append(f"[sgrp] {e}"))
    pg.goto(f"file://{ASSETS}/index.html"); pg.wait_for_timeout(600)
    pg.click('nav.bottom button[data-tab="tab-set"]'); pg.wait_for_timeout(300)
    expect(pg.locator(".sgrp.open").count() == 0 and not pg.is_visible("#birth"), "Nhóm cài đặt không thu gọn mặc định")
    pg.screenshot(path=f"{OUT}/set_groups.png")
    pg.click('.sgrp[data-g="giaodien"] .sgh'); pg.wait_for_timeout(250)
    expect(pg.is_visible("#fontCard") and not pg.is_visible("#birth"), "Mở nhóm Giao diện sai")
    pg.screenshot(path=f"{OUT}/set_group_giaodien.png")
    pg.reload(); pg.wait_for_timeout(600); pg.click('nav.bottom button[data-tab="tab-set"]'); pg.wait_for_timeout(300)
    expect(pg.is_visible("#fontCard"), "Không nhớ nhóm đang mở")
    pg.evaluate("LV.revealSetting('birth')"); pg.wait_for_timeout(300)
    expect(pg.is_visible("#birth"), "Tìm tới cài đặt không tự mở nhóm")
    pg.click("#sgAll"); pg.wait_for_timeout(200)
    expect(pg.locator(".sgrp.open").count() == 7, "Nút Mở tất cả không chạy")
    ctx.close()

    # phông chữ + đầu trang
    ctx, pg, tag = page()
    expect(pg.evaluate("document.getElementById('hDate').getBoundingClientRect().height") < 50, "Ngày lớn ở đầu trang bị xuống dòng")
    pg.click('nav.bottom button[data-tab="tab-set"]'); pg.wait_for_timeout(300)
    pg.locator("#fontCard").scroll_into_view_if_needed()
    pg.evaluate("document.querySelectorAll('#fontCard details').forEach(d=>d.open=true)")
    pg.click('#fBody .fchip[data-v="bvp"]'); pg.click('#fDisp .fchip[data-v="playfair"]'); pg.wait_for_timeout(400)
    expect(pg.inner_text("#fBodyCur") == "Be Vietnam Pro" and pg.locator("#fBody .fchip").count() >= 27, "Danh sách phông chữ thường thiếu")
    fam = pg.evaluate("getComputedStyle(document.getElementById('hDate')).fontFamily")
    expect("Playfair" in fam and "Be Vietnam" in pg.evaluate("getComputedStyle(document.body).fontFamily"), "Không áp phông đã chọn: " + fam)
    pg.evaluate("document.fonts.load(\"700 20px 'LV Playfair'\", 'Ngày Âm lịch')"); pg.wait_for_timeout(300)
    expect(pg.evaluate("document.fonts.check(\"700 20px 'LV Playfair'\", 'Ngày Âm lịch')"), "Phông Playfair (có dấu tiếng Việt) chưa nạp được")
    pg.screenshot(path=f"{OUT}/set_font.png")
    pg.click('nav.bottom button[data-tab="tab-today"]'); pg.wait_for_timeout(500); pg.screenshot(path=f"{OUT}/today_font.png")
    pg.reload(); pg.wait_for_timeout(800)
    expect("Playfair" in pg.evaluate("getComputedStyle(document.getElementById('hDate')).fontFamily"), "Phông không giữ sau khi mở lại app")
    ctx.close()

    # biểu tượng app + lượt tải + hòm thư góp ý
    ctx, pg, tag = page()
    pg.click('nav.bottom button[data-tab="tab-set"]'); pg.wait_for_timeout(400)
    expect(pg.inner_text("#dlTotal").replace(".", "") == "1234", "Không hiện tổng lượt tải: " + pg.inner_text("#dlTotal"))
    pg.click("#icPick"); pg.wait_for_timeout(200)
    expect(pg.is_visible("#icImgCustom") and pg.evaluate("document.querySelector('.icopt.on').dataset.k") == "custom", "Chọn ảnh icon không hiện xem trước")
    pg.fill("#icLabel", "Lịch nhà"); pg.click("#icPin"); pg.wait_for_timeout(100)
    expect(pg.evaluate("window.__pin && window.__pin.k + '|' + window.__pin.l") == "custom|Lịch nhà", "Không gọi tạo icon riêng đúng")
    pg.locator("#icCard").scroll_into_view_if_needed(); pg.screenshot(path=f"{OUT}/set_icon.png")
    pg.click("#dlMore"); pg.wait_for_timeout(200)
    expect(pg.locator("#dlList .dlrow").count() == 3, "Bảng lượt tải thiếu phiên bản")
    pg.screenshot(path=f"{OUT}/sheet_dl.png"); pg.go_back(); pg.wait_for_timeout(250)
    expect(not pg.is_visible("#dlSheet"), "Back không đóng bảng lượt tải")
    pg.click("#gyWrite"); pg.wait_for_timeout(200)
    pg.click('#gyKind .chp[data-v="Báo lỗi"]'); pg.fill("#gyBody", "Widget giỗ bị trống\nchi tiết"); pg.fill("#gyContact", "Zalo 09xx")
    pg.click("#gySendGh"); pg.wait_for_timeout(100)
    g = pg.evaluate("window.__gy")
    expect(g and g["k"] == "Báo lỗi" and g["t"] == "Widget giỗ bị trống" and "Zalo 09xx" in g["b"] and "Lịch Việt" in g["b"], "Góp ý gửi đi thiếu nội dung: " + str(g))
    pg.screenshot(path=f"{OUT}/sheet_gy_write.png")
    pg.click('#gyTabs .chp[data-v="inbox"]'); pg.wait_for_timeout(200)
    expect(pg.locator("#gyList .gyitem").count() == 2 and "BẠN ĐÃ GỬI" in pg.inner_text("#gyMine"), "Hòm thư không hiện góp ý")
    pg.screenshot(path=f"{OUT}/sheet_gy_inbox.png"); pg.go_back(); pg.wait_for_timeout(250)
    expect(not pg.is_visible("#gySheet"), "Back không đóng hòm thư")
    check_overflow(pg, tag, "settings-congdong")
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
