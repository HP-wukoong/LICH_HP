package vn.cuong.lichviet;

import android.content.Context;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.net.UnknownHostException;
import java.nio.charset.StandardCharsets;
import javax.net.ssl.SSLException;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Kiểm tra bản mới trên GitHub Releases.
 * 1) API JSON (có ghi chú phát hành). 2) Nếu API bị giới hạn lượt (403/429 – hay gặp khi nhiều máy dùng chung IP
 *    của nhà mạng), đọc chuyển hướng của trang /releases/latest để lấy tag. Phân biệt rõ: không có mạng /
 *    chưa có bản phát hành / GitHub lỗi.
 */
public final class UpdateChecker {
    static final String API = "https://api.github.com/repos/" + UpdateRules.REPO + "/releases/latest";
    static final String PAGE = "https://github.com/" + UpdateRules.REPO + "/releases/latest";

    private UpdateChecker() {
    }

    static final class HttpRes {
        int code;
        String body = "";
        String location;
    }

    static HttpRes get(String url, boolean follow) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(10000);
        c.setReadTimeout(15000);
        c.setInstanceFollowRedirects(follow);
        c.setRequestProperty("User-Agent", "LichViet-Android/" + BuildConfig.VERSION_NAME);
        c.setRequestProperty("Accept", "application/vnd.github+json");
        try {
            HttpRes r = new HttpRes();
            r.code = c.getResponseCode();
            r.location = c.getHeaderField("Location");
            if (r.code == 200) {
                StringBuilder sb = new StringBuilder();
                try (BufferedReader br = new BufferedReader(new InputStreamReader(c.getInputStream(), StandardCharsets.UTF_8))) {
                    String line;
                    while ((line = br.readLine()) != null) {
                        sb.append(line).append('\n');
                    }
                }
                r.body = sb.toString();
            }
            return r;
        } finally {
            c.disconnect();
        }
    }

    static String netError(Exception e) {
        if (e instanceof UnknownHostException) {
            return "Không có kết nối mạng (không tìm thấy máy chủ GitHub)";
        }
        if (e instanceof SocketTimeoutException) {
            return "Mạng chậm, GitHub không phản hồi kịp – thử lại sau";
        }
        if (e instanceof SSLException) {
            return "Lỗi bảo mật kết nối (kiểm tra ngày giờ của máy)";
        }
        return "Không kết nối được GitHub: " + e.getClass().getSimpleName();
    }

    /** Trả về JSON {ok, has, none, current, version, url, notes, error} */
    static String check(Context c, boolean force) {
        JSONObject r = new JSONObject();
        try {
            r.put("current", BuildConfig.VERSION_NAME).put("has", false).put("ok", false);
            long last = Weather.prefs(c).getLong("upd_ts", 0);
            String cached = Weather.prefs(c).getString("upd_res", null);
            JSONObject o = cached != null ? new JSONObject(cached) : null;
            long ttl = o != null && o.optBoolean("none") ? 2 * 3600_000L : 6 * 3600_000L; // chưa có bản: hỏi lại sớm hơn
            if (!force && o != null && System.currentTimeMillis() - last < ttl) {
                o.put("current", BuildConfig.VERSION_NAME);
                o.put("has", o.optBoolean("ok") && UpdateRules.compare(o.optString("version", "0"), BuildConfig.VERSION_NAME) > 0);
                return o.toString();
            }
            String tag = null, url = null, notes = "";
            String apiProblem = null;
            try {
                HttpRes a = get(API, true);
                if (a.code == 200) {
                    JSONObject j = new JSONObject(a.body);
                    tag = j.optString("tag_name", "");
                    notes = j.optString("body", "");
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
                } else if (a.code == 404) {
                    r.put("ok", true).put("none", true);
                    save(c, r);
                    return r.toString();
                } else {
                    apiProblem = "API GitHub trả mã " + a.code;
                }
            } catch (Exception e) {
                if (e instanceof UnknownHostException) {
                    r.put("error", netError(e));
                    return r.toString();
                }
                apiProblem = netError(e);
            }
            if (tag == null || tag.isEmpty()) { // dự phòng: đọc chuyển hướng của trang releases/latest
                try {
                    HttpRes p = get(PAGE, false);
                    if (p.code >= 300 && p.code < 400) {
                        tag = UpdateRules.tagFromLocation(p.location);
                        if (tag == null) {
                            r.put("ok", true).put("none", true);
                            save(c, r);
                            return r.toString();
                        }
                    } else {
                        r.put("error", apiProblem != null ? apiProblem : "GitHub trả mã " + p.code);
                        return r.toString();
                    }
                } catch (Exception e) {
                    r.put("error", netError(e));
                    return r.toString();
                }
            }
            if (url == null) {
                url = UpdateRules.assetUrl(tag);
            }
            if (notes.length() > 600) {
                notes = notes.substring(0, 600) + "…";
            }
            String ver = tag.replaceFirst("^v", "");
            r.put("ok", true).put("version", ver).put("url", url).put("notes", notes)
                .put("has", UpdateRules.compare(ver, BuildConfig.VERSION_NAME) > 0);
            save(c, r);
        } catch (Exception e) {
            CrashLog.note("update check: " + e);
            try {
                r.put("error", "Lỗi kiểm tra cập nhật: " + e.getClass().getSimpleName());
            } catch (Exception ignored) {
            }
        }
        return r.toString();
    }

    /** Chạy nền (WeatherJob): tối đa 1 lần/ngày; có bản mới thì báo 1 lần cho mỗi phiên bản. */
    static void background(Context c) {
        try {
            if (System.currentTimeMillis() - Weather.prefs(c).getLong("upd_ts", 0) < 6 * 3600_000L) {
                return;
            }
            JSONObject r = new JSONObject(check(c, true));
            String v = r.optString("version", "");
            if (r.optBoolean("has") && !v.equals(Weather.prefs(c).getString("upd_notified", ""))) {
                Notifier.post(c, Notifier.CH_UPDATE, 4002, "Có bản Lịch Việt " + v, "Chạm để xem thay đổi và cập nhật ngay trong app.", "update");
                Weather.prefs(c).edit().putString("upd_notified", v).apply();
            }
        } catch (Exception e) {
            CrashLog.note("update bg: " + e);
        }
    }

    private static void save(Context c, JSONObject r) {
        Weather.prefs(c).edit().putLong("upd_ts", System.currentTimeMillis()).putString("upd_res", r.toString()).apply();
    }
}
