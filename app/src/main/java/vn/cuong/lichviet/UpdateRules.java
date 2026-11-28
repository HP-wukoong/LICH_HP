package vn.cuong.lichviet;

/** Quy tắc cập nhật thuần Java (không phụ thuộc Android) để kiểm thử tự động. */
public final class UpdateRules {
    public static final String REPO = "HP-wukoong/LICH_HP";

    private UpdateRules() {
    }

    /** So sánh "3.10.0" với "3.9.2" (bỏ tiền tố v). */
    public static int compare(String a, String b) {
        String[] x = a.replaceAll("[^0-9.]", "").split("\\."), y = b.replaceAll("[^0-9.]", "").split("\\.");
        for (int i = 0; i < Math.max(x.length, y.length); i++) {
            int p = i < x.length && !x[i].isEmpty() ? Integer.parseInt(x[i]) : 0;
            int q = i < y.length && !y[i].isEmpty() ? Integer.parseInt(y[i]) : 0;
            if (p != q) {
                return p < q ? -1 : 1;
            }
        }
        return 0;
    }

    /**
     * Từ header Location của https://github.com/REPO/releases/latest lấy tag.
     * ".../releases/tag/v3.4.0" -> "v3.4.0"; chưa có bản phát hành (chuyển về ".../releases") -> null.
     */
    public static String tagFromLocation(String loc) {
        if (loc == null) {
            return null;
        }
        int i = loc.indexOf("/releases/tag/");
        if (i < 0) {
            return null;
        }
        String t = loc.substring(i + "/releases/tag/".length());
        int q = t.indexOf('?');
        if (q >= 0) {
            t = t.substring(0, q);
        }
        t = t.replace("%2F", "/");
        return t.matches("v?[0-9]+(\\.[0-9]+){0,3}") ? t : null;
    }

    /** Tên file APK theo quy ước của GitHub Actions trong repo: LichViet-3.4.0.apk */
    public static String assetUrl(String tag) {
        String v = tag.replaceFirst("^v", "");
        return "https://github.com/" + REPO + "/releases/download/" + tag + "/LichViet-" + v + ".apk";
    }

    /** Chỉ cho tải/mở link thuộc đúng repo này (GitHub tự chuyển hướng tới máy chủ tệp của nó). */
    public static boolean safeUrl(String u) {
        return u != null && u.toLowerCase(java.util.Locale.ROOT).startsWith(("https://github.com/" + REPO + "/").toLowerCase(java.util.Locale.ROOT));
    }
}
