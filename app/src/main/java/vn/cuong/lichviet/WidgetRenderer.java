package vn.cuong.lichviet;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.BroadcastReceiver;
import java.util.Calendar;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import org.json.JSONObject;

/** Điều phối widget: cấu hình, chọn bộ vẽ (Wg), lịch cập nhật nửa đêm / định kỳ. */
public final class WidgetRenderer {
    @SuppressWarnings("unchecked")
    static final Class<? extends BaseWidget>[] PROVIDERS = (Class<? extends BaseWidget>[]) new Class<?>[]{
            ClockWidget.class, DateWidget.class, CompactWidget.class, SummaryQuoteWidget.class, MapWidget.class, ArtWidget.class};
    static volatile boolean refreshing = false;

    private WidgetRenderer() {
    }

    public static final class Cfg {
        int opacity = 45;
        String theme = "auto";
        String accent = "blue";
        String text = "auto";
        String date = "full";
        boolean h24 = true;
        boolean bold = true;
        boolean lunar = true;
        boolean weather = true;
        boolean week = true;
        boolean place = true;
        boolean tuoi = true;
        String style = "glass";
        String tone = "auto";

        static Cfg load(Context c, int id) {
            String s = Weather.prefs(c).getString("wcfg_" + id, null);
            if (s == null) s = Weather.prefs(c).getString("wcfg_last", null);
            return parse(s);
        }

        static Cfg parse(String s) {
            Cfg f = new Cfg();
            JSONObject j;
            try {
                if (s == null) return f;
                j = new JSONObject(s);
            } catch (Exception e) {
                return f;
            }
            f.opacity = j.optInt("opacity", f.opacity);
            f.theme = j.optString("theme", f.theme);
            f.accent = j.optString("accent", f.accent);
            f.text = j.optString("text", f.text);
            f.date = j.optString("date", f.date);
            f.h24 = j.optBoolean("h24", f.h24);
            f.bold = j.optBoolean("bold", f.bold);
            f.lunar = j.optBoolean("lunar", f.lunar);
            f.weather = j.optBoolean("weather", f.weather);
            f.week = j.optBoolean("week", f.week);
            f.place = j.optBoolean("place", f.place);
            f.tuoi = j.optBoolean("tuoi", f.tuoi);
            f.style = j.optString("style", f.style);
            f.tone = j.optString("tone", f.tone);
            return f;
        }

        boolean onWall() {
            return "white".equals(this.text) || ("auto".equals(this.text) && this.opacity < 35);
        }
    }

    public static void saveCfg(Context c, int id, String json) {
        try {
            new JSONObject(json); // chỉ lưu JSON hợp lệ
        } catch (Exception e) {
            return;
        }
        // nhớ kiểu vừa chọn để widget thêm sau dùng luôn (và để sao lưu)
        Weather.prefs(c).edit().putString("wcfg_" + id, json).putString("wcfg_last", json).apply();
    }

    public static String cfgJson(Context c, int id) {
        SharedPreferences p = Weather.prefs(c);
        String s = p.getString("wcfg_" + id, null);
        return s != null ? s : p.getString("wcfg_last", "{}");
    }

    static boolean isNight(Context c) {
        return (c.getResources().getConfiguration().uiMode & 48) == 32;
    }

    /** Vẽ một widget theo loại; không bao giờ để lỗi làm widget trắng. */
    public static void render(Context c, AppWidgetManager m, int id, String type) {
        Cfg f = Cfg.load(c, id);
        try {
            switch (type) {
                case "date": Wg.date(c, m, id, f); break;
                case "compact": Wg.compact(c, m, id, f); break;
                case "summaryq": Wg.summary(c, m, id, f); break;
                case "map": Wg.weather(c, m, id, f); break;
                case "art": Wg.month(c, m, id, f); break;
                default: Wg.clock(c, m, id, f); break;
            }
        } catch (Throwable e) {
            CrashLog.note("widget " + type + ": " + e);
        }
    }

    /** Một luồng nền duy nhất để vẽ widget: không chặn giao diện app/launcher, không vẽ chồng nhau. */
    static final ExecutorService BG = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "widget-render");
        t.setPriority(Thread.NORM_PRIORITY - 2);
        return t;
    });
    private static final AtomicBoolean pending = new AtomicBoolean(false);

    /** Vẽ lại mọi widget ở nền; nhiều lần gọi dồn dập chỉ vẽ 1 lần. */
    public static void updateAllAsync(Context c) {
        final Context app = c.getApplicationContext();
        if (!pending.compareAndSet(false, true)) return;
        BG.execute(() -> {
            pending.set(false);
            try { updateAll(app); } catch (Throwable e) { CrashLog.note("updateAllAsync: " + e); }
        });
    }

    /** Chạy việc của BroadcastReceiver trên luồng nền (giữ receiver sống tới khi xong). */
    static void inBackground(BroadcastReceiver r, Runnable job) {
        final BroadcastReceiver.PendingResult pr = r.goAsync();
        BG.execute(() -> {
            try { job.run(); } catch (Throwable e) { CrashLog.note("bg: " + e); } finally { try { pr.finish(); } catch (Throwable ignored) { } }
        });
    }

    public static synchronized void updateAll(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        for (Class<? extends BaseWidget> cls : PROVIDERS) {
            String type = typeOf(cls);
            try {
                for (int id : m.getAppWidgetIds(new ComponentName(c, cls))) render(c, m, id, type);
            } catch (Exception ignored) {
            }
        }
        ToLichWidget.updateAll(c);
        GioWidget.updateAll(c);
    }

    public static String typeOf(Class<?> cls) {
        return cls == CompactWidget.class ? "compact" : cls == DateWidget.class ? "date" : cls == SummaryQuoteWidget.class ? "summaryq"
                : cls == MapWidget.class ? "map" : cls == ArtWidget.class ? "art" : "clock";
    }

    public static Class<? extends BaseWidget> classOf(String type) {
        for (Class<? extends BaseWidget> cls : PROVIDERS) if (typeOf(cls).equals(type)) return cls;
        return null;
    }

    public static String typeOfId(Context c, int id) {
        try {
            ComponentName cn = AppWidgetManager.getInstance(c).getAppWidgetInfo(id).provider;
            for (Class<? extends BaseWidget> cls : PROVIDERS) if (cn.getClassName().equals(cls.getName())) return typeOf(cls);
        } catch (Exception ignored) {
        }
        return "clock";
    }

    static String province(String place) {
        if (place == null) {
            return "";
        }
        String[] parts = place.split(",");
        if (parts.length < 2) {
            return "";
        }
        String pv = parts[parts.length - 1].trim();
        if (pv.equals("Việt Nam") && parts.length >= 3) {
            pv = parts[parts.length - 2].trim();
        }
        return pv.contains("Hồ Chí Minh") ? "TP.HCM" : pv.startsWith("Thành phố ") ? pv.substring(10) : pv.startsWith("TP. ") ? pv.substring(4) : pv.startsWith("Tỉnh ") ? pv.substring(5) : pv;
    }

    static String lunarDM(Lunar.Date L) {
        return L.day + "/" + L.month + (L.leap ? "N" : "");
    }

    static String two(int n) {
        return n < 10 ? "0" + n : String.valueOf(n);
    }

    static String shortPlace(String p) {
        if (p == null || p.trim().isEmpty()) {
            return "";
        }
        String[] parts = p.split(",");
        String first = shortOne(parts[0].trim());
        if (!first.isEmpty() && Character.isDigit(first.charAt(first.length() - 1)) && parts.length > 1) {
            return first + ", " + shortOne(parts[1].trim());
        }
        return first;
    }

    static String shortOne(String s) {
        String[][] pre = {new String[]{"Thành phố ", "TP."}, new String[]{"TP. ", "TP."}, new String[]{"TP ", "TP."}, new String[]{"Tỉnh ", ""}, new String[]{"Phường ", "P."}, new String[]{"Quận ", "Q."}, new String[]{"Huyện ", "H."}, new String[]{"Thị xã ", "TX."}, new String[]{"Thị trấn ", "TT."}, new String[]{"Xã ", "X."}, new String[]{"Đặc khu ", ""}};
        for (String[] x : pre) {
            if (s.startsWith(x[0])) {
                String rest = s.substring(x[0].length()).trim();
                return (rest.isEmpty() || !Character.isDigit(rest.charAt(0))) ? rest : x[1] + rest;
            }
        }
        return s;
    }

    static int chiTuoi(Context c) {
        try {
            String b = Weather.prefs(c).getString("birth", "");
            if (b != null && b.matches("\\d{4}-\\d{2}-\\d{2}")) {
                String[] s = b.split("-");
                return Lunar.chiTuoi(Integer.parseInt(s[2]), Integer.parseInt(s[1]), Integer.parseInt(s[0]));
            }
            return -1;
        } catch (Exception e) {
            return -1;
        }
    }

    public static void scheduleMidnight(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService("alarm");
        if (am == null) {
            return;
        }
        Calendar t = Calendar.getInstance();
        t.add(5, 1);
        t.set(11, 0);
        t.set(12, 0);
        t.set(13, 15);
        Intent i = new Intent(c, (Class<?>) AlarmReceiver.class).setAction(UpdateReceiver.ACTION_MIDNIGHT);
        Reminders.setAlarm(am, t.getTimeInMillis(), PendingIntent.getBroadcast(c, 77, i, 201326592)); // sang ngày mới đúng 0h
        scheduleGreeting(c, am);
    }

    static void scheduleGreeting(Context c, AlarmManager am) {
        int[] marks = {6, 12, 15, 18, 22};
        Calendar now = Calendar.getInstance();
        Calendar t = Calendar.getInstance();
        int i = 0;
        t.set(12, 0);
        t.set(13, 5);
        t.set(14, 0);
        int h = now.get(11);
        int next = -1;
        int length = marks.length;
        while (true) {
            if (i >= length) {
                break;
            }
            int mk = marks[i];
            if (mk > h) {
                next = mk;
                break;
            }
            i++;
        }
        if (next < 0) {
            t.add(5, 1);
            next = 6;
        }
        t.set(11, next);
        Intent i2 = new Intent(c, (Class<?>) AlarmReceiver.class).setAction(UpdateReceiver.ACTION_MIDNIGHT);
        Reminders.setAlarm(am, t.getTimeInMillis(), PendingIntent.getBroadcast(c, 79, i2, 201326592)); // sang ngày mới đúng 0h
    }

    public static void schedulePeriodic(Context c) {
        // Thay báo thức lặp cũ bằng JobScheduler; hủy báo thức cũ (bản ≤ 3.0) nếu còn
        try {
            AlarmManager am = (AlarmManager) c.getSystemService("alarm");
            Intent i = new Intent(c, (Class<?>) UpdateReceiver.class).setAction(UpdateReceiver.ACTION_PERIODIC);
            PendingIntent old = PendingIntent.getBroadcast(c, 78, i, PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
            if (am != null && old != null) {
                am.cancel(old);
                old.cancel();
            }
        } catch (Exception ignored) {
        }
        WeatherJob.schedule(c);
    }
}
