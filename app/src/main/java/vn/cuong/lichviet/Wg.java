package vn.cuong.lichviet;

import android.app.PendingIntent;
import android.app.WallpaperColors;
import android.app.WallpaperManager;
import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Bộ vẽ widget thống nhất (3.9.1). Mỗi widget được vẽ thành một ảnh đúng kích thước thật của ô widget,
 * nên chữ không phụ thuộc cỡ chữ hệ thống, không bị cắt; vùng bấm là các khung trong suốt phủ lên ảnh.
 */
final class Wg {
    private Wg() {
    }

    /* ---- chế độ xuất ảnh kiểm thử (WidgetExport): không đẩy lên launcher, chỉ giữ ảnh ---- */
    static volatile boolean capture = false;
    static volatile int[] forceDims = null;
    static volatile Boolean forceNight = null;
    static volatile String sampleRem = null, sampleWx = null;
    static volatile Bitmap lastBmp = null;

    static boolean night(Context c) { return forceNight != null ? forceNight : WidgetRenderer.isNight(c); }

    static String remJson(Context c) { return sampleRem != null ? sampleRem : Weather.prefs(c).getString("reminders", "[]"); }

    static void push(AppWidgetManager m, int id, RemoteViews v) { if (!capture) m.updateAppWidget(id, v); }

    static final String[] THU = {"Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"};
    static final String[] THU_UP = {"CHỦ NHẬT", "THỨ HAI", "THỨ BA", "THỨ TƯ", "THỨ NĂM", "THỨ SÁU", "THỨ BẢY"};
    static final String[] THU_N = {"CN", "T2", "T3", "T4", "T5", "T6", "T7"};

    /* ===================== bảng màu ===================== */
    static final class Pal {
        boolean dark;
        int bg, card, fg, fg2, fg3, acc, accSoft, onAcc, red, gold, good, line;
    }

    static int accentColor(String a, boolean dark) {
        if ("red".equals(a)) return dark ? 0xFFFF8A80 : 0xFFC8372B;
        if ("green".equals(a)) return dark ? 0xFF7DDBA8 : 0xFF16775A;
        if ("orange".equals(a)) return dark ? 0xFFFFB86B : 0xFFC4620F;
        if ("purple".equals(a)) return dark ? 0xFFC6A8FF : 0xFF6B4BC8;
        if ("pink".equals(a)) return dark ? 0xFFFF9EC8 : 0xFFC23A7A;
        return dark ? 0xFF9DB5F0 : 0xFF2D4BA0;
    }

    static Pal pal(Context c, WidgetRenderer.Cfg f) {
        boolean dark = "dark".equals(f.theme) || ("auto".equals(f.theme) && night(c));
        Pal p = new Pal();
        p.dark = dark;
        int a = Math.max(0, Math.min(100, f.opacity));
        // nền mờ dần theo độ trong suốt; khi gần trong suốt dùng chữ hợp với hình nền
        boolean onWall = f.onWall();
        boolean darkText = onWall ? wallLight(c) : !dark;
        int base = dark ? 0x1A1C24 : 0xFBF8F3;
        p.bg = (Math.round(Math.max(a, onWall ? 0 : 18) * 2.55f) << 24) | base;
        p.card = darkText ? 0x14000000 : 0x1FFFFFFF;
        p.fg = darkText ? 0xFF1E2230 : 0xFFF5F2EC;
        p.fg2 = darkText ? 0xFF55596A : 0xFFC9C6C0;
        p.fg3 = darkText ? 0xFF8A8D99 : 0xFF9A978F;
        p.acc = accentColor(f.accent, !darkText);
        p.accSoft = (0x26 << 24) | (p.acc & 0xFFFFFF);
        p.onAcc = 0xFFFFFFFF;
        p.red = darkText ? 0xFFC8372B : 0xFFFF8A80;
        p.gold = darkText ? 0xFFB8790B : 0xFFFFC857;
        p.good = darkText ? 0xFF16775A : 0xFF7DDBA8;
        p.line = darkText ? 0x1F000000 : 0x29FFFFFF;
        return p;
    }

    static boolean wallLight(Context c) {
        if (Build.VERSION.SDK_INT < 27) return false;
        try {
            WallpaperColors wc = WallpaperManager.getInstance(c).getWallpaperColors(WallpaperManager.FLAG_SYSTEM);
            if (wc == null) return false;
            return Build.VERSION.SDK_INT >= 31 ? (wc.getColorHints() & WallpaperColors.HINT_SUPPORTS_DARK_TEXT) != 0 : wc.getPrimaryColor().luminance() > 0.6f;
        } catch (Exception e) {
            return false;
        }
    }

    /* ===================== kích thước & khung vẽ ===================== */
    /** Kích thước thật (dp) của widget; theo chiều đứng: rộng = minWidth, cao = maxHeight. */
    static int[] dims(Context c, AppWidgetManager m, int id, int defW, int defH) {
        if (forceDims != null) return forceDims.clone();
        int w = defW, h = defH;
        try {
            Bundle o = m.getAppWidgetOptions(id);
            boolean land = c.getResources().getConfiguration().orientation == android.content.res.Configuration.ORIENTATION_LANDSCAPE;
            int w1 = o.getInt(land ? AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH : AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0);
            int h1 = o.getInt(land ? AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT : AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
            if (w1 > 40) w = w1;
            if (h1 > 30) h = h1;
        } catch (Exception ignored) {
        }
        return new int[]{Math.max(60, Math.min(w, 900)), Math.max(36, Math.min(h, 900))};
    }

    /** Ô vẽ: đơn vị là dp, tự nhân hệ số s (px/dp) và giới hạn dung lượng ảnh. */
    static final class G {
        final Bitmap bmp;
        final Canvas cv;
        final float s, W, H;
        final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.SUBPIXEL_TEXT_FLAG);
        final Context ctx;

        G(Context c, float wDp, float hDp) {
            ctx = c;
            float dens = c.getResources().getDisplayMetrics().density;
            float maxPx = 1_400_000f; // ~5,6 MB/ảnh: an toàn với giới hạn RemoteViews
            float sc = Math.min(dens, (float) Math.sqrt(maxPx / (wDp * hDp)));
            s = Math.max(1f, sc);
            W = wDp; H = hDp;
            bmp = Bitmap.createBitmap(Math.max(1, Math.round(wDp * s)), Math.max(1, Math.round(hDp * s)), Bitmap.Config.ARGB_8888);
            cv = new Canvas(bmp);
        }

        Typeface tf(int style, boolean serif) {
            return Typeface.create(serif ? Typeface.SERIF : Typeface.SANS_SERIF, style);
        }

        void rr(float x, float y, float w, float h, float r, int color) {
            p.setShader(null); p.setStyle(Paint.Style.FILL); p.setColor(color);
            cv.drawRoundRect(new RectF(x * s, y * s, (x + w) * s, (y + h) * s), r * s, r * s, p);
        }

        void rrGrad(float x, float y, float w, float h, float r, int c1, int c2) {
            p.setStyle(Paint.Style.FILL);
            p.setShader(new LinearGradient(0, y * s, 0, (y + h) * s, c1, c2, Shader.TileMode.CLAMP));
            cv.drawRoundRect(new RectF(x * s, y * s, (x + w) * s, (y + h) * s), r * s, r * s, p);
            p.setShader(null);
        }

        void line(float x1, float y1, float x2, float y2, int color, float wDp) {
            p.setShader(null); p.setColor(color); p.setStrokeWidth(wDp * s); p.setStyle(Paint.Style.STROKE);
            cv.drawLine(x1 * s, y1 * s, x2 * s, y2 * s, p);
            p.setStyle(Paint.Style.FILL);
        }

        void circle(float cx, float cy, float r, int color) {
            p.setShader(null); p.setStyle(Paint.Style.FILL); p.setColor(color);
            cv.drawCircle(cx * s, cy * s, r * s, p);
        }

        /** Cỡ chữ lớn nhất (≤ size) để text vừa maxW. */
        float fit(String t, float size, float maxW, int style, boolean serif) {
            p.setTypeface(tf(style, serif));
            float sz = size;
            while (sz > 6) {
                p.setTextSize(sz * s);
                if (p.measureText(t) <= maxW * s) break;
                sz -= 0.5f;
            }
            return sz;
        }

        float measure(String t, float size, int style, boolean serif) {
            p.setTypeface(tf(style, serif)); p.setTextSize(size * s);
            return p.measureText(t) / s;
        }

        /** Vẽ chữ một dòng; tự co cho vừa maxW, cắt "…" nếu vẫn quá dài. align: 0 trái, 1 giữa, 2 phải. Trả về cỡ chữ đã dùng. */
        float text(String t, float x, float baseline, float size, int color, int style, boolean serif, int align, float maxW) {
            if (t == null || t.isEmpty()) return size;
            float sz = maxW > 0 ? fit(t, size, maxW, style, serif) : size;
            p.setShader(null); p.setStyle(Paint.Style.FILL);
            p.setTypeface(tf(style, serif)); p.setTextSize(sz * s); p.setColor(color);
            String draw = t;
            if (maxW > 0 && p.measureText(draw) > maxW * s) {
                while (draw.length() > 1 && p.measureText(draw + "…") > maxW * s) draw = draw.substring(0, draw.length() - 1);
                draw = draw + "…";
            }
            p.setTextAlign(align == 1 ? Paint.Align.CENTER : align == 2 ? Paint.Align.RIGHT : Paint.Align.LEFT);
            cv.drawText(draw, x * s, baseline * s, p);
            p.setTextAlign(Paint.Align.LEFT);
            return sz;
        }

        /** Chữ nhiều dòng (ngắt theo từ), tối đa maxLines; trả về số dòng đã vẽ. */
        int para(String t, float x, float top, float size, float lh, int color, int style, float maxW, int maxLines, int align) {
            if (t == null || t.isEmpty() || maxLines <= 0) return 0;
            p.setTypeface(tf(style, false)); p.setTextSize(size * s);
            String[] words = t.split(" ");
            List<String> lines = new ArrayList<>();
            StringBuilder cur = new StringBuilder();
            for (String w : words) {
                String tryS = cur.length() == 0 ? w : cur + " " + w;
                if (p.measureText(tryS) > maxW * s && cur.length() > 0) {
                    lines.add(cur.toString());
                    cur = new StringBuilder(w);
                } else {
                    cur = new StringBuilder(tryS);
                }
            }
            if (cur.length() > 0) lines.add(cur.toString());
            int n = Math.min(maxLines, lines.size());
            for (int i = 0; i < n; i++) {
                String ln = lines.get(i);
                if (i == n - 1 && lines.size() > n) ln = ln + "…";
                float px = align == 1 ? x + maxW / 2 : x;
                text(ln, px, top + size + i * lh, size, color, style, false, align, maxW);
            }
            return n;
        }

        void icon(int res, float x, float y, float size) {
            try {
                Drawable d = ctx.getDrawable(res);
                if (d == null) return;
                d.setBounds(Math.round(x * s), Math.round(y * s), Math.round((x + size) * s), Math.round((y + size) * s));
                d.draw(cv);
            } catch (Exception ignored) {
            }
        }
    }

    /* ===================== dữ liệu dùng chung ===================== */
    static final class Day {
        int d, m, y, wd, week;
        Lunar.Date L;
        String le;
        boolean sunday, red;

        static Day of(Calendar t) {
            Day x = new Day();
            x.d = t.get(Calendar.DAY_OF_MONTH); x.m = t.get(Calendar.MONTH) + 1; x.y = t.get(Calendar.YEAR);
            x.wd = t.get(Calendar.DAY_OF_WEEK) - 1;
            x.week = Lunar.isoWeek(x.d, x.m, x.y);
            x.L = Lunar.fromSolar(x.d, x.m, x.y);
            x.le = Lunar.ngayLe(x.d, x.m, x.L);
            x.sunday = x.wd == 0;
            x.red = x.sunday || x.le != null;
            return x;
        }

        String lunarDM() { return L.day + "/" + L.month + (L.leap ? "N" : ""); }

        String lunarTag() {
            if (le != null) return le;
            if (L.day == 1) return "Mùng 1";
            if (L.day == 15) return "Rằm";
            return "";
        }
    }

    static String two(int n) { return n < 10 ? "0" + n : String.valueOf(n); }

    static String greeting(int h) {
        return h < 11 ? "Chào buổi sáng" : h < 13 ? "Chào buổi trưa" : h < 18 ? "Chào buổi chiều" : "Chào buổi tối";
    }

    static final class Wx {
        boolean ok;
        int code, temp, max, min, hum, feels;
        boolean day = true;
        String desc = "", place = "", rain = "", updated = "";
        JSONObject raw;

        static Wx of(Context c) {
            Wx x = new Wx();
            try {
                JSONObject w = sampleWx != null ? new JSONObject(sampleWx) : Weather.cached(c);
                if (w == null) return x;
                x.raw = w;
                JSONObject cur = w.getJSONObject("current");
                x.code = cur.optInt("weather_code", 3);
                x.day = cur.optInt("is_day", 1) == 1;
                x.temp = (int) Math.round(cur.optDouble("temperature_2m", 0));
                x.feels = (int) Math.round(cur.optDouble("apparent_temperature", x.temp));
                x.hum = (int) Math.round(cur.optDouble("relative_humidity_2m", 0));
                JSONObject dl = w.getJSONObject("daily");
                x.max = (int) Math.round(dl.getJSONArray("temperature_2m_max").optDouble(0, x.temp));
                x.min = (int) Math.round(dl.getJSONArray("temperature_2m_min").optDouble(0, x.temp));
                x.desc = Weather.desc(x.code);
                x.place = WidgetRenderer.shortPlace(Weather.place(c));
                x.rain = Weather.rainHintShort(w);
                long ts = Weather.cachedTs(c);
                if (ts > 0) {
                    Calendar t = Calendar.getInstance();
                    t.setTimeInMillis(ts);
                    x.updated = two(t.get(Calendar.HOUR_OF_DAY)) + ":" + two(t.get(Calendar.MINUTE));
                }
                x.ok = true;
            } catch (Exception ignored) {
            }
            return x;
        }

        int icon() { return Weather.iconVivid(code, day); }
    }

    /* ===================== RemoteViews dùng chung ===================== */
    static PendingIntent openApp(Context c, int req, String action) {
        Intent i = new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        if (action != null) i.putExtra(MainActivity.EXTRA_ACTION, action).setData(Uri.parse("lichviet://w/" + req + "/" + action));
        return PendingIntent.getActivity(c, req, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static PendingIntent broadcast(Context c, Class<?> cls, String action, int id, int req) {
        Intent i = new Intent(c, cls).setAction(action).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id)
                .setData(Uri.parse("lichviet://b/" + id + "/" + action));
        return PendingIntent.getBroadcast(c, req, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Khung chung: ảnh + 3 vùng bấm (trái / giữa / phải) + vùng góc dưới phải. Mặc định tất cả mở app. */
    static RemoteViews frame(Context c, G g, PendingIntent open) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_canvas);
        if (capture) lastBmp = g.bmp;
        v.setImageViewBitmap(R.id.wc_img, g.bmp);
        v.setViewVisibility(R.id.wc_clock_box, View.GONE);
        v.setOnClickPendingIntent(R.id.wc_root, open);
        v.setOnClickPendingIntent(R.id.wc_left, open);
        v.setOnClickPendingIntent(R.id.wc_mid, open);
        v.setOnClickPendingIntent(R.id.wc_right, open);
        v.setOnClickPendingIntent(R.id.wc_corner, open);
        return v;
    }

    static void bg(G g, Pal p) {
        g.rr(0, 0, g.W, g.H, Math.min(24, g.H / 4), p.bg);
    }

    /* ===================== 1. Đồng hồ & Lịch ===================== */
    static void clock(Context c, AppWidgetManager m, int id, WidgetRenderer.Cfg f) {
        int[] wh = dims(c, m, id, 250, 110);
        float W = wh[0], H = wh[1];
        G g = new G(c, W, H);
        Pal p = pal(c, f);
        Day t = Day.of(Calendar.getInstance());
        Wx wx = f.weather ? Wx.of(c) : new Wx();
        bg(g, p);
        float pad = Math.max(8, Math.min(16, Math.min(W, H) * 0.09f));
        boolean narrow = W < 230, tiny = H < 70;
        float right = W - pad;
        // thời tiết góc phải trên (bỏ khi quá hẹp)
        float wxW = 0, ic = 0;
        boolean showWx = wx.ok && W >= 170;
        if (showWx) {
            ic = Math.min(Math.min(H * 0.3f, 40), W * 0.16f);
            String tt = wx.temp + "°";
            float ts = Math.min(ic * 0.72f, 28);
            float tw = g.measure(tt, ts, Typeface.BOLD, false);
            wxW = ic + 4 + tw;
            g.icon(wx.icon(), right - wxW, pad, ic);
            g.text(tt, right, pad + ic * 0.78f, ts, p.fg, Typeface.BOLD, false, 2, 0);
        }
        // cỡ đồng hồ: vừa chiều cao và phần chiều ngang còn lại ("00:00" ≈ 2,55 em)
        float clockSize = Math.max(18, Math.min(Math.min(H * (tiny ? 0.62f : 0.42f), 84), (W - pad * 2 - wxW - 10) / 2.55f));
        float ls = Math.max(11, Math.min(16, Math.min(H * 0.12f, W * 0.055f)));
        int lines = H >= 58 ? 1 : 0;
        if (f.lunar && H >= 78) lines++;
        boolean bottom = wx.ok && H >= 104;
        float block = clockSize * 0.98f + 4 + lines * (ls + 3);
        float avail = H - pad * 2 - (bottom ? 16 : 0);
        float top = pad + Math.max(0, (avail - block) / 2.2f);
        if (showWx && !narrow && H >= 90 && top + ic + 13 < top + clockSize) {
            g.text(wx.desc + " · " + wx.max + "°/" + wx.min + "°", right, pad + ic + 13, 11, p.fg2, Typeface.NORMAL, false, 2, Math.max(60, wxW + 30));
        }
        float y = top + clockSize * 0.98f + 4;
        String l1 = (narrow ? THU_N[t.wd] + " " : THU[t.wd] + ", ") + two(t.d) + "/" + two(t.m) + (narrow ? "" : "/" + t.y) + (f.week && !narrow ? " · Tuần " + t.week : "");
        if (H >= 58) {
            y += ls + 2;
            g.text(l1, pad, y, ls, t.red ? p.red : p.fg, Typeface.BOLD, false, 0, W - pad * 2);
        }
        if (f.lunar && H >= 78) {
            y += ls + 2;
            String tag = t.lunarTag();
            g.text((narrow ? "ÂL " : "Âm lịch ") + t.lunarDM() + " · " + Lunar.canChiYear(t.L.year) + (tag.isEmpty() || narrow ? "" : " · " + tag), pad, y, ls - 1,
                    !tag.isEmpty() ? p.gold : p.fg2, Typeface.NORMAL, false, 0, W - pad * 2);
        }
        if (bottom) {
            String b = (wx.rain.isEmpty() ? "" : wx.rain) + (f.place && !wx.place.isEmpty() && !narrow ? "  ·  " + wx.place : "")
                    + (WidgetRenderer.refreshing ? "  ·  Đang cập nhật…" : wx.updated.isEmpty() || narrow ? "" : "  ·  Cập nhật " + wx.updated);
            g.text(b.startsWith("  ·  ") ? b.substring(5) : b, pad, H - pad + 1, 11, p.fg3, Typeface.NORMAL, false, 0, W - pad * 2);
        }
        if (capture) {
            Calendar n = Calendar.getInstance();
            g.text(two(n.get(Calendar.HOUR_OF_DAY)) + ":" + two(n.get(Calendar.MINUTE)), pad - 1, top + clockSize * 0.84f, clockSize, p.acc, Typeface.NORMAL, false, 0, 0);
        }
        final float clockTop = top;
        RemoteViews v = frame(c, g, openApp(c, 100 + id, null));
        // đồng hồ chạy thật bằng TextClock đặt đúng chỗ
        float dens = c.getResources().getDisplayMetrics().density;
        v.setViewVisibility(R.id.wc_clock_box, View.VISIBLE);
        v.setViewPadding(R.id.wc_clock_box, Math.round((pad - 1) * dens), Math.round((clockTop - clockSize * 0.12f) * dens), 0, 0);
        v.setTextViewTextSize(R.id.wc_clock, TypedValue.COMPLEX_UNIT_PX, clockSize * dens);
        v.setTextColor(R.id.wc_clock, p.acc);
        v.setCharSequence(R.id.wc_clock, "setFormat24Hour", f.h24 ? "HH:mm" : "h:mm");
        v.setCharSequence(R.id.wc_clock, "setFormat12Hour", f.h24 ? "HH:mm" : "h:mm");
        v.setOnClickPendingIntent(R.id.wc_corner, broadcast(c, ClockWidget.class, BaseWidget.ACTION_REFRESH, id, 1000 + id));
        push(m, id, v);
    }

    /* ===================== 2. Ngày · Tuần · Âm lịch ===================== */
    static void date(Context c, AppWidgetManager m, int id, WidgetRenderer.Cfg f) {
        int[] wh = dims(c, m, id, 250, 110);
        float W = wh[0], H = wh[1];
        G g = new G(c, W, H);
        Pal p = pal(c, f);
        Day t = Day.of(Calendar.getInstance());
        bg(g, p);
        float pad = Math.max(7, Math.min(12, Math.min(W, H) * 0.07f));
        int dayCol = t.red ? p.red : p.acc;
        int ct = f.tuoi ? WidgetRenderer.chiTuoi(c) : -1;
        Lunar.DanhGia dg = Lunar.danhGia(t.d, t.m, t.y, ct);
        String tag = t.lunarTag();
        List<String[]> rows = new ArrayList<>();
        rows.add(new String[]{"Âm lịch " + t.L.day + " tháng " + Lunar.THANG[t.L.month] + (t.L.leap ? " nhuận" : ""), "B", tag.isEmpty() ? "fg" : "gold"});
        if (!tag.isEmpty()) rows.add(new String[]{tag, "B", "red"});
        rows.add(new String[]{"Ngày " + Lunar.canChiDay(t.L.jd) + " · tháng " + Lunar.canChiMonth(t.L.month, t.L.year), "N", "fg"});
        rows.add(new String[]{"Năm " + Lunar.canChiYear(t.L.year) + " · tiết " + Lunar.tietKhi(t.L.jd), "N", "fg2"});
        rows.add(new String[]{ct >= 0 ? "Tuổi " + Lunar.CHI[ct] + ": " + dg.muc : (dg.hoangDao ? "Ngày Hoàng đạo" : "Ngày Hắc đạo") + " · trực " + dg.truc, "B",
                ct >= 0 ? (dg.diem >= 4 ? "good" : dg.diem <= 2 ? "red" : "fg") : (dg.hoangDao ? "good" : "fg2")});
        rows.add(new String[]{"Giờ tốt: " + Lunar.gioTot(t.L.jd, ct, 4), "N", "fg2"});
        if (H < 72) { // rất thấp: một hàng gọn
            float big = Math.min(H * 0.7f, 40);
            g.text(String.valueOf(t.d), pad + 2, H / 2 + big * 0.36f, big, dayCol, Typeface.BOLD, true, 0, 0);
            float x1 = pad + 8 + g.measure(String.valueOf(t.d), big, Typeface.BOLD, true), w1 = W - x1 - pad, fs = Math.max(10, Math.min(14, H * 0.26f));
            g.text(THU_N[t.wd] + " " + two(t.d) + "/" + two(t.m) + (f.week && W >= 200 ? " · T" + t.week : ""), x1, H / 2 - 2, fs, t.sunday ? p.red : p.fg, Typeface.BOLD, false, 0, w1);
            g.text("ÂL " + t.lunarDM() + (W >= 200 ? " · " + Lunar.canChiYear(t.L.year) : ""), x1, H / 2 + fs + 1, fs - 1.5f, tag.isEmpty() ? p.fg2 : p.gold, Typeface.NORMAL, false, 0, w1);
            push(m, id, frame(c, g, openApp(c, 200 + id, dateAction(t))));
            return;
        }
        boolean vertical = W < 220 || H >= W * 0.75f;
        float bx, by, bw, bh, x, y0, mw, avail;
        if (vertical) { // khối ngày ở trên, thông tin bên dưới
            bx = pad; by = pad; bw = W - pad * 2; bh = Math.min(H * (H < 130 ? 0.62f : 0.46f), W * 0.62f);
            x = pad + 4; y0 = by + bh + 4; mw = W - pad * 2 - 8; avail = H - y0 - pad;
        } else {
            bw = Math.min(W * 0.36f, H * 1.05f); bx = pad; by = pad; bh = H - pad * 2;
            x = pad * 2 + bw + 4; y0 = pad; mw = W - x - pad; avail = H - pad * 2;
        }
        g.rr(bx, by, bw, bh, 16, p.card);
        float cx = bx + bw / 2;
        if (vertical && bw > bh * 1.4f) { // khối ngang: số ngày bên trái, thứ + tháng bên phải
            float big = Math.min(bh * 0.72f, bw * 0.34f);
            g.text(String.valueOf(t.d), bx + bw * 0.3f, by + bh / 2 + big * 0.36f, big, dayCol, Typeface.BOLD, true, 1, bw * 0.55f);
            float rx = bx + bw * 0.58f, rw = bw * 0.4f;
            g.text(THU_UP[t.wd], rx, by + bh * 0.44f, Math.min(15, bh * 0.2f), t.sunday ? p.red : p.fg, Typeface.BOLD, false, 0, rw);
            g.text("Th" + t.m + "/" + t.y + (f.week ? " · T" + t.week : ""), rx, by + bh * 0.44f + Math.min(15, bh * 0.2f) + 3, Math.min(12, bh * 0.16f), p.fg2, Typeface.NORMAL, false, 0, rw);
        } else {
            g.text(THU_UP[t.wd], cx, by + Math.min(18, bh * 0.16f), Math.min(13, bh * 0.12f), t.sunday ? p.red : p.fg, Typeface.BOLD, false, 1, bw - 8);
            float big = Math.min(bh * 0.5f, bw * 0.62f);
            g.text(String.valueOf(t.d), cx, by + bh * 0.5f + big * 0.36f, big, dayCol, Typeface.BOLD, true, 1, bw - 6);
            g.text("Th" + t.m + "/" + t.y + (f.week ? " · T" + t.week : ""), cx, by + bh - Math.max(5, bh * 0.06f), Math.min(12, bh * 0.11f), p.fg2, Typeface.NORMAL, false, 1, bw - 8);
        }
        if (avail >= 14) {
            float rh = Math.max(15, Math.min(22, avail / rows.size()));
            int n = Math.max(1, Math.min(rows.size(), (int) (avail / rh)));
            float fs = Math.max(10, Math.min(14.5f, rh * 0.68f)), yy = y0 + (avail - n * rh) / 2;
            for (int i = 0; i < n; i++) {
                String[] r = rows.get(i);
                int col = "gold".equals(r[2]) ? p.gold : "red".equals(r[2]) ? p.red : "good".equals(r[2]) ? p.good : "fg2".equals(r[2]) ? p.fg2 : p.fg;
                yy += rh;
                g.text(r[0], x, yy - rh * 0.28f, i == 0 ? fs + 1 : fs, col, "B".equals(r[1]) ? Typeface.BOLD : Typeface.NORMAL, false, 0, mw);
            }
        }
        push(m, id, frame(c, g, openApp(c, 200 + id, dateAction(t))));
    }

    static String dateAction(Day t) { return String.format(Locale.US, "date:%04d-%02d-%02d", t.y, t.m, t.d); }

    /* ===================== 3. Thanh gọn ===================== */
    static void compact(Context c, AppWidgetManager m, int id, WidgetRenderer.Cfg f) {
        int[] wh = dims(c, m, id, 250, 48);
        float W = wh[0], H = wh[1];
        G g = new G(c, W, H);
        Pal p = pal(c, f);
        Day t = Day.of(Calendar.getInstance());
        Wx wx = f.weather ? Wx.of(c) : new Wx();
        bg(g, p);
        float pad = Math.max(6, Math.min(12, H * 0.16f));
        float rowH = Math.min(H, 64);
        float cy = H >= 80 ? pad + rowH / 2 : H / 2;
        float big = Math.min(rowH * 0.62f, 34);
        float x = pad + 2;
        g.text(String.valueOf(t.d), x, cy + big * 0.36f, big, t.red ? p.red : p.acc, Typeface.BOLD, true, 0, 0);
        x += g.measure(String.valueOf(t.d), big, Typeface.BOLD, true) + 8;
        float rw = 0;
        if (wx.ok && W >= 230) {
            float ic = Math.min(rowH * 0.55f, 30), ts = Math.min(rowH * 0.36f, 20);
            String tt = wx.temp + "°";
            rw = ic + 2 + g.measure(tt, ts, Typeface.BOLD, false);
            g.icon(wx.icon(), W - pad - rw, cy - ic / 2, ic);
            g.text(tt, W - pad, cy + ts * 0.36f, ts, p.fg, Typeface.BOLD, false, 2, 0);
            rw += 8;
        }
        float mw = W - x - pad - rw, fs = Math.max(10, Math.min(14, rowH * 0.27f));
        String tag = t.lunarTag();
        g.text((W < 230 ? THU_N[t.wd] + " " : THU[t.wd] + ", ") + two(t.d) + "/" + two(t.m) + (f.week && W >= 230 ? " · T" + t.week : ""), x, cy - 2, fs, t.sunday ? p.red : p.fg, Typeface.BOLD, false, 0, mw);
        g.text("ÂL " + t.lunarDM() + " · " + Lunar.canChiYear(t.L.year) + (tag.isEmpty() ? "" : " · " + tag), x, cy + fs + 1, fs - 1.5f, tag.isEmpty() ? p.fg2 : p.gold, Typeface.NORMAL, false, 0, mw);
        if (H >= 80) {
            float y2 = pad + rowH + 4;
            g.line(pad, y2 - 2, W - pad, y2 - 2, p.line, 1);
            String b = wx.ok ? wx.desc + " · " + wx.max + "°/" + wx.min + "° · " + wx.rain : Quotes.pretty(Quotes.today(c));
            g.para(b, pad, y2, 12, 15, p.fg2, Typeface.NORMAL, W - pad * 2, (int) ((H - y2 - pad) / 15), 0);
        }
        PendingIntent open = openApp(c, 300 + id, dateAction(t));
        RemoteViews v = frame(c, g, open);
        if (wx.ok) v.setOnClickPendingIntent(R.id.wc_right, broadcast(c, CompactWidget.class, BaseWidget.ACTION_REFRESH, id, 1100 + id));
        push(m, id, v);
    }

    /* ===================== 4. Tổng hợp + Châm ngôn ===================== */
    static void summary(Context c, AppWidgetManager m, int id, WidgetRenderer.Cfg f) {
        int[] wh = dims(c, m, id, 320, 180);
        float W = wh[0], H = wh[1];
        G g = new G(c, W, H);
        Pal p = pal(c, f);
        Calendar now = Calendar.getInstance();
        Day t = Day.of(now);
        Wx wx = f.weather ? Wx.of(c) : new Wx();
        bg(g, p);
        float pad = Math.max(8, Math.min(14, H * 0.07f));
        // hàng 1: chào + thời tiết
        float y = pad + 13;
        float wxw = 0;
        if (wx.ok) {
            String s = W < 300 ? wx.temp + "°" : wx.temp + "° " + wx.desc;
            wxw = Math.min(W * 0.45f, g.measure(s, 13, Typeface.BOLD, false));
            g.text(s, W - pad, y, 13, p.fg, Typeface.BOLD, false, 2, W * 0.45f);
            g.icon(wx.icon(), W - pad - wxw - 22, y - 15, 19);
            wxw += 26;
        }
        g.text(greeting(now.get(Calendar.HOUR_OF_DAY)), pad, y, 13, p.fg2, Typeface.BOLD, false, 0, W - pad * 2 - wxw - 6);
        // hàng 2: số ngày lớn + âm lịch
        float big = Math.min(H * 0.3f, 60);
        y += 6 + big * 0.86f;
        String ds = two(t.d);
        g.text(ds, pad, y, big, t.red ? p.red : p.acc, Typeface.BOLD, true, 0, 0);
        float x = pad + g.measure(ds, big, Typeface.BOLD, true) + 10, mw = W - x - pad;
        int ct = f.tuoi ? WidgetRenderer.chiTuoi(c) : -1;
        Lunar.DanhGia dg = Lunar.danhGia(t.d, t.m, t.y, ct);
        String tag = t.lunarTag();
        g.text(THU[t.wd] + " · Tháng " + t.m + "/" + t.y + (f.week ? " · Tuần " + t.week : ""), x, y - big * 0.58f, 13.5f, t.sunday ? p.red : p.fg, Typeface.BOLD, false, 0, mw);
        g.text("ÂL " + t.L.day + "/" + t.L.month + (t.L.leap ? " nhuận" : "") + " · " + Lunar.canChiYear(t.L.year) + (tag.isEmpty() ? "" : " · " + tag), x, y - big * 0.24f, 12.5f, tag.isEmpty() ? p.fg2 : p.gold, Typeface.NORMAL, false, 0, mw);
        g.text((ct >= 0 ? "Tuổi " + Lunar.CHI[ct] + ": " + dg.muc : (dg.hoangDao ? "Hoàng đạo" : "Hắc đạo") + " · trực " + dg.truc) + " · Giờ tốt " + Lunar.gioTot(t.L.jd, ct, 3),
                x, y + 2, 12, ct >= 0 ? (dg.diem >= 4 ? p.good : dg.diem <= 2 ? p.red : p.fg2) : p.fg2, Typeface.NORMAL, false, 0, mw);
        // khối dưới: sự kiện | châm ngôn
        float top = y + 10, rest = H - top - pad;
        g.line(pad, top - 3, W - pad, top - 3, p.line, 1);
        List<CalendarEvents.Ev> evs = CalendarEvents.upcoming(c, 45);
        int evRows = Math.max(0, Math.min(evs.size(), (int) ((rest - 34) / 17)));
        if (rest < 52) evRows = Math.min(evRows, 1);
        float ey = top + 13;
        for (int i = 0; i < evRows; i++) {
            CalendarEvents.Ev e = evs.get(i);
            int col = e.kind == CalendarEvents.HOLIDAY ? p.red : e.kind == CalendarEvents.LUNAR ? p.gold : e.kind == CalendarEvents.REMINDER ? p.acc : p.fg;
            g.circle(pad + 3, ey - 4, 3, col);
            String when = evLabel(e, now);
            float ww = g.measure(when, 11.5f, Typeface.BOLD, false);
            g.text(e.title, pad + 11, ey, 12, p.fg, Typeface.NORMAL, false, 0, W - pad * 2 - ww - 18);
            g.text(when, W - pad, ey, 11.5f, p.fg2, Typeface.BOLD, false, 2, 0);
            ey += 17;
        }
        float qTop = ey - 6, qLines = (int) ((H - pad - qTop) / 15);
        if (qLines >= 1) {
            String q = Quotes.pretty(Quotes.today(c));
            g.para(q, pad, qTop, 12, 15, p.fg2, Typeface.ITALIC, W - pad * 2, (int) qLines, 0);
        }
        RemoteViews v = frame(c, g, openApp(c, 400 + id, null));
        v.setOnClickPendingIntent(R.id.wc_corner, broadcast(c, SummaryQuoteWidget.class, BaseWidget.ACTION_NEXT_QUOTE, id, 1200 + id));
        push(m, id, v);
    }

    static String evLabel(CalendarEvents.Ev e, Calendar now) {
        Calendar d = Calendar.getInstance();
        d.set(e.y, e.m - 1, e.d, 0, 0, 0);
        Calendar n0 = (Calendar) now.clone();
        n0.set(Calendar.HOUR_OF_DAY, 0); n0.set(Calendar.MINUTE, 0); n0.set(Calendar.SECOND, 0);
        long k = Math.round((d.getTimeInMillis() - n0.getTimeInMillis()) / 86400000.0);
        String time = "";
        if (!e.allDay) {
            Calendar s = Calendar.getInstance();
            s.setTimeInMillis(e.start);
            time = " " + two(s.get(Calendar.HOUR_OF_DAY)) + ":" + two(s.get(Calendar.MINUTE));
        }
        if (k == 0) return "Hôm nay" + time;
        if (k == 1) return "Mai" + time;
        return THU_N[d.get(Calendar.DAY_OF_WEEK) - 1] + " " + two(e.d) + "/" + two(e.m) + time;
    }

    /* ===================== 5. Thời tiết (thay widget bản đồ cũ) ===================== */
    static void weather(Context c, AppWidgetManager m, int id, WidgetRenderer.Cfg f) {
        int[] wh = dims(c, m, id, 320, 180);
        float W = wh[0], H = wh[1];
        G g = new G(c, W, H);
        Pal p = pal(c, f);
        Day t = Day.of(Calendar.getInstance());
        Wx wx = Wx.of(c);
        bg(g, p);
        float pad = Math.max(8, Math.min(14, H * 0.07f));
        if (!wx.ok) {
            g.text("Chưa có dữ liệu thời tiết", W / 2, H / 2 - 4, 15, p.fg, Typeface.BOLD, false, 1, W - pad * 2);
            g.text("Mở app → Thời tiết để chọn vị trí", W / 2, H / 2 + 16, 12, p.fg2, Typeface.NORMAL, false, 1, W - pad * 2);
        } else {
            float ic = Math.min(Math.min(H * 0.32f, 64), W * 0.2f);
            g.icon(wx.icon(), pad, pad, ic);
            float x = pad + ic + 8;
            float ts = Math.min(ic * 0.72f, 44);
            g.text(wx.temp + "°", x, pad + ts * 0.9f, ts, p.fg, Typeface.BOLD, false, 0, 0);
            float x2 = x + g.measure(wx.temp + "°", ts, Typeface.BOLD, false) + 10, mw = W - x2 - pad - 34;
            if (mw >= 60) {
                g.text(wx.desc, x2, pad + 16, 14, p.fg, Typeface.BOLD, false, 0, mw);
                g.text("Cao " + wx.max + "° · Thấp " + wx.min + "°", x2, pad + 33, 12, p.fg2, Typeface.NORMAL, false, 0, mw);
                if (ic >= 50) g.text("Cảm giác " + wx.feels + "° · Ẩm " + wx.hum + "%", x2, pad + 49, 12, p.fg2, Typeface.NORMAL, false, 0, mw);
            } else {
                g.text(wx.desc + " · " + wx.max + "°/" + wx.min + "°", pad, pad + ic + 14, 12, p.fg, Typeface.BOLD, false, 0, W - pad * 2);
                ic += 16;
            }
            float y = pad + ic + 16;
            g.text((wx.place.isEmpty() ? "" : wx.place + " · ") + THU[t.wd] + " " + two(t.d) + "/" + two(t.m) + " · ÂL " + t.lunarDM(), pad, y, 12, p.fg2, Typeface.BOLD, false, 0, W - pad * 2);
            y += 4;
            if (!wx.rain.isEmpty() && H - y > 60) {
                y += 16;
                g.text("☂ " + wx.rain, pad, y, 12, p.acc, Typeface.BOLD, false, 0, W - pad * 2);
            }
            // giờ tới & ngày tới
            float rest = H - y - pad;
            try {
                if (rest >= 56) {
                    JSONObject hr = wx.raw.getJSONObject("hourly");
                    int i0 = Weather.currentHourIndex(wx.raw);
                    int cols = Math.max(4, Math.min(8, (int) ((W - pad * 2) / 44)));
                    float cw = (W - pad * 2) / cols, top = y + 8;
                    boolean showDays = rest >= 100;
                    for (int k = 0; k < cols; k++) {
                        int i = i0 + k * (showDays ? 2 : 3);
                        if (i >= hr.getJSONArray("time").length()) break;
                        float cx = pad + cw * k + cw / 2;
                        g.text(k == 0 ? "Giờ này" : Weather.hourOf(hr.getJSONArray("time").getString(i)) + "h", cx, top + 11, 10.5f, p.fg2, Typeface.NORMAL, false, 1, cw - 2);
                        float hi = Math.min(26, cw * 0.55f);
                        g.icon(Weather.iconVivid(hr.getJSONArray("weather_code").optInt(i, 3), hr.getJSONArray("is_day").optInt(i, 1) == 1), cx - hi / 2, top + 14, hi);
                        g.text(Math.round(hr.getJSONArray("temperature_2m").optDouble(i, 0)) + "°", cx, top + 18 + hi + 12, 12, p.fg, Typeface.BOLD, false, 1, cw - 2);
                    }
                    if (showDays) {
                        JSONObject dl = wx.raw.getJSONObject("daily");
                        float dt = top + 64;
                        g.line(pad, dt, W - pad, dt, p.line, 1);
                        int rows = Math.min(dl.getJSONArray("time").length() - 1, (int) ((H - dt - pad) / 19));
                        Calendar k = Calendar.getInstance();
                        for (int r = 0; r < rows; r++) {
                            k.add(Calendar.DAY_OF_MONTH, 1);
                            float ry = dt + 15 + r * 19;
                            g.text(r == 0 ? "Ngày mai" : THU[k.get(Calendar.DAY_OF_WEEK) - 1], pad, ry, 12, p.fg, Typeface.NORMAL, false, 0, W * 0.3f);
                            g.icon(Weather.iconVivid(dl.getJSONArray("weather_code").optInt(r + 1, 3), true), W * 0.38f, ry - 13, 17);
                            int pr = (int) Math.round(dl.getJSONArray("precipitation_probability_max").optDouble(r + 1, 0));
                            if (pr >= 20) g.text(pr + "%", W * 0.38f + 22, ry, 11, p.acc, Typeface.BOLD, false, 0, 0);
                            g.text(Math.round(dl.getJSONArray("temperature_2m_max").optDouble(r + 1, 0)) + "° / " + Math.round(dl.getJSONArray("temperature_2m_min").optDouble(r + 1, 0)) + "°",
                                    W - pad, ry, 12, p.fg, Typeface.BOLD, false, 2, 0);
                        }
                    }
                }
            } catch (Exception ignored) {
            }
            if (W >= 280) g.text(WidgetRenderer.refreshing ? "Đang cập nhật…" : wx.updated.isEmpty() ? "" : "Cập nhật " + wx.updated, W - pad, pad + 10, 10.5f, p.fg3, Typeface.NORMAL, false, 2, 0);
        }
        RemoteViews v = frame(c, g, openApp(c, 500 + id, "tab:tab-weather"));
        v.setOnClickPendingIntent(R.id.wc_corner, broadcast(c, MapWidget.class, BaseWidget.ACTION_REFRESH, id, 1300 + id));
        v.setOnClickPendingIntent(R.id.wc_right, broadcast(c, MapWidget.class, BaseWidget.ACTION_REFRESH, id, 1400 + id));
        push(m, id, v);
    }

    /* ===================== 6. Lịch tháng (thay widget nghệ thuật cũ) ===================== */
    static int monthOffset(Context c, int id) {
        android.content.SharedPreferences sp = c.getSharedPreferences("tolich_widget", Context.MODE_PRIVATE);
        return sp.getInt("mday_" + id, 0) == ToLichWidget.todayKey() ? sp.getInt("moff_" + id, 0) : 0;
    }

    static void setMonthOffset(Context c, int id, int off) {
        c.getSharedPreferences("tolich_widget", Context.MODE_PRIVATE).edit()
                .putInt("moff_" + id, Math.max(-120, Math.min(120, off))).putInt("mday_" + id, ToLichWidget.todayKey()).apply();
    }

    static Set<Integer> markDays(Context c, int y, int mo) {
        Set<Integer> s = new HashSet<>();
        try {
            JSONArray a = new JSONArray(remJson(c));
            List<ReminderRules.Rule> rules = new ArrayList<>();
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i);
                rules.add(new ReminderRules.Rule(o.optString("title"), o.optInt("d"), o.optInt("m"), o.optInt("every"), 0));
            }
            Calendar k = Calendar.getInstance();
            k.set(y, mo - 1, 1);
            int n = k.getActualMaximum(Calendar.DAY_OF_MONTH);
            for (int d = 1; d <= n; d++) for (ReminderRules.Rule r : rules) if (ReminderRules.matches(r, d, mo, y)) { s.add(d); break; }
        } catch (Exception ignored) {
        }
        return s;
    }

    static void month(Context c, AppWidgetManager m, int id, WidgetRenderer.Cfg f) {
        int[] wh = dims(c, m, id, 250, 250);
        float W = wh[0], H = wh[1];
        G g = new G(c, W, H);
        Pal p = pal(c, f);
        Calendar now = Calendar.getInstance();
        int off = monthOffset(c, id);
        Calendar k = Calendar.getInstance();
        k.set(Calendar.DAY_OF_MONTH, 1);
        k.add(Calendar.MONTH, off);
        int y = k.get(Calendar.YEAR), mo = k.get(Calendar.MONTH) + 1;
        bg(g, p);
        float pad = Math.max(7, Math.min(12, H * 0.05f));
        Lunar.Date L1 = Lunar.fromSolar(1, mo, y);
        float hy = pad + 15;
        g.text("‹", pad + 4, hy + 1, 18, p.fg2, Typeface.BOLD, false, 0, 0);
        g.text("›", W - pad - 4, hy + 1, 18, p.fg2, Typeface.BOLD, false, 2, 0);
        g.text("Tháng " + mo + ", " + y, W / 2, hy - 1, 15, off == 0 ? p.acc : p.fg, Typeface.BOLD, false, 1, W - 70);
        g.text("ÂL tháng " + Lunar.THANG[L1.month] + " · " + Lunar.canChiYear(L1.year) + (off != 0 ? " · chạm giữa để về tháng này" : ""), W / 2, hy + 14, 10.5f, p.fg2, Typeface.NORMAL, false, 1, W - 24);
        float gridTop = hy + 22, cw = (W - pad * 2) / 7f;
        String[] wdN = {"T2", "T3", "T4", "T5", "T6", "T7", "CN"};
        for (int i = 0; i < 7; i++) g.text(wdN[i], pad + cw * i + cw / 2, gridTop + 11, 10.5f, i == 6 ? p.red : p.fg3, Typeface.BOLD, false, 1, cw);
        int first = (k.get(Calendar.DAY_OF_WEEK) + 5) % 7, nd = k.getActualMaximum(Calendar.DAY_OF_MONTH);
        int rows = (first + nd + 6) / 7;
        float rt = gridTop + 16, rh = (H - rt - pad) / rows;
        boolean showLunar = rh >= 26;
        float ds = Math.max(10, Math.min(16, rh * (showLunar ? 0.44f : 0.55f)));
        Set<Integer> marks = markDays(c, y, mo);
        int today = (y == now.get(Calendar.YEAR) && mo == now.get(Calendar.MONTH) + 1) ? now.get(Calendar.DAY_OF_MONTH) : -1;
        for (int d = 1; d <= nd; d++) {
            int idx = first + d - 1, col = idx % 7, row = idx / 7;
            float cx = pad + cw * col + cw / 2, top = rt + rh * row;
            Lunar.Date L = Lunar.fromSolar(d, mo, y);
            boolean hol = Lunar.ngayLe(d, mo, L) != null;
            boolean isT = d == today;
            if (isT) g.rr(cx - cw / 2 + 2, top + 1, cw - 4, rh - 2, Math.min(10, rh / 3), p.acc);
            int dc = isT ? p.onAcc : (col == 6 || hol) ? p.red : p.fg;
            float base = showLunar ? top + rh * 0.52f : top + rh * 0.5f + ds * 0.36f;
            g.text(String.valueOf(d), cx, base, ds, dc, Typeface.BOLD, false, 1, cw - 2);
            if (showLunar) {
                boolean sp = L.day == 1 || L.day == 15;
                String ls = L.day == 1 ? L.day + "/" + L.month : String.valueOf(L.day);
                g.text(ls, cx, top + rh * 0.86f, Math.max(8, ds * 0.62f), isT ? p.onAcc : sp ? p.gold : p.fg3, sp ? Typeface.BOLD : Typeface.NORMAL, false, 1, cw - 2);
            }
            if (marks.contains(d)) g.circle(cx + cw * 0.3f, top + rh * 0.2f, Math.max(2, rh * 0.07f), isT ? p.onAcc : p.red);
        }
        RemoteViews v = frame(c, g, openApp(c, 600 + id, String.format(Locale.US, "date:%04d-%02d-%02d", y, mo, today > 0 ? today : 1)));
        v.setOnClickPendingIntent(R.id.wc_left, broadcast(c, ArtWidget.class, BaseWidget.ACTION_PREV, id, 1500 + id));
        v.setOnClickPendingIntent(R.id.wc_right, broadcast(c, ArtWidget.class, BaseWidget.ACTION_NEXT, id, 1600 + id));
        if (off != 0) v.setOnClickPendingIntent(R.id.wc_mid, broadcast(c, ArtWidget.class, BaseWidget.ACTION_HOME, id, 1700 + id));
        push(m, id, v);
    }

    /* ===================== 7. Tờ lịch xé ===================== */
    static void tolich(Context c, AppWidgetManager m, int id, int off) {
        int[] wh = dims(c, m, id, 180, 180);
        float W = wh[0], H = wh[1];
        G g = new G(c, W, H);
        boolean dark = night(c);
        int paper = dark ? 0xF2241C18 : 0xFFFFFBF5, ink = dark ? 0xFFF5E9DC : 0xFF2A1A12, mut = dark ? 0xFFC9AE98 : 0xFF8A6A55;
        int navy = dark ? 0xFF9DB5F0 : 0xFF1F3F8F, red = dark ? 0xFFFF8A80 : 0xFFC8372B;
        Calendar k = Calendar.getInstance();
        k.add(Calendar.DAY_OF_MONTH, off);
        Day t = Day.of(k);
        float r = Math.min(22, H / 8);
        g.rr(0, 0, W, H, r, paper);
        float hh = Math.max(24, Math.min(34, H * 0.15f));
        g.rrGrad(0, 0, W, hh + r, r, 0xFFC8372B, 0xFFA82A20);
        g.rr(0, hh, W, r + 1, 0, paper);
        float pad = Math.max(10, W * 0.06f);
        float hs = Math.min(13, hh * 0.42f);
        String wk = (W >= 200 ? "TUẦN " : "T") + t.week;
        float wkw = g.measure(wk, hs - 1, Typeface.BOLD, false);
        g.text(wk, W - pad, hh * 0.66f, hs - 1, 0xFFFFF4E6, Typeface.BOLD, false, 2, 0);
        g.text("THÁNG " + t.m + " · " + t.y + (off == 0 && W >= 230 ? " · HÔM NAY" : ""), pad, hh * 0.66f, hs, 0xFFFFF4E6, Typeface.BOLD, false, 0, W - pad * 2 - wkw - 8);
        // bố cục: số âm lớn | thứ | tháng âm | (đường kẻ) | dương lịch + can chi | châm ngôn
        float bottomH = H >= 150 ? Math.max(40, H * 0.27f) : 30;
        boolean quote = H >= 200;
        float qH = quote ? Math.min(44, H * 0.16f) : 0;
        float midTop = hh + 4, midBot = H - bottomH - qH - 4, midH = midBot - midTop;
        float big = Math.min(midH * 0.62f, W * 0.42f);
        int bigCol = t.red ? red : navy;
        float by = midTop + big * 0.92f;
        g.text(String.valueOf(t.L.day), W / 2, by, big, bigCol, Typeface.BOLD, true, 1, W - 70);
        g.text("‹", pad * 0.6f, midTop + midH / 2 + 8, 24, mut, Typeface.BOLD, false, 0, 0);
        g.text("›", W - pad * 0.6f, midTop + midH / 2 + 8, 24, mut, Typeface.BOLD, false, 2, 0);
        float ts = Math.max(11, Math.min(15, midH * 0.11f));
        g.text(THU_UP[t.wd], W / 2, by + ts + 4, ts, t.sunday ? red : navy, Typeface.BOLD, false, 1, W - 60);
        g.text("Tháng " + Lunar.THANG[t.L.month] + (t.L.leap ? " nhuận" : "") + " · Âm lịch", W / 2, by + ts * 2 + 7, ts - 2.5f, mut, Typeface.NORMAL, false, 1, W - 60);
        float ly = H - bottomH - qH;
        g.line(pad, ly, W - pad, ly, dark ? 0x33FFE6CC : 0x33A0705A, 1);
        float sd = Math.min(bottomH * 0.62f, 30);
        String sds = t.d + "/" + t.m;
        g.text(sds, pad, ly + bottomH * 0.5f + sd * 0.36f, sd, red, Typeface.BOLD, true, 0, W * 0.4f);
        float cx = pad + Math.min(W * 0.4f, g.measure(sds, sd, Typeface.BOLD, true)) + 10, cwid = W - cx - pad;
        Lunar.DanhGia dg = Lunar.danhGia(t.d, t.m, t.y, WidgetRenderer.chiTuoi(c));
        float lsz = Math.max(9.5f, Math.min(12, bottomH * 0.24f));
        g.text("Ngày " + Lunar.canChiDay(t.L.jd), cx, ly + bottomH * 0.5f - 2, lsz, ink, Typeface.BOLD, false, 0, cwid);
        g.text((dg.hoangDao ? "Hoàng đạo" : "Hắc đạo") + " · " + Lunar.canChiYear(t.L.year), cx, ly + bottomH * 0.5f + lsz + 1, lsz - 0.5f, dg.hoangDao ? (dark ? 0xFF7DDBA8 : 0xFF16775A) : mut, Typeface.NORMAL, false, 0, cwid);
        if (quote) {
            String q = t.le != null ? t.le : Quotes.pretty(Quotes.forDate(c, t.d, t.m, t.y));
            g.para(q, pad, H - qH - 2, 11, 13.5f, t.le != null ? red : mut, t.le != null ? Typeface.BOLD : Typeface.ITALIC, W - pad * 2, (int) (qH / 13.5f), 1);
        } else if (t.le != null) {
            g.text(t.le, W / 2, midBot - 2, 11, red, Typeface.BOLD, false, 1, W - 24);
        }
        RemoteViews v = frame(c, g, openApp(c, 6000 + id, dateAction(t)));
        v.setOnClickPendingIntent(R.id.wc_left, ToLichWidget.flipIntent(c, id, ToLichWidget.ACT_PREV));
        v.setOnClickPendingIntent(R.id.wc_right, ToLichWidget.flipIntent(c, id, ToLichWidget.ACT_NEXT));
        push(m, id, v);
    }

    /* ===================== 8. Ngày giỗ sắp tới ===================== */
    static void gio(Context c, AppWidgetManager m, int id) {
        int[] wh = dims(c, m, id, 180, 110);
        float W = wh[0], H = wh[1];
        G g = new G(c, W, H);
        boolean dark = night(c);
        int paper = dark ? 0xF2241C18 : 0xFFFFFBF5, ink = dark ? 0xFFF5E9DC : 0xFF2A1A12, mut = dark ? 0xFFC9AE98 : 0xFF8A6A55;
        int red = dark ? 0xFFFF8A80 : 0xFFC8372B, box = dark ? 0x33FF8A80 : 0x1FC8372B;
        g.rr(0, 0, W, H, Math.min(22, H / 6), paper);
        float pad = Math.max(9, Math.min(14, H * 0.08f));
        g.text("🕯 NGÀY GIỖ SẮP TỚI", pad, pad + 12, 12.5f, red, Typeface.BOLD, false, 0, W - pad * 2);
        List<GioWidget.Item> list = GioWidget.upcoming(c, 6);
        float top = pad + 22, rh = Math.max(30, Math.min(44, (H - top - pad) / 3));
        int n = Math.max(0, Math.min(list.size(), (int) ((H - top - pad + 4) / rh)));
        if (list.isEmpty()) {
            g.para("Chưa có ngày giỗ. Chạm để mở Sổ giỗ gia tộc và ghi ngày mất (nhập được ngày dương lịch).", pad, top + 2, 12, 15, mut, Typeface.NORMAL, W - pad * 2, (int) ((H - top - pad) / 15), 0);
        }
        for (int i = 0; i < n; i++) {
            GioWidget.Item it = list.get(i);
            float y = top + rh * i, bw = Math.min(46, rh * 1.15f);
            g.rr(pad, y + 2, bw, rh - 4, 10, box);
            String big = it.k == 0 ? "Nay" : it.k == 1 ? "Mai" : String.valueOf(it.k);
            g.text(big, pad + bw / 2, y + rh * 0.52f, Math.min(16, rh * 0.38f), red, Typeface.BOLD, false, 1, bw - 4);
            g.text(it.k <= 1 ? "" : "ngày", pad + bw / 2, y + rh * 0.82f, 9.5f, mut, Typeface.NORMAL, false, 1, bw - 4);
            float x = pad + bw + 8, mw = W - x - pad;
            g.text(it.name, x, y + rh * 0.45f, Math.min(13.5f, rh * 0.33f), ink, Typeface.BOLD, false, 0, mw);
            String sub = it.k == 0 ? "Hôm nay · ÂL " + it.ld + "/" + it.lm : it.k == 1 ? "Cáo giỗ hôm nay · ÂL " + it.ld + "/" + it.lm : two(it.d) + "/" + two(it.m) + " · ÂL " + it.ld + "/" + it.lm;
            g.text(sub, x, y + rh * 0.8f, Math.min(11.5f, rh * 0.28f), mut, Typeface.NORMAL, false, 0, mw);
        }
        push(m, id, frame(c, g, openApp(c, 7000 + id, "tool:sogio")));
    }
}
