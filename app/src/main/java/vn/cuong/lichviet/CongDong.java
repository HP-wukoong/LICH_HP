package vn.cuong.lichviet;

import android.content.Context;
import android.content.Intent;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Matrix;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.Icon;
import android.net.Uri;
import android.util.Base64;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Tiện ích "cộng đồng": thống kê lượt tải (từ GitHub Releases), hòm thư góp ý (GitHub Issues
 * có tiêu đề bắt đầu bằng "[Góp ý]") và icon riêng (lối tắt ghim lên màn hình chính).
 * Không dùng máy chủ riêng, không gửi dữ liệu nào đi nếu người dùng không bấm gửi.
 */
final class CongDong {
    private CongDong() { }

    static final String TAG_GY = "[Góp ý]";
    private static final String API = "https://api.github.com/repos/" + UpdateRules.REPO;

    /* ===================== lượt tải ===================== */

    /** {total, latest, versions:[{v,n,date}], ts} – tổng lượt tải file APK qua mọi bản phát hành. */
    static String downloadStats(Context c) {
        try {
            JSONArray out = new JSONArray();
            long total = 0;
            String latest = "";
            for (int page = 1; page <= 5; page++) {
                UpdateChecker.HttpRes r = UpdateChecker.get(API + "/releases?per_page=100&page=" + page, true);
                if (r.code != 200) throw new Exception("HTTP " + r.code);
                JSONArray a = new JSONArray(r.body);
                for (int i = 0; i < a.length(); i++) {
                    JSONObject rel = a.getJSONObject(i);
                    JSONArray as = rel.optJSONArray("assets");
                    long n = 0;
                    if (as != null) for (int k = 0; k < as.length(); k++) {
                        JSONObject x = as.getJSONObject(k);
                        if (x.optString("name").toLowerCase(java.util.Locale.ROOT).endsWith(".apk")) n += x.optLong("download_count");
                    }
                    String v = rel.optString("tag_name").replaceFirst("^v", "");
                    if (latest.isEmpty()) latest = v;
                    total += n;
                    out.put(new JSONObject().put("v", v).put("n", n).put("date", rel.optString("published_at", "").replaceFirst("T.*", "")));
                }
                if (a.length() < 100) break;
            }
            JSONObject res = new JSONObject().put("ok", true).put("total", total).put("latest", latest)
                .put("versions", out).put("ts", System.currentTimeMillis());
            Weather.prefs(c).edit().putString("dl_cache", res.toString()).apply();
            return res.toString();
        } catch (Exception e) {
            String cache = Weather.prefs(c).getString("dl_cache", null);
            try {
                JSONObject o = cache != null ? new JSONObject(cache) : new JSONObject().put("total", -1);
                return o.put("ok", false).put("err", netMsg(e)).toString();
            } catch (Exception ignored) { return "{\"ok\":false,\"total\":-1}"; }
        }
    }

    /* ===================== hòm thư góp ý ===================== */

    /** [{n,title,body,state,comments,date,url}] – góp ý mới nhất trước. */
    static String feedbackList(Context c) {
        try {
            UpdateChecker.HttpRes r = UpdateChecker.get(API + "/issues?state=all&per_page=100&sort=created&direction=desc", true);
            if (r.code != 200) throw new Exception("HTTP " + r.code);
            JSONArray a = new JSONArray(r.body), out = new JSONArray();
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i);
                if (o.has("pull_request")) continue;
                String t = o.optString("title");
                if (!t.startsWith(TAG_GY)) continue;
                String body = o.optString("body", "");
                int cut = body.indexOf("\n---");          // bỏ phần thông tin máy tự thêm
                if (cut > 0) body = body.substring(0, cut);
                if (body.length() > 400) body = body.substring(0, 400) + "…";
                out.put(new JSONObject().put("n", o.optInt("number")).put("title", t.substring(TAG_GY.length()).trim())
                    .put("body", body.trim()).put("state", o.optString("state")).put("comments", o.optInt("comments"))
                    .put("date", o.optString("created_at", "").replaceFirst("T.*", "")).put("url", o.optString("html_url")));
            }
            String s = new JSONObject().put("ok", true).put("items", out).toString();
            Weather.prefs(c).edit().putString("gy_cache", s).apply();
            return s;
        } catch (Exception e) {
            String cache = Weather.prefs(c).getString("gy_cache", null);
            try {
                JSONObject o = cache != null ? new JSONObject(cache) : new JSONObject().put("items", new JSONArray());
                return o.put("ok", false).put("err", netMsg(e)).toString();
            } catch (Exception ignored) { return "{\"ok\":false,\"items\":[]}"; }
        }
    }

    /** Link mở trang tạo góp ý trên GitHub, điền sẵn tiêu đề & nội dung. */
    static String feedbackUrl(String kind, String title, String body) {
        String t = TAG_GY + " " + (kind == null || kind.isEmpty() || "Góp ý".equals(kind) ? "" : kind + ": ") + title;
        if (body.length() > 5000) body = body.substring(0, 5000) + "\n…";
        return "https://github.com/" + UpdateRules.REPO + "/issues/new?title=" + Uri.encode(t) + "&body=" + Uri.encode(body);
    }

    private static String netMsg(Exception e) {
        String m = String.valueOf(e.getMessage());
        if (m.contains("403")) return "GitHub tạm giới hạn lượt xem, thử lại sau ít phút";
        if (e instanceof java.net.UnknownHostException || e instanceof java.net.SocketTimeoutException) return "Không có mạng";
        return "Không tải được (" + m + ")";
    }

    /* ===================== icon riêng ===================== */

    static File customFile(Context c) { return new File(c.getFilesDir(), "icon_custom.png"); }

    /** Đọc ảnh người dùng chọn, cắt vuông giữa, 432px (đủ nét cho icon thích ứng 108dp). Trả data-URL xem trước. */
    static String saveCustom(Context c, Uri uri) throws Exception {
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        try (InputStream in = c.getContentResolver().openInputStream(uri)) { BitmapFactory.decodeStream(in, null, o); }
        int sample = 1;
        while (Math.min(o.outWidth, o.outHeight) / (sample * 2) >= 432) sample *= 2;
        BitmapFactory.Options o2 = new BitmapFactory.Options();
        o2.inSampleSize = sample;
        Bitmap b;
        try (InputStream in = c.getContentResolver().openInputStream(uri)) { b = BitmapFactory.decodeStream(in, null, o2); }
        if (b == null) throw new Exception("Không đọc được ảnh");
        b = rotateByExif(c, uri, b);
        int s = Math.min(b.getWidth(), b.getHeight());
        Bitmap sq = Bitmap.createBitmap(b, (b.getWidth() - s) / 2, (b.getHeight() - s) / 2, s, s);
        Bitmap out = Bitmap.createScaledBitmap(sq, 432, 432, true);
        try (FileOutputStream f = new FileOutputStream(customFile(c))) { out.compress(Bitmap.CompressFormat.PNG, 100, f); }
        return dataUrl(out, 160);
    }

    private static Bitmap rotateByExif(Context c, Uri uri, Bitmap b) {
        try (InputStream in = c.getContentResolver().openInputStream(uri)) {
            android.media.ExifInterface ex = new android.media.ExifInterface(in);
            int ori = ex.getAttributeInt(android.media.ExifInterface.TAG_ORIENTATION, 1);
            int deg = ori == 6 ? 90 : ori == 3 ? 180 : ori == 8 ? 270 : 0;
            if (deg == 0) return b;
            Matrix m = new Matrix();
            m.postRotate(deg);
            return Bitmap.createBitmap(b, 0, 0, b.getWidth(), b.getHeight(), m, true);
        } catch (Exception e) { return b; }
    }

    static String dataUrl(Bitmap b, int size) {
        Bitmap s = Bitmap.createScaledBitmap(b, size, size, true);
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        s.compress(Bitmap.CompressFormat.PNG, 100, bo);
        return "data:image/png;base64," + Base64.encodeToString(bo.toByteArray(), Base64.NO_WRAP);
    }

    /** Ảnh xem trước của icon cổ điển (vẽ từ tài nguyên icon thích ứng). */
    static String classicPreview(Context c) {
        try {
            Drawable d = c.getDrawable(R.mipmap.ic_launcher_classic);
            Bitmap b = Bitmap.createBitmap(160, 160, Bitmap.Config.ARGB_8888);
            Canvas cv = new Canvas(b);
            d.setBounds(0, 0, 160, 160);
            d.draw(cv);
            return dataUrl(b, 160);
        } catch (Exception e) { return ""; }
    }

    static String customPreview(Context c) {
        File f = customFile(c);
        if (!f.exists()) return "";
        Bitmap b = BitmapFactory.decodeFile(f.getAbsolutePath());
        return b == null ? "" : dataUrl(b, 160);
    }

    /**
     * Ghim lối tắt mở app với icon đã chọn lên màn hình chính.
     * kind: "vn" (Vạn Niên), "classic" (cổ điển), "custom" (ảnh người dùng). Trả "ok" | lý do lỗi.
     */
    static String pinIcon(Context c, String kind, String label) {
        ShortcutManager sm = c.getSystemService(ShortcutManager.class);
        if (sm == null || !sm.isRequestPinShortcutSupported()) return "unsupported";
        Icon icon;
        if ("custom".equals(kind)) {
            File f = customFile(c);
            Bitmap b = f.exists() ? BitmapFactory.decodeFile(f.getAbsolutePath()) : null;
            if (b == null) return "noimage";
            icon = Icon.createWithAdaptiveBitmap(b);   // ảnh tràn viền; launcher tự bo theo hình icon của máy
        } else if ("classic".equals(kind)) {
            icon = Icon.createWithResource(c, R.mipmap.ic_launcher_classic);
        } else {
            icon = Icon.createWithResource(c, R.mipmap.ic_launcher);
        }
        String name = label == null || label.trim().isEmpty() ? "Lịch Việt" : label.trim();
        if (name.length() > 24) name = name.substring(0, 24);
        Intent open = new Intent(c, MainActivity.class).setAction(Intent.ACTION_MAIN)
            .addCategory(Intent.CATEGORY_LAUNCHER).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        ShortcutInfo si = new ShortcutInfo.Builder(c, "icon_" + kind + "_" + System.currentTimeMillis())
            .setShortLabel(name).setLongLabel(name).setIcon(icon).setIntent(open).build();
        try {
            return sm.requestPinShortcut(si, null) ? "ok" : "denied";
        } catch (Exception e) {
            return "error: " + e.getMessage();
        }
    }

    /* ===================== phông chữ của người dùng ===================== */

    static File fontDir(Context c) { File d = new File(c.getFilesDir(), "fonts"); if (!d.exists()) d.mkdirs(); return d; }

    /** Chép file .ttf/.otf người dùng chọn vào bộ nhớ app. Trả {id,name} hoặc {err}. */
    static String importFont(Context c, Uri uri) {
        try {
            String name = "Phông";
            try (android.database.Cursor cu = c.getContentResolver().query(uri, new String[]{android.provider.OpenableColumns.DISPLAY_NAME}, null, null, null)) {
                if (cu != null && cu.moveToFirst()) name = cu.getString(0);
            } catch (Exception ignored) { }
            String low = name.toLowerCase(java.util.Locale.ROOT);
            String ext = low.endsWith(".otf") ? ".otf" : low.endsWith(".woff2") ? ".woff2" : low.endsWith(".woff") ? ".woff" : ".ttf";
            String base = name.replaceFirst("\\.[A-Za-z0-9]+$", "");
            String id = base.replaceAll("[^A-Za-z0-9_-]+", "_");
            if (id.isEmpty()) id = "font";
            if (id.length() > 40) id = id.substring(0, 40);
            File out = new File(fontDir(c), id + ext);
            byte[] head = new byte[4];
            long total = 0;
            try (InputStream in = c.getContentResolver().openInputStream(uri); FileOutputStream f = new FileOutputStream(out)) {
                byte[] buf = new byte[16384];
                int n, first = 0;
                while (in != null && (n = in.read(buf)) > 0) {
                    if (first < 4) { int k = Math.min(4 - first, n); System.arraycopy(buf, 0, head, first, k); first += k; }
                    total += n;
                    if (total > 15_000_000) throw new Exception("File quá lớn (tối đa 15 MB)");
                    f.write(buf, 0, n);
                }
            }
            String sig = new String(head, java.nio.charset.StandardCharsets.ISO_8859_1);
            boolean ok = sig.equals("OTTO") || sig.equals("true") || sig.equals("wOFF") || sig.equals("wOF2") || (head[0] == 0 && head[1] == 1 && head[2] == 0 && head[3] == 0);
            if (!ok) { out.delete(); return new JSONObject().put("err", "Không phải file phông chữ (.ttf, .otf)").toString(); }
            String label = base.replace('_', ' ').replace('-', ' ').trim();
            return new JSONObject().put("id", out.getName()).put("name", label).toString();
        } catch (Exception e) {
            try { return new JSONObject().put("err", String.valueOf(e.getMessage())).toString(); } catch (Exception x) { return "{}"; }
        }
    }

    static String listFonts(Context c) {
        JSONArray a = new JSONArray();
        File[] fs = fontDir(c).listFiles();
        if (fs != null) {
            java.util.Arrays.sort(fs);
            for (File f : fs) {
                try {
                    String label = f.getName().replaceFirst("\\.[A-Za-z0-9]+$", "").replace('_', ' ').replace('-', ' ').trim();
                    a.put(new JSONObject().put("id", f.getName()).put("name", label).put("kb", f.length() / 1024));
                } catch (Exception ignored) { }
            }
        }
        return a.toString();
    }

    static String fontData(Context c, String id) {
        try {
            File f = new File(fontDir(c), new File(id).getName());   // chặn đường dẫn ra ngoài thư mục
            if (!f.exists()) return "";
            byte[] b = java.nio.file.Files.readAllBytes(f.toPath());
            return Base64.encodeToString(b, Base64.NO_WRAP);
        } catch (Exception e) { return ""; }
    }

    static boolean deleteFont(Context c, String id) { return new File(fontDir(c), new File(id).getName()).delete(); }
}
