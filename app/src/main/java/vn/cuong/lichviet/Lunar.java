package vn.cuong.lichviet;

import java.util.Calendar;
import java.util.HashMap;
import java.util.Map;

public final class Lunar {
    private static final double TZ = 7.0d;
    public static final String[] CAN = {"Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"};
    public static final String[] CHI = {"Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"};
    public static final String[] THANG = {"", "Giêng", "Hai", "Ba", "Tư", "Năm", "Sáu", "Bảy", "Tám", "Chín", "Mười", "Mười một", "Chạp"};
    static final String[] NAP_AM = {"Hải Trung Kim", "Lư Trung Hỏa", "Đại Lâm Mộc", "Lộ Bàng Thổ", "Kiếm Phong Kim", "Sơn Đầu Hỏa", "Giản Hạ Thủy", "Thành Đầu Thổ", "Bạch Lạp Kim", "Dương Liễu Mộc", "Tuyền Trung Thủy", "Ốc Thượng Thổ", "Tích Lịch Hỏa", "Tùng Bách Mộc", "Trường Lưu Thủy", "Sa Trung Kim", "Sơn Hạ Hỏa", "Bình Địa Mộc", "Bích Thượng Thổ", "Kim Bạch Kim", "Phú Đăng Hỏa", "Thiên Hà Thủy", "Đại Trạch Thổ", "Thoa Xuyến Kim", "Tang Đố Mộc", "Đại Khê Thủy", "Sa Trung Thổ", "Thiên Thượng Hỏa", "Thạch Lựu Mộc", "Đại Hải Thủy"};
    static final String[] THAN = {"Thanh Long", "Minh Đường", "Thiên Hình", "Chu Tước", "Kim Quỹ", "Kim Đường", "Bạch Hổ", "Ngọc Đường", "Thiên Lao", "Huyền Vũ", "Tư Mệnh", "Câu Trần"};
    static final boolean[] THAN_TOT = {true, true, false, false, true, true, false, true, false, false, true, false};
    static final String[] TRUC = {"Kiến", "Trừ", "Mãn", "Bình", "Định", "Chấp", "Phá", "Nguy", "Thành", "Thâu", "Khai", "Bế"};
    static final int[] TRUC_DIEM = {0, 1, 1, 0, 1, 1, -1, -1, 1, 0, 1, -1};
    public static final String[] MUC = {"", "Xấu", "Kém", "Bình thường", "Khá", "Tốt"};
    static final String[] GIO_HD = {"110100101100", "001101001011", "110011010010", "101100110100", "001011001101", "010010110011"};
    static final String[] TRUC_MOTA = {"hợp xuất hành", "hợp dọn dẹp", "hợp cầu tài", "việc nhỏ", "hợp ký kết", "hợp ký kết", "kỵ việc lớn", "nên thận trọng", "hợp khai trương", "hợp thu nợ", "hợp khai trương", "kỵ khởi công"};
    static final String[] TIETKHI = {"Xuân phân", "Thanh minh", "Cốc vũ", "Lập hạ", "Tiểu mãn", "Mang chủng", "Hạ chí", "Tiểu thử", "Đại thử", "Lập thu", "Xử thử", "Bạch lộ", "Thu phân", "Hàn lộ", "Sương giáng", "Lập đông", "Tiểu tuyết", "Đại tuyết", "Đông chí", "Tiểu hàn", "Đại hàn", "Lập xuân", "Vũ thủy", "Kinh trập"};
    static final Map<String, String> LE_DUONG = new HashMap();
    static final Map<String, String> LE_AM = new HashMap();

    public static final class DanhGia {
        public int diem;
        public boolean hoangDao;
        public String muc;
        public int quanHe = -2;
        public String than;
        public String truc;
        public int trucDiem;
        public String trucMoTa;
        public boolean xung;
    }

    public static final class Date {
        public int day;
        public int jd;
        public boolean leap;
        public int month;
        public int year;
    }

    private Lunar() {
    }

    static {
        String[] dg = {"1/1", "Tết Dương lịch", "9/1", "Ngày HS-SV VN", "3/2", "Thành lập Đảng", "14/2", "Lễ Tình nhân", "27/2", "Thầy thuốc VN", "8/3", "Quốc tế Phụ nữ", "26/3", "Thành lập Đoàn", "30/4", "Giải phóng miền Nam", "1/5", "Quốc tế Lao động", "19/5", "Sinh nhật Bác Hồ", "1/6", "Quốc tế Thiếu nhi", "28/6", "Gia đình VN", "27/7", "Thương binh Liệt sĩ", "19/8", "Cách mạng tháng Tám", "2/9", "Quốc khánh", "13/10", "Doanh nhân VN", "20/10", "Phụ nữ VN", "20/11", "Nhà giáo VN", "22/12", "Thành lập QĐND VN", "24/12", "Lễ Giáng sinh"};
        String[] am = {"1/1", "Tết Nguyên đán", "2/1", "Tết Nguyên đán", "3/1", "Tết Nguyên đán", "15/1", "Tết Nguyên tiêu", "3/3", "Tết Hàn thực", "10/3", "Giỗ Tổ Hùng Vương", "15/4", "Lễ Phật đản", "5/5", "Tết Đoan ngọ", "7/7", "Thất tịch", "15/7", "Lễ Vu Lan", "15/8", "Tết Trung thu", "9/9", "Tết Trùng cửu", "15/10", "Tết Hạ nguyên", "23/12", "Ông Táo chầu trời"};
        for (int i = 0; i < dg.length; i += 2) {
            LE_DUONG.put(dg[i], dg[i + 1]);
        }
        for (int i2 = 0; i2 < am.length; i2 += 2) {
            LE_AM.put(am[i2], am[i2 + 1]);
        }
    }

    private static int INT(double d) {
        return (int) Math.floor(d);
    }

    public static int jdFromDate(int dd, int mm, int yy) {
        int a = INT((14 - mm) / 12.0d);
        int y = (yy + 4800) - a;
        int m = ((a * 12) + mm) - 3;
        int jd = (((((INT(((m * 153) + 2) / 5.0d) + dd) + (y * 365)) + INT(y / 4.0d)) - INT(y / 100.0d)) + INT(y / 400.0d)) - 32045;
        return jd < 2299161 ? (((INT(((m * 153) + 2) / 5.0d) + dd) + (y * 365)) + INT(y / 4.0d)) - 32083 : jd;
    }

    private static double newMoon(int k) {
        double deltat;
        double T = k / 1236.85d;
        double T2 = T * T;
        double T3 = T2 * T;
        double Jd1 = (((k * 29.53058868d) + 2415020.75933d) + (1.178E-4d * T2)) - (1.55E-7d * T3);
        double Jd12 = Jd1 + (Math.sin((((132.87d * T) + 166.56d) - (0.009173d * T2)) * 0.017453292519943295d) * 3.3E-4d);
        double M = (((k * 29.10535608d) + 359.2242d) - (3.33E-5d * T2)) - (3.47E-6d * T3);
        double Jd13 = k;
        double Mpr = (Jd13 * 385.81691806d) + 306.0253d + (0.0107306d * T2) + (1.236E-5d * T3);
        double F = (((k * 390.67050646d) + 21.2964d) - (0.0016528d * T2)) - (2.39E-6d * T3);
        double C1 = ((0.1734d - (3.93E-4d * T)) * Math.sin(M * 0.017453292519943295d)) + (Math.sin(0.017453292519943295d * 2.0d * M) * 0.0021d);
        double C12 = M - Mpr;
        double C13 = ((((((C1 - (Math.sin(Mpr * 0.017453292519943295d) * 0.4068d)) + (Math.sin((0.017453292519943295d * 2.0d) * Mpr) * 0.0161d)) - (Math.sin((3.0d * 0.017453292519943295d) * Mpr) * 4.0E-4d)) + (Math.sin((0.017453292519943295d * 2.0d) * F) * 0.0104d)) - (Math.sin((M + Mpr) * 0.017453292519943295d) * 0.0051d)) - (Math.sin(C12 * 0.017453292519943295d) * 0.0074d)) + (Math.sin(((F * 2.0d) + M) * 0.017453292519943295d) * 4.0E-4d);
        double C14 = F * 2.0d;
        double C15 = (C13 - (Math.sin((C14 - M) * 0.017453292519943295d) * 4.0E-4d)) - (Math.sin(((F * 2.0d) + Mpr) * 0.017453292519943295d) * 6.0E-4d);
        double C16 = F * 2.0d;
        double C17 = C15 + (Math.sin((C16 - Mpr) * 0.017453292519943295d) * 0.001d) + (Math.sin(((2.0d * Mpr) + M) * 0.017453292519943295d) * 5.0E-4d);
        if (T < -11.0d) {
            deltat = ((((8.39E-4d * T) + 0.001d) + (2.261E-4d * T2)) - (8.45E-6d * T3)) - ((8.1E-8d * T) * T3);
        } else {
            deltat = ((2.65E-4d * T) - 2.78E-4d) + (2.62E-4d * T2);
        }
        return (Jd12 + C17) - deltat;
    }

    private static double sunLongitudeRad(double jdn) {
        double T = ((jdn - 2451545.5d) - 0.2916666666666667d) / 36525.0d;
        double T2 = T * T;
        double M = (((35999.0503d * T) + 357.5291d) - (1.559E-4d * T2)) - ((4.8E-7d * T) * T2);
        double L0 = (36000.76983d * T) + 280.46645d + (3.032E-4d * T2);
        double DL = ((1.9146d - (0.004817d * T)) - (1.4E-5d * T2)) * Math.sin(0.017453292519943295d * M);
        double L = (L0 + DL + ((0.019993d - (1.01E-4d * T)) * Math.sin(2.0d * 0.017453292519943295d * M)) + (Math.sin(3.0d * 0.017453292519943295d * M) * 2.9E-4d)) * 0.017453292519943295d;
        return L - (INT(L / 6.283185307179586d) * 6.283185307179586d);
    }

    private static int getSunLongitude(int jdn) {
        return INT((sunLongitudeRad(jdn) / 3.141592653589793d) * 6.0d);
    }

    private static int getNewMoonDay(int k) {
        return INT(newMoon(k) + 0.5d + 0.2916666666666667d);
    }

    private static int getLunarMonth11(int yy) {
        double off = jdFromDate(31, 12, yy) - 2415021;
        int k = INT(off / 29.530588853d);
        int nm = getNewMoonDay(k);
        return getSunLongitude(nm) >= 9 ? getNewMoonDay(k - 1) : nm;
    }

    private static int getLeapMonthOffset(int a11) {
        int k = INT(((a11 - 2415021.076998695d) / 29.530588853d) + 0.5d);
        int i = 1;
        int arc = getSunLongitude(getNewMoonDay(k + 1));
        do {
            int last = arc;
            i++;
            arc = getSunLongitude(getNewMoonDay(k + i));
            if (arc == last) {
                break;
            }
        } while (i < 14);
        return i - 1;
    }

    public static Date fromSolar(int dd, int mm, int yy) {
        int lunarYear;
        int leapMonthDiff;
        int dayNumber = jdFromDate(dd, mm, yy);
        int k = INT((dayNumber - 2415021.076998695d) / 29.530588853d);
        int monthStart = getNewMoonDay(k + 1);
        if (monthStart > dayNumber) {
            monthStart = getNewMoonDay(k);
        }
        int a11 = getLunarMonth11(yy);
        int b11 = a11;
        if (a11 >= monthStart) {
            lunarYear = yy;
            a11 = getLunarMonth11(yy - 1);
        } else {
            lunarYear = yy + 1;
            b11 = getLunarMonth11(yy + 1);
        }
        int lunarDay = (dayNumber - monthStart) + 1;
        int diff = INT((monthStart - a11) / 29.0d);
        boolean leap = false;
        int lunarMonth = diff + 11;
        if (b11 - a11 > 365 && diff >= (leapMonthDiff = getLeapMonthOffset(a11))) {
            lunarMonth = diff + 10;
            if (diff == leapMonthDiff) {
                leap = true;
            }
        }
        if (lunarMonth > 12) {
            lunarMonth -= 12;
        }
        if (lunarMonth >= 11 && diff < 4) {
            lunarYear--;
        }
        Date r = new Date();
        r.day = lunarDay;
        r.month = lunarMonth;
        r.year = lunarYear;
        r.leap = leap;
        r.jd = dayNumber;
        return r;
    }

    public static String canChiYear(int y) {
        return CAN[(y + 6) % 10] + " " + CHI[(y + 8) % 12];
    }

    public static String canChiDay(int jd) {
        return CAN[(jd + 9) % 10] + " " + CHI[(jd + 1) % 12];
    }

    public static String canChiMonth(int m, int y) {
        return CAN[(((y * 12) + m) + 3) % 10] + " " + CHI[(m + 1) % 12];
    }

    private static int thanStart(int mchi) {
        switch (mchi) {
            case 0:
            case 6:
                return 8;
            case 1:
            case 7:
            default:
                return 10;
            case 2:
            case 8:
                return 0;
            case 3:
            case 9:
                return 2;
            case 4:
            case 10:
                return 4;
            case 5:
            case 11:
                return 6;
        }
    }

    static int tietMonthChi(int jd) {
        double deg = (sunLongitudeRad(jd + 0.5d) * 180.0d) / 3.141592653589793d;
        return (INT(((((deg - 315.0d) % 360.0d) + 360.0d) % 360.0d) / 30.0d) + 2) % 12;
    }

    public static int chiTuoi(int dd, int mm, int yy) {
        return (fromSolar(dd, mm, yy).year + 8) % 12;
    }

    public static int namAmTuoi(int dd, int mm, int yy) {
        return fromSolar(dd, mm, yy).year;
    }

    public static String menh(int lunarYear) {
        return NAP_AM[((((lunarYear - 4) % 60) + 60) % 60) / 2];
    }

    public static DanhGia danhGia(int dd, int mm, int yy, int chiTuoi) {
        Date L = fromSolar(dd, mm, yy);
        int jd = L.jd;
        int dchi = (jd + 1) % 12;
        int mchi = (L.month + 1) % 12;
        int ti = ((dchi - thanStart(mchi)) + 12) % 12;
        int tr = ((dchi - tietMonthChi(jd)) + 12) % 12;
        DanhGia r = new DanhGia();
        r.than = THAN[ti];
        r.hoangDao = THAN_TOT[ti];
        r.truc = TRUC[tr];
        r.trucDiem = TRUC_DIEM[tr];
        r.trucMoTa = TRUC_MOTA[tr];
        int s = (r.hoangDao ? 1 : -1) + 3 + TRUC_DIEM[tr];
        if (chiTuoi >= 0) {
            int diff = ((dchi - chiTuoi) + 12) % 12;
            r.quanHe = 0;
            if (diff == 6) {
                s -= 2;
                r.xung = true;
                r.quanHe = -1;
            } else if ((dchi + chiTuoi) % 12 == 1) {
                s++;
                r.quanHe = 1;
            } else if (dchi % 4 == chiTuoi % 4 && dchi != chiTuoi) {
                s++;
                r.quanHe = 2;
            }
        }
        if (r.xung) {
            s = Math.min(s, 2);
        }
        r.diem = Math.max(1, Math.min(5, s));
        r.muc = MUC[r.diem];
        return r;
    }

    public static String gioTot(int jd, int chiTuoi, int max) {
        String s = GIO_HD[((jd + 1) % 12) % 6];
        StringBuilder b = new StringBuilder();
        int n = 0;
        for (int i = 0; i < 12 && n < max; i++) {
            if (s.charAt(i) == '1' && (chiTuoi < 0 || ((i - chiTuoi) + 12) % 12 != 6)) {
                if (b.length() > 0) {
                    b.append(", ");
                }
                b.append(CHI[i]);
                n++;
            }
        }
        return b.toString();
    }

    public static int isoWeek(int dd, int mm, int yy) {
        Calendar c = Calendar.getInstance();
        c.clear();
        c.setFirstDayOfWeek(2);
        c.setMinimalDaysInFirstWeek(4);
        c.set(yy, mm - 1, dd);
        return c.get(3);
    }

    public static String tietKhi(int jd) {
        return TIETKHI[INT((sunLongitudeRad(jd + 1) / 3.141592653589793d) * 12.0d)];
    }

    public static String ngayLe(int dd, int mm, Date L) {
        String s = LE_DUONG.get(dd + "/" + mm);
        if (s != null) {
            return s;
        }
        if (L.leap) {
            return null;
        }
        return LE_AM.get(L.day + "/" + L.month);
    }

    public static String suKien(int dd, int mm, Date L) {
        String s;
        String s2 = LE_DUONG.get(dd + "/" + mm);
        if (s2 != null) {
            return s2;
        }
        if (!L.leap && (s = LE_AM.get(L.day + "/" + L.month)) != null) {
            return s;
        }
        if (L.day == 1) {
            return "Mùng 1 tháng " + THANG[L.month];
        }
        if (L.day == 15) {
            return "Rằm tháng " + THANG[L.month];
        }
        return null;
    }
}
