package vn.cuong.lichviet;

import android.content.Context;
import android.content.SharedPreferences;
import android.location.Address;
import android.location.Geocoder;
import android.location.Location;
import android.location.LocationManager;
import android.os.Build;
import android.os.CancellationSignal;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.function.Consumer;
import org.json.JSONArray;
import org.json.JSONObject;

public final class Weather {
    public static final String DEFAULT_MODEL = "ecmwf_ifs";
    static final String[] WARD = {"Phường ", "Xã ", "Thị trấn ", "Đặc khu "};
    static final String[] DIST = {"Quận ", "Huyện ", "Thị xã ", "Thành phố "};

    private Weather() {
    }

    public static SharedPreferences prefs(Context c) {
        return c.getApplicationContext().getSharedPreferences("lichviet", 0);
    }

    public static String model(Context c) {
        return prefs(c).getString("model", DEFAULT_MODEL);
    }

    public static void setModel(Context c, String m) {
        // chỉ nhận mã mô hình hợp lệ (chữ thường, số, gạch dưới)
        if (m == null || !m.matches("[a-z0-9_]{2,40}")) {
            return;
        }
        prefs(c).edit().putString("model", m).apply();
    }

    public static int interval(Context c) {
        int v = prefs(c).getInt("interval", 30);
        return v < 15 ? 15 : Math.min(v, 180);
    }

    public static void setInterval(Context c, int m) {
        prefs(c).edit().putInt("interval", m < 15 ? 15 : Math.min(m, 180)).apply();
    }

    public static String birth(Context c) {
        return prefs(c).getString("birth", "");
    }

    public static void setBirth(Context c, String b) {
        // chỉ nhận yyyy-mm-dd hoặc rỗng
        if (b == null || !b.matches("(\\d{4}-\\d{2}-\\d{2})?")) {
            return;
        }
        prefs(c).edit().putString("birth", b).apply();
    }

    /* ---------- Vị trí cố định (không cần GPS / vị trí nền) ---------- */
    public static boolean isFixed(Context c) {
        return prefs(c).getBoolean("loc_fixed", false);
    }

    public static void setFixed(Context c, String name, double lat, double lon) {
        String key = String.format(Locale.US, "%.3f,%.3f", lat, lon);
        prefs(c).edit().putBoolean("loc_fixed", true).putString("lat", String.valueOf(lat)).putString("lon", String.valueOf(lon))
            .putString("place", name == null ? "" : name).putString("place_key", key).putLong("loc_ts", System.currentTimeMillis()).apply();
    }

    public static void useGps(Context c) {
        prefs(c).edit().putBoolean("loc_fixed", false).remove("place_key").apply();
    }

    /** Tìm địa danh qua Open-Meteo Geocoding. Trả về mảng JSON [{name, sub, lat, lon}]. */
    public static String searchPlaces(String q) {
        JSONArray out = new JSONArray();
        try {
            String u = "https://geocoding-api.open-meteo.com/v1/search?count=8&language=vi&format=json&name=" + java.net.URLEncoder.encode(q.trim(), "UTF-8");
            JSONArray res = new JSONObject(httpGet(u)).optJSONArray("results");
            if (res != null) {
                for (int i = 0; i < res.length(); i++) {
                    JSONObject o = res.getJSONObject(i);
                    String sub = join(o.optString("admin1", ""), o.optString("country", ""));
                    out.put(new JSONObject().put("name", o.optString("name")).put("sub", sub)
                        .put("lat", o.optDouble("latitude")).put("lon", o.optDouble("longitude")));
                }
            }
        } catch (Exception e) {
            CrashLog.note("searchPlaces: " + e);
        }
        return out.toString();
    }

    public static void saveLocation(Context c, double lat, double lon) {
        prefs(c).edit().putString("lat", String.valueOf(lat)).putString("lon", String.valueOf(lon)).apply();
    }

    public static boolean hasLocation(Context c) {
        return prefs(c).contains("lat");
    }

    public static JSONObject cached(Context c) {
        try {
            String s = prefs(c).getString("w_json", null);
            if (s == null) {
                return null;
            }
            return new JSONObject(s);
        } catch (Exception e) {
            return null;
        }
    }

    public static String cachedRaw(Context c) {
        return prefs(c).getString("w_json", null);
    }

    public static long cachedTs(Context c) {
        return prefs(c).getLong("w_ts", 0L);
    }

    public static String place(Context c) {
        return prefs(c).getString("place", "");
    }

    public static String buildUrl(String lat, String lon, String model) {
        String u = "https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon
            + "&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m,cloud_cover,is_day,precipitation"
            + "&hourly=temperature_2m,apparent_temperature,weather_code,precipitation_probability,precipitation,is_day,cloud_cover,wind_speed_10m,wind_gusts_10m,wind_direction_10m,uv_index,relative_humidity_2m,visibility"
            + "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,precipitation_hours,sunrise,sunset,uv_index_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant,sunshine_duration"
            + "&timezone=auto&forecast_days=7";
        return (model == null || model.isEmpty() || "best_match".equals(model)) ? u : u + "&models=" + model;
    }

    public static boolean refresh(Context c) {
        String np;
        SharedPreferences p = prefs(c);
        String lat = p.getString("lat", null);
        String lon = p.getString("lon", null);
        if (lat == null || lon == null) {
            return false;
        }
        try {
            String body = httpGet(buildUrl(lat, lon, model(c)));
            JSONObject j = new JSONObject(body);
            if (!j.has("current")) {
                return false;
            }
            String place = p.getString("place", "");
            String placeKey = p.getString("place_key", "");
            String key = String.format(Locale.US, "%.3f,%.3f", Double.valueOf(Double.parseDouble(lat)), Double.valueOf(Double.parseDouble(lon)));
            if ((place.isEmpty() || !key.equals(placeKey)) && (np = reverseGeocode(c, Double.parseDouble(lat), Double.parseDouble(lon))) != null && !np.isEmpty()) {
                place = np;
                placeKey = key;
            }
            p.edit().putString("w_json", body).putLong("w_ts", System.currentTimeMillis()).putString("place", place).putString("place_key", placeKey).apply();
            // Bổ sung (không bắt buộc): đồng thuận nhiều mô hình + số thực đo trạm gần nhất
            try { WeatherPlus.refreshConsensus(c, lat, lon); } catch (Throwable ignored) { }
            try { WeatherPlus.refreshObs(c, Double.parseDouble(lat), Double.parseDouble(lon)); } catch (Throwable ignored) { }
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    static String httpGet(String url) throws Exception {
        HttpURLConnection con = (HttpURLConnection) new URL(url).openConnection();
        con.setConnectTimeout(8000);
        con.setReadTimeout(12000);
        con.setRequestProperty("User-Agent", "LichViet-Android/1.0");
        try {
            if (con.getResponseCode() != 200) {
                throw new Exception("HTTP " + con.getResponseCode());
            }
            BufferedReader r = new BufferedReader(new InputStreamReader(con.getInputStream(), "UTF-8"));
            StringBuilder sb = new StringBuilder();
            while (true) {
                String line = r.readLine();
                if (line == null) {
                    r.close();
                    return sb.toString();
                }
                sb.append(line);
            }
        } finally {
            con.disconnect();
        }
    }

    static String startsWithAny(String s, String[] pre) {
        if (s == null) {
            return null;
        }
        String s2 = s.trim();
        for (String p : pre) {
            if (s2.startsWith(p)) {
                return s2;
            }
        }
        return null;
    }

    static String reverseGeocode(Context c, double lat, double lon) {
        List<Address> list;
        Iterator<Address> it;
        List<Address> list2;
        Iterator<Address> it2;
        String x;
        int i = 0;
        try {
            if (Geocoder.isPresent()) {
                try {
                    List<Address> list3 = new Geocoder(c, new Locale("vi", "VN")).getFromLocation(lat, lon, 3);
                    if (list3 != null) {
                        Iterator<Address> it3 = list3.iterator();
                        while (it3.hasNext()) {
                            Address a = it3.next();
                            String ward = startsWithAny(a.getSubLocality(), WARD);
                            String dist = startsWithAny(a.getSubAdminArea(), DIST);
                            String prov = a.getAdminArea();
                            String line = a.getMaxAddressLineIndex() >= 0 ? a.getAddressLine(i) : null;
                            if (line == null) {
                                list = list3;
                                it = it3;
                            } else {
                                String[] split = line.split(",");
                                int length = split.length;
                                while (i < length) {
                                    String part = split[i];
                                    String x2 = part.trim();
                                    if (ward == null) {
                                        list2 = list3;
                                        it2 = it3;
                                        x = x2;
                                        ward = startsWithAny(x, WARD);
                                    } else {
                                        list2 = list3;
                                        it2 = it3;
                                        x = x2;
                                    }
                                    if (dist == null && !x.equals(prov)) {
                                        dist = startsWithAny(x, DIST);
                                    }
                                    i++;
                                    list3 = list2;
                                    it3 = it2;
                                }
                                list = list3;
                                it = it3;
                            }
                            if (ward != null) {
                                return join(join(ward, dist), prov);
                            }
                            list3 = list;
                            it3 = it;
                            i = 0;
                        }
                    }
                } catch (Exception e) {
                }
            }
        } catch (Exception e2) {
        }
        try {
            JSONObject ad = new JSONObject(httpGet("https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&accept-language=vi&lat=" + lat + "&lon=" + lon)).optJSONObject("address");
            if (ad != null) {
                String ward2 = firstNonEmpty(ad.optString("quarter"), ad.optString("suburb"), ad.optString("village"), ad.optString("town"));
                String s = join(join(ward2, firstNonEmpty(ad.optString("city_district"), ad.optString("county"))), firstNonEmpty(ad.optString("city"), ad.optString("state")));
                if (ward2 != null) {
                    if (!s.isEmpty()) {
                        return s;
                    }
                }
            }
        } catch (Exception e3) {
        }
        try {
            JSONObject g = new JSONObject(httpGet("https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=" + lat + "&longitude=" + lon + "&localityLanguage=vi"));
            return join(firstNonEmpty(g.optString("locality"), g.optString("city")), g.optString("principalSubdivision"));
        } catch (Exception e4) {
            return null;
        }
    }

    static void tryUpdateLocation(Context c) {
        if (isFixed(c)) {
            return;
        }
        String prov = "gps";
        try {
            boolean fine = c.checkSelfPermission("android.permission.ACCESS_FINE_LOCATION") == 0;
            if (fine || c.checkSelfPermission("android.permission.ACCESS_COARSE_LOCATION") == 0) {
                LocationManager lm = (LocationManager) c.getSystemService("location");
                Location best = null;
                for (String p : lm.getProviders(true)) {
                    Location l = lm.getLastKnownLocation(p);
                    if (l != null) {
                        if (best == null || l.getTime() > best.getTime() + 60000 || (Math.abs(l.getTime() - best.getTime()) <= 60000 && l.getAccuracy() < best.getAccuracy())) {
                            best = l;
                        }
                    }
                }
                boolean fresh = best != null && System.currentTimeMillis() - best.getTime() < 300000 && best.getAccuracy() <= 100.0f;
                if (!fresh && Build.VERSION.SDK_INT >= 30) {
                    if (!fine || !lm.isProviderEnabled("gps")) {
                        prov = lm.isProviderEnabled("network") ? "network" : null;
                    }
                    if (prov != null) {
                        final Location[] got = new Location[1];
                        final CountDownLatch latch = new CountDownLatch(1);
                        CancellationSignal cs = new CancellationSignal();
                        lm.getCurrentLocation(prov, cs, Executors.newSingleThreadExecutor(), new Consumer() { // from class: vn.cuong.lichviet.Weather$$ExternalSyntheticLambda0
                            @Override // java.util.function.Consumer
                            public final void accept(Object obj) {
                                Weather.lambda$tryUpdateLocation$0(got, latch, (Location) obj);
                            }
                        });
                        if (!latch.await(8L, TimeUnit.SECONDS)) {
                            cs.cancel();
                        }
                        Location l2 = got[0];
                        if (l2 != null && (best == null || l2.getAccuracy() <= Math.max(best.getAccuracy(), 100.0f) || l2.getTime() > best.getTime() + 300000)) {
                            best = l2;
                        }
                    }
                }
                long saved = prefs(c).getLong("loc_ts", 0L);
                if (best != null && best.getTime() > saved && best.getAccuracy() <= 150.0f) {
                    saveLocation(c, best.getLatitude(), best.getLongitude());
                    prefs(c).edit().putLong("loc_ts", best.getTime()).putFloat("loc_acc", best.getAccuracy()).apply();
                }
            }
        } catch (Exception e) {
        }
    }

    static /* synthetic */ void lambda$tryUpdateLocation$0(Location[] got, CountDownLatch latch, Location l) {
        got[0] = l;
        latch.countDown();
    }

    private static String firstNonEmpty(String... s) {
        for (String x : s) {
            if (x != null && !x.trim().isEmpty()) {
                return x.trim();
            }
        }
        return null;
    }

    private static String join(String a, String b) {
        if (a == null || a.isEmpty()) {
            return b == null ? "" : b;
        }
        if (b == null || b.isEmpty() || b.equals(a)) {
            return a;
        }
        return a + ", " + b;
    }

    public static int iconRes(int code, boolean day) {
        if (code == 0) {
            return day ? R.drawable.wx_sun : R.drawable.wx_moon;
        }
        if (code == 1 || code == 2) {
            return day ? R.drawable.wx_partly_day : R.drawable.wx_partly_night;
        }
        if (code == 3) {
            return R.drawable.wx_cloud;
        }
        if (code == 45 || code == 48) {
            return R.drawable.wx_fog;
        }
        return (code < 51 || code > 57) ? code >= 95 ? R.drawable.wx_thunder : code >= 61 ? R.drawable.wx_rain : R.drawable.wx_cloud : R.drawable.wx_drizzle;
    }

    public static int iconVivid(int code, boolean day) {
        if (code == 0) {
            return day ? R.drawable.wxv_sun : R.drawable.wxv_moon;
        }
        if (code == 1 || code == 2) {
            return day ? R.drawable.wxv_partly_day : R.drawable.wxv_partly_night;
        }
        if (code == 3) {
            return R.drawable.wxv_cloud;
        }
        if (code == 45 || code == 48) {
            return R.drawable.wxv_fog;
        }
        return (code < 51 || code > 57) ? code >= 95 ? R.drawable.wxv_thunder : code >= 61 ? R.drawable.wxv_rain : R.drawable.wxv_cloud : R.drawable.wxv_drizzle;
    }

    public static String desc(int code) {
        switch (code) {
            case 0:
                return "Trời quang";
            case CalendarEvents.HOLIDAY /* 1 */:
                return "Ít mây";
            case CalendarEvents.LUNAR /* 2 */:
                return "Có mây";
            case 3:
                return "Nhiều mây";
            case 45:
            case 48:
                return "Sương mù";
            case 51:
            case 53:
            case 55:
            case 56:
            case 57:
                return "Mưa phùn";
            case 61:
                return "Mưa nhỏ";
            case 63:
                return "Mưa vừa";
            case 65:
                return "Mưa to";
            case 66:
            case 67:
                return "Mưa lạnh";
            case 71:
            case 73:
            case 75:
            case 77:
            case 85:
            case 86:
                return "Mưa tuyết";
            case 80:
                return "Mưa rào nhẹ";
            case 81:
                return "Mưa rào";
            case 82:
                return "Mưa rào rất to";
            case 95:
                return "Dông";
            case 96:
            case 99:
                return "Dông, mưa đá";
            default:
                return "--";
        }
    }

    public static int currentHourIndex(JSONObject w) {
        try {
            String now = w.getJSONObject("current").getString("time").substring(0, 13);
            JSONArray t = w.getJSONObject("hourly").getJSONArray("time");
            for (int i = 0; i < t.length(); i++) {
                if (t.getString(i).substring(0, 13).compareTo(now) >= 0) {
                    return i;
                }
            }
        } catch (Exception e) {
        }
        return 0;
    }

    private static boolean rainy(JSONObject h, int i) {
        int code = h.optJSONArray("weather_code").optInt(i, 0);
        double prob = h.optJSONArray("precipitation_probability").optDouble(i, Double.NaN);
        double mm = h.optJSONArray("precipitation").optDouble(i, 0.0d);
        return code >= 51 || (!Double.isNaN(prob) && prob >= 50.0d) || mm >= 0.5d;
    }

    public static String rainHint(JSONObject w) {
        try {
            JSONObject h = w.getJSONObject("hourly");
            JSONObject cur = w.getJSONObject("current");
            JSONArray t = h.getJSONArray("time");
            int i0 = currentHourIndex(w);
            int end = Math.min(i0 + 12, t.length());
            boolean rainingNow = cur.optInt("weather_code", 0) >= 51 || cur.optDouble("precipitation", 0.0d) >= 0.1d;
            if (rainingNow) {
                for (int i = i0 + 1; i < end; i++) {
                    if (!rainy(h, i)) {
                        return "Đang mưa · tạnh khoảng " + hourOf(t.getString(i)) + "h";
                    }
                }
                return "Đang mưa · kéo dài nhiều giờ";
            }
            int i2 = i0;
            while (i2 < end) {
                if (rainy(h, i2)) {
                    int code = h.getJSONArray("weather_code").optInt(i2, 0);
                    double prob = h.getJSONArray("precipitation_probability").optDouble(i2, Double.NaN);
                    String kind = code >= 95 ? "Có dông" : "Có thể mưa";
                    String when = i2 == i0 ? " trong giờ này" : " khoảng " + hourOf(t.getString(i2)) + "h";
                    return kind + when + (Double.isNaN(prob) ? "" : " (" + Math.round(prob) + "%)");
                }
                i2++;
            }
            return "Không mưa trong 12 giờ tới";
        } catch (Exception e) {
            return "";
        }
    }

    public static String rainHintShort(JSONObject w) {
        try {
            JSONObject h = w.getJSONObject("hourly");
            JSONObject cur = w.getJSONObject("current");
            JSONArray t = h.getJSONArray("time");
            int i0 = currentHourIndex(w);
            int end = Math.min(i0 + 12, t.length());
            if (cur.optInt("weather_code", 0) < 51 && cur.optDouble("precipitation", 0.0d) < 0.1d) {
                for (int i = i0; i < end; i++) {
                    if (rainy(h, i)) {
                        double prob = h.getJSONArray("precipitation_probability").optDouble(i, Double.NaN);
                        String kind = h.getJSONArray("weather_code").optInt(i, 0) >= 95 ? "Dông" : "Mưa";
                        return kind + " ~" + hourOf(t.getString(i)) + "h" + (Double.isNaN(prob) ? "" : " · " + Math.round(prob) + "%");
                    }
                }
                return "Không mưa 12h tới";
            }
            for (int i2 = i0 + 1; i2 < end; i2++) {
                if (!rainy(h, i2)) {
                    return "Đang mưa · tạnh ~" + hourOf(t.getString(i2)) + "h";
                }
            }
            return "Đang mưa";
        } catch (Exception e) {
            return "";
        }
    }

    static int hourOf(String isoTime) {
        return Integer.parseInt(isoTime.substring(11, 13));
    }
}
