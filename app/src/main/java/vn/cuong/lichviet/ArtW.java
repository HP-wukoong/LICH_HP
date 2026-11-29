package vn.cuong.lichviet;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Rect;
import android.graphics.Shader;
import android.os.Build;
import android.text.SpannableStringBuilder;
import android.widget.RemoteViews;
import java.util.Calendar;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import org.json.JSONObject;
import vn.cuong.lichviet.CalendarEvents;
import vn.cuong.lichviet.Lunar;
import vn.cuong.lichviet.Summary;
import vn.cuong.lichviet.WidgetRenderer;

public final class ArtW {
    private ArtW() {
    }

    static int iconReal(int code, boolean day) {
        return code == 0 ? day ? R.drawable.wxr_sun : R.drawable.wxr_moon : (code == 1 || code == 2) ? day ? R.drawable.wxr_partly : R.drawable.wxr_partly_night : code >= 95 ? R.drawable.wxr_thunder : code >= 51 ? R.drawable.wxr_rain : R.drawable.wxr_cloud;
    }

    static Bitmap tall3D(String num, int kind, Summary.P p, float dens, int wDp, int hDp) {
        int ex;
        int fTop;
        int fBot;
        int W = Math.round(wDp * dens);
        int H = Math.round(hDp * dens);
        Bitmap b = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(b);
        Paint pt = new Paint(1);
        pt.setTypeface(Summary.heavy());
        pt.setTextScaleX(0.62f);
        float pad = 6.0f * dens;
        float exX = 3.6f * dens;
        float exY = 5.4f * dens;
        pt.setTextSize(dens * 100.0f);
        Rect bd = new Rect();
        pt.getTextBounds(num, 0, num.length(), bd);
        float sc = Math.min(((H - exY) - (pad * 2.0f)) / bd.height(), ((W - exX) - (2.0f * pad)) / pt.measureText(num));
        pt.setTextSize(100.0f * dens * sc);
        pt.getTextBounds(num, 0, num.length(), bd);
        float tw = pt.measureText(num);
        float x = ((W - pad) - exX) - tw;
        float yb = pad - bd.top;
        boolean red = kind == 1;
        boolean gold = kind == 2;
        if (red) {
            int ex2 = p.exRed;
            int fTop2 = p.faceRedTop;
            fBot = p.faceRedBot;
            ex = ex2;
            fTop = fTop2;
        } else if (gold) {
            int ex3 = p.exGold;
            int fTop3 = p.faceGoldTop;
            fBot = p.faceGoldBot;
            ex = ex3;
            fTop = fTop3;
        } else if (p.darkText) {
            ex = -7563336;
            fTop = -12958362;
            fBot = -15854554;
        } else {
            ex = -12620824;
            fTop = -1;
            fBot = -1774337;
        }
        pt.setColor(ex);
        pt.setShadowLayer(dens * 3.5f, dens * 1.5f, dens * 2.5f, 1493172224);
        cv.drawText(num, x + exX, yb + exY, pt);
        pt.clearShadowLayer();
        int i = 6;
        while (i >= 1) {
            cv.drawText(num, ((i * exX) / 6) + x, ((i * exY) / 6) + yb, pt);
            i--;
            sc = sc;
        }
        int i2 = bd.top;
        float top = i2 + yb;
        float bot = bd.bottom + yb;
        pt.setShader(new LinearGradient(0.0f, top, 0.0f, bot, fTop, fBot, Shader.TileMode.CLAMP));
        cv.drawText(num, x, yb, pt);
        pt.setShader(new LinearGradient(0.0f, top, 0.0f, top + ((bot - top) * 0.32f), -1929379841, 16777215, Shader.TileMode.CLAMP));
        cv.drawText(num, x, yb, pt);
        return b;
    }

    static void render(Context c, AppWidgetManager m, int id, WidgetRenderer.Cfg f) {
        int mo;
        String str;
        List<CalendarEvents.Ev> evs;
        int col;
        int mo2;
        int y;
        String date;
        Iterator<CalendarEvents.Ev> it;
        String str2;
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_art);
        boolean glass = "glass".equals(f.style);
        boolean solid = "solid".equals(f.style);
        boolean light = "light".equals(f.tone) || ("auto".equals(f.tone) && Summary.wallpaperLight(c));
        Summary.P p = Summary.palette(light);
        float dens = c.getResources().getDisplayMetrics().density;
        if (glass) {
            v.setViewVisibility(R.id.bg, 0);
            v.setViewVisibility(R.id.gloss, 0);
            v.setViewVisibility(R.id.rim, 0);
            v.setInt(R.id.bg, "setColorFilter", light ? -1 : -15854552);
            v.setInt(R.id.bg, "setImageAlpha", light ? 140 : 105);
            v.setImageViewBitmap(R.id.gloss, Summary.gloss(light));
            v.setInt(R.id.rim, "setImageAlpha", light ? 230 : 95);
        } else if (solid) {
            v.setViewVisibility(R.id.bg, 0);
            v.setViewVisibility(R.id.gloss, 8);
            v.setViewVisibility(R.id.rim, 8);
            v.setInt(R.id.bg, "setColorFilter", light ? -591619 : -14933717);
            v.setInt(R.id.bg, "setImageAlpha", Math.round(f.opacity * 2.55f));
        } else {
            v.setViewVisibility(R.id.bg, 8);
            v.setViewVisibility(R.id.gloss, 8);
            v.setViewVisibility(R.id.rim, 8);
        }
        Intent open = new Intent(c, (Class<?>) MainActivity.class).setFlags(335544320);
        v.setOnClickPendingIntent(R.id.root, PendingIntent.getActivity(c, 0, open, 201326592));
        Calendar now = Calendar.getInstance();
        int d = now.get(5);
        int mo3 = now.get(2) + 1;
        int y2 = now.get(1);
        int wd = now.get(7) - 1;
        int hour = now.get(11);
        Lunar.Date L = Lunar.fromSolar(d, mo3, y2);
        int kind = WidgetRenderer.dayKind(d, mo3, wd, L);
        int kc = kind == 1 ? p.red : kind == 2 ? p.gold : p.fg;
        int kc2 = kc;
        v.setTextViewText(R.id.quote, Quotes.pretty(Quotes.today(c)));
        v.setTextColor(R.id.quote, p.fg2);
        Intent nq = new Intent(c, (Class<?>) ArtWidget.class).setAction(BaseWidget.ACTION_NEXT_QUOTE);
        v.setOnClickPendingIntent(R.id.quote_box, PendingIntent.getBroadcast(c, id + 4000, nq, 201326592));
        int mo4 = mo3;
        v.setImageViewBitmap(R.id.big3d, tall3D((d < 10 ? "0" : "") + d, kind, p, dens, 150, 92));
        v.setTextViewText(R.id.d_weekday, WidgetRenderer.THU[wd].toUpperCase(new Locale("vi")));
        v.setTextColor(R.id.d_weekday, kc2);
        SpannableStringBuilder ms = new SpannableStringBuilder();
        Summary.append(ms, "Tháng " + mo4, p.fg, true);
        Summary.append(ms, " " + y2, p.fg, false);
        v.setTextViewText(R.id.d_month, ms);
        String str3 = " · ";
        v.setTextViewText(R.id.d_lunar, "ÂL " + WidgetRenderer.lunarDM(L) + " · " + Lunar.canChiYear(L.year));
        v.setTextColor(R.id.d_lunar, p.fg2);
        int ct = f.tuoi ? WidgetRenderer.chiTuoi(c) : -1;
        if (ct >= 0) {
            Lunar.DanhGia g = Lunar.danhGia(d, mo4, y2, ct);
            int mc = g.diem >= 4 ? p.good : g.diem == 3 ? p.mid : p.red;
            SpannableStringBuilder sb = new SpannableStringBuilder();
            Summary.append(sb, "● ", mc, true);
            Summary.append(sb, "Tuổi " + Lunar.CHI[ct] + " · ", p.fg2, false);
            Summary.append(sb, g.diem == 3 ? "Bình thường" : g.muc, mc, true);
            v.setViewVisibility(R.id.tuoi, 0);
            v.setTextViewText(R.id.tuoi, sb);
        } else {
            v.setViewVisibility(R.id.tuoi, 8);
        }
        int[] evIds = {R.id.ev0, R.id.ev1, R.id.ev2};
        List<CalendarEvents.Ev> evs2 = CalendarEvents.upcoming(c, 60);
        int n = 0;
        Iterator<CalendarEvents.Ev> it2 = evs2.iterator();
        while (true) {
            if (!it2.hasNext()) {
                mo = mo4;
                str = str3;
                break;
            }
            CalendarEvents.Ev e = it2.next();
            if (n >= 3) {
                mo = mo4;
                str = str3;
                break;
            }
            if (e.kind == 0) {
                col = light ? p.acc : -7355649;
                evs = evs2;
            } else {
                evs = evs2;
                col = e.kind == 1 ? p.red : p.gold;
            }
            boolean today = e.d == d && e.m == mo4 && e.y == y2;
            if (today) {
                y = y2;
                mo2 = mo4;
                date = "Hôm nay";
            } else {
                mo2 = mo4;
                y = y2;
                date = WidgetRenderer.two(e.d) + "/" + WidgetRenderer.two(e.m);
            }
            String title = e.title;
            int d2 = d;
            if (e.allDay || e.kind != 0) {
                it = it2;
                str2 = str3;
            } else {
                Calendar t = Calendar.getInstance();
                it = it2;
                str2 = str3;
                t.setTimeInMillis(e.start);
                title = WidgetRenderer.two(t.get(11)) + ":" + WidgetRenderer.two(t.get(12)) + " " + title;
            }
            SpannableStringBuilder sb2 = new SpannableStringBuilder();
            Summary.append(sb2, "● ", col, true);
            Summary.append(sb2, date, p.fg, true);
            Summary.append(sb2, "  ·  ", p.fg2, false);
            Summary.append(sb2, title, e.kind == 0 ? p.fg : col, e.kind != 0);
            v.setViewVisibility(evIds[n], 0);
            v.setTextViewText(evIds[n], sb2);
            n++;
            evs2 = evs;
            mo4 = mo2;
            y2 = y;
            d = d2;
            str3 = str2;
            it2 = it;
        }
        for (int n2 = n; n2 < 3; n2++) {
            v.setViewVisibility(evIds[n2], 8);
        }
        String fmt = f.h24 ? "HH:mm" : "h:mm";
        v.setCharSequence(R.id.clock, "setFormat24Hour", fmt);
        v.setCharSequence(R.id.clock, "setFormat12Hour", fmt);
        v.setTextColor(R.id.clock, (p.fg & 16777215) | (-1946157056));
        v.setViewVisibility(R.id.ampm, f.h24 ? 8 : 0);
        v.setTextViewText(R.id.ampm, hour < 12 ? "AM" : "PM");
        v.setTextColor(R.id.ampm, p.fg2);
        if (Build.VERSION.SDK_INT >= 31) {
            v.setColorStateList(R.id.aclock, "setMinuteHandTintList", ColorStateList.valueOf(light ? -15327174 : -1));
        }
        JSONObject w = Weather.cached(c);
        v.setViewVisibility(R.id.wx_col, f.weather ? 0 : 4);
        v.setViewVisibility(R.id.wx_icon, f.weather ? 0 : 4);
        v.setTextColor(R.id.wx_temp, p.fg);
        v.setTextColor(R.id.wx_desc, p.fg);
        v.setTextColor(R.id.wx_hilo, p.fg2);
        if (w != null) {
            try {
                JSONObject cur = w.getJSONObject("current");
                JSONObject dl = w.getJSONObject("daily");
                int code = cur.optInt("weather_code", 3);
                v.setImageViewResource(R.id.wx_icon, iconReal(code, cur.optInt("is_day", 1) == 1));
                try {
                    v.setTextViewText(R.id.wx_temp, Math.round(cur.optDouble("temperature_2m", 0.0d)) + "°");
                    v.setTextViewText(R.id.wx_desc, Weather.desc(code));
                    try {
                        v.setTextViewText(R.id.wx_hilo, Math.round(dl.getJSONArray("temperature_2m_max").optDouble(0, 0.0d)) + "°/" + Math.round(dl.getJSONArray("temperature_2m_min").optDouble(0, 0.0d)) + "° · ẩm " + cur.optInt("relative_humidity_2m", 0) + "%");
                    } catch (Exception e2) {
                    }
                } catch (Exception e3) {
                }
            } catch (Exception e4) {
            }
        } else {
            v.setTextViewText(R.id.wx_temp, "--°");
            v.setTextViewText(R.id.wx_desc, "Chưa có dữ liệu");
            v.setTextViewText(R.id.wx_hilo, "Mở app để lấy vị trí");
        }
        if (WidgetRenderer.refreshing) {
            v.setTextViewText(R.id.wx_hilo, "Đang cập nhật…");
        }
        Intent r = new Intent(c, (Class<?>) ArtWidget.class).setAction(BaseWidget.ACTION_REFRESH);
        v.setOnClickPendingIntent(R.id.wx_col, PendingIntent.getBroadcast(c, id + 5000, r, 201326592));
        v.setOnClickPendingIntent(R.id.wx_icon, PendingIntent.getBroadcast(c, id + 6000, r, 201326592));
        String place = Weather.place(c);
        String s = WidgetRenderer.shortPlace(place);
        String pv = WidgetRenderer.province(place);
        SpannableStringBuilder ps = new SpannableStringBuilder();
        if (f.place && !s.isEmpty()) {
            Summary.append(ps, "● ", -30208, true);
            Summary.append(ps, s, p.fg, true);
            if (!pv.isEmpty() && !pv.equals(s)) {
                Summary.append(ps, str + pv, p.fg2, false);
            }
        }
        v.setTextViewText(R.id.place, ps);
        m.updateAppWidget(id, v);
    }
}
