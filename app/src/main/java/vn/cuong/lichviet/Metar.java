package vn.cuong.lichviet;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Giải mã bản tin METAR thô (file trạm của NOAA). Java thuần – có unit test. */
final class Metar {
    String id, raw, wx = "";
    long ts;                 // thời điểm đo (ms, UTC)
    Integer t, dew, wdir, vis;
    Long wspd, wgst;         // km/h
    final List<String[]> clouds = new ArrayList<>();   // {cover, baseFt}

    private static final Pattern WIND = Pattern.compile("^(\\d{3}|VRB)(\\d{2,3})(?:G(\\d{2,3}))?(KT|MPS)$");
    private static final Pattern TEMP = Pattern.compile("^(M?\\d{2})/(M?\\d{2})?$");
    private static final Pattern CLOUD = Pattern.compile("^(FEW|SCT|BKN|OVC|VV)(\\d{3})");
    private static final Pattern WX = Pattern.compile("^(\\+|-|VC)?(MI|BC|PR|DR|BL|SH|TS|FZ)?(DZ|RA|SN|SG|GR|GS|UP|BR|FG|FU|VA|DU|SA|HZ|PO|SQ|FC|SS|DS)+$|^(\\+|-|VC)?(TS|SH)$");

    /** txt = nội dung file trạm: dòng 1 "yyyy/MM/dd HH:mm" (UTC), dòng 2 bản tin. Trả null nếu không đọc được. */
    static Metar parse(String txt, String id) {
        try {
            String[] lines = txt.trim().split("\\r?\\n");
            String raw = null;
            for (String l : lines) {
                String s = l.trim();
                if (s.startsWith(id + " ") || s.startsWith("METAR " + id) || s.startsWith("SPECI " + id)) { raw = s; break; }
            }
            if (raw == null) return null;
            java.text.SimpleDateFormat f = new java.text.SimpleDateFormat("yyyy/MM/dd HH:mm", Locale.US);
            f.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
            Metar m = new Metar();
            m.id = id; m.raw = raw; m.ts = f.parse(lines[0].trim()).getTime();
            StringBuilder wx = new StringBuilder();
            for (String tk : raw.split("\\s+")) {
                if (tk.equals("RMK") || tk.equals("TEMPO") || tk.equals("BECMG") || tk.equals("NOSIG")) break;
                Matcher g;
                if ((g = WIND.matcher(tk)).matches()) {
                    double k = "MPS".equals(g.group(4)) ? 3.6 : 1.852;
                    if (!"VRB".equals(g.group(1))) m.wdir = Integer.parseInt(g.group(1));
                    m.wspd = Math.round(Integer.parseInt(g.group(2)) * k);
                    if (g.group(3) != null) m.wgst = Math.round(Integer.parseInt(g.group(3)) * k);
                } else if ((g = TEMP.matcher(tk)).matches()) {
                    m.t = Integer.parseInt(g.group(1).replace('M', '-'));
                    if (g.group(2) != null) m.dew = Integer.parseInt(g.group(2).replace('M', '-'));
                } else if ((g = CLOUD.matcher(tk)).find()) {
                    m.clouds.add(new String[]{g.group(1), String.valueOf(Integer.parseInt(g.group(2)) * 100)});
                } else if (tk.equals("CAVOK") || tk.equals("NSC") || tk.equals("SKC") || tk.equals("CLR")) {
                    m.clouds.add(new String[]{"CLR", ""});
                    if (tk.equals("CAVOK")) m.vis = 10000;
                } else if (WX.matcher(tk).matches()) {
                    if (wx.length() > 0) wx.append(' ');
                    wx.append(tk);
                } else if (tk.matches("^\\d{4}$") && m.vis == null) {
                    m.vis = Integer.parseInt(tk);
                }
            }
            m.wx = wx.toString();
            return m.t == null ? null : m;
        } catch (Exception e) {
            return null;
        }
    }
}
