package vn.cuong.lichviet;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Calendar;

/**
 * Sao lưu tự động: ghi bản sao lưu (JSON – cùng định dạng "Xuất / gửi đi") vào thư mục Tải về/LichViet
 * của máy, giữ 6 bản mới nhất. Không cần quyền bộ nhớ (MediaStore, Android 10+); máy cũ hơn ghi vào thư mục riêng của app.
 * Tần suất: tắt / hằng ngày / hằng tuần (mặc định), chạy trong tác vụ nền định kỳ (WeatherJob).
 */
final class AutoBackup {
    private AutoBackup() {
    }

    static final String DIR = "Download/LichViet/";
    static final int KEEP = 6;

    static String freq(Context c) { return Weather.prefs(c).getString("bk_freq", "week"); }

    static void setFreq(Context c, String f) {
        if (!"off".equals(f) && !"day".equals(f)) f = "week";
        Weather.prefs(c).edit().putString("bk_freq", f).apply();
    }

    static long last(Context c) { return Weather.prefs(c).getLong("bk_last", 0); }

    static String lastName(Context c) { return Weather.prefs(c).getString("bk_last_name", ""); }

    /** Gọi định kỳ: sao lưu nếu đến hạn. */
    static void maybeRun(Context c) {
        String f = freq(c);
        if ("off".equals(f)) return;
        long due = "day".equals(f) ? 20 * 3600_000L : 6 * 86400_000L + 20 * 3600_000L;
        if (System.currentTimeMillis() - last(c) < due) return;
        run(c);
    }

    /** Sao lưu ngay. Trả về tên file hoặc null nếu lỗi. */
    static synchronized String run(Context c) {
        try {
            String json = SettingsIO.export(c);
            Calendar t = Calendar.getInstance();
            String name = String.format(java.util.Locale.US, "LichViet-saoluu-%04d%02d%02d-%02d%02d.json", t.get(Calendar.YEAR),
                    t.get(Calendar.MONTH) + 1, t.get(Calendar.DAY_OF_MONTH), t.get(Calendar.HOUR_OF_DAY), t.get(Calendar.MINUTE));
            byte[] data = json.getBytes(StandardCharsets.UTF_8);
            if (Build.VERSION.SDK_INT >= 29) {
                ContentResolver cr = c.getContentResolver();
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, DIR);
                Uri u = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (u == null) return null;
                try (OutputStream o = cr.openOutputStream(u)) {
                    if (o == null) return null;
                    o.write(data);
                }
                prune(c);
            } else {
                File d = new File(c.getExternalFilesDir(null), "saoluu");
                d.mkdirs();
                try (FileOutputStream o = new FileOutputStream(new File(d, name))) {
                    o.write(data);
                }
                File[] fs = d.listFiles();
                if (fs != null && fs.length > KEEP) {
                    java.util.Arrays.sort(fs, (a, b) -> a.getName().compareTo(b.getName()));
                    for (int i = 0; i < fs.length - KEEP; i++) fs[i].delete();
                }
            }
            Weather.prefs(c).edit().putLong("bk_last", System.currentTimeMillis()).putString("bk_last_name", name).apply();
            return name;
        } catch (Exception e) {
            CrashLog.note("autobackup: " + e);
            return null;
        }
    }

    /** Xóa bớt bản cũ do chính app tạo (giữ KEEP bản). */
    static void prune(Context c) {
        if (Build.VERSION.SDK_INT < 29) return;
        ContentResolver cr = c.getContentResolver();
        String[] cols = {MediaStore.MediaColumns._ID, MediaStore.MediaColumns.DISPLAY_NAME};
        String sel = MediaStore.MediaColumns.RELATIVE_PATH + "=? AND " + MediaStore.MediaColumns.DISPLAY_NAME + " LIKE 'LichViet-saoluu-%'";
        try (Cursor cur = cr.query(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cols, sel, new String[]{DIR}, MediaStore.MediaColumns.DISPLAY_NAME + " DESC")) {
            int i = 0;
            while (cur != null && cur.moveToNext()) {
                if (++i > KEEP) cr.delete(Uri.withAppendedPath(MediaStore.Downloads.EXTERNAL_CONTENT_URI, String.valueOf(cur.getLong(0))), null, null);
            }
        } catch (Exception e) {
            CrashLog.note("autobackup prune: " + e);
        }
    }
}
