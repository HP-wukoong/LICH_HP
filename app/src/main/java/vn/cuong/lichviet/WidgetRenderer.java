package vn.cuong.lichviet;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.Intent;
import android.os.Build;
import android.text.SpannableStringBuilder;
import android.text.style.ForegroundColorSpan;
import android.widget.RemoteViews;
import java.util.Calendar;
import org.json.JSONObject;
import vn.cuong.lichviet.Lunar;

public final class WidgetRenderer {
    static final String[] THU = {"Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"};
    static final String[] THU_NGAN = {"CN", "T2", "T3", "T4", "T5", "T6", "T7"};
    @SuppressWarnings("unchecked")
    static final Class<? extends BaseWidget>[] PROVIDERS = (Class<? extends BaseWidget>[]) new Class<?>[]{ClockWidget.class, DateWidget.class, CompactWidget.class, SummaryQuoteWidget.class, MapWidget.class, ArtWidget.class};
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
            Cfg f = new Cfg();
            JSONObject j;
            try {
                String s = Weather.prefs(c).getString("wcfg_" + id, null);
                if (s == null) {
                    s = Weather.prefs(c).getString("wcfg_last", null);
                }
                if (s == null) {
                    return f;
                }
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

    static final class Pal {
        int acc;
        int chipA;
        int chipAlpha;
        int chipB;
        int fg;
        int fg2;
        int gold;
        int onChipA;
        int onChipB;
        int rain;
        int red;
        int surface;

        Pal() {
        }
    }

    /* JADX WARN: Can't fix incorrect switch cases order, some code will duplicate */
    static int accentOf(Context c, String a, boolean dark) {
        char c2;
        if ("system".equals(a) && Build.VERSION.SDK_INT >= 31) {
            try {
                return c.getColor(dark ? android.R.color.system_accent1_200 : android.R.color.system_accent1_600);
            } catch (Exception e) {
            }
        }
        switch (a.hashCode()) {
            case -1008851410:
                if (a.equals("orange")) {
                    c2 = 1;
                    break;
                }
                c2 = 65535;
                break;
            case -976943172:
                if (a.equals("purple")) {
                    c2 = 2;
                    break;
                }
                c2 = 65535;
                break;
            case 98619139:
                if (a.equals("green")) {
                    c2 = 0;
                    break;
                }
                c2 = 65535;
                break;
            default:
                c2 = 65535;
                break;
        }
        switch (c2) {
            case 0:
                return dark ? -8398672 : -14714276;
            case CalendarEvents.HOLIDAY /* 1 */:
                return dark ? -743846 : -4038130;
            case CalendarEvents.LUNAR /* 2 */:
                return dark ? -3293697 : -9744453;
            default:
                return dark ? -4601601 : -13808736;
        }
    }

    /* JADX WARN: Multi-variable type inference failed */
    static Pal pal(Context context, Cfg cfg, boolean z) {
        Pal pal = new Pal();
        pal.surface = z ? -14933717 : -591619;
        if (cfg.onWall()) {
            pal.fg = -1;
            pal.fg2 = -419430401;
            pal.acc = -1;
            pal.red = -15688;
            pal.gold = -9846;
            pal.rain = -3152129;
            pal.chipA = -1;
            pal.onChipA = -1;
            pal.chipB = -1;
            pal.onChipB = -1;
            pal.chipAlpha = cfg.opacity >= 35 ? 64 : 0;
            return pal;
        }
        boolean dt = "dark".equals(cfg.text) || !("white".equals(cfg.text) || z);
        pal.fg = dt ? -14999766 : -1578254;
        pal.fg2 = dt ? -10853771 : -5656126;
        pal.acc = accentOf(context, cfg.accent, !dt);
        pal.red = dt ? -4179669 : -30086;
        pal.gold = dt ? -4688374 : -14003;
        pal.rain = dt ? -13799464 : -7489281;
        pal.chipA = z ? -11914720 : -7481;
        pal.onChipA = z ? -9024 : -10734576;
        pal.chipB = z ? -14273441 : -2234881;
        pal.onChipB = z ? -2694913 : -14730624;
        pal.chipAlpha = 255;
        return pal;
    }

    static final class Painter {
        final Pal D;
        final Pal L;
        final boolean auto;
        final boolean useDark;
        final RemoteViews v;

        Painter(RemoteViews v, Pal L, Pal D, boolean auto, boolean useDark) {
            this.v = v;
            this.L = L;
            this.D = D;
            this.auto = auto;
            this.useDark = useDark;
        }

        void col(int id, String method, int light, int dark) {
            if (!this.auto || Build.VERSION.SDK_INT < 31) {
                this.v.setInt(id, method, this.useDark ? dark : light);
            } else {
                this.v.setColorInt(id, method, light, dark);
            }
        }

        void fg(int id) {
            col(id, "setTextColor", this.L.fg, this.D.fg);
        }

        void fg2(int id) {
            col(id, "setTextColor", this.L.fg2, this.D.fg2);
        }

        void acc(int id) {
            col(id, "setTextColor", this.L.acc, this.D.acc);
        }

        void red(int id) {
            col(id, "setTextColor", this.L.red, this.D.red);
        }

        void gold(int id) {
            col(id, "setTextColor", this.L.gold, this.D.gold);
        }

        void day(int id, int kind, boolean accent) {
            if (kind == 1) {
                red(id);
                return;
            }
            if (kind == 2) {
                gold(id);
            } else if (accent) {
                acc(id);
            } else {
                fg(id);
            }
        }

        void rain(int id) {
            col(id, "setTextColor", this.L.rain, this.D.rain);
        }

        void tint(int id, boolean accent) {
            Pal pal = this.L;
            int i = accent ? pal.acc : pal.fg2;
            Pal pal2 = this.D;
            col(id, "setColorFilter", i, accent ? pal2.acc : pal2.fg2);
        }

        void chip(int bgId, int textId, int kind) {
            Pal pal = this.L;
            int i = kind == 0 ? pal.chipA : pal.chipB;
            Pal pal2 = this.D;
            col(bgId, "setColorFilter", i, kind == 0 ? pal2.chipA : pal2.chipB);
            this.v.setInt(bgId, "setImageAlpha", this.L.chipAlpha);
            Pal pal3 = this.L;
            int i2 = kind == 0 ? pal3.onChipA : pal3.onChipB;
            Pal pal4 = this.D;
            col(textId, "setTextColor", i2, kind == 0 ? pal4.onChipA : pal4.onChipB);
        }
    }

    static boolean isNight(Context c) {
        return (c.getResources().getConfiguration().uiMode & 48) == 32;
    }

    public static void updateAll(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        for (Class<? extends BaseWidget> cls : PROVIDERS) {
            String type = typeOf(cls);
            for (int id : m.getAppWidgetIds(new ComponentName(c, cls))) {
                try {
                    render(c, m, id, type);
                } catch (Exception e) {
                }
            }
        }
        ToLichWidget.updateAll(c);
        GioWidget.updateAll(c);
    }

    public static String typeOf(Class<?> cls) {
        return cls == CompactWidget.class ? "compact" : cls == DateWidget.class ? "date" : cls == SummaryQuoteWidget.class ? "summaryq" : cls == MapWidget.class ? "map" : cls == ArtWidget.class ? "art" : "clock";
    }

    /* JADX WARN: Can't fix incorrect switch cases order, some code will duplicate */
    public static Class<? extends BaseWidget> classOf(String type) {
        char c;
        switch (type.hashCode()) {
            case -1752281717:
                if (type.equals("summaryq")) {
                    c = 2;
                    break;
                }
                c = 65535;
                break;
            case 96867:
                if (type.equals("art")) {
                    c = 4;
                    break;
                }
                c = 65535;
                break;
            case 107868:
                if (type.equals("map")) {
                    c = 3;
                    break;
                }
                c = 65535;
                break;
            case 3076014:
                if (type.equals("date")) {
                    c = 1;
                    break;
                }
                c = 65535;
                break;
            case 950483747:
                if (type.equals("compact")) {
                    c = 0;
                    break;
                }
                c = 65535;
                break;
            default:
                c = 65535;
                break;
        }
        switch (c) {
            case 0:
                return CompactWidget.class;
            case CalendarEvents.HOLIDAY /* 1 */:
                return DateWidget.class;
            case CalendarEvents.LUNAR /* 2 */:
                return SummaryQuoteWidget.class;
            case 3:
                return MapWidget.class;
            case 4:
                return ArtWidget.class;
            default:
                return ClockWidget.class;
        }
    }

    public static String typeOfId(Context c, int id) {
        try {
            ComponentName cn = AppWidgetManager.getInstance(c).getAppWidgetInfo(id).provider;
            for (Class<? extends BaseWidget> cls : PROVIDERS) {
                if (cn.getClassName().equals(cls.getName())) {
                    return typeOf(cls);
                }
            }
            return "clock";
        } catch (Exception e) {
            return "clock";
        }
    }

    /* JADX WARN: Can't fix incorrect switch cases order, some code will duplicate */
    static int layoutOf(String type) {
        char c;
        switch (type.hashCode()) {
            case 3076014:
                if (type.equals("date")) {
                    c = 1;
                    break;
                }
                c = 65535;
                break;
            case 950483747:
                if (type.equals("compact")) {
                    c = 0;
                    break;
                }
                c = 65535;
                break;
            default:
                c = 65535;
                break;
        }
        switch (c) {
            case 0:
                return R.layout.widget_compact;
            case CalendarEvents.HOLIDAY /* 1 */:
                return R.layout.widget_date;
            default:
                return R.layout.widget_clock;
        }
    }

    /* JADX WARN: Can't fix incorrect switch cases order, some code will duplicate */
    public static void render(Context c, AppWidgetManager m, int id, String type) {
        char c2;
        String str = "";
        Cfg f = Cfg.load(c, id);
        if ("summaryq".equals(type)) {
            Summary.render(c, m, id, f, true);
            return;
        }
        if ("map".equals(type)) {
            MapW.render(c, m, id, f);
            return;
        }
        if ("art".equals(type)) {
            ArtW.render(c, m, id, f);
            return;
        }
        RemoteViews v = new RemoteViews(c.getPackageName(), layoutOf(type));
        boolean auto = "auto".equals(f.theme);
        boolean useDark = "dark".equals(f.theme) || (auto && isNight(c));
        Pal L = pal(c, f, "dark".equals(f.theme));
        Pal D = pal(c, f, !"light".equals(f.theme));
        Painter p = new Painter(v, L, D, auto, useDark);
        p.col(R.id.bg, "setColorFilter", L.surface, D.surface);
        v.setInt(R.id.bg, "setImageAlpha", Math.round(f.opacity * 2.55f));
        Intent open = new Intent(c, (Class<?>) MainActivity.class).setFlags(335544320);
        v.setOnClickPendingIntent(R.id.root, PendingIntent.getActivity(c, 0, open, 201326592));
        Calendar now = Calendar.getInstance();
        int d = now.get(5);
        int mo = now.get(2) + 1;
        int y = now.get(1);
        int wd = now.get(7) - 1;
        Lunar.Date Lu = Lunar.fromSolar(d, mo, y);
        int week = Lunar.isoWeek(d, mo, y);
        int kind = dayKind(d, mo, wd, Lu);
        JSONObject w = Weather.cached(c);
        switch (type.hashCode()) {
            case 3076014:
                if (type.equals("date")) {
                    c2 = 0;
                    break;
                }
                c2 = 65535;
                break;
            case 950483747:
                if (type.equals("compact")) {
                    c2 = 1;
                    break;
                }
                c2 = 65535;
                break;
            default:
                c2 = 65535;
                break;
        }
        switch (c2) {
            case 0:
                renderDate(c, p, f, d, mo, y, wd, week, Lu);
                dayColors(p, kind);
                v = v;
                break;
            case CalendarEvents.HOLIDAY /* 1 */:
                clock(p, f);
                v.setTextViewText(R.id.date, THU_NGAN[wd] + ", " + two(d) + "/" + two(mo) + (f.week ? " · W" + week : ""));
                p.day(R.id.date, kind, false);
                v.setViewVisibility(R.id.lunar, f.lunar ? 0 : 8);
                v.setTextViewText(R.id.lunar, "ÂL " + lunarDM(Lu) + " · " + Lunar.canChiYear(Lu.year));
                if (kind == 2) {
                    p.gold(R.id.lunar);
                } else {
                    p.fg2(R.id.lunar);
                }
                p.tint(R.id.divider, false);
                current(c, p, f, w, false);
                break;
            default:
                clock(p, f);
                v = v;
                v.setTextViewText(R.id.date, dateText(f.date, d, mo, y, wd) + (f.week ? " · W" + week : ""));
                p.day(R.id.date, kind, false);
                v.setViewVisibility(R.id.lunar, f.lunar ? 0 : 8);
                int i = R.id.lunar;
                StringBuilder append = new StringBuilder().append("Âm lịch ").append(lunarDM(Lu)).append(" · ").append(Lunar.canChiYear(Lu.year));
                if (Lu.day == 1) {
                    str = " · Mùng 1";
                } else if (Lu.day == 15) {
                    str = " · Rằm";
                }
                v.setTextViewText(i, append.append(str).toString());
                if (Lu.day == 1 || Lu.day == 15) {
                    p.gold(R.id.lunar);
                } else {
                    p.fg2(R.id.lunar);
                }
                current(c, p, f, w, true);
                bottomRow(c, p, f, w, id, type);
                break;
        }
        m.updateAppWidget(id, v);
    }

    static void dayColors(Painter p, int kind) {
        p.day(R.id.d_weekday, kind, false);
        p.day(R.id.d_day, kind, true);
    }

    static void clock(Painter p, Cfg f) {
        RemoteViews v = p.v;
        v.setViewVisibility(R.id.clock_thin, f.bold ? 8 : 0);
        v.setViewVisibility(R.id.clock_bold, f.bold ? 0 : 8);
        String fmt = f.h24 ? "HH:mm" : "h:mm";
        int[] iArr = {R.id.clock_thin, R.id.clock_bold};
        for (int i = 0; i < 2; i++) {
            int cid = iArr[i];
            v.setCharSequence(cid, "setFormat24Hour", fmt);
            v.setCharSequence(cid, "setFormat12Hour", fmt);
            p.acc(cid);
        }
    }

    /* JADX WARN: Can't fix incorrect switch cases order, some code will duplicate */
    static String dateText(String style, int d, int m, int y, int wd) {
        char c;
        switch (style.hashCode()) {
            case 3327612:
                if (style.equals("long")) {
                    c = 0;
                    break;
                }
                c = 65535;
                break;
            case 109413500:
                if (style.equals("short")) {
                    c = 1;
                    break;
                }
                c = 65535;
                break;
            default:
                c = 65535;
                break;
        }
        switch (c) {
            case 0:
                return THU[wd] + ", " + d + " tháng " + m;
            case CalendarEvents.HOLIDAY /* 1 */:
                return THU_NGAN[wd] + " · " + two(d) + "/" + two(m);
            default:
                return THU[wd] + ", " + two(d) + "/" + two(m) + "/" + y;
        }
    }

    static int dayKind(int d, int mo, int wd, Lunar.Date L) {
        if (Lunar.ngayLe(d, mo, L) != null) {
            return 1;
        }
        if (L.day == 1 || L.day == 15) {
            return 2;
        }
        return (wd == 0 || wd == 6) ? 1 : 0;
    }

    static CharSequence placeLabel(String place, boolean withProv, int textColor) {
        String s = shortPlace(place);
        if (s.isEmpty()) {
            return "";
        }
        if (withProv) {
            String pv = province(place);
            if (!pv.isEmpty() && !pv.equals(s)) {
                s = s + " · " + pv;
            }
        }
        SpannableStringBuilder sb = new SpannableStringBuilder();
        Summary.append(sb, "● ", -30208, true);
        Summary.append(sb, s, textColor, false);
        return sb;
    }

    static CharSequence placeLabel(String place, boolean withProv) {
        String s = shortPlace(place);
        if (s.isEmpty()) {
            return "";
        }
        if (withProv) {
            String pv = province(place);
            if (!pv.isEmpty() && !pv.equals(s)) {
                s = s + " · " + pv;
            }
        }
        SpannableStringBuilder sb = new SpannableStringBuilder("● " + s);
        sb.setSpan(new ForegroundColorSpan(-30208), 0, 1, 0);
        return sb;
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

    static String updatedText(Context c) {
        if (refreshing) {
            return "Đang cập nhật…";
        }
        long ts = Weather.cachedTs(c);
        if (ts == 0) {
            return "";
        }
        Calendar t = Calendar.getInstance();
        t.setTimeInMillis(ts);
        return two(t.get(11)) + ":" + two(t.get(12));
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

    private static void refreshButton(Context c, Painter p, int widgetId, String type) {
        Intent r = new Intent(c, classOf(type)).setAction(BaseWidget.ACTION_REFRESH);
        p.v.setOnClickPendingIntent(R.id.btn_refresh, PendingIntent.getBroadcast(c, widgetId + 1000, r, 201326592));
        p.col(R.id.rf_bg, "setColorFilter", p.L.chipB, p.D.chipB);
        p.v.setInt(R.id.rf_bg, "setImageAlpha", p.L.chipAlpha);
        p.tint(R.id.rf_icon, true);
    }

    private static void current(Context c, Painter p, Cfg f, JSONObject w, boolean full) {
        RemoteViews v = p.v;
        boolean z = true;
        boolean show = f.weather && w != null;
        v.setViewVisibility(R.id.weather_box, show ? 0 : 8);
        if (show) {
            try {
                JSONObject cur = w.getJSONObject("current");
                int code = cur.optInt("weather_code", 3);
                int i = R.id.wx_icon;
                if (cur.optInt("is_day", 1) != 1) {
                    z = false;
                }
                v.setImageViewResource(i, Weather.iconRes(code, z));
                v.setTextViewText(R.id.wx_temp, Math.round(cur.optDouble("temperature_2m", 0.0d)) + "°");
                p.fg(R.id.wx_temp);
                if (full) {
                    JSONObject dl = w.getJSONObject("daily");
                    v.setTextViewText(R.id.wx_desc, Weather.desc(code) + " · " + Math.round(dl.getJSONArray("temperature_2m_max").optDouble(0, 0.0d)) + "°/" + Math.round(dl.getJSONArray("temperature_2m_min").optDouble(0, 0.0d)) + "°");
                    p.fg2(R.id.wx_desc);
                    int i2 = 0;
                    CharSequence place = placeLabel(Weather.place(c), false);
                    int i3 = R.id.wx_place;
                    if (!f.place || place.length() <= 0) {
                        i2 = 8;
                    }
                    v.setViewVisibility(i3, i2);
                    v.setTextViewText(R.id.wx_place, place);
                    p.fg2(R.id.wx_place);
                }
            } catch (Exception e) {
            }
        }
    }

    private static void bottomRow(Context c, Painter p, Cfg f, JSONObject w, int widgetId, String type) {
        RemoteViews v = p.v;
        if (!f.weather) {
            v.setViewVisibility(R.id.bottom_row, 8);
            return;
        }
        v.setViewVisibility(R.id.bottom_row, 0);
        String hint = w != null ? Weather.rainHint(w) : "Mở app để lấy vị trí";
        v.setViewVisibility(R.id.rain_box, hint.isEmpty() ? 4 : 0);
        v.setTextViewText(R.id.rain, hint);
        p.chip(R.id.rain_bg, R.id.rain, 1);
        v.setTextViewText(R.id.wx_updated, updatedText(c));
        p.fg2(R.id.wx_updated);
        refreshButton(c, p, widgetId, type);
    }

    private static void renderDate(Context c, Painter p, Cfg f, int d, int mo, int y, int wd, int week, Lunar.Date Lu) {
        RemoteViews v = p.v;
        v.setTextViewText(R.id.d_weekday, THU[wd]);
        int i = R.id.d_weekday;
        if (wd == 0) {
            p.red(i);
        } else {
            p.fg(i);
        }
        v.setTextViewText(R.id.d_day, String.valueOf(d));
        p.acc(R.id.d_day);
        v.setTextViewText(R.id.d_month, "T" + mo + "/" + y);
        p.fg2(R.id.d_month);
        v.setViewVisibility(R.id.week_box, f.week ? 0 : 8);
        v.setTextViewText(R.id.week, "W" + week);
        p.chip(R.id.week_bg, R.id.week, 1);
        v.setTextViewText(R.id.lchip, "ÂL " + lunarDM(Lu));
        p.chip(R.id.lchip_bg, R.id.lchip, 0);
        v.setTextViewText(R.id.d_l1, "Ngày " + Lunar.canChiDay(Lu.jd) + " · tháng " + Lunar.canChiMonth(Lu.month, Lu.year));
        p.fg(R.id.d_l1);
        v.setTextViewText(R.id.d_l2, "Năm " + Lunar.canChiYear(Lu.year) + " · tháng " + Lunar.THANG[Lu.month] + (Lu.leap ? " nhuận" : ""));
        p.fg2(R.id.d_l2);
        int ct = f.tuoi ? chiTuoi(c) : -1;
        Lunar.DanhGia g = Lunar.danhGia(d, mo, y, ct);
        if (ct >= 0) {
            v.setTextViewText(R.id.d_l3, "Tuổi " + Lunar.CHI[ct] + ": " + g.muc);
        } else {
            v.setTextViewText(R.id.d_l3, "Ngày " + (g.hoangDao ? "Hoàng đạo" : "Hắc đạo") + " · " + g.than);
        }
        v.setTextViewText(R.id.d_l4, "Giờ tốt: " + Lunar.gioTot(Lu.jd, ct, 4));
        if (ct < 0) {
            p.fg(R.id.d_l3);
        } else if (g.diem >= 4) {
            p.col(R.id.d_l3, "setTextColor", p.L.acc, p.D.acc);
        } else if (g.diem <= 2) {
            p.red(R.id.d_l3);
        } else {
            p.fg(R.id.d_l3);
        }
        p.fg2(R.id.d_l4);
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
