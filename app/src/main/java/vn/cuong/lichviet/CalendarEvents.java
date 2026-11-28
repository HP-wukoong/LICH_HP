package vn.cuong.lichviet;

import android.content.Context;
import java.util.Calendar;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public final class CalendarEvents {
    public static final int HOLIDAY = 1;
    public static final int LUNAR = 2;
    public static final int PERSONAL = 0;

    private CalendarEvents() {
    }

    public static final class Ev implements Comparable<Ev> {
        public boolean allDay;
        public int d;
        public int kind;
        public int m;
        public long start;
        public String title;
        public int y;

        @Override // java.lang.Comparable
        public int compareTo(Ev o) {
            return this.start != o.start ? Long.compare(this.start, o.start) : Integer.compare(this.kind, o.kind);
        }
    }

    public static boolean hasPermission(Context c) {
        return c.checkSelfPermission("android.permission.READ_CALENDAR") == 0;
    }

    static int key(int y, int m, int d) {
        return (y * 10000) + (m * 100) + d;
    }

    /* JADX WARN: Multi-variable type inference failed */
    /* JADX WARN: Removed duplicated region for block: B:106:0x0249  */
    /* JADX WARN: Removed duplicated region for block: B:110:0x023e  */
    /* JADX WARN: Removed duplicated region for block: B:12:0x025a  */
    /* JADX WARN: Removed duplicated region for block: B:88:0x01d9  */
    /* JADX WARN: Removed duplicated region for block: B:91:0x01e0 A[Catch: all -> 0x01ff, Exception -> 0x0203, TryCatch #5 {Exception -> 0x0203, all -> 0x01ff, blocks: (B:119:0x00ea, B:67:0x0131, B:70:0x017b, B:74:0x018f, B:77:0x01a5, B:79:0x01bb, B:81:0x01c3, B:83:0x01cb, B:89:0x01dc, B:91:0x01e0, B:92:0x01f1, B:97:0x01a1, B:98:0x018b, B:66:0x012a), top: B:118:0x00ea }] */
    /* JADX WARN: Removed duplicated region for block: B:95:0x01db  */
    /*
        Code decompiled incorrectly, please refer to instructions dump.
        To view partially-correct add '--show-bad-code' argument
    */
    public static java.util.List<vn.cuong.lichviet.CalendarEvents.Ev> upcoming(android.content.Context r29, int r30) {
        /*
            Method dump skipped, instructions count: 725
            To view this dump add '--comments-level debug' option
        */
        throw new UnsupportedOperationException("Method not decompiled: vn.cuong.lichviet.CalendarEvents.upcoming(android.content.Context, int):java.util.List");
    }

    private static Ev make(Calendar k, String title, int kind) {
        Ev e = new Ev();
        e.start = k.getTimeInMillis();
        e.allDay = true;
        e.title = title;
        e.kind = kind;
        e.y = k.get(1);
        e.m = k.get(2) + 1;
        e.d = k.get(5);
        return e;
    }

    public static Set<Integer> personalDays(List<Ev> evs) {
        Set<Integer> s = new HashSet<>();
        for (Ev e : evs) {
            if (e.kind == 0) {
                s.add(Integer.valueOf(key(e.y, e.m, e.d)));
            }
        }
        return s;
    }
}
