package vn.cuong.lichviet;

import android.app.WallpaperColors;
import android.app.WallpaperManager;
import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.os.Build;
import android.text.SpannableStringBuilder;
import android.text.style.ForegroundColorSpan;
import android.text.style.StyleSpan;
import java.util.Calendar;
import java.util.Set;
import vn.cuong.lichviet.CalendarEvents;
import vn.cuong.lichviet.Lunar;
import vn.cuong.lichviet.WidgetRenderer;

public final class Summary {
    static final int[][] EV = {new int[]{R.id.ev0_d, R.id.ev0_t}, new int[]{R.id.ev1_d, R.id.ev1_t}, new int[]{R.id.ev2_d, R.id.ev2_t}, new int[]{R.id.ev3_d, R.id.ev3_t}, new int[]{R.id.ev4_d, R.id.ev4_t}};

    private Summary() {
    }

    static final class P {
        int acc;
        boolean darkText;
        int ex;
        int exRed;
        int faceBot;
        int faceRedBot;
        int faceRedTop;
        int faceTop;
        int fg;
        int fg2;
        int glow;
        int glowRed;
        int gold;
        int good;
        int mid;
        int orange;
        int red;
        int todayBg;
        int todayFg;
        int faceGoldTop = -2346;
        int faceGoldBot = -20448;
        int exGold = -5018880;
        int glowGold = -1929400288;

        P() {
        }
    }

    static boolean wallpaperLight(Context c) {
        if (Build.VERSION.SDK_INT < 27) {
            return false;
        }
        try {
            WallpaperColors wc = WallpaperManager.getInstance(c).getWallpaperColors(1);
            if (wc == null) {
                return false;
            }
            return Build.VERSION.SDK_INT >= 31 ? (wc.getColorHints() & 1) != 0 : wc.getPrimaryColor().luminance() > 0.6f;
        } catch (Exception e) {
            return false;
        }
    }

    static P palette(boolean darkText) {
        P p = new P();
        p.darkText = darkText;
        if (darkText) {
            p.fg = -15327174;
            p.fg2 = -1206509510;
            p.red = -2084310;
            p.orange = -4696566;
            p.good = -14714276;
            p.mid = -7707648;
            p.acc = -13808736;
            p.todayBg = -12622096;
            p.todayFg = -1;
            p.faceTop = -4599553;
            p.faceBot = -11896577;
            p.ex = -14466392;
            p.glow = 1719184127;
        } else {
            p.fg = -1;
            p.fg2 = -419430401;
            p.red = -34194;
            p.orange = -11110;
            p.good = -5836081;
            p.mid = -7526;
            p.acc = -1;
            p.todayBg = -1;
            p.todayFg = -14996900;
            p.faceTop = -1;
            p.faceBot = -1;
            p.ex = -12620824;
            p.glow = -1938248961;
        }
        p.gold = darkText ? -4688374 : -14003;
        p.faceRedTop = -5659;
        p.faceRedBot = -45763;
        p.exRed = -5036514;
        p.glowRed = -1929422266;
        return p;
    }

    static String greeting(int h) {
        return (h < 6 || h >= 12) ? (h < 12 || h >= 15) ? (h < 15 || h >= 18) ? (h < 18 || h >= 22) ? "Chúc ngủ ngon" : "Buổi tối hạnh phúc" : "Buổi chiều bình an" : "Buổi trưa vui vẻ" : "Buổi sáng an lành";
    }

    static void render(Context c, AppWidgetManager m, int id, WidgetRenderer.Cfg f) {
        render(c, m, id, f, false);
    }

    /* JADX WARN: Removed duplicated region for block: B:100:0x04b3  */
    /* JADX WARN: Removed duplicated region for block: B:103:0x04da A[LOOP:3: B:102:0x04d8->B:103:0x04da, LOOP_END] */
    /* JADX WARN: Removed duplicated region for block: B:107:0x04f2  */
    /* JADX WARN: Removed duplicated region for block: B:127:0x0706  */
    /* JADX WARN: Removed duplicated region for block: B:139:0x0770  */
    /* JADX WARN: Removed duplicated region for block: B:143:0x0773  */
    /* JADX WARN: Removed duplicated region for block: B:148:0x075f  */
    /* JADX WARN: Removed duplicated region for block: B:161:0x061b  */
    /* JADX WARN: Removed duplicated region for block: B:163:0x061d  */
    /* JADX WARN: Removed duplicated region for block: B:177:0x062f  */
    /* JADX WARN: Removed duplicated region for block: B:193:0x04bd  */
    /* JADX WARN: Removed duplicated region for block: B:194:0x04a0  */
    /* JADX WARN: Removed duplicated region for block: B:198:0x0492  */
    /* JADX WARN: Removed duplicated region for block: B:199:0x03c4  */
    /* JADX WARN: Removed duplicated region for block: B:200:0x03be  */
    /* JADX WARN: Removed duplicated region for block: B:201:0x0334  */
    /* JADX WARN: Removed duplicated region for block: B:42:0x0331  */
    /* JADX WARN: Removed duplicated region for block: B:46:0x038a  */
    /* JADX WARN: Removed duplicated region for block: B:56:0x03bc  */
    /* JADX WARN: Removed duplicated region for block: B:59:0x03c2  */
    /* JADX WARN: Removed duplicated region for block: B:63:0x03cb  */
    /* JADX WARN: Removed duplicated region for block: B:91:0x047f A[EDGE_INSN: B:91:0x047f->B:92:0x047f BREAK  A[LOOP:2: B:61:0x03c7->B:75:0x0473], SYNTHETIC] */
    /* JADX WARN: Removed duplicated region for block: B:94:0x048d  */
    /* JADX WARN: Removed duplicated region for block: B:97:0x049c  */
    /*
        Code decompiled incorrectly, please refer to instructions dump.
        To view partially-correct add '--show-bad-code' argument
    */
    static void render(android.content.Context r45, android.appwidget.AppWidgetManager r46, int r47, vn.cuong.lichviet.WidgetRenderer.Cfg r48, boolean r49) {
        /*
            Method dump skipped, instructions count: 1918
            To view this dump add '--comments-level debug' option
        */
        throw new UnsupportedOperationException("Method not decompiled: vn.cuong.lichviet.Summary.render(android.content.Context, android.appwidget.AppWidgetManager, int, vn.cuong.lichviet.WidgetRenderer$Cfg, boolean):void");
    }

    static String label(CalendarEvents.Ev e, Calendar now) {
        Calendar t = Calendar.getInstance();
        t.setTimeInMillis(e.start);
        Calendar tm = (Calendar) now.clone();
        tm.add(5, 1);
        String time = e.allDay ? "" : " " + WidgetRenderer.two(t.get(11)) + ":" + WidgetRenderer.two(t.get(12));
        return sameDay(t, now) ? "Nay" + time : sameDay(t, tm) ? "Mai" + time : WidgetRenderer.two(e.d) + "/" + WidgetRenderer.two(e.m);
    }

    static boolean sameDay(Calendar a, Calendar b) {
        return a.get(1) == b.get(1) && a.get(6) == b.get(6);
    }

    static CharSequence compactReasons(Lunar.DanhGia g, int ct, P p) {
        SpannableStringBuilder sb = new SpannableStringBuilder();
        append(sb, g.hoangDao ? "✓ " : "✕ ", g.hoangDao ? p.good : p.red, true);
        append(sb, g.hoangDao ? "Hoàng đạo" : "Hắc đạo", p.fg, false);
        append(sb, " · ", p.fg2, false);
        append(sb, g.trucDiem > 0 ? "✓ " : g.trucDiem < 0 ? "✕ " : "– ", g.trucDiem > 0 ? p.good : g.trucDiem < 0 ? p.red : p.fg2, true);
        append(sb, "Trực " + g.truc, p.fg, false);
        if (ct >= 0 && g.quanHe != 0) {
            append(sb, " · ", p.fg2, false);
            append(sb, g.quanHe < 0 ? "✕ " : "✓ ", g.quanHe < 0 ? p.red : p.good, true);
            append(sb, g.quanHe < 0 ? "Xung tuổi" : "Hợp tuổi", p.fg, false);
        }
        return sb;
    }

    static CharSequence reason(int ok, String text, P p) {
        SpannableStringBuilder sb = new SpannableStringBuilder();
        append(sb, ok > 0 ? "✓ " : ok < 0 ? "✕ " : "– ", ok > 0 ? p.good : ok < 0 ? p.red : p.fg2, true);
        append(sb, text, p.fg, false);
        return sb;
    }

    static void append(SpannableStringBuilder sb, String s, int color, boolean bold) {
        int a = sb.length();
        sb.append((CharSequence) s);
        sb.setSpan(new ForegroundColorSpan(color), a, sb.length(), 33);
        if (bold) {
            sb.setSpan(new StyleSpan(1), a, sb.length(), 33);
        }
    }

    static int[] birth(Context c) {
        try {
            String[] s = Weather.birth(c).split("-");
            return new int[]{Integer.parseInt(s[0]), Integer.parseInt(s[1]), Integer.parseInt(s[2])};
        } catch (Exception e) {
            return new int[]{2000, 1, 1};
        }
    }

    static int birthY(Context c) {
        return birth(c)[0];
    }

    static int birthM(Context c) {
        return birth(c)[1];
    }

    static int birthD(Context c) {
        return birth(c)[2];
    }

    static Typeface heavy() {
        return Build.VERSION.SDK_INT >= 28 ? Typeface.create(Typeface.DEFAULT, 900, false) : Typeface.create(Typeface.DEFAULT, 1);
    }

    public static Bitmap draw3D(String str, boolean z, P p, float f) {
        return draw3D(str, z ? 1 : 0, p, f, 112, 84);
    }

    public static Bitmap draw3D(String num, int kind, P p, float dens, int wDp, int hDp) {
        boolean red = kind == 1;
        boolean gold = kind == 2;
        int W = Math.round(wDp * dens);
        int H = Math.round(hDp * dens);
        Bitmap b = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(b);
        float ext = dens * 4.0f;
        float pad = 5.0f * dens;
        Paint pt = new Paint(1);
        pt.setTypeface(heavy());
        pt.setLetterSpacing(-0.03f);
        float ts = hDp * 0.9f * dens;
        pt.setTextSize(ts);
        float avail = (W - ext) - (pad * 2.0f);
        float tw = pt.measureText(num);
        if (tw > avail) {
            ts = (ts * avail) / tw;
            pt.setTextSize(ts);
            tw = pt.measureText(num);
        }
        Rect bd = new Rect();
        pt.getTextBounds(num, 0, num.length(), bd);
        float availH = (H - ext) - (pad * 2.0f);
        if (bd.height() > availH) {
            pt.setTextSize((ts * availH) / bd.height());
            tw = pt.measureText(num);
            pt.getTextBounds(num, 0, num.length(), bd);
        }
        float x = ((W - ext) - tw) / 2.0f;
        float yb = (((H - ext) - bd.height()) / 2.0f) - bd.top;
        int ex = red ? p.exRed : gold ? p.exGold : p.ex;
        int W2 = red ? p.glowRed : gold ? p.glowGold : p.glow;
        int fTop = red ? p.faceRedTop : gold ? p.faceGoldTop : p.faceTop;
        int fBot = red ? p.faceRedBot : gold ? p.faceGoldBot : p.faceBot;
        pt.setColor(ex);
        pt.setShadowLayer(3.0f * dens, dens * 1.5f, dens * 2.0f, 1291845632);
        cv.drawText(num, x + ext, yb + ext, pt);
        pt.setShadowLayer(4.0f * dens, 0.0f, 0.0f, W2);
        cv.drawText(num, (ext / 2.0f) + x, (ext / 2.0f) + yb, pt);
        pt.clearShadowLayer();
        float i = ext;
        while (i >= dens) {
            cv.drawText(num, x + i, yb + i, pt);
            i -= dens;
        }
        float top = bd.top + yb;
        float bot = bd.bottom + yb;
        pt.setShader(new LinearGradient(0.0f, top, 0.0f, bot, fTop, fBot, Shader.TileMode.CLAMP));
        cv.drawText(num, x, yb, pt);
        pt.setShader(new LinearGradient(0.0f, top, 0.0f, top + ((bot - top) * 0.4f), -637534209, 16777215, Shader.TileMode.CLAMP));
        cv.drawText(num, x, yb, pt);
        return b;
    }

    public static Bitmap drawMonth(int y, int m, int today, Set<Integer> personal, P p, float dens) {
        int mm;
        int kd;
        int yy;
        int color;
        Paint dot;
        int i = m;
        int i2 = today;
        P p2 = p;
        int W = Math.round(152.0f * dens);
        int H = Math.round(140.0f * dens);
        Bitmap b = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(b);
        Paint pt = new Paint(1);
        pt.setTextAlign(Paint.Align.CENTER);
        float f = 2.0f;
        if (!p2.darkText) {
            pt.setShadowLayer(dens * 2.0f, 0.0f, dens, 1426063360);
        }
        int i3 = 7;
        int i4 = 5;
        String[] hd = {"T2", "T3", "T4", "T5", "T6", "T7", "CN"};
        float cw = W / 7.0f;
        float headH = 16.0f * dens;
        pt.setTypeface(Typeface.DEFAULT_BOLD);
        pt.setTextSize(10.0f * dens);
        int i5 = 0;
        while (i5 < i3) {
            pt.setColor(i5 >= i4 ? p2.red : p2.fg);
            cv.drawText(hd[i5], (i5 * cw) + (cw / f), dens * 11.0f, pt);
            i5++;
            i3 = 7;
            i4 = 5;
            f = 2.0f;
        }
        Calendar k = Calendar.getInstance();
        k.clear();
        k.set(y, i - 1, 1);
        int start = (k.get(7) + 5) % 7;
        int days = k.getActualMaximum(5);
        int rows = ((start + days) + 6) / 7;
        float rh = Math.min((H - headH) / rows, 21.0f * dens);
        k.add(5, -start);
        Paint dot2 = new Paint(1);
        int kd2 = 0;
        while (kd2 < rows * 7) {
            int rows2 = rows;
            int dd = k.get(5);
            String[] hd2 = hd;
            int mm2 = k.get(2) + 1;
            int start2 = start;
            int yy2 = k.get(1);
            boolean cur = mm2 == i;
            Lunar.Date L = Lunar.fromSolar(dd, mm2, yy2);
            boolean hol = Lunar.ngayLe(dd, mm2, L) != null;
            Bitmap b2 = b;
            int col = kd2 % 7;
            Calendar k2 = k;
            float cx = (col * cw) + (cw / 2.0f);
            Paint dot3 = dot2;
            float cy = headH + ((kd2 / 7) * rh) + (rh / 2.0f);
            int i6 = kd2;
            pt.setTypeface(cur ? Typeface.DEFAULT_BOLD : Typeface.DEFAULT);
            pt.setTextSize(12.0f * dens);
            if (hol) {
                mm = mm2;
                kd = 1;
            } else {
                mm = mm2;
                kd = (L.day == 1 || L.day == 15) ? 2 : col >= 5 ? 1 : 0;
            }
            int color2 = kd == 1 ? p2.red : kd == 2 ? p2.gold : p2.fg;
            if (cur && dd == i2) {
                Paint circ = new Paint(1);
                circ.setColor(kd == 1 ? p2.darkText ? p2.red : -42418 : kd == 2 ? -20448 : p2.todayBg);
                yy = yy2;
                circ.setShadowLayer(3.0f * dens, 0.0f, dens, 1073741824);
                cv.drawCircle(cx, cy, (Math.min(cw, rh) / 2.0f) - (0.5f * dens), circ);
                color = kd == 1 ? -1 : kd == 2 ? -12966656 : p2.todayFg;
            } else {
                yy = yy2;
                color = color2;
            }
            pt.setColor(color);
            Paint.FontMetrics fm = pt.getFontMetrics();
            String valueOf = String.valueOf(dd);
            float f2 = fm.ascent;
            float rh2 = rh;
            float rh3 = fm.descent;
            cv.drawText(valueOf, cx, cy - ((f2 + rh3) / 2.0f), pt);
            if (cur && dd == i2) {
                dot = dot3;
            } else {
                int key = CalendarEvents.key(yy, mm, dd);
                int dc = personal.contains(Integer.valueOf(key)) ? p2.acc : 0;
                if (dc == 0) {
                    dot = dot3;
                } else {
                    dot = dot3;
                    dot.setColor(dc);
                    cv.drawCircle(cx, cy + (7.5f * dens), dens * 1.7f, dot);
                }
            }
            k2.add(5, 1);
            kd2 = i6 + 1;
            p2 = p;
            dot2 = dot;
            k = k2;
            rows = rows2;
            start = start2;
            hd = hd2;
            b = b2;
            rh = rh2;
            i = m;
            i2 = today;
        }
        return b;
    }

    static Bitmap gloss(boolean light) {
        int W = Math.round(400.0f * 1.5f);
        int H = Math.round(1.5f * 300.0f);
        Bitmap b = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(b);
        Path clip = new Path();
        clip.addRoundRect(new RectF(0.0f, 0.0f, W, H), 1.5f * 26.0f, 26.0f * 1.5f, Path.Direction.CW);
        cv.clipPath(clip);
        Paint pt = new Paint(1);
        int a1 = light ? 1526726655 : 788529151;
        int a2 = light ? 788529151 : 402653183;
        pt.setShader(new RadialGradient(1.5f * 70.0f, 0.0f, 1.5f * 170.0f, a1, 16777215, Shader.TileMode.CLAMP));
        cv.drawRect(0.0f, 0.0f, W, H, pt);
        pt.setShader(new RadialGradient(1.5f * 360.0f, 1.5f * 300.0f, 1.5f * 130.0f, a2, 16777215, Shader.TileMode.CLAMP));
        cv.drawRect(0.0f, 0.0f, W, H, pt);
        pt.setShader(new LinearGradient(0.0f, 0.0f, 0.0f, 1.5f * 14.0f, light ? 1728053247 : 872415231, 16777215, Shader.TileMode.CLAMP));
        cv.drawRect(0.0f, 0.0f, W, 1.5f * 14.0f, pt);
        return b;
    }
}
