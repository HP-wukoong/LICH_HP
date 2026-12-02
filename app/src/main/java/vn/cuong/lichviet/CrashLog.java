package vn.cuong.lichviet;

import android.content.Context;
import java.io.File;
import java.io.FileOutputStream;
import java.io.PrintWriter;
import java.io.StringWriter;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** Nhật ký lỗi lưu trên máy (không gửi đi đâu). Giữ tối đa ~32 KB gần nhất. */
public final class CrashLog {
    private static final int MAX = 32 * 1024;
    private static volatile File file;

    private CrashLog() {
    }

    static void init(Context c) {
        file = new File(c.getFilesDir(), "loi.txt");
    }

    static synchronized void note(String msg) {
        try { android.util.Log.w("LichVietLog", msg); } catch (Throwable ignored) { } // để test máy ảo đọc được qua logcat
        File f = file;
        if (f == null || msg == null) {
            return;
        }
        try {
            String line = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US).format(new Date()) + "  " + msg + "\n";
            String old = f.exists() ? new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8) : "";
            String all = old + line;
            if (all.length() > MAX) {
                all = all.substring(all.length() - MAX);
            }
            try (FileOutputStream o = new FileOutputStream(f, false)) {
                o.write(all.getBytes(StandardCharsets.UTF_8));
            }
        } catch (Throwable ignored) {
        }
    }

    static void crash(Thread t, Throwable e) {
        StringWriter sw = new StringWriter();
        e.printStackTrace(new PrintWriter(sw));
        note("CRASH v" + BuildConfig.VERSION_NAME + " [" + t.getName() + "] " + android.os.Build.MANUFACTURER + " " + android.os.Build.MODEL
            + " Android " + android.os.Build.VERSION.RELEASE + "\n" + sw);
    }

    static synchronized String read() {
        File f = file;
        try {
            return f != null && f.exists() ? new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8) : "";
        } catch (Throwable e) {
            return "";
        }
    }

    static synchronized void clear() {
        File f = file;
        if (f != null) {
            //noinspection ResultOfMethodCallIgnored
            f.delete();
        }
    }
}
