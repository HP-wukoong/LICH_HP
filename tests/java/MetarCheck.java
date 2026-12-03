package vn.cuong.lichviet;
public class MetarCheck {
    static int fail = 0;
    static void eq(Object a, Object b, String m) { if (a == null ? b != null : !a.equals(b)) { fail++; System.out.println("SAI " + m + ": " + a + " != " + b); } }
    public static void main(String[] x) {
        Metar m = Metar.parse("2026/12/03 07:30\nVVPC 030730Z 07008KT 9999 -RA FEW015 BKN030 24/22 Q1012 NOSIG\n", "VVPC");
        eq(m.t, 24, "nhiệt"); eq(m.dew, 22, "điểm sương"); eq(m.wdir, 70, "hướng"); eq(m.wspd, 15L, "gió km/h"); eq(m.wx, "-RA", "hiện tượng");
        eq(m.clouds.size(), 2, "mây"); eq(m.clouds.get(1)[0], "BKN", "mây 2"); eq(m.vis, 9999, "tầm nhìn"); eq(m.ts, 1796283000000L, "giờ UTC");
        Metar n = Metar.parse("2026/12/03 08:00\nVVTS 030800Z VRB03G15KT CAVOK M02/M05 Q1010", "VVTS");
        eq(n.wdir, null, "VRB"); eq(n.wspd, 6L, "gió"); eq(n.wgst, 28L, "giật"); eq(n.t, -2, "âm"); eq(n.clouds.get(0)[0], "CLR", "CAVOK"); eq(n.wx, "", "không hiện tượng");
        Metar k = Metar.parse("2026/12/03 08:00\nVVNB 030800Z 36010KT 3000 +TSRA BR SCT010CB BKN020 27/26 Q1008 TEMPO 2000 RA", "VVNB");
        eq(k.wx, "+TSRA BR", "dông + mù (bỏ TEMPO)"); eq(k.clouds.get(0)[0], "SCT", "mây CB");
        eq(Metar.parse("lỗi", "VVPC"), null, "rác");
        if (fail > 0) { System.out.println("METAR: " + fail + " lỗi"); System.exit(1); }
        System.out.println("METAR OK");
    }
}
