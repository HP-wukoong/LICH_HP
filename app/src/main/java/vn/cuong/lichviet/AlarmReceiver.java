package vn.cuong.lichviet;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Báo thức nội bộ (không export): sang ngày mới, mốc lời chào, nhắc việc âm lịch. */
public class AlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        String a = i.getAction();
        if (Reminders.ACTION.equals(a)) {
            Reminders.fire(c);
            Reminders.schedule(c);
            return;
        }
        WidgetRenderer.updateAll(c);
        WidgetRenderer.scheduleMidnight(c);
    }
}
