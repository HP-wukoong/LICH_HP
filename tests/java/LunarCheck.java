import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import vn.cuong.lichviet.Lunar;
import vn.cuong.lichviet.ReminderRules;
import vn.cuong.lichviet.ReminderRules.Rule;
import vn.cuong.lichviet.UpdateRules;

/** 1) So âm lịch Java (widget/thông báo) với lunar.js từng ngày (đọc từ stdin).
 *  2) Kiểm thử quy tắc nhắc việc âm lịch. */
public class LunarCheck {
    static int fail = 0;
    static void eq(Object a, Object b, String msg) {
        if (!String.valueOf(a).equals(String.valueOf(b))) { fail++; System.err.println("SAI: " + msg + " => " + a + " ≠ " + b); }
    }

    public static void main(String[] args) throws Exception {
        BufferedReader r = new BufferedReader(new InputStreamReader(System.in, "UTF-8"));
        String line; int n = 0, diff = 0;
        while ((line = r.readLine()) != null) {
            if (line.isEmpty()) continue;
            String[] p = line.split("\\|"); String[] s = p[0].split(" ");
            Lunar.Date L = Lunar.fromSolar(Integer.parseInt(s[0]), Integer.parseInt(s[1]), Integer.parseInt(s[2]));
            String j = L.day + " " + L.month + " " + (L.leap ? 1 : 0) + " " + L.year;
            if (!j.equals(p[1])) { if (diff++ < 10) System.err.println("Lệch " + p[0] + ": java=" + j + " js=" + p[1]); }
            n++;
        }
        eq(diff, 0, "Java vs JS (" + n + " ngày)");

        // --- nhắc việc ---
        Rule gio = new Rule("Giỗ ông", 10, 3, ReminderRules.EVERY_YEAR, 0);
        // 10/3 ÂL 2026 = 26/4/2026 (Giỗ Tổ Hùng Vương)
        eq(ReminderRules.matches(gio, 26, 4, 2026), true, "10/3 âm 2026");
        eq(ReminderRules.matches(gio, 27, 4, 2026), false, "không khớp ngày khác");
        Rule rb = new Rule("Giỗ bà", 10, 3, ReminderRules.EVERY_YEAR, 3);
        eq(ReminderRules.due(List.of(rb), 23, 4, 2026), "[Còn 3 ngày: Giỗ bà (26/4)]", "báo trước 3 ngày");
        eq(ReminderRules.due(List.of(rb), 26, 4, 2026), "[Hôm nay: Giỗ bà]", "đúng ngày");
        Rule ram = new Rule("Rằm", 15, 0, ReminderRules.EVERY_MONTH, 0);
        eq(ReminderRules.matches(ram, 25, 9, 2026), true, "rằm tháng 8/2026");
        // 30 tháng Chạp năm Bính Ngọ (tháng thiếu) -> nhắc 29 = 5/2/2027
        Rule t30 = new Rule("Tất niên", 30, 12, ReminderRules.EVERY_YEAR, 0);
        eq(ReminderRules.matches(t30, 5, 2, 2027), true, "30 tháng thiếu -> ngày 29");
        eq(ReminderRules.matches(t30, 4, 2, 2027), false, "không nhắc 28");
        // tháng nhuận: 2025 nhuận tháng 6 -> chỉ nhắc ở tháng 6 thường
        Rule t6 = new Rule("Giỗ tháng 6", 1, 6, ReminderRules.EVERY_YEAR, 0);
        eq(ReminderRules.matches(t6, 25, 6, 2025), true, "1/6 thường 2025");
        eq(ReminderRules.matches(t6, 25, 7, 2025), false, "bỏ qua 1/6 nhuận");
        // mỗi năm (1950–2100) giỗ 10/3 phải khớp đúng 1 ngày
        int bad = 0;
        for (int y = 1950; y <= 2100; y++) {
            int cnt = 0;
            java.util.Calendar c = java.util.Calendar.getInstance(); c.clear(); c.set(y, 0, 1);
            while (c.get(java.util.Calendar.YEAR) == y) {
                if (ReminderRules.matches(gio, c.get(5), c.get(2) + 1, y)) cnt++;
                c.add(5, 1);
            }
            if (cnt != 1) bad++;
        }
        eq(bad, 0, "giỗ hằng năm khớp đúng 1 lần/năm dương");
        // --- cập nhật ---
        eq(UpdateRules.compare("3.10.0", "3.9.2"), 1, "3.10 > 3.9");
        eq(UpdateRules.compare("v3.4.0", "3.4.0"), 0, "bỏ tiền tố v");
        eq(UpdateRules.compare("3.4", "3.4.1"), -1, "3.4 < 3.4.1");
        eq(UpdateRules.tagFromLocation("https://github.com/HP-wukoong/LICH_HP/releases/tag/v3.5.0"), "v3.5.0", "tag từ chuyển hướng");
        eq(UpdateRules.tagFromLocation("https://github.com/HP-wukoong/LICH_HP/releases"), null, "chưa có bản phát hành");
        eq(UpdateRules.tagFromLocation("https://github.com/x/y/releases/tag/../../evil"), null, "tag lạ bị từ chối");
        eq(UpdateRules.assetUrl("v3.5.0"), "https://github.com/HP-wukoong/LICH_HP/releases/download/v3.5.0/LichViet-3.5.0.apk", "link APK");
        eq(UpdateRules.safeUrl("https://github.com/HP-wukoong/LICH_HP/releases/download/v1/a.apk"), true, "link đúng repo");
        eq(UpdateRules.safeUrl("https://github.com/hp-wukoong/lich_hp/releases/download/v1/a.apk"), true, "không phân biệt hoa thường");
        eq(UpdateRules.safeUrl("https://github.com/HP-wukoong/LICH_HP.evil.com/x.apk"), false, "chặn tên miền giả");
        eq(UpdateRules.safeUrl("http://github.com/HP-wukoong/LICH_HP/x.apk"), false, "chặn http");
        if (fail > 0) { System.err.println(fail + " lỗi"); System.exit(1); }
        System.out.println("Java Lunar + ReminderRules OK (" + n + " ngày so khớp)");
    }
}
