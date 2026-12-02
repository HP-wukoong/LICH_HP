package vn.cuong.lichviet;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONObject;

/** Sao lưu / khôi phục cài đặt dạng JSON (không chứa dữ liệu thời tiết, vị trí GPS hay lịch máy). */
public final class SettingsIO {
    private SettingsIO() {
    }

    static String export(Context c) {
        try {
            SharedPreferences p = Weather.prefs(c);
            JSONObject o = new JSONObject();
            o.put("app", "LichViet").put("format", 1).put("version", BuildConfig.VERSION_NAME);
            o.put("birth", Weather.birth(c));
            o.put("model", Weather.model(c));
            o.put("interval", Weather.interval(c));
            o.put("textZoom", p.getInt("textZoom", 100));
            o.put("people", new JSONArray(p.getString("people", "[]")));
            o.put("tinchu", new JSONObject(p.getString("tinchu", "{}")));
            JSONObject kv = new JSONObject();
            for (java.util.Map.Entry<String, ?> e : p.getAll().entrySet())
                if (e.getKey().startsWith("kv_") && e.getValue() instanceof String) kv.put(e.getKey().substring(3), e.getValue());
            o.put("kv", kv);
            o.put("my_quotes", p.getString("my_quotes", "")); o.put("q_mode", p.getString("q_mode", "mix"));
            String home = p.getString("home", null);
            if (home != null) {
                o.put("home", new JSONObject(home));
            }
            o.put("notif", Reminders.notifCfg(c));
            o.put("reminders", new JSONArray(Reminders.raw(c)));
            if (Weather.isFixed(c)) {
                o.put("fixedPlace", new JSONObject().put("name", p.getString("place", ""))
                    .put("lat", Double.parseDouble(p.getString("lat", "0"))).put("lon", Double.parseDouble(p.getString("lon", "0"))));
            }
            // kiểu widget gần nhất (áp cho widget mới)
            String last = p.getString("wcfg_last", null);
            if (last != null) {
                o.put("widgetStyle", new JSONObject(last));
            }
            return o.toString(2);
        } catch (Exception e) {
            CrashLog.note("export: " + e);
            return "";
        }
    }

    /** Trả về thông báo kết quả (tiếng Việt). */
    static String importJson(Context c, String json) {
        try {
            JSONObject o = new JSONObject(json.trim());
            if (!"LichViet".equals(o.optString("app"))) {
                return "Không phải dữ liệu sao lưu của Lịch Việt";
            }
            int n = 0;
            if (o.has("birth")) { Weather.setBirth(c, o.optString("birth")); n++; }
            if (o.has("model")) { Weather.setModel(c, o.optString("model")); n++; }
            if (o.has("interval")) { Weather.setInterval(c, o.optInt("interval", 30)); n++; }
            if (o.has("textZoom")) { setTextZoom(c, o.optInt("textZoom", 100)); n++; }
            JSONObject kv = o.optJSONObject("kv");
            if (kv != null) {
                android.content.SharedPreferences.Editor ed = Weather.prefs(c).edit();
                java.util.Iterator<String> it = kv.keys();
                while (it.hasNext()) { String k = it.next(); if (k.matches("[a-z0-9_]{1,40}")) ed.putString("kv_" + k, kv.optString(k)); }
                ed.apply(); n++;
            }
            if (o.has("my_quotes")) { Quotes.setMine(c, o.optString("my_quotes", ""), o.optString("q_mode", "mix")); n++; }
            if (o.optJSONObject("tinchu") != null) { Weather.prefs(c).edit().putString("tinchu", o.getJSONObject("tinchu").toString()).apply(); n++; }
            if (o.optJSONArray("people") != null) { setPeople(c, o.getJSONArray("people").toString()); n++; }
            if (o.optJSONObject("home") != null) { setHome(c, o.getJSONObject("home").toString()); n++; }
            if (o.has("notif")) { Reminders.setNotifCfg(c, o.getJSONObject("notif").toString()); n++; }
            if (o.has("reminders")) { Reminders.save(c, o.getJSONArray("reminders").toString()); n++; }
            JSONObject fp = o.optJSONObject("fixedPlace");
            if (fp != null) {
                double lat = fp.optDouble("lat", Double.NaN), lon = fp.optDouble("lon", Double.NaN);
                if (!Double.isNaN(lat) && !Double.isNaN(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
                    Weather.setFixed(c, fp.optString("name"), lat, lon);
                    n++;
                }
            }
            JSONObject ws = o.optJSONObject("widgetStyle");
            if (ws != null) {
                Weather.prefs(c).edit().putString("wcfg_last", ws.toString()).apply();
            }
            WidgetRenderer.updateAllAsync(c);
            WeatherJob.schedule(c);
            return "Đã khôi phục " + n + " mục cài đặt";
        } catch (Exception e) {
            return "Dữ liệu không hợp lệ";
        }
    }

    /** Danh sách gia đình: [{name, birth:yyyy-mm-dd}], tối đa 12 người. */
    static boolean setPeople(Context c, String json) {
        try {
            JSONArray in = new JSONArray(json), out = new JSONArray();
            for (int i = 0; i < in.length() && out.length() < 12; i++) {
                JSONObject p = in.optJSONObject(i);
                if (p == null) continue;
                String name = p.optString("name", "").trim(), birth = p.optString("birth", "");
                if (name.isEmpty() || name.length() > 24 || !birth.matches("\\d{4}-\\d{2}-\\d{2}")) continue;
                out.put(new JSONObject().put("name", name).put("birth", birth));
            }
            Weather.prefs(c).edit().putString("people", out.toString()).apply();
            return true;
        } catch (Exception e) {
            CrashLog.note("setPeople: " + e);
            return false;
        }
    }

    /** Cấu hình trang chủ (kiểu A/B + thứ tự mục). Chỉ lưu JSON hợp lệ, nhỏ. */
    static void setHome(Context c, String json) {
        try {
            if (json == null || json.length() > 4000) {
                return;
            }
            JSONObject o = new JSONObject(json);
            String m = o.optString("mode", "A");
            if (!"A".equals(m) && !"B".equals(m)) {
                o.put("mode", "A");
            }
            Weather.prefs(c).edit().putString("home", o.toString()).apply();
        } catch (Exception e) {
            CrashLog.note("setHome: " + e);
        }
    }

    static int textZoom(Context c) {
        return Weather.prefs(c).getInt("textZoom", 100);
    }

    static void setTextZoom(Context c, int z) {
        Weather.prefs(c).edit().putInt("textZoom", Math.max(80, Math.min(140, z))).apply();
    }
}
