package vn.cuong.lichviet;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;

/**
 * Quy tắc khớp nhắc việc âm lịch — thuần Java (không phụ thuộc Android) để kiểm thử tự động.
 * Quy ước dân gian:
 *  - Tháng nhuận: việc lặp hằng năm làm theo tháng thường, bỏ qua tháng nhuận.
 *  - Ngày 30 mà tháng âm năm đó chỉ có 29 ngày: nhắc vào ngày 29 (ngày cuối tháng).
 */
public final class ReminderRules {
    public static final int EVERY_YEAR = 0, EVERY_MONTH = 1;

    private ReminderRules() {
    }

    public static final class Rule {
        public String title;
        public int day, month, every, before;

        public Rule(String title, int day, int month, int every, int before) {
            this.title = title;
            this.day = day;
            this.month = month;
            this.every = every;
            this.before = before;
        }
    }

    /** Ngày dương (d,m,y) có rơi đúng vào ngày âm của rule không. */
    public static boolean matches(Rule r, int d, int m, int y) {
        Lunar.Date L = Lunar.fromSolar(d, m, y);
        if (L.leap) {
            return false;
        }
        if (r.every == EVERY_YEAR && L.month != r.month) {
            return false;
        }
        if (L.day == r.day) {
            return true;
        }
        if (r.day == 30 && L.day == 29) {
            Calendar c = Calendar.getInstance();
            c.clear();
            c.set(y, m - 1, d);
            c.add(Calendar.DAY_OF_MONTH, 1);
            Lunar.Date n = Lunar.fromSolar(c.get(Calendar.DAY_OF_MONTH), c.get(Calendar.MONTH) + 1, c.get(Calendar.YEAR));
            return n.day == 1; // tháng thiếu
        }
        return false;
    }

    /** Danh sách thông báo cần hiện vào ngày dương (d,m,y). */
    public static List<String> due(List<Rule> rules, int d, int m, int y) {
        List<String> out = new ArrayList<>();
        for (Rule r : rules) {
            if (r.title == null || r.title.trim().isEmpty()) {
                continue;
            }
            if (matches(r, d, m, y)) {
                out.add("Hôm nay: " + r.title.trim());
            }
            if (r.before > 0) {
                Calendar c = Calendar.getInstance();
                c.clear();
                c.set(y, m - 1, d);
                c.add(Calendar.DAY_OF_MONTH, r.before);
                if (matches(r, c.get(Calendar.DAY_OF_MONTH), c.get(Calendar.MONTH) + 1, c.get(Calendar.YEAR))) {
                    out.add((r.before == 1 ? "Ngày mai" : "Còn " + r.before + " ngày") + ": " + r.title.trim()
                        + " (" + c.get(Calendar.DAY_OF_MONTH) + "/" + (c.get(Calendar.MONTH) + 1) + ")");
                }
            }
        }
        return out;
    }
}
