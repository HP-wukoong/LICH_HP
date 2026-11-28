package vn.cuong.lichviet;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

public final class Notifier {
    static final String CH_REMIND = "nhac_viec";
    static final String CH_WEATHER = "thoi_tiet";
    static final String CH_UPDATE = "cap_nhat";

    private Notifier() {
    }

    static void createChannels(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null) {
            return;
        }
        NotificationChannel a = new NotificationChannel(CH_REMIND, "Nhắc việc âm lịch", NotificationManager.IMPORTANCE_DEFAULT);
        a.setDescription("Giỗ, mùng 1, rằm, sinh nhật âm lịch…");
        NotificationChannel b = new NotificationChannel(CH_WEATHER, "Cảnh báo thời tiết", NotificationManager.IMPORTANCE_DEFAULT);
        b.setDescription("Sắp mưa, nắng nóng, tia UV cao");
        NotificationChannel u = new NotificationChannel(CH_UPDATE, "Bản cập nhật", NotificationManager.IMPORTANCE_DEFAULT);
        u.setDescription("Báo khi có phiên bản Lịch Việt mới");
        nm.createNotificationChannel(a);
        nm.createNotificationChannel(b);
        nm.createNotificationChannel(u);
    }

    static boolean allowed(Context c) {
        if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission("android.permission.POST_NOTIFICATIONS") != 0) {
            return false;
        }
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        return nm != null && nm.areNotificationsEnabled();
    }

    static void post(Context c, String channel, int id, String title, String text) {
        post(c, channel, id, title, text, null);
    }

    /** action: việc cần làm khi mở app từ thông báo (vd "update" = mở bảng cập nhật). */
    static void post(Context c, String channel, int id, String title, String text, String action) {
        if (!allowed(c)) {
            return;
        }
        try {
            Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            if (action != null) {
                open.putExtra(MainActivity.EXTRA_ACTION, action);
            }
            PendingIntent pi = PendingIntent.getActivity(c, id, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            Notification n = new Notification.Builder(c, channel)
                .setSmallIcon(R.drawable.ic_notify)
                .setContentTitle(title)
                .setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text))
                .setContentIntent(pi)
                .setAutoCancel(true)
                .build();
            c.getSystemService(NotificationManager.class).notify(id, n);
        } catch (Exception e) {
            CrashLog.note("notify: " + e);
        }
    }
}
