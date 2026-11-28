package vn.cuong.lichviet;

import android.content.Context;
import org.json.JSONArray;
import org.json.JSONObject;

/** Kiểm tra bản mới trên GitHub Releases (repo công khai). Tối đa 1 lần/ngày trừ khi người dùng bấm. */
public final class UpdateChecker {
    static final String REPO = "HP-wukoong/LICH_HP";
    static final String API = "https://api.github.com/repos/" + REPO + "/releases/latest";
    static final String PAGE = "https://github.com/" + REPO + "/releases/latest";

    private UpdateChecker() {
    }

    /** So sánh "3.10.0" > "3.9.2". */
    static int compare(String a, String b) {
        String[] x = a.replaceAll("[^0-9.]", "").split("\\."), y = b.replaceAll("[^0-9.]", "").split("\\.");
        for (int i = 0; i < Math.max(x.length, y.length); i++) {
            int p = i < x.length && !x[i].isEmpty() ? Integer.parseInt(x[i]) : 0;
            int q = i < y.length && !y[i].isEmpty() ? Integer.parseInt(y[i]) : 0;
            if (p != q) {
                return p < q ? -1 : 1;
            }
        }
        return 0;
    }

    /** Trả về JSON {ok, has, current, version, url, notes} */
    static String check(Context c, boolean force) {
        JSONObject r = new JSONObject();
        try {
            r.put("current", BuildConfig.VERSION_NAME).put("has", false).put("ok", false);
            long last = Weather.prefs(c).getLong("upd_ts", 0);
            String cached = Weather.prefs(c).getString("upd_json", null);
            String body;
            if (!force && cached != null && System.currentTimeMillis() - last < 20 * 3600_000L) {
                body = cached;
            } else {
                body = Weather.httpGet(API);
                Weather.prefs(c).edit().putLong("upd_ts", System.currentTimeMillis()).putString("upd_json", body).apply();
            }
            JSONObject j = new JSONObject(body);
            String tag = j.optString("tag_name", "");
            String url = PAGE;
            JSONArray as = j.optJSONArray("assets");
            if (as != null) {
                for (int i = 0; i < as.length(); i++) {
                    String u = as.getJSONObject(i).optString("browser_download_url", "");
                    if (u.endsWith(".apk")) {
                        url = u;
                        break;
                    }
                }
            }
            String notes = j.optString("body", "");
            if (notes.length() > 600) {
                notes = notes.substring(0, 600) + "…";
            }
            r.put("ok", true).put("version", tag.replaceFirst("^v", "")).put("url", url).put("notes", notes)
                .put("has", !tag.isEmpty() && compare(tag, BuildConfig.VERSION_NAME) > 0);
        } catch (Exception e) {
            try {
                r.put("error", "Không kiểm tra được (kiểm tra mạng)");
            } catch (Exception ignored) {
            }
        }
        return r.toString();
    }

    /** Chỉ cho mở link tải của đúng repo này. */
    static boolean safeUrl(String u) {
        return u != null && (u.startsWith("https://github.com/" + REPO + "/") || u.startsWith("https://objects.githubusercontent.com/"));
    }
}
