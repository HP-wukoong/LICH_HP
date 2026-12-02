package vn.cuong.lichviet;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Báo thức nội bộ (không export): sang ngày mới, mốc lời chào, nhắc việc âm lịch. */
public class AlarmReceiver extends BroadcastReceiver {
    static final String ACTION_TEST = "vn.cuong.lichviet.TEST_NOTIF";

    @Override
    public void onReceive(Context c, Intent i) {
        String a = i.getAction();
        if (ACTION_TEST.equals(a)) {
            Notifier.post(c, Notifier.CH_REMIND, 2998, "Nhắc thử thành công ✓", "Thông báo đến đúng giờ khi màn hình tắt – nhắc việc, ngày giỗ sẽ chạy bình thường.");
            return;
        }
        if (Reminders.ACTION.equals(a)) {
            Reminders.fire(c);
            Reminders.schedule(c);
            return;
        }
        WidgetRenderer.scheduleMidnight(c);
        final Context app = c.getApplicationContext();
        WidgetRenderer.inBackground(this, () -> {
            WidgetRenderer.updateAll(app);
            try { AutoBackup.maybeRun(app); } catch (Throwable e) { CrashLog.note("bk: " + e); }
        });
    }
}
