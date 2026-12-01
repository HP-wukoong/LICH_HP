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
            JSONArray a = new JSONArray(Weather.prefs(c).getString("reminders", "[]"));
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
        for (int id : ids) render(c, m, id);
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
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_gio);
            List<Item> list = upcoming(c, 3);
            int[] rows = {R.id.gio_1, R.id.gio_2, R.id.gio_3};
            for (int i = 0; i < 3; i++) {
                if (i < list.size()) {
                    Item it = list.get(i);
                    String when = it.k == 0 ? "Hôm nay" : it.k == 1 ? "Ngày mai (hôm nay cáo giỗ)" : "Còn " + it.k + " ngày";
                    v.setTextViewText(rows[i], it.name + "\n" + when + " · " + it.d + "/" + it.m + " (ÂL " + it.ld + "/" + it.lm + ")");
                } else {
                    v.setTextViewText(rows[i], i == 0 ? "Chưa có ngày giỗ.\nChạm để mở Sổ giỗ gia tộc và ghi thêm." : "");
                }
            }
            Intent open = new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP)
                    .putExtra(MainActivity.EXTRA_ACTION, "tool:sogio").setData(Uri.parse("lichviet://gio/" + id));
            v.setOnClickPendingIntent(R.id.gio_root, PendingIntent.getActivity(c, 7000 + id, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            m.updateAppWidget(id, v);
        } catch (Exception e) {
            CrashLog.note("gio render: " + e);
        }
    }
}
