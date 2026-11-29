package vn.cuong.lichviet;

import android.content.Context;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import java.util.Random;

public final class Quotes {
    private static List<String> cache;

    private Quotes() {
    }

    static synchronized List<String> all(Context c) {
        synchronized (Quotes.class) {
            if (cache != null) {
                return cache;
            }
            List<String> out = new ArrayList<>();
            try {
                BufferedReader r = new BufferedReader(new InputStreamReader(c.getAssets().open("quotes.txt"), "UTF-8"));
                while (true) {
                    try {
                        String line = r.readLine();
                        if (line == null) {
                            break;
                        }
                        if (!line.trim().isEmpty() && !line.trim().startsWith("#")) {
                            out.add(line.trim());
                        }
                    } catch (Throwable th) {
                        try {
                            r.close();
                        } catch (Throwable th2) {
                            th.addSuppressed(th2);
                        }
                        throw th;
                    }
                }
                r.close();
            } catch (Exception e) {
            }
            String mode = Weather.prefs(c).getString("q_mode", "mix");
            List<String> mine = mine(c);
            if (!mine.isEmpty()) {
                if ("mine".equals(mode)) out.clear();
                out.addAll(mine);
            }
            if (out.isEmpty()) {
                out.add("Có công mài sắt, có ngày nên kim. — Tục ngữ");
            }
            cache = out;
            return out;
        }
    }

    /** Câu người dùng tự thêm (mỗi dòng "Câu — Tác giả"), tối đa 300 câu. */
    static List<String> mine(Context c) {
        List<String> out = new ArrayList<>();
        for (String s : Weather.prefs(c).getString("my_quotes", "").split("\n")) {
            s = s.trim();
            if (!s.isEmpty() && !s.startsWith("#") && s.length() <= 400 && out.size() < 300) out.add(s);
        }
        return out;
    }

    static synchronized void setMine(Context c, String text, String mode) {
        if (!"mine".equals(mode)) mode = "mix";
        String t = text == null ? "" : text.replace("\r", "");
        if (t.length() > 60000) t = t.substring(0, 60000);
        Weather.prefs(c).edit().putString("my_quotes", t).putString("q_mode", mode).apply();
        cache = null;
    }

    static int dayIndex() {
        Calendar k = Calendar.getInstance();
        return Lunar.jdFromDate(k.get(5), k.get(2) + 1, k.get(1));
    }

    public static String today(Context c) {
        return forJd(c, dayIndex(), true);
    }

    /** Châm ngôn của một ngày bất kỳ (lật tờ lịch): cố định theo ngày, không bị nút "câu khác" ảnh hưởng. */
    public static String forDate(Context c, int d, int m, int y) {
        int jd = Lunar.jdFromDate(d, m, y);
        return forJd(c, jd, jd == dayIndex());
    }

    /** "Câu nói — Tác giả" -> "“Câu nói” — Tác giả" để hiển thị. */
    public static String pretty(String line) {
        int i = line.lastIndexOf(" — ");
        return i > 0 ? "“" + line.substring(0, i) + "” — " + line.substring(i + 3) : "“" + line + "”";
    }

    private static String forJd(Context c, int day, boolean allowOffset) {
        List<String> q = all(c);
        int n = q.size();
        int cycle = day / n;
        int pos = day % n;
        int[] perm = new int[n];
        for (int i = 0; i < n; i++) {
            perm[i] = i;
        }
        Random rnd = new Random((cycle * 7919) + 2026);
        for (int i2 = n - 1; i2 > 0; i2--) {
            int j = rnd.nextInt(i2 + 1);
            int t = perm[i2];
            perm[i2] = perm[j];
            perm[j] = t;
        }
        int off = allowOffset && Weather.prefs(c).getInt("q_day", -1) == day ? Weather.prefs(c).getInt("q_off", 0) : 0;
        return q.get(perm[(pos + off) % n]);
    }

    public static void next(Context c) {
        int day = dayIndex();
        int off = Weather.prefs(c).getInt("q_day", -1) == day ? Weather.prefs(c).getInt("q_off", 0) : 0;
        Weather.prefs(c).edit().putInt("q_day", day).putInt("q_off", off + 1).apply();
    }
}
