package vn.cuong.lichviet;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Thời tiết nâng cao – để dự báo sát thực tế, không "báo ảo":
 *  1) Đồng thuận nhiều mô hình (ECMWF, GFS, ICON, JMA): một giờ chỉ được coi là "có mưa" khi đa số mô hình cùng cho mưa.
 *  2) Số thực đo METAR từ trạm sân bay gần nhất (file trạm công khai của NOAA – tgftp.nws.noaa.gov).
 *  3) Thời tiết theo khu vực: ~80 điểm trên cả nước (gắn tên tỉnh mới) và 9 điểm quanh vị trí (~20 km).
 */
final class WeatherPlus {
    private WeatherPlus() { }

    static final String[] CONS_MODELS = {"ecmwf_ifs", "gfs_seamless", "icon_seamless", "jma_seamless"};
    private static final String[] CONS_FALLBACK = {"ecmwf_ifs025", "gfs_seamless", "icon_seamless"};

    /* ===================== 1) đồng thuận nhiều mô hình ===================== */

    static void refreshConsensus(Context c, String lat, String lon) {
        String[][] tries = {CONS_MODELS, CONS_FALLBACK};
        for (String[] ms : tries) {
            try {
                String u = "https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon
                    + "&hourly=temperature_2m,precipitation,weather_code,wind_speed_10m&models=" + String.join(",", ms)
                    + "&timezone=auto&forecast_days=3";
                JSONObject j = new JSONObject(Weather.httpGet(u));
                if (!j.has("hourly")) continue;
                j.put("models", new JSONArray(java.util.Arrays.asList(ms)));
                Weather.prefs(c).edit().putString("w_cons", j.toString()).putLong("w_cons_ts", System.currentTimeMillis()).apply();
                return;
            } catch (Exception e) {
                CrashLog.note("w cons: " + e.getMessage());
            }
        }
    }

    /* ===================== 2) số thực đo trạm gần nhất ===================== */

    /** Sân bay VN báo METAR: mã, vĩ độ, kinh độ. */
    static final Object[][] AIRPORTS = {
        {"VVNB", 21.221, 105.807}, {"VVTS", 10.819, 106.652}, {"VVDN", 16.044, 108.199}, {"VVCR", 11.998, 109.219},
        {"VVPQ", 10.170, 103.993}, {"VVCT", 10.085, 105.712}, {"VVPB", 16.401, 107.703}, {"VVVH", 18.737, 105.671},
        {"VVCI", 20.819, 106.725}, {"VVDL", 11.750, 108.367}, {"VVPK", 14.004, 108.017}, {"VVBM", 12.668, 108.120},
        {"VVTH", 13.050, 109.334}, {"VVPC", 13.955, 109.042}, {"VVCA", 15.403, 108.706}, {"VVDH", 17.515, 106.591},
        {"VVRG", 9.958, 105.132}, {"VVCM", 9.177, 105.178}, {"VVCS", 8.732, 106.633}, {"VVTX", 19.902, 105.468},
        {"VVDB", 21.398, 103.008}, {"VVVD", 21.118, 107.414}
    };

    /**
     * Số thực đo trạm gần nhất. Nguồn: bản tin METAR thô của NOAA (mỗi trạm một file chữ, cập nhật 30 phút/lần);
     * thử 3 sân bay gần nhất trong 150 km, lấy bản tin còn mới (≤ 3 giờ).
     */
    static void refreshObs(Context c, double lat, double lon) {
        // NOAA đề nghị không tải liên tục: mỗi vị trí tối đa 1 lần / 20 phút
        SharedPreferences p0 = Weather.prefs(c);
        String at = String.format(Locale.US, "%.2f,%.2f", lat, lon);
        if (at.equals(p0.getString("w_obs_at", "")) && System.currentTimeMillis() - p0.getLong("w_obs_fetch", 0) < 20 * 60_000L) return;
        p0.edit().putString("w_obs_at", at).putLong("w_obs_fetch", System.currentTimeMillis()).apply();
        java.util.List<Object[]> near = new java.util.ArrayList<>();
        for (Object[] a : AIRPORTS) near.add(new Object[]{a[0], km(lat, lon, (Double) a[1], (Double) a[2])});
        near.sort((x, y) -> Double.compare((Double) x[1], (Double) y[1]));
        String why = "";
        SharedPreferences.Editor e = Weather.prefs(c).edit();
        for (int i = 0; i < Math.min(3, near.size()); i++) {
            String id = (String) near.get(i)[0];
            double d = (Double) near.get(i)[1];
            if (d > 150) break;
            try {
                String txt = Weather.httpGet("https://tgftp.nws.noaa.gov/data/observations/metar/stations/" + id + ".TXT");
                Metar m = Metar.parse(txt, id);
                if (m == null) { why = id + ": không đọc được bản tin"; continue; }
                if (System.currentTimeMillis() - m.ts > 3 * 3600_000L) { why = id + ": bản tin cũ"; continue; }
                JSONArray cl = new JSONArray();
                for (String[] x : m.clouds) cl.put(new JSONObject().put("cover", x[0]));
                JSONObject o = new JSONObject().put("id", id).put("name", stationName(id, id)).put("km", Math.round(d))
                    .put("t", m.t).put("ts", m.ts).put("wx", m.wx).put("clouds", cl).put("raw", m.raw)
                    .put("wspd", m.wspd == null ? JSONObject.NULL : m.wspd).put("wgst", m.wgst == null ? JSONObject.NULL : m.wgst)
                    .put("wdir", m.wdir == null ? JSONObject.NULL : m.wdir).put("vis", m.vis == null ? JSONObject.NULL : m.vis);
                e.putString("w_obs", o.toString()).apply();
                return;
            } catch (Exception ex) {
                why = id + ": " + ex.getMessage();
            }
        }
        try {
            if (!why.isEmpty() && !why.contains("HTTP 404")) CrashLog.note("w obs: " + why);
            e.putString("w_obs", new JSONObject().put("none", true).put("r", 150).toString()).apply();
        } catch (Exception ignored) { }
    }

    private static String stationName(String id, String fallback) {
        switch (id) {
            case "VVNB": return "Sân bay Nội Bài";
            case "VVTS": return "Sân bay Tân Sơn Nhất";
            case "VVDN": return "Sân bay Đà Nẵng";
            case "VVCR": return "Sân bay Cam Ranh";
            case "VVPQ": return "Sân bay Phú Quốc";
            case "VVCT": return "Sân bay Cần Thơ";
            case "VVPB": return "Sân bay Phú Bài (Huế)";
            case "VVVH": return "Sân bay Vinh";
            case "VVCI": return "Sân bay Cát Bi (Hải Phòng)";
            case "VVDL": return "Sân bay Liên Khương (Đà Lạt)";
            case "VVPK": return "Sân bay Pleiku";
            case "VVBM": return "Sân bay Buôn Ma Thuột";
            case "VVTH": return "Sân bay Tuy Hòa";
            case "VVPC": return "Sân bay Phù Cát (Quy Nhơn)";
            case "VVCA": return "Sân bay Chu Lai";
            case "VVDH": return "Sân bay Đồng Hới";
            case "VVRG": return "Sân bay Rạch Giá";
            case "VVCM": return "Sân bay Cà Mau";
            case "VVCS": return "Sân bay Côn Đảo";
            case "VVTX": return "Sân bay Thọ Xuân (Thanh Hóa)";
            case "VVDB": return "Sân bay Điện Biên";
            case "VVVD": return "Sân bay Vân Đồn";
            case "VVVT": return "Sân bay Vũng Tàu";
            default: return fallback == null || fallback.isEmpty() ? "Trạm " + id : fallback;
        }
    }

    static double km(double a1, double o1, double a2, double o2) {
        double r = Math.PI / 180, dl = (a2 - a1) * r, dn = (o2 - o1) * r;
        double h = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(a1 * r) * Math.cos(a2 * r) * Math.sin(dn / 2) * Math.sin(dn / 2);
        return 12742 * Math.asin(Math.sqrt(h));
    }

    /* ===================== 3) theo khu vực ===================== */

    /** [tên, tỉnh mới, vùng, vĩ độ, kinh độ] */
    static final Object[][] VN = {
        {"Lai Châu", "Lai Châu", "Tây Bắc Bộ", 22.40, 103.47}, {"Điện Biên Phủ", "Điện Biên", "Tây Bắc Bộ", 21.39, 103.02},
        {"Sơn La", "Sơn La", "Tây Bắc Bộ", 21.33, 103.91}, {"Mộc Châu", "Sơn La", "Tây Bắc Bộ", 20.85, 104.63},
        {"Sa Pa", "Lào Cai", "Tây Bắc Bộ", 22.34, 103.84}, {"Lào Cai", "Lào Cai", "Tây Bắc Bộ", 22.48, 103.97},
        {"Yên Bái", "Lào Cai", "Tây Bắc Bộ", 21.72, 104.90}, {"Hòa Bình", "Phú Thọ", "Tây Bắc Bộ", 20.82, 105.34},
        {"Hà Giang", "Tuyên Quang", "Đông Bắc Bộ", 22.82, 104.98}, {"Tuyên Quang", "Tuyên Quang", "Đông Bắc Bộ", 21.82, 105.21},
        {"Cao Bằng", "Cao Bằng", "Đông Bắc Bộ", 22.67, 106.26}, {"Bắc Kạn", "Thái Nguyên", "Đông Bắc Bộ", 22.15, 105.83},
        {"Thái Nguyên", "Thái Nguyên", "Đông Bắc Bộ", 21.59, 105.85}, {"Lạng Sơn", "Lạng Sơn", "Đông Bắc Bộ", 21.85, 106.76},
        {"Bắc Giang", "Bắc Ninh", "Đông Bắc Bộ", 21.27, 106.19}, {"Việt Trì", "Phú Thọ", "Đông Bắc Bộ", 21.32, 105.40},
        {"Hạ Long", "Quảng Ninh", "Đông Bắc Bộ", 20.95, 107.08}, {"Móng Cái", "Quảng Ninh", "Đông Bắc Bộ", 21.53, 107.97},
        {"Hà Nội", "Hà Nội", "Đồng bằng Bắc Bộ", 21.03, 105.85}, {"Vĩnh Yên", "Phú Thọ", "Đồng bằng Bắc Bộ", 21.31, 105.60},
        {"Bắc Ninh", "Bắc Ninh", "Đồng bằng Bắc Bộ", 21.18, 106.07}, {"Hải Phòng", "Hải Phòng", "Đồng bằng Bắc Bộ", 20.86, 106.68},
        {"Hải Dương", "Hải Phòng", "Đồng bằng Bắc Bộ", 20.94, 106.33}, {"Hưng Yên", "Hưng Yên", "Đồng bằng Bắc Bộ", 20.65, 106.05},
        {"Thái Bình", "Hưng Yên", "Đồng bằng Bắc Bộ", 20.45, 106.34}, {"Phủ Lý", "Ninh Bình", "Đồng bằng Bắc Bộ", 20.54, 105.91},
        {"Nam Định", "Ninh Bình", "Đồng bằng Bắc Bộ", 20.43, 106.17}, {"Ninh Bình", "Ninh Bình", "Đồng bằng Bắc Bộ", 20.25, 105.97},
        {"Thanh Hóa", "Thanh Hóa", "Bắc Trung Bộ", 19.81, 105.78}, {"Vinh", "Nghệ An", "Bắc Trung Bộ", 18.68, 105.68},
        {"Hà Tĩnh", "Hà Tĩnh", "Bắc Trung Bộ", 18.34, 105.91}, {"Đồng Hới", "Quảng Trị", "Bắc Trung Bộ", 17.47, 106.62},
        {"Đông Hà", "Quảng Trị", "Bắc Trung Bộ", 16.82, 107.10}, {"Huế", "Huế", "Bắc Trung Bộ", 16.46, 107.59},
        {"Đà Nẵng", "Đà Nẵng", "Nam Trung Bộ", 16.05, 108.20}, {"Tam Kỳ", "Đà Nẵng", "Nam Trung Bộ", 15.57, 108.47},
        {"Quảng Ngãi", "Quảng Ngãi", "Nam Trung Bộ", 15.12, 108.80}, {"Quy Nhơn", "Gia Lai", "Nam Trung Bộ", 13.78, 109.22},
        {"Tuy Hòa", "Đắk Lắk", "Nam Trung Bộ", 13.09, 109.30}, {"Nha Trang", "Khánh Hòa", "Nam Trung Bộ", 12.24, 109.19},
        {"Phan Rang", "Khánh Hòa", "Nam Trung Bộ", 11.57, 108.99}, {"Phan Thiết", "Lâm Đồng", "Nam Trung Bộ", 10.93, 108.10},
        {"Kon Tum", "Quảng Ngãi", "Tây Nguyên", 14.35, 108.00}, {"Pleiku", "Gia Lai", "Tây Nguyên", 13.98, 108.00},
        {"Buôn Ma Thuột", "Đắk Lắk", "Tây Nguyên", 12.67, 108.04}, {"Gia Nghĩa", "Lâm Đồng", "Tây Nguyên", 12.00, 107.69},
        {"Đà Lạt", "Lâm Đồng", "Tây Nguyên", 11.94, 108.44}, {"Bảo Lộc", "Lâm Đồng", "Tây Nguyên", 11.55, 107.81},
        {"TP Hồ Chí Minh", "TP Hồ Chí Minh", "Nam Bộ", 10.78, 106.70}, {"Thủ Dầu Một", "TP Hồ Chí Minh", "Nam Bộ", 10.98, 106.65},
        {"Vũng Tàu", "TP Hồ Chí Minh", "Nam Bộ", 10.35, 107.08}, {"Biên Hòa", "Đồng Nai", "Nam Bộ", 10.95, 106.82},
        {"Đồng Xoài", "Đồng Nai", "Nam Bộ", 11.54, 106.90}, {"Tây Ninh", "Tây Ninh", "Nam Bộ", 11.31, 106.10},
        {"Tân An", "Tây Ninh", "Nam Bộ", 10.54, 106.41}, {"Mỹ Tho", "Đồng Tháp", "Nam Bộ", 10.36, 106.36},
        {"Cao Lãnh", "Đồng Tháp", "Nam Bộ", 10.46, 105.63}, {"Bến Tre", "Vĩnh Long", "Nam Bộ", 10.24, 106.38},
        {"Vĩnh Long", "Vĩnh Long", "Nam Bộ", 10.25, 105.97}, {"Trà Vinh", "Vĩnh Long", "Nam Bộ", 9.93, 106.34},
        {"Cần Thơ", "Cần Thơ", "Nam Bộ", 10.03, 105.78}, {"Sóc Trăng", "Cần Thơ", "Nam Bộ", 9.60, 105.97},
        {"Vị Thanh", "Cần Thơ", "Nam Bộ", 9.78, 105.47}, {"Long Xuyên", "An Giang", "Nam Bộ", 10.38, 105.44},
        {"Rạch Giá", "An Giang", "Nam Bộ", 10.01, 105.08}, {"Phú Quốc", "An Giang", "Nam Bộ", 10.23, 103.96},
        {"Bạc Liêu", "Cà Mau", "Nam Bộ", 9.29, 105.72}, {"Cà Mau", "Cà Mau", "Nam Bộ", 9.18, 105.15},
        {"Bạch Long Vĩ", "Hải Phòng", "Biển, đảo", 20.13, 107.73}, {"Cô Tô", "Quảng Ninh", "Biển, đảo", 20.98, 107.77},
        {"Cồn Cỏ", "Quảng Trị", "Biển, đảo", 17.16, 107.34}, {"Lý Sơn", "Quảng Ngãi", "Biển, đảo", 15.38, 109.12},
        {"Côn Đảo", "TP Hồ Chí Minh", "Biển, đảo", 8.68, 106.61}, {"Thổ Chu", "An Giang", "Biển, đảo", 9.29, 103.47},
        {"Quần đảo Hoàng Sa", "Đà Nẵng", "Biển, đảo", 16.53, 111.61}, {"Quần đảo Trường Sa", "Khánh Hòa", "Biển, đảo", 8.64, 111.92}
    };

    private static final String REG_VARS = "&current=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m,precipitation,is_day"
        + "&hourly=precipitation,precipitation_probability,weather_code,wind_speed_10m,cloud_cover"
        + "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,wind_gusts_10m_max"
        + "&timezone=Asia%2FBangkok&forecast_days=2";

    /** kind = "vn" (cả nước) | "near" (quanh vị trí). Trả JSON {ok, ts, pts:[{name,prov,reg,lat,lon,d}], data:[...]} – có bộ nhớ đệm 1 giờ. */
    static String regional(Context c, String kind, boolean force) {
        SharedPreferences p = Weather.prefs(c);
        String key = "reg_" + ("near".equals(kind) ? "near" : "vn");
        String cache = p.getString(key, null);
        try {
            if (!force && cache != null) {
                JSONObject o = new JSONObject(cache);
                boolean sameLoc = !"near".equals(kind) || o.optString("at").equals(p.getString("lat", "") + "," + p.getString("lon", ""));
                if (sameLoc && System.currentTimeMillis() - o.optLong("ts") < 60 * 60_000L) return cache;
            }
            JSONArray pts = new JSONArray();
            if ("near".equals(kind)) {
                String la = p.getString("lat", null), lo = p.getString("lon", null);
                if (la == null || lo == null) return new JSONObject().put("ok", false).put("err", "Chưa có vị trí").toString();
                double lat = Double.parseDouble(la), lon = Double.parseDouble(lo), R = 20;
                String[] dirs = {"Tây Bắc", "Bắc", "Đông Bắc", "Tây", "Tại chỗ", "Đông", "Tây Nam", "Nam", "Đông Nam"};
                for (int i = 0; i < 9; i++) {
                    int dy = 1 - i / 3, dx = i % 3 - 1;
                    double f = (dx != 0 && dy != 0) ? 0.7071 : 1;
                    double pl = lat + dy * f * R / 111.0, pn = lon + dx * f * R / (111.0 * Math.cos(Math.toRadians(lat)));
                    pts.put(new JSONObject().put("name", dirs[i]).put("lat", round(pl)).put("lon", round(pn)).put("d", i == 4 ? 0 : R));
                }
            } else {
                for (Object[] r : VN) pts.put(new JSONObject().put("name", r[0]).put("prov", r[1]).put("reg", r[2]).put("lat", r[3]).put("lon", r[4]));
            }
            StringBuilder la = new StringBuilder(), lo = new StringBuilder();
            for (int i = 0; i < pts.length(); i++) {
                if (i > 0) { la.append(','); lo.append(','); }
                la.append(pts.getJSONObject(i).getDouble("lat"));
                lo.append(pts.getJSONObject(i).getDouble("lon"));
            }
            String model = Weather.model(c);
            String u = "https://api.open-meteo.com/v1/forecast?latitude=" + la + "&longitude=" + lo + REG_VARS
                + ((model == null || model.isEmpty() || "best_match".equals(model)) ? "" : "&models=" + model);
            String body = Weather.httpGet(u);
            JSONArray data = body.trim().startsWith("[") ? new JSONArray(body) : new JSONArray().put(new JSONObject(body));
            JSONObject out = new JSONObject().put("ok", true).put("kind", kind).put("ts", System.currentTimeMillis())
                .put("at", p.getString("lat", "") + "," + p.getString("lon", "")).put("pts", pts).put("data", data);
            String s = out.toString();
            p.edit().putString(key, s).apply();
            return s;
        } catch (Exception e) {
            CrashLog.note("w regional " + kind + ": " + e.getMessage());
            try {
                if (cache != null) return new JSONObject(cache).put("ok", false).put("err", "Không tải được – đang hiện số liệu cũ").toString();
                return new JSONObject().put("ok", false).put("err", "Không tải được (kiểm tra mạng)").toString();
            } catch (Exception x) { return "{\"ok\":false}"; }
        }
    }

    private static double round(double v) { return Math.round(v * 1000) / 1000.0; }
}
