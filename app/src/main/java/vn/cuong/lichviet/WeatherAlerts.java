package vn.cuong.lichviet;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.Calendar;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/** Cảnh báo sắp mưa / nắng nóng dựa trên dữ liệu thời tiết đã lưu. */
public final class WeatherAlerts {
    private WeatherAlerts() {
    }

    static void check(Context c) {
        try {
            JSONObject cfg = Reminders.notifCfg(c);
            JSONObject w = Weather.cached(c);
            if (w == null) {
                return;
            }
            SharedPreferences p = Weather.prefs(c);
            String place = p.getString("place", "");
            long now = System.currentTimeMillis();
            if (cfg.optBoolean("rain") && now - p.getLong("al_rain", 0) > 3 * 3600_000L) {
                String msg = rainSoon(w);
                if (msg != null) {
                    Notifier.post(c, Notifier.CH_WEATHER, 3001, "Sắp mưa" + (place.isEmpty() ? "" : " · " + place), msg);
                    p.edit().putLong("al_rain", now).apply();
                }
            }
            Calendar t = Calendar.getInstance();
            String today = t.get(Calendar.YEAR) + "-" + t.get(Calendar.DAY_OF_YEAR);
            if (cfg.optBoolean("heat") && t.get(Calendar.HOUR_OF_DAY) >= 6 && !today.equals(p.getString("al_heat", ""))) {
                String msg = heat(w);
                if (msg != null) {
                    Notifier.post(c, Notifier.CH_WEATHER, 3002, "Nắng nóng hôm nay", msg);
                    p.edit().putString("al_heat", today).apply();
                }
            }
        } catch (Exception e) {
            CrashLog.note("alerts: " + e);
        }
    }

    /** Mưa trong 2 giờ tới (xác suất ≥ 70% hoặc mã thời tiết mưa). */
    static String rainSoon(JSONObject w) throws Exception {
        JSONObject h = w.getJSONObject("hourly");
        JSONArray time = h.getJSONArray("time"), code = h.getJSONArray("weather_code");
        JSONArray pp = h.optJSONArray("precipitation_probability");
        String nowKey = w.optJSONObject("current") != null ? w.getJSONObject("current").optString("time", "") : "";
        if (nowKey.length() < 13) {
            Calendar t = Calendar.getInstance();
            nowKey = String.format(Locale.US, "%04d-%02d-%02dT%02d", t.get(Calendar.YEAR), t.get(Calendar.MONTH) + 1, t.get(Calendar.DAY_OF_MONTH), t.get(Calendar.HOUR_OF_DAY));
        }
        nowKey = nowKey.substring(0, 13);
        int i0 = 0;
        while (i0 < time.length() && time.getString(i0).substring(0, 13).compareTo(nowKey) < 0) {
            i0++;
        }
        for (int i = i0; i < Math.min(i0 + 3, time.length()); i++) {
            int pr = pp != null && !pp.isNull(i) ? pp.optInt(i, 0) : 0;
            int cd = code.optInt(i, 0);
            if (cd >= 61 || pr >= 70) {
                String hh = time.getString(i).substring(11, 13);
                String when = i == i0 ? "trong giờ này" : "khoảng " + Integer.parseInt(hh) + "h";
                return "Có thể mưa " + when + (pr > 0 ? " (" + pr + "%)" : "") + ". Nhớ mang áo mưa ☂";
            }
        }
        return null;
    }

    static String heat(JSONObject w) throws Exception {
        JSONObject d = w.getJSONObject("daily");
        double tmax = d.getJSONArray("temperature_2m_max").optDouble(0, 0);
        JSONArray uv = d.optJSONArray("uv_index_max");
        double u = uv != null ? uv.optDouble(0, 0) : 0;
        if (tmax >= 37) {
            return "Cao nhất " + Math.round(tmax) + "°C" + (u >= 8 ? ", UV " + Math.round(u) + " rất cao" : "") + ". Hạn chế ra nắng 11h–15h, uống đủ nước.";
        }
        if (u >= 10) {
            return "Chỉ số UV " + Math.round(u) + " (cực cao). Che chắn kỹ khi ra ngoài.";
        }
        return null;
    }
}
