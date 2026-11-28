package vn.cuong.lichviet;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.os.Build;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Tải bản cập nhật về máy, kiểm tra đúng app + bản mới hơn + CÙNG chữ ký, rồi cài bằng PackageInstaller
 * (Android sẽ hỏi người dùng xác nhận). Không cài được thì báo lỗi rõ ràng.
 */
public final class Updater {
    static final String ACTION_STATUS = "vn.cuong.lichviet.INSTALL_STATUS";

    interface Progress {
        void on(int percent);
    }

    private Updater() {
    }

    static File apkFile(Context c) {
        File d = new File(c.getCacheDir(), "update");
        //noinspection ResultOfMethodCallIgnored
        d.mkdirs();
        return new File(d, "LichViet-update.apk");
    }

    /** Tải về; trả về null nếu xong, hoặc thông báo lỗi. */
    static String download(Context c, String url, Progress p) {
        if (!UpdateRules.safeUrl(url)) {
            return "Link tải không hợp lệ";
        }
        File out = apkFile(c), tmp = new File(out.getPath() + ".part");
        HttpURLConnection con = null;
        try {
            con = (HttpURLConnection) new URL(url).openConnection();
            con.setInstanceFollowRedirects(true); // GitHub chuyển hướng tới máy chủ tệp (https -> https)
            con.setConnectTimeout(15000);
            con.setReadTimeout(30000);
            con.setRequestProperty("User-Agent", "LichViet-Android/" + BuildConfig.VERSION_NAME);
            int code = con.getResponseCode();
            if (code == 404) {
                return "Bản phát hành chưa có file APK đính kèm";
            }
            if (code != 200) {
                return "Máy chủ trả mã " + code;
            }
            long total = con.getContentLengthLong();
            if (total > 60L * 1024 * 1024) {
                return "File quá lớn, đã dừng";
            }
            try (InputStream in = con.getInputStream(); OutputStream o = new FileOutputStream(tmp)) {
                byte[] buf = new byte[64 * 1024];
                long got = 0;
                int n, last = -1;
                while ((n = in.read(buf)) > 0) {
                    o.write(buf, 0, n);
                    got += n;
                    if (got > 60L * 1024 * 1024) {
                        return "File quá lớn, đã dừng";
                    }
                    int pct = total > 0 ? (int) (got * 100 / total) : -1;
                    if (pct != last) {
                        last = pct;
                        p.on(pct);
                    }
                }
            }
            //noinspection ResultOfMethodCallIgnored
            out.delete();
            if (!tmp.renameTo(out)) {
                return "Không lưu được file tải về";
            }
            return verify(c, out);
        } catch (java.net.UnknownHostException e) {
            return "Không có kết nối mạng";
        } catch (Exception e) {
            CrashLog.note("download: " + e);
            return "Tải về bị gián đoạn (" + e.getClass().getSimpleName() + ")";
        } finally {
            if (con != null) {
                con.disconnect();
            }
            //noinspection ResultOfMethodCallIgnored
            tmp.delete();
        }
    }

    @SuppressWarnings("deprecation")
    static Signature[] sigs(PackageInfo pi) {
        if (Build.VERSION.SDK_INT >= 28 && pi.signingInfo != null) {
            return pi.signingInfo.hasMultipleSigners() ? pi.signingInfo.getApkContentsSigners() : pi.signingInfo.getSigningCertificateHistory();
        }
        return pi.signatures;
    }

    /** Đúng gói, mới hơn bản đang cài, cùng chữ ký. */
    @SuppressWarnings("deprecation")
    static String verify(Context c, File f) {
        try {
            PackageManager pm = c.getPackageManager();
            int flag = Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
            PackageInfo nu = pm.getPackageArchiveInfo(f.getPath(), flag);
            if (nu == null) {
                return "File tải về bị hỏng";
            }
            if (!c.getPackageName().equals(nu.packageName)) {
                return "File không phải Lịch Việt";
            }
            PackageInfo cur = pm.getPackageInfo(c.getPackageName(), flag);
            long nv = Build.VERSION.SDK_INT >= 28 ? nu.getLongVersionCode() : nu.versionCode;
            long cv = Build.VERSION.SDK_INT >= 28 ? cur.getLongVersionCode() : cur.versionCode;
            if (nv <= cv) {
                return "Bản tải về không mới hơn bản đang dùng";
            }
            Signature[] a = sigs(nu), b = sigs(cur);
            // chứng chỉ ký hiện hành (phần tử cuối) của 2 bản phải trùng nhau
            if (a == null || b == null || a.length == 0 || b.length == 0 || !a[a.length - 1].equals(b[b.length - 1])) {
                return "Chữ ký không khớp – không cài để bảo vệ dữ liệu";
            }
            return null;
        } catch (Exception e) {
            CrashLog.note("verify: " + e);
            return "Không kiểm tra được file tải về";
        }
    }

    static boolean canInstall(Context c) {
        return c.getPackageManager().canRequestPackageInstalls();
    }

    /** Gửi file cho trình cài đặt của Android. Trả về null nếu đã gửi. */
    static String install(Context c) {
        File f = apkFile(c);
        if (!f.exists()) {
            return "Chưa có file cập nhật – tải lại";
        }
        String v = verify(c, f);
        if (v != null) {
            return v;
        }
        try {
            PackageInstaller pi = c.getPackageManager().getPackageInstaller();
            PackageInstaller.SessionParams sp = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
            sp.setAppPackageName(c.getPackageName());
            sp.setSize(f.length());
            int id = pi.createSession(sp);
            try (PackageInstaller.Session s = pi.openSession(id)) {
                try (InputStream in = new FileInputStream(f); OutputStream o = s.openWrite("base.apk", 0, f.length())) {
                    byte[] buf = new byte[64 * 1024];
                    int n;
                    while ((n = in.read(buf)) > 0) {
                        o.write(buf, 0, n);
                    }
                    s.fsync(o);
                }
                Intent i = new Intent(c, InstallReceiver.class).setAction(ACTION_STATUS);
                int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
                s.commit(PendingIntent.getBroadcast(c, id, i, flags).getIntentSender());
            }
            return null;
        } catch (Exception e) {
            CrashLog.note("install: " + e);
            return "Không mở được trình cài đặt: " + e.getClass().getSimpleName();
        }
    }
}
