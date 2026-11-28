package vn.cuong.lichviet;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import java.util.concurrent.atomic.AtomicBoolean;

public abstract class BaseWidget extends AppWidgetProvider {
    public static final String ACTION_NEXT_QUOTE = "vn.cuong.lichviet.NEXT_QUOTE";
    public static final String ACTION_REFRESH = "vn.cuong.lichviet.REFRESH";
    private static final AtomicBoolean busy = new AtomicBoolean(false);

    protected abstract String type();

    @Override // android.appwidget.AppWidgetProvider
    public void onEnabled(Context c) {
        WidgetRenderer.schedulePeriodic(c);
    }

    @Override // android.appwidget.AppWidgetProvider
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) {
            try {
                WidgetRenderer.render(c, m, id, type());
            } catch (Exception e) {
            }
        }
        WidgetRenderer.scheduleMidnight(c);
        WidgetRenderer.schedulePeriodic(c);
        long stale = (Weather.interval(c) * 60000) - 60000;
        if (System.currentTimeMillis() - Weather.cachedTs(c) > stale) {
            refreshAsync(c, this);
        }
    }

    @Override // android.appwidget.AppWidgetProvider
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) {
        try {
            WidgetRenderer.render(c, m, id, type());
        } catch (Exception e) {
            CrashLog.note("widget resize: " + e);
        }
    }

    @Override // android.appwidget.AppWidgetProvider, android.content.BroadcastReceiver
    public void onReceive(Context c, Intent i) {
        if (!ACTION_REFRESH.equals(i.getAction())) {
            if (!ACTION_NEXT_QUOTE.equals(i.getAction())) {
                super.onReceive(c, i);
                return;
            } else {
                Quotes.next(c);
                WidgetRenderer.updateAll(c);
                return;
            }
        }
        refreshAsync(c, this);
    }

    @Override // android.appwidget.AppWidgetProvider
    public void onDeleted(Context c, int[] ids) {
        for (int id : ids) {
            Weather.prefs(c).edit().remove("wcfg_" + id).apply();
        }
    }

    static void refreshAsync(Context c, BroadcastReceiver r) {
        if (!Weather.hasLocation(c) || !busy.compareAndSet(false, true)) {
            return;
        }
        final BroadcastReceiver.PendingResult pr = r.goAsync();
        final Context app = c.getApplicationContext();
        WidgetRenderer.refreshing = true;
        WidgetRenderer.updateAll(app);
        new Thread(new Runnable() { // from class: vn.cuong.lichviet.BaseWidget$$ExternalSyntheticLambda0
            @Override // java.lang.Runnable
            public final void run() {
                BaseWidget.lambda$refreshAsync$0(app, pr);
            }
        }).start();
    }

    static /* synthetic */ void lambda$refreshAsync$0(Context app, BroadcastReceiver.PendingResult pr) {
        try {
            Weather.tryUpdateLocation(app);
            Weather.refresh(app);
        } finally {
            WidgetRenderer.refreshing = false;
            WidgetRenderer.updateAll(app);
            busy.set(false);
            pr.finish();
        }
    }
}
