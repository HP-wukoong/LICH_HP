package vn.cuong.lichviet;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/** Widget "Ngày giỗ sắp tới": 3 ngày giỗ gần nhất trong Sổ giỗ, đếm ngược; chạm mở Sổ giỗ. */
public class GioWidget extends AppWidgetProvider {
    static final class Item implements Comparable<Item> {
        String name; int k, d, m, y, ld, lm;
        public int compareTo(Item o) { return Integer.compare(k, o.k); }
    }

    static List<Item> upcoming(Context c, int max) {
        List<Item> out = new ArrayList<>();
        try {
            JSONArray a = new JSONArray(Wg.remJson(c));
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i), g = o.optJSONObject("gio");
                if (g == null) continue;
                ReminderRules.Rule r = new ReminderRules.Rule(o.optString("title"), o.optInt("d"), o.optInt("m"), o.optInt("every"), 0);
                Calendar t = Calendar.getInstance();
                for (int k = 0; k < 400; k++) {
                    int d = t.get(Calendar.DAY_OF_MONTH), m = t.get(Calendar.MONTH) + 1, y = t.get(Calendar.YEAR);
                    if (ReminderRules.matches(r, d, m, y)) {
                        Item it = new Item();
                        String vai = g.optString("vai", ""), ten = g.optString("ten", "");
                        it.name = (vai + " " + ten).trim(); if (it.name.isEmpty()) it.name = o.optString("title");
                        it.k = k; it.d = d; it.m = m; it.y = y; it.ld = r.day; it.lm = r.month;
                        out.add(it); break;
                    }
                    t.add(Calendar.DAY_OF_MONTH, 1);
                }
            }
        } catch (Exception e) {
            CrashLog.note("gio upcoming: " + e);
        }
        Collections.sort(out);
        return out.size() > max ? out.subList(0, max) : out;
    }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        final int[] ids2 = ids.clone();
        WidgetRenderer.inBackground(this, () -> { for (int id : ids2) render(c, m, id); });
        WidgetRenderer.scheduleMidnight(c);
    }

    static void updateAll(Context c) {
        try {
            AppWidgetManager m = AppWidgetManager.getInstance(c);
            for (int id : m.getAppWidgetIds(new ComponentName(c, GioWidget.class))) render(c, m, id);
        } catch (Exception e) {
            CrashLog.note("gio updateAll: " + e);
        }
    }

    static void render(Context c, AppWidgetManager m, int id) {
        try {
            Wg.gio(c, m, id);
        } catch (Throwable e) {
            CrashLog.note("gio render: " + e);
        }
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, android.os.Bundle o) { WidgetRenderer.inBackground(this, () -> render(c, m, id)); }
}
