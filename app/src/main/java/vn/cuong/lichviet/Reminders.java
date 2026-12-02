package vn.cuong.lichviet;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/** Lưu trữ + hẹn giờ nhắc việc âm lịch. Kiểm tra mỗi ngày vào giờ người dùng chọn. */
public final class Reminders {
    static final String ACTION = "vn.cuong.lichviet.REMIND";

    private Reminders() {
    }

    /* ----- cài đặt thông báo ----- */
    static JSONObject notifCfg(Context c) {
        JSONObject d = new JSONObject();
        try {
            d.put("hour", 7).put("mung1", true).put("ram", true).put("rain", true).put("heat", true).put("le", true);
            String s = Weather.prefs(c).getString("notif", null);
            if (s != null) {
                JSONObject j = new JSONObject(s);
                java.util.Iterator<String> it = j.keys();
                while (it.hasNext()) {
                    String k = it.next();
                    if (d.has(k)) {
                        d.put(k, j.get(k));
                    }
                }
            }
        } catch (Exception ignored) {
        }
        return d;
    }

    static void setNotifCfg(Context c, String json) {
        try {
            JSONObject in = new JSONObject(json), d = notifCfg(c);
            int h = in.optInt("hour", d.optInt("hour"));
            d.put("hour", Math.max(0, Math.min(23, h)));
            for (String k : new String[]{"mung1", "ram", "rain", "heat", "le"}) {
                d.put(k, in.optBoolean(k, d.optBoolean(k)));
            }
            Weather.prefs(c).edit().putString("notif", d.toString()).apply();
            schedule(c);
        } catch (Exception e) {
            CrashLog.note("setNotif: " + e);
        }
    }

    /* ----- danh sách nhắc ----- */
    static String raw(Context c) {
        return Weather.prefs(c).getString("reminders", "[]");
    }

    /** Kiểm tra & chuẩn hóa JSON trước khi lưu. Trả về false nếu dữ liệu sai. */
    static boolean save(Context c, String json) {
        try {
            JSONArray in = new JSONArray(json), out = new JSONArray();
            for (int i = 0; i < in.length() && i < 200; i++) {
                JSONObject o = in.getJSONObject(i);
                String title = o.optString("title", "").trim();
                int day = o.optInt("d"), month = o.optInt("m"), every = o.optInt("every"), before = o.optInt("before");
                if (title.isEmpty() || title.length() > 80 || day < 1 || day > 30 || every < 0 || every > 1) {
                    continue;
                }
                if (every == ReminderRules.EVERY_YEAR && (month < 1 || month > 12)) {
                    continue;
                }
                JSONObject r = new JSONObject().put("id", o.optString("id", Long.toString(System.nanoTime(), 36)))
                    .put("title", title).put("d", day).put("m", month).put("every", every)
                    .put("before", Math.max(0, Math.min(7, before)));
                JSONObject g = o.optJSONObject("gio"); // thông tin Sổ giỗ (tùy chọn)
                if (g != null) {
                    JSONObject s = new JSONObject();
                    for (String k : new String[]{"ten", "vai", "ben", "nam", "note", "huong"}) {
                        String v = g.optString(k, "");
                        if (!v.isEmpty()) s.put(k, v.length() > 160 ? v.substring(0, 160) : v);
                    }
                    r.put("gio", s);
                }
                out.put(r);
            }
            Weather.prefs(c).edit().putString("reminders", out.toString()).apply();
            schedule(c);
            final Context app = c.getApplicationContext();
            WidgetRenderer.BG.execute(() -> GioWidget.updateAll(app));
            return true;
        } catch (Exception e) {
            CrashLog.note("saveReminders: " + e);
            return false;
        }
    }

    static List<ReminderRules.Rule> rules(Context c) {
        List<ReminderRules.Rule> list = new ArrayList<>();
        JSONObject cfg = notifCfg(c);
        if (cfg.optBoolean("mung1")) {
            list.add(new ReminderRules.Rule("Mùng 1 âm lịch", 1, 0, ReminderRules.EVERY_MONTH, 0));
        }
        if (cfg.optBoolean("ram")) {
            list.add(new ReminderRules.Rule("Rằm (15 âm lịch)", 15, 0, ReminderRules.EVERY_MONTH, 0));
        }
        if (cfg.optBoolean("le")) { // lễ tết cổ truyền trong năm: nhắc trước 1 ngày để chuẩn bị lễ
            String[][] le = {{"23", "12", "Ông Công ông Táo (cúng trước 12h trưa)"}, {"30", "12", "Tất niên – Giao thừa"}, {"3", "3", "Tết Hàn thực"},
                    {"10", "3", "Giỗ Tổ Hùng Vương"}, {"15", "4", "Lễ Phật đản"}, {"5", "5", "Tết Đoan ngọ"}, {"15", "7", "Rằm tháng Bảy – Vu Lan"},
                    {"15", "8", "Tết Trung thu"}, {"15", "1", "Rằm tháng Giêng"}, {"15", "10", "Tết Hạ nguyên"}};
            for (String[] x : le) list.add(new ReminderRules.Rule(x[2], Integer.parseInt(x[0]), Integer.parseInt(x[1]), ReminderRules.EVERY_YEAR, 1));
        }
        try {
            JSONArray a = new JSONArray(raw(c));
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i);
                list.add(new ReminderRules.Rule(o.optString("title"), o.optInt("d"), o.optInt("m"), o.optInt("every"), o.optInt("before")));
            }
        } catch (Exception ignored) {
        }
        return list;
    }

    /** Gọi bởi báo thức hằng ngày. */
    static void fire(Context c) {
        Calendar t = Calendar.getInstance();
        int d = t.get(Calendar.DAY_OF_MONTH), m = t.get(Calendar.MONTH) + 1, y = t.get(Calendar.YEAR);
        String key = y + "-" + m + "-" + d;
        if (key.equals(Weather.prefs(c).getString("remind_last", ""))) {
            return; // đã báo hôm nay
        }
        List<String> due = ReminderRules.due(rules(c), d, m, y);
        if (!due.isEmpty()) {
            Lunar.Date L = Lunar.fromSolar(d, m, y);
            String title = due.size() == 1 ? due.get(0) : due.size() + " việc cần nhớ";
            StringBuilder sb = new StringBuilder("Âm lịch " + L.day + "/" + L.month + (L.leap ? " nhuận" : "") + " " + Lunar.canChiYear(L.year));
            for (String s : due) {
                sb.append("\n• ").append(s);
            }
            Notifier.post(c, Notifier.CH_REMIND, 2001, title, sb.toString());
        }
        Weather.prefs(c).edit().putString("remind_last", key).apply();
    }

    /** Báo thức chính xác (đúng giờ kể cả khi máy ngủ) nếu được phép; không thì báo thức thường. */
    static void setAlarm(AlarmManager am, long at, PendingIntent pi) {
        try {
            if (android.os.Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                return;
            }
        } catch (SecurityException e) {
            CrashLog.note("exact alarm: " + e);
        }
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
    }

    static boolean exactAllowed(Context c) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        return android.os.Build.VERSION.SDK_INT < 31 || (am != null && am.canScheduleExactAlarms());
    }

    static void schedule(Context c) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        if (am == null) {
            return;
        }
        int hour = notifCfg(c).optInt("hour", 7);
        Calendar t = Calendar.getInstance();
        t.set(Calendar.HOUR_OF_DAY, hour);
        t.set(Calendar.MINUTE, 0);
        t.set(Calendar.SECOND, 20);
        t.set(Calendar.MILLISECOND, 0);
        long prev = Weather.prefs(c).getLong("remind_sched", 0);
        if (prev > 0 && prev <= System.currentTimeMillis()) {
            // báo thức đã hẹn trước đó lẽ ra phải chạy rồi (máy tắt / app bị dọn) -> báo bù (fire tự bỏ qua nếu hôm nay đã báo)
            fire(c);
        }
        if (t.getTimeInMillis() <= System.currentTimeMillis()) {
            t.add(Calendar.DAY_OF_MONTH, 1);
        }
        Weather.prefs(c).edit().putLong("remind_sched", t.getTimeInMillis()).apply();
        Intent i = new Intent(c, AlarmReceiver.class).setAction(ACTION);
        PendingIntent pi = PendingIntent.getBroadcast(c, 81, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        setAlarm(am, t.getTimeInMillis(), pi);
    }
}
