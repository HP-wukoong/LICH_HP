package vn.cuong.lichviet;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Sự kiện hệ thống: đổi giờ/múi giờ, khởi động lại, cập nhật app, lịch máy thay đổi. */
public class UpdateReceiver extends BroadcastReceiver {
    public static final String ACTION_MIDNIGHT = "vn.cuong.lichviet.MIDNIGHT";
    public static final String ACTION_PERIODIC = "vn.cuong.lichviet.PERIODIC";

    @Override
    public void onReceive(Context c, Intent i) {
        // Receiver này export để nhận broadcast hệ thống; không làm việc nặng theo lệnh từ app khác.
        WidgetRenderer.updateAllAsync(c);
        WidgetRenderer.scheduleMidnight(c);
        WidgetRenderer.schedulePeriodic(c);
        Reminders.schedule(c);
    }
}
