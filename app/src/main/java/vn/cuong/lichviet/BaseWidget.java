package vn.cuong.lichviet;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import java.util.concurrent.atomic.AtomicBoolean;

/** Lớp chung cho 6 widget cấu hình được. */
public abstract class BaseWidget extends AppWidgetProvider {
    public static final String ACTION_NEXT_QUOTE = "vn.cuong.lichviet.NEXT_QUOTE";
    public static final String ACTION_REFRESH = "vn.cuong.lichviet.REFRESH";
    public static final String ACTION_PREV = "vn.cuong.lichviet.W_PREV";
    public static final String ACTION_NEXT = "vn.cuong.lichviet.W_NEXT";
    public static final String ACTION_HOME = "vn.cuong.lichviet.W_HOME";
    private static final AtomicBoolean busy = new AtomicBoolean(false);

    protected abstract String type();

    @Override
    public void onEnabled(Context c) {
        WidgetRenderer.schedulePeriodic(c);
    }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        final String t = type();
        final int[] ids2 = ids.clone();
        WidgetRenderer.inBackground(this, () -> { for (int id : ids2) WidgetRenderer.render(c, m, id, t); });
        WidgetRenderer.scheduleMidnight(c);
        WidgetRenderer.schedulePeriodic(c);
        long stale = Weather.interval(c) * 60000L - 60000L;
        if (System.currentTimeMillis() - Weather.cachedTs(c) > stale) refreshAsync(c, this);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) {
        final String t = type();
        WidgetRenderer.inBackground(this, () -> WidgetRenderer.render(c, m, id, t)); // đổi kích thước -> vẽ lại đúng cỡ
    }

    @Override
    public void onReceive(Context c, Intent i) {
        String a = i.getAction();
        int id = i.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
        if (ACTION_REFRESH.equals(a)) {
            refreshAsync(c, this);
        } else if (ACTION_NEXT_QUOTE.equals(a)) {
            Quotes.next(c);
            WidgetRenderer.inBackground(this, () -> WidgetRenderer.updateAll(c));
        } else if ((ACTION_PREV.equals(a) || ACTION_NEXT.equals(a) || ACTION_HOME.equals(a)) && id != AppWidgetManager.INVALID_APPWIDGET_ID) {
            int off = ACTION_HOME.equals(a) ? 0 : Wg.monthOffset(c, id) + (ACTION_NEXT.equals(a) ? 1 : -1);
            Wg.setMonthOffset(c, id, off);
            final String t = type();
            WidgetRenderer.inBackground(this, () -> WidgetRenderer.render(c, AppWidgetManager.getInstance(c), id, t));
        } else {
            super.onReceive(c, i);
        }
    }

    @Override
    public void onDeleted(Context c, int[] ids) {
        for (int id : ids) Weather.prefs(c).edit().remove("wcfg_" + id).apply();
    }

    static void refreshAsync(Context c, BroadcastReceiver r) {
        if (!Weather.hasLocation(c) || !busy.compareAndSet(false, true)) return;
        final BroadcastReceiver.PendingResult pr = r.goAsync();
        final Context app = c.getApplicationContext();
        WidgetRenderer.refreshing = true;
        WidgetRenderer.updateAllAsync(app);
        new Thread(() -> {
            try {
                Weather.tryUpdateLocation(app);
                Weather.refresh(app);
            } catch (Exception e) {
                CrashLog.note("widget refresh: " + e);
            } finally {
                WidgetRenderer.refreshing = false;
                WidgetRenderer.updateAll(app);
                busy.set(false);
                pr.finish();
            }
        }).start();
    }
}
