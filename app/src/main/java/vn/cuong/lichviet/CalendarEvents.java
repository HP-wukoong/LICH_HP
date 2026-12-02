package vn.cuong.lichviet;

import android.content.ContentUris;
import android.content.Context;
import android.database.Cursor;
import android.net.Uri;
import android.provider.CalendarContract;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/** Sự kiện sắp tới: lịch của máy (nếu cho phép), ngày lễ âm/dương, mùng 1 – rằm, nhắc việc & ngày giỗ. */
public final class CalendarEvents {
    public static final int PERSONAL = 0;
    public static final int HOLIDAY = 1;
    public static final int LUNAR = 2;
    public static final int REMINDER = 3;

    private CalendarEvents() {
    }

    public static final class Ev implements Comparable<Ev> {
        public boolean allDay = true;
        public int d, m, y, kind;
        public long start;
        public String title;

        @Override
        public int compareTo(Ev o) {
            return start != o.start ? Long.compare(start, o.start) : Integer.compare(kind, o.kind);
        }
    }

    public static boolean hasPermission(Context c) {
        return c.checkSelfPermission("android.permission.READ_CALENDAR") == 0;
    }

    static int key(int y, int m, int d) {
        return y * 10000 + m * 100 + d;
    }

    private static Ev make(Calendar k, String title, int kind) {
        Ev e = new Ev();
        Calendar t = (Calendar) k.clone();
        t.set(Calendar.HOUR_OF_DAY, 0); t.set(Calendar.MINUTE, 0); t.set(Calendar.SECOND, 0); t.set(Calendar.MILLISECOND, 0);
        e.start = t.getTimeInMillis() + kind; // cùng ngày: lễ trước, nhắc việc sau
        e.title = title;
        e.kind = kind;
        e.y = t.get(Calendar.YEAR);
        e.m = t.get(Calendar.MONTH) + 1;
        e.d = t.get(Calendar.DAY_OF_MONTH);
        return e;
    }

    /** Sự kiện trong [hôm nay, hôm nay + days). Không bao giờ ném lỗi. */
    public static List<Ev> upcoming(Context c, int days) {
        days = Math.max(1, Math.min(days, 400));
        List<Ev> out = new ArrayList<>();
        Calendar t0 = Calendar.getInstance();
        t0.set(Calendar.HOUR_OF_DAY, 0); t0.set(Calendar.MINUTE, 0); t0.set(Calendar.SECOND, 0); t0.set(Calendar.MILLISECOND, 0);
        // 1) nhắc việc & ngày giỗ
        List<ReminderRules.Rule> rules = new ArrayList<>();
        List<Boolean> gio = new ArrayList<>();
        try {
            JSONArray a = new JSONArray(Wg.remJson(c));
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i);
                rules.add(new ReminderRules.Rule(o.optString("title"), o.optInt("d"), o.optInt("m"), o.optInt("every"), 0));
                gio.add(o.optJSONObject("gio") != null);
            }
        } catch (Exception ignored) {
        }
        // 2) lễ & âm lịch theo từng ngày
        Calendar k = (Calendar) t0.clone();
        for (int i = 0; i < days; i++) {
            int d = k.get(Calendar.DAY_OF_MONTH), m = k.get(Calendar.MONTH) + 1, y = k.get(Calendar.YEAR);
            try {
                Lunar.Date L = Lunar.fromSolar(d, m, y);
                String le = Lunar.ngayLe(d, m, L);
                if (le != null) out.add(make(k, le, HOLIDAY));
                else if (!L.leap && L.day == 1) out.add(make(k, "Mùng 1 tháng " + Lunar.THANG[L.month], LUNAR));
                else if (!L.leap && L.day == 15) out.add(make(k, "Rằm tháng " + Lunar.THANG[L.month], LUNAR));
                for (int r = 0; r < rules.size(); r++) {
                    if (ReminderRules.matches(rules.get(r), d, m, y)) out.add(make(k, (gio.get(r) ? "🕯 " : "") + rules.get(r).title, REMINDER));
                }
            } catch (Exception ignored) {
            }
            k.add(Calendar.DAY_OF_MONTH, 1);
        }
        // 3) lịch của máy
        if (hasPermission(c)) {
            long begin = t0.getTimeInMillis(), end = begin + days * 86400000L;
            Uri.Builder b = CalendarContract.Instances.CONTENT_URI.buildUpon();
            ContentUris.appendId(b, begin);
            ContentUris.appendId(b, end);
            String[] cols = {CalendarContract.Instances.TITLE, CalendarContract.Instances.BEGIN, CalendarContract.Instances.ALL_DAY};
            try (Cursor cur = c.getContentResolver().query(b.build(), cols, null, null, CalendarContract.Instances.BEGIN + " ASC")) {
                int n = 0;
                while (cur != null && cur.moveToNext() && n < 300) {
                    String title = cur.getString(0);
                    if (title == null || title.trim().isEmpty()) continue;
                    long st = cur.getLong(1);
                    boolean allDay = cur.getInt(2) == 1;
                    Calendar s = Calendar.getInstance();
                    if (allDay) { // sự kiện cả ngày lưu theo UTC
                        Calendar u = Calendar.getInstance(java.util.TimeZone.getTimeZone("UTC"));
                        u.setTimeInMillis(st);
                        s.set(u.get(Calendar.YEAR), u.get(Calendar.MONTH), u.get(Calendar.DAY_OF_MONTH), 0, 0, 0);
                        s.set(Calendar.MILLISECOND, 0);
                        if (s.getTimeInMillis() < begin) continue;
                    } else {
                        s.setTimeInMillis(st);
                    }
                    Ev e = new Ev();
                    e.title = title.trim();
                    e.kind = PERSONAL;
                    e.allDay = allDay;
                    e.start = s.getTimeInMillis() + (allDay ? 5 : 0);
                    e.y = s.get(Calendar.YEAR); e.m = s.get(Calendar.MONTH) + 1; e.d = s.get(Calendar.DAY_OF_MONTH);
                    out.add(e);
                    n++;
                }
            } catch (Exception e) {
                CrashLog.note("calendar query: " + e);
            }
        }
        Collections.sort(out);
        return out;
    }

    public static Set<Integer> personalDays(List<Ev> evs) {
        Set<Integer> s = new HashSet<>();
        for (Ev e : evs) if (e.kind == PERSONAL || e.kind == REMINDER) s.add(key(e.y, e.m, e.d));
        return s;
    }
}
