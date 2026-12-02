package vn.cuong.lichviet;

import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.graphics.Bitmap;
import java.io.File;
import java.io.FileOutputStream;
import java.util.Calendar;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Kiểm thử trên máy ảo (CI): vẽ mọi widget ở nhiều kích thước, sáng/tối, với dữ liệu mẫu trong bộ nhớ
 * (không ghi đè dữ liệu người dùng), lưu PNG vào thư mục riêng của app để CI kéo về xem.
 */
final class WidgetExport {
    private WidgetExport() {
    }

    static final int[][] SIZES = {{320, 150}, {320, 70}, {400, 250}, {320, 320}, {250, 250}, {250, 160}, {180, 180}, {160, 110}, {110, 48}, {200, 110}};
    static final String[] TYPES = {"clock", "date", "compact", "summaryq", "map", "art", "tolich", "gio"};

    static String sampleWeather() throws Exception {
        Calendar t = Calendar.getInstance();
        JSONObject cur = new JSONObject().put("time", iso(t, true)).put("temperature_2m", 27.4).put("relative_humidity_2m", 78)
                .put("apparent_temperature", 30.1).put("weather_code", 2).put("wind_speed_10m", 9).put("is_day", 1).put("precipitation", 0);
        JSONArray ht = new JSONArray(), hT = new JSONArray(), hc = new JSONArray(), hp = new JSONArray(), hm = new JSONArray(), hd = new JSONArray();
        Calendar h = (Calendar) t.clone();
        h.set(Calendar.MINUTE, 0);
        int[] codes = {2, 2, 3, 61, 63, 61, 3, 2, 1, 0, 0, 1};
        for (int i = 0; i < 48; i++) {
            ht.put(iso(h, true)); hT.put(26 + 4 * Math.sin(i / 4.0)); hc.put(codes[i % codes.length]);
            hp.put(codes[i % codes.length] >= 61 ? 70 : 10); hm.put(codes[i % codes.length] >= 61 ? 1.2 : 0);
            int hr = h.get(Calendar.HOUR_OF_DAY); hd.put(hr >= 6 && hr < 18 ? 1 : 0);
            h.add(Calendar.HOUR_OF_DAY, 1);
        }
        JSONObject hourly = new JSONObject().put("time", ht).put("temperature_2m", hT).put("weather_code", hc)
                .put("precipitation_probability", hp).put("precipitation", hm).put("is_day", hd);
        JSONArray dt = new JSONArray(), dc = new JSONArray(), dx = new JSONArray(), dn = new JSONArray(), dp = new JSONArray();
        Calendar d = (Calendar) t.clone();
        int[] dcode = {2, 61, 3, 0, 80, 95, 1};
        for (int i = 0; i < 7; i++) {
            dt.put(iso(d, false)); dc.put(dcode[i]); dx.put(30 + i % 3); dn.put(23 + i % 2); dp.put(dcode[i] >= 61 ? 80 : 10);
            d.add(Calendar.DAY_OF_MONTH, 1);
        }
        JSONObject daily = new JSONObject().put("time", dt).put("weather_code", dc).put("temperature_2m_max", dx)
                .put("temperature_2m_min", dn).put("precipitation_probability_max", dp);
        return new JSONObject().put("current", cur).put("hourly", hourly).put("daily", daily).toString();
    }

    static String iso(Calendar t, boolean time) {
        String s = t.get(Calendar.YEAR) + "-" + Wg.two(t.get(Calendar.MONTH) + 1) + "-" + Wg.two(t.get(Calendar.DAY_OF_MONTH));
        return time ? s + "T" + Wg.two(t.get(Calendar.HOUR_OF_DAY)) + ":00" : s;
    }

    static String sampleReminders() throws Exception {
        Calendar t = Calendar.getInstance();
        Calendar k = (Calendar) t.clone();
        k.add(Calendar.DAY_OF_MONTH, 1);
        Lunar.Date a = Lunar.fromSolar(k.get(Calendar.DAY_OF_MONTH), k.get(Calendar.MONTH) + 1, k.get(Calendar.YEAR));
        k.add(Calendar.DAY_OF_MONTH, 11);
        Lunar.Date b = Lunar.fromSolar(k.get(Calendar.DAY_OF_MONTH), k.get(Calendar.MONTH) + 1, k.get(Calendar.YEAR));
        return new JSONArray()
                .put(new JSONObject().put("title", "Giỗ Ông nội Nguyễn Văn An").put("d", a.day).put("m", a.month).put("every", 0)
                        .put("gio", new JSONObject().put("vai", "Ông nội").put("ten", "Nguyễn Văn An").put("ben", "noi")))
                .put(new JSONObject().put("title", "Giỗ Bà ngoại Trần Thị Bình").put("d", b.day).put("m", b.month).put("every", 0)
                        .put("gio", new JSONObject().put("vai", "Bà ngoại").put("ten", "Trần Thị Bình").put("ben", "ngoai")))
                .put(new JSONObject().put("title", "Giỗ Bố Lê Văn Cường").put("d", 12).put("m", 3).put("every", 0)
                        .put("gio", new JSONObject().put("vai", "Bố").put("ten", "Lê Văn Cường").put("ben", "noi")))
                .put(new JSONObject().put("title", "Cúng Rằm").put("d", 15).put("m", 1).put("every", 1))
                .toString();
    }

    /** Chạy trên luồng nền; trả về thư mục chứa ảnh. */
    static File run(Context c) {
        File dir = new File(c.getExternalFilesDir(null), "wprev");
        dir.mkdirs();
        for (File f : dir.listFiles() == null ? new File[0] : dir.listFiles()) f.delete();
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        StringBuilder log = new StringBuilder();
        try {
            Wg.capture = true;
            Wg.sampleWx = sampleWeather();
            Wg.sampleRem = sampleReminders();
            for (int night = 0; night < 2; night++) {
                Wg.forceNight = night == 1;
                for (String type : TYPES) {
                    for (int[] sz : SIZES) {
                        Wg.forceDims = sz;
                        Wg.lastBmp = null;
                        String name = type + "_" + sz[0] + "x" + sz[1] + (night == 1 ? "_dark" : "") + ".png";
                        try {
                            WidgetRenderer.Cfg f = new WidgetRenderer.Cfg();
                            f.theme = night == 1 ? "dark" : "light";
                            f.opacity = 85;
                            switch (type) {
                                case "clock": Wg.clock(c, m, 999001, f); break;
                                case "date": Wg.date(c, m, 999001, f); break;
                                case "compact": Wg.compact(c, m, 999001, f); break;
                                case "summaryq": Wg.summary(c, m, 999001, f); break;
                                case "map": Wg.weather(c, m, 999001, f); break;
                                case "art": Wg.month(c, m, 999001, f); break;
                                case "tolich": Wg.tolich(c, m, 999001, 0); break;
                                default: Wg.gio(c, m, 999001); break;
                            }
                            Bitmap b = Wg.lastBmp;
                            if (b == null) { log.append("NOBMP ").append(name).append('\n'); continue; }
                            try (FileOutputStream o = new FileOutputStream(new File(dir, name))) {
                                b.compress(Bitmap.CompressFormat.PNG, 100, o);
                            }
                            log.append("OK ").append(name).append(' ').append(b.getWidth()).append('x').append(b.getHeight()).append('\n');
                        } catch (Throwable e) {
                            log.append("ERR ").append(name).append(' ').append(e).append('\n');
                        }
                    }
                }
            }
        } catch (Throwable e) {
            log.append("FATAL ").append(e).append('\n');
        } finally {
            Wg.capture = false; Wg.forceDims = null; Wg.forceNight = null; Wg.sampleWx = null; Wg.sampleRem = null; Wg.lastBmp = null;
        }
        try (FileOutputStream o = new FileOutputStream(new File(dir, "done.txt"))) {
            o.write(log.toString().getBytes("UTF-8"));
        } catch (Exception ignored) {
        }
        return dir;
    }
}
