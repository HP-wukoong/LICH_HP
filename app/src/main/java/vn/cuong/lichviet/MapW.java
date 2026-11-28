package vn.cuong.lichviet;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.Shader;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;
import vn.cuong.lichviet.Summary;

public final class MapW {
    private static MapData MAP;
    static final String[] BUOI = {"Sáng", "Trưa", "Chiều", "Tối", "Đêm"};
    static final int[][] KHUNG = {new int[]{6, 11, 9}, new int[]{11, 14, 12}, new int[]{14, 18, 16}, new int[]{18, 22, 20}, new int[]{22, 30, 24}};
    static final int[][] FC = {new int[]{R.id.f0_lb, R.id.f0_ic, R.id.f0_t}, new int[]{R.id.f1_lb, R.id.f1_ic, R.id.f1_t}, new int[]{R.id.f2_lb, R.id.f2_ic, R.id.f2_t}};

    private MapW() {
    }

    static final class MapData {
        float H;
        float W;
        float[] hs;
        float k;
        float lat1;
        float lon0;
        float sx;
        float[] ts;

        /* renamed from: vn, reason: collision with root package name */
        List<float[]> f0vn = new ArrayList();
        List<float[]> nb = new ArrayList();

        MapData() {
        }
    }

    static synchronized MapData map(Context c) {
        synchronized (MapW.class) {
            if (MAP != null) {
                return MAP;
            }
            MapData m = new MapData();
            try (InputStream in = c.getAssets().open("vnmap.js")) {
                ByteArrayOutputStream bo = new ByteArrayOutputStream();
                byte[] buf = new byte[8192];
                while (true) {
                    int n = in.read(buf);
                    if (n <= 0) {
                        break;
                    }
                    bo.write(buf, 0, n);
                }
                String txt = bo.toString("UTF-8");
                JSONObject j = new JSONObject(txt.substring(txt.indexOf(123), txt.lastIndexOf(125) + 1));
                m.W = (float) j.getDouble("W");
                m.H = (float) j.getDouble("H");
                m.lon0 = (float) j.getDouble("LON0");
                m.lat1 = (float) j.getDouble("LAT1");
                m.k = (float) j.getDouble("k");
                m.sx = (float) j.getDouble("sx");
                readPolys(j.getJSONArray("vn"), m.f0vn);
                readPolys(j.getJSONArray("nb"), m.nb);
                JSONObject isl = j.getJSONObject("islands");
                m.hs = flat(isl.getJSONArray("hs"));
                m.ts = flat(isl.getJSONArray("ts"));
                MAP = m;
                return m;
            } catch (Exception e) {
                MAP = m;
                return m;
            }
        }
    }

    static void readPolys(JSONArray a, List<float[]> out) throws Exception {
        for (int i = 0; i < a.length(); i++) {
            out.add(flat(a.getJSONArray(i)));
        }
    }

    static float[] flat(JSONArray pts) throws Exception {
        float[] f = new float[pts.length() * 2];
        for (int i = 0; i < pts.length(); i++) {
            JSONArray p = pts.getJSONArray(i);
            f[i * 2] = (float) p.getDouble(0);
            f[(i * 2) + 1] = (float) p.getDouble(1);
        }
        return f;
    }

    static Bitmap drawMap(Context c, Summary.P p, float dens, double lat, double lon, boolean hasLoc) {
        float wDp;
        Paint pt;
        MapData m = map(c);
        float wDp2 = 100.0f;
        float s = (100.0f * dens) / m.W;
        int Wp = Math.round(m.W * s);
        int Hp = Math.round(m.H * s);
        Bitmap b = Bitmap.createBitmap(Math.max(1, Wp), Math.max(1, Hp), Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(b);
        Paint pt2 = new Paint(1);
        boolean dt = p.darkText;
        pt2.setStyle(Paint.Style.STROKE);
        pt2.setStrokeWidth(0.8f * dens);
        pt2.setColor(dt ? 638984250 : 788529151);
        for (float[] poly : m.nb) {
            cv.drawPath(toPath(poly, s), pt2);
        }
        Path vn2 = new Path();
        for (float[] poly2 : m.f0vn) {
            vn2.addPath(toPath(poly2, s));
        }
        Paint fill = new Paint(1);
        fill.setShader(new LinearGradient(0.0f, 0.0f, Wp * 0.3f, Hp, dt ? -1722046250 : -1937779769, dt ? -1723898128 : -1940157185, Shader.TileMode.CLAMP));
        cv.drawPath(vn2, fill);
        pt2.setStrokeWidth(dens * 1.1f);
        pt2.setStrokeJoin(Paint.Join.ROUND);
        pt2.setColor(dt ? -869446752 : -637534209);
        cv.drawPath(vn2, pt2);
        Paint dot = new Paint(1);
        dot.setColor(dt ? -869446752 : -637534209);
        float[][] fArr = {m.hs, m.ts};
        int i = 0;
        while (i < 2) {
            float[] arr = fArr[i];
            if (arr != null) {
                wDp = wDp2;
                int i2 = 0;
                while (true) {
                    pt = pt2;
                    if (i2 < arr.length) {
                        cv.drawCircle(arr[i2] * s, arr[i2 + 1] * s, dens * 1.1f, dot);
                        i2 += 2;
                        pt2 = pt;
                        arr = arr;
                    }
                }
            } else {
                wDp = wDp2;
                pt = pt2;
            }
            i++;
            pt2 = pt;
            wDp2 = wDp;
        }
        if (hasLoc) {
            float x = ((float) ((lon - m.lon0) * m.k * m.sx)) * s;
            float y = ((float) ((m.lat1 - lat) * m.sx)) * s;
            if (x >= 0.0f && x <= Wp && y >= 0.0f && y <= Hp) {
                Paint g = new Paint(1);
                float r = 30.0f * s;
                g.setShader(new RadialGradient(x, y, r, new int[]{-218111366, -1929399750, 16747008}, new float[]{0.0f, 0.45f, 1.0f}, Shader.TileMode.CLAMP));
                cv.drawCircle(x, y, r, g);
                Paint ring = new Paint(1);
                ring.setStyle(Paint.Style.STROKE);
                ring.setStrokeWidth(1.6f * dens);
                ring.setColor(-855649698);
                cv.drawCircle(x, y, 10.0f * s, ring);
                Paint d1 = new Paint(1);
                d1.setColor(-30208);
                cv.drawCircle(x, y, 4.6f * s, d1);
                d1.setColor(-1);
                cv.drawCircle(x, y, 2.6f * s, d1);
            }
        }
        return b;
    }

    static Path toPath(float[] poly, float s) {
        Path pa = new Path();
        for (int i = 0; i < poly.length; i += 2) {
            if (i == 0) {
                pa.moveTo(poly[0] * s, poly[1] * s);
            } else {
                pa.lineTo(poly[i] * s, poly[i + 1] * s);
            }
        }
        pa.close();
        return pa;
    }

    static float[] center(float[] a) {
        float x = 0.0f;
        float y = 0.0f;
        for (int i = 0; i < a.length; i += 2) {
            x += a[i];
            y += a[i + 1];
        }
        int i2 = a.length;
        return new float[]{x / (i2 / 2.0f), y / (a.length / 2.0f)};
    }

    static float minY(float[] a) {
        float v = Float.MAX_VALUE;
        for (int i = 1; i < a.length; i += 2) {
            v = Math.min(v, a[i]);
        }
        return v;
    }

    static float maxY(float[] a) {
        float v = -3.4028235E38f;
        for (int i = 1; i < a.length; i += 2) {
            v = Math.max(v, a[i]);
        }
        return v;
    }

    static int buoiOf(int h) {
        if (h >= 6 && h < 11) {
            return 0;
        }
        if (h >= 11 && h < 14) {
            return 1;
        }
        if (h < 14 || h >= 18) {
            return (h < 18 || h >= 22) ? 4 : 3;
        }
        return 2;
    }

    /* JADX WARN: Removed duplicated region for block: B:120:0x0670  */
    /* JADX WARN: Removed duplicated region for block: B:127:0x06f3  */
    /* JADX WARN: Removed duplicated region for block: B:130:0x0703  */
    /* JADX WARN: Removed duplicated region for block: B:133:0x0719  */
    /* JADX WARN: Removed duplicated region for block: B:136:0x0726  */
    /* JADX WARN: Removed duplicated region for block: B:140:0x0729  */
    /* JADX WARN: Removed duplicated region for block: B:141:0x071b  */
    /*
        Code decompiled incorrectly, please refer to instructions dump.
        To view partially-correct add '--show-bad-code' argument
    */
    static void render(android.content.Context r56, android.appwidget.AppWidgetManager r57, int r58, vn.cuong.lichviet.WidgetRenderer.Cfg r59) {
        /*
            Method dump skipped, instructions count: 1851
            To view this dump add '--comments-level debug' option
        */
        throw new UnsupportedOperationException("Method not decompiled: vn.cuong.lichviet.MapW.render(android.content.Context, android.appwidget.AppWidgetManager, int, vn.cuong.lichviet.WidgetRenderer$Cfg):void");
    }

    static String[] placeParts(String place) {
        if (place == null || place.trim().isEmpty()) {
            return new String[]{"", ""};
        }
        String[] parts = place.split(",");
        String first = WidgetRenderer.shortPlace(place);
        String prov = parts.length > 1 ? parts[parts.length - 1].trim() : "";
        if (prov.startsWith("Thành phố ")) {
            prov = "TP. " + prov.substring(10);
        } else if (prov.startsWith("Tỉnh ")) {
            prov = prov.substring(5);
        }
        if (prov.equals(first)) {
            prov = "";
        }
        return new String[]{first, prov};
    }
}
