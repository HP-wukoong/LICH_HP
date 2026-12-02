package vn.cuong.lichviet;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.widget.RemoteViews;
import java.util.Calendar;

/** Widget "Tờ lịch xé": ngày âm lớn ở giữa, ‹ › lật ngày, chạm mở app đúng ngày đang xem.
 *  Ngày đang lật chỉ giữ trong ngày hôm đó – sang ngày mới tự về hôm nay. */
public class ToLichWidget extends AppWidgetProvider {
    static final String ACT_PREV = "vn.cuong.lichviet.TL_PREV", ACT_NEXT = "vn.cuong.lichviet.TL_NEXT";
    static final String[] THU = {"CHỦ NHẬT", "THỨ HAI", "THỨ BA", "THỨ TƯ", "THỨ NĂM", "THỨ SÁU", "THỨ BẢY"};
    static final int MAX_OFF = 3660;

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("tolich_widget", Context.MODE_PRIVATE); }

    static int todayKey() {
        Calendar t = Calendar.getInstance();
        return t.get(Calendar.YEAR) * 1000 + t.get(Calendar.DAY_OF_YEAR);
    }

    /** Số ngày lệch so với hôm nay; tự về 0 khi đã sang ngày khác. */
    static int offset(Context c, int id) {
        SharedPreferences p = prefs(c);
        if (p.getInt("day_" + id, 0) != todayKey()) return 0;
        return p.getInt("off_" + id, 0);
    }

    static void setOffset(Context c, int id, int off) {
        off = Math.max(-MAX_OFF, Math.min(MAX_OFF, off));
        prefs(c).edit().putInt("off_" + id, off).putInt("day_" + id, todayKey()).apply();
    }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        final int[] ids2 = ids.clone();
        WidgetRenderer.inBackground(this, () -> { for (int id : ids2) render(c, m, id); });
        WidgetRenderer.scheduleMidnight(c);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, android.os.Bundle o) { WidgetRenderer.inBackground(this, () -> render(c, m, id)); }

    @Override
    public void onDeleted(Context c, int[] ids) {
        SharedPreferences.Editor e = prefs(c).edit();
        for (int id : ids) e.remove("off_" + id).remove("day_" + id);
        e.apply();
    }

    @Override
    public void onReceive(Context c, Intent i) {
        String a = i.getAction();
        if (ACT_PREV.equals(a) || ACT_NEXT.equals(a)) {
            int id = i.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
            if (id != AppWidgetManager.INVALID_APPWIDGET_ID) {
                setOffset(c, id, offset(c, id) + (ACT_NEXT.equals(a) ? 1 : -1));
                WidgetRenderer.inBackground(this, () -> render(c, AppWidgetManager.getInstance(c), id));
            }
            return;
        }
        super.onReceive(c, i);
    }

    static void updateAll(Context c) {
        try {
            AppWidgetManager m = AppWidgetManager.getInstance(c);
            for (int id : m.getAppWidgetIds(new ComponentName(c, ToLichWidget.class))) render(c, m, id);
        } catch (Exception e) {
            CrashLog.note("tolich updateAll: " + e);
        }
    }

    static PendingIntent flipIntent(Context c, int id, String action) {
        Intent i = new Intent(c, ToLichWidget.class).setAction(action)
                .putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id)
                .setData(Uri.parse("lichviet://tolich/" + id + "/" + action));
        return PendingIntent.getBroadcast(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void render(Context c, AppWidgetManager m, int id) {
        try {
            Wg.tolich(c, m, id, offset(c, id));
        } catch (Throwable e) {
            CrashLog.note("tolich render: " + e);
        }
    }
}
