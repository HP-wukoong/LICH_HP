package vn.cuong.lichviet;

import android.app.Activity;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

public class MainActivity extends Activity {
    static final String EXTRA_ACTION = "lv_action";
    private volatile String launchAction = null;
    private static final int REQ_LOC = 101;
    private static final int REQ_CAL = 102;
    private static final int REQ_NOTIF = 104;
    private static final int REQ_PICK = 105;
    private static final int REQ_ICON = 106;
    private static final int REQ_FONT = 107;
    private final Handler main = new Handler(Looper.getMainLooper());
    private WebView printView; // giữ tham chiếu khi đang in
    private ViTts vi;
    private WebView web;
    private volatile boolean updating = false;

    private void updState(String state, String msg) {
        js("window.onUpdateState && window.onUpdateState(" + JSONObject.quote(state) + "," + JSONObject.quote(msg == null ? "" : msg) + ")");
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        vi = new ViTts(this);
        Intent in0 = getIntent();
        if (in0 != null && (in0.getStringExtra("lv_export_widgets") != null || in0.getStringExtra("lv_pin_test") != null)) {
            // chế độ kiểm thử trên máy ảo: không dựng WebView (nhẹ cho máy ảo CI)
            android.widget.TextView tv = new android.widget.TextView(this);
            tv.setText("Lịch Việt – chế độ kiểm thử widget");
            tv.setPadding(40, 120, 40, 40);
            setContentView(tv);
            handleTestExtras(in0);
            return;
        }
        launchAction = in0 != null ? in0.getStringExtra(EXTRA_ACTION) : null;
        web = new WebView(this);
        applyBars();
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(false);
        s.setTextZoom(SettingsIO.textZoom(this));
        web.setWebViewClient(new SafeClient());
        web.addJavascriptInterface(new Bridge(), "AndroidBridge");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
        WidgetRenderer.schedulePeriodic(this);
        Reminders.schedule(this);
    }

    private void js(final String code) {
        main.post(() -> {
            if (web != null) {
                web.evaluateJavascript(code, null);
            }
        });
    }

    /* ======================= Cầu nối JavaScript ======================= */
    /** Chỉ dùng cho kiểm thử tự động trên máy ảo (adb am start --es ...): xuất ảnh widget, thử ghim widget. */
    private void handleTestExtras(Intent in) {
        if (in == null) return;
        if (in.getStringExtra("lv_export_widgets") != null) {
            new Thread(() -> WidgetExport.run(getApplicationContext())).start();
        }
        final String pin = in.getStringExtra("lv_pin_test");
        if (pin != null && pin.matches("[a-z]{3,10}")) {
            new Thread(() -> {
                try { Thread.sleep(2500); } catch (InterruptedException ignored) { }
                CrashLog.note("pin test " + pin + ": " + new Bridge().pinWidget(pin));
            }).start();
        }
    }

    class Bridge {
        /* ---- thời tiết & vị trí ---- */
        @JavascriptInterface public void requestWeather() { main.post(MainActivity.this::startLocation); }
        @JavascriptInterface public String getCachedWeather() { return cachedPayload(); }
        @JavascriptInterface public String getModel() { return Weather.model(MainActivity.this); }
        @JavascriptInterface public void setModel(String m) { Weather.setModel(MainActivity.this, m); refreshInBackground(); }
        @JavascriptInterface public int getInterval() { return Weather.interval(MainActivity.this); }
        @JavascriptInterface public void setInterval(int m) {
            Weather.setInterval(MainActivity.this, m);
            WidgetRenderer.schedulePeriodic(MainActivity.this);
        }
        /** Giữ cho tương thích giao diện cũ: không còn xin vị trí nền. */
        @JavascriptInterface public boolean hasBgLocation() { return true; }
        @JavascriptInterface public void requestBgLocation() { }

        @JavascriptInterface public String getLocMode() {
            try {
                return new JSONObject().put("fixed", Weather.isFixed(MainActivity.this)).put("place", Weather.place(MainActivity.this))
                    .put("gps", hasLocPermission()).toString();
            } catch (Exception e) {
                return "{}";
            }
        }
        @JavascriptInterface public void searchPlaces(final String q) {
            if (q == null || q.trim().length() < 2) {
                return;
            }
            new Thread(() -> js("window.onPlaces && window.onPlaces(" + JSONObject.quote(Weather.searchPlaces(q)) + ")")).start();
        }
        @JavascriptInterface public void setFixedPlace(String name, double lat, double lon) {
            if (Double.isNaN(lat) || Double.isNaN(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
                return;
            }
            Weather.setFixed(MainActivity.this, name, lat, lon);
            refreshInBackground();
        }
        @JavascriptInterface public void useGps() {
            Weather.useGps(MainActivity.this);
            main.post(MainActivity.this::startLocation);
        }

        /* ---- lịch máy ---- */
        @JavascriptInterface public boolean hasCalendar() { return CalendarEvents.hasPermission(MainActivity.this); }
        @JavascriptInterface public void requestCalendar() {
            main.post(() -> requestPermissions(new String[]{"android.permission.READ_CALENDAR"}, REQ_CAL));
        }
        @JavascriptInterface public String getEvents(int days) {
            JSONArray a = new JSONArray();
            try {
                for (CalendarEvents.Ev e : CalendarEvents.upcoming(MainActivity.this, Math.max(1, Math.min(days, 366)))) {
                    Calendar t = Calendar.getInstance();
                    t.setTimeInMillis(e.start);
                    a.put(new JSONObject().put("y", e.y).put("m", e.m).put("d", e.d).put("title", e.title).put("kind", e.kind)
                        .put("time", e.allDay ? "" : WidgetRenderer.two(t.get(Calendar.HOUR_OF_DAY)) + ":" + WidgetRenderer.two(t.get(Calendar.MINUTE))));
                }
            } catch (Exception ignored) {
            }
            return a.toString();
        }

        /* ---- giao diện ---- */
        @JavascriptInterface public boolean isDark() { return WidgetRenderer.isNight(MainActivity.this); }
        @JavascriptInterface public String getInsets() { return insetsJson(); }
        @JavascriptInterface public boolean isPowerSave() {
            PowerManager pm = getSystemService(PowerManager.class);
            return pm != null && pm.isPowerSaveMode();
        }
        @JavascriptInterface public int getTextZoom() { return SettingsIO.textZoom(MainActivity.this); }
        @JavascriptInterface public void setTextZoom(final int z) {
            SettingsIO.setTextZoom(MainActivity.this, z);
            main.post(() -> web.getSettings().setTextZoom(SettingsIO.textZoom(MainActivity.this)));
        }
        @JavascriptInterface public String getVersion() { return BuildConfig.VERSION_NAME; }
        /** Việc cần làm ngay khi mở app (vd từ thông báo "Có bản mới"); chỉ trả về 1 lần. */
        @JavascriptInterface public String takeLaunchAction() {
            String a = launchAction;
            launchAction = null;
            return a == null ? "" : a;
        }
        @JavascriptInterface public String getPeople() { return Weather.prefs(MainActivity.this).getString("people", "[]"); }
        @JavascriptInterface public boolean setPeople(String json) { return SettingsIO.setPeople(MainActivity.this, json); }
        @JavascriptInterface public String getHomeCfg() { return Weather.prefs(MainActivity.this).getString("home", ""); }
        @JavascriptInterface public void setHomeCfg(String json) { SettingsIO.setHome(MainActivity.this, json); }
        @JavascriptInterface public String getQuoteFor(int d, int m, int y) {
            try {
                return Quotes.forDate(MainActivity.this, d, m, y);
            } catch (Exception e) {
                return "";
            }
        }
        @JavascriptInterface public String getQuote() {
            try {
                return Quotes.today(MainActivity.this);
            } catch (Exception e) {
                return "";
            }
        }

        /* ---- tuổi ---- */
        @JavascriptInterface public String getBirth() { return Weather.birth(MainActivity.this); }
        @JavascriptInterface public void setBirth(String b) {
            Weather.setBirth(MainActivity.this, b);
            WidgetRenderer.updateAllAsync(MainActivity.this);
        }

        /* ---- widget ---- */
        @JavascriptInterface public String listWidgets() {
            JSONArray a = new JSONArray();
            AppWidgetManager m = AppWidgetManager.getInstance(MainActivity.this);
            for (Class<? extends BaseWidget> cls : WidgetRenderer.PROVIDERS) {
                for (int id : m.getAppWidgetIds(new ComponentName(MainActivity.this, cls))) {
                    try {
                        a.put(new JSONObject().put("id", id).put("type", WidgetRenderer.typeOf(cls)));
                    } catch (Exception ignored) {
                    }
                }
            }
            try {
                for (int id : m.getAppWidgetIds(new ComponentName(MainActivity.this, ToLichWidget.class))) a.put(new JSONObject().put("id", id).put("type", "tolich"));
                for (int id : m.getAppWidgetIds(new ComponentName(MainActivity.this, GioWidget.class))) a.put(new JSONObject().put("id", id).put("type", "gio"));
            } catch (Exception ignored) {
            }
            return a.toString();
        }
        @JavascriptInterface public void configureWidget(int id) {
            final Intent i = new Intent(MainActivity.this, WidgetConfigActivity.class);
            i.putExtra("appWidgetId", id);
            i.putExtra(WidgetConfigActivity.EXTRA_FROM_APP, true);
            main.post(() -> startActivity(i));
        }
        /** Thêm widget ra màn hình chính. Trả "ok" (đã gửi yêu cầu), "unsupported" (launcher không hỗ trợ) hoặc "error". */
        @JavascriptInterface public String pinWidget(String type) {
            final Class<?> cls = "gio".equals(type) ? GioWidget.class : "tolich".equals(type) ? ToLichWidget.class : WidgetRenderer.classOf(type);
            if (cls == null) return "error";
            final AppWidgetManager m = AppWidgetManager.getInstance(MainActivity.this);
            if (!m.isRequestPinAppWidgetSupported()) return "unsupported";
            final String[] res = {"ok"};
            final java.util.concurrent.CountDownLatch latch = new java.util.concurrent.CountDownLatch(1);
            main.post(() -> {
                try {
                    Intent cb = new Intent(MainActivity.this, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP)
                            .putExtra(EXTRA_ACTION, "pinned:" + type).setData(Uri.parse("lichviet://pinned/" + type));
                    PendingIntent ok = PendingIntent.getActivity(MainActivity.this, 9100 + type.length(), cb,
                            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE);
                    if (!m.requestPinAppWidget(new ComponentName(MainActivity.this, cls), null, ok)) res[0] = "unsupported";
                } catch (Exception e) {
                    CrashLog.note("pinWidget: " + e);
                    res[0] = "error";
                }
                latch.countDown();
            });
            try { latch.await(2, java.util.concurrent.TimeUnit.SECONDS); } catch (InterruptedException ignored) { }
            return res[0];
        }
        @JavascriptInterface public void openAppDetails() {
            main.post(() -> {
                try {
                    startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
                } catch (Exception ignored) {
                }
            });
        }

        /* ---- nhắc việc & thông báo ---- */
        @JavascriptInterface public String getReminders() { return Reminders.raw(MainActivity.this); }
        @JavascriptInterface public boolean saveReminders(String json) { return Reminders.save(MainActivity.this, json); }
        @JavascriptInterface public String getNotif() { return Reminders.notifCfg(MainActivity.this).toString(); }
        @JavascriptInterface public void setNotif(String json) { Reminders.setNotifCfg(MainActivity.this, json); }
        @JavascriptInterface public boolean hasNotifPermission() { return Notifier.allowed(MainActivity.this); }
        @JavascriptInterface public void requestNotifPermission() {
            main.post(() -> {
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != 0) {
                    requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, REQ_NOTIF);
                } else {
                    // đã cấp quyền nhưng tắt trong cài đặt -> mở trang cài đặt thông báo của app
                    try {
                        startActivity(new Intent("android.settings.APP_NOTIFICATION_SETTINGS").putExtra("android.provider.extra.APP_PACKAGE", getPackageName()));
                    } catch (Exception ignored) {
                    }
                }
            });
        }
        /** Đã được miễn tối ưu pin chưa (để nhắc việc/widget chạy đúng giờ trên vivo, Xiaomi...) */
        @JavascriptInterface public boolean isBatteryFree() {
            PowerManager pm = getSystemService(PowerManager.class);
            return pm != null && pm.isIgnoringBatteryOptimizations(getPackageName());
        }
        @JavascriptInterface public boolean exactAlarmOk() { return Reminders.exactAllowed(MainActivity.this); }
        @JavascriptInterface public void requestBatteryFree() {
            main.post(() -> {
                String[] actions = {"android.settings.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS", "android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS", "android.settings.APPLICATION_DETAILS_SETTINGS"};
                for (String a : actions) {
                    try {
                        Intent i = new Intent(a);
                        if (!a.endsWith("OPTIMIZATION_SETTINGS")) i.setData(Uri.parse("package:" + getPackageName()));
                        startActivity(i);
                        return;
                    } catch (Exception ignored) {
                    }
                }
            });
        }
        /** Thông báo thử sau N giây qua báo thức thật – kiểm tra máy có chặn chạy nền không. */
        @JavascriptInterface public void testNotifLater(int sec) {
            android.app.AlarmManager am = getSystemService(android.app.AlarmManager.class);
            if (am == null) return;
            Intent i = new Intent(MainActivity.this, AlarmReceiver.class).setAction(AlarmReceiver.ACTION_TEST);
            Reminders.setAlarm(am, System.currentTimeMillis() + Math.max(10, Math.min(sec, 600)) * 1000L,
                    PendingIntent.getBroadcast(MainActivity.this, 83, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        }
        /** Mở màn tự khởi động / chạy nền của hãng (vivo, OPPO, Xiaomi…), không có thì mở thông tin app. */
        @JavascriptInterface public void openAutoStart() {
            main.post(() -> {
                String[][] cands = {{"com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.BgStartUpManagerActivity"},
                        {"com.iqoo.secure", "com.iqoo.secure.ui.phoneoptimize.BgStartUpManager"},
                        {"com.iqoo.secure", "com.iqoo.secure.ui.phoneoptimize.AddWhiteListActivity"},
                        {"com.coloros.safecenter", "com.coloros.safecenter.permission.startup.StartupAppListActivity"},
                        {"com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity"}};
                for (String[] cn : cands) {
                    try {
                        startActivity(new Intent().setComponent(new ComponentName(cn[0], cn[1])).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                        return;
                    } catch (Exception ignored) {
                    }
                }
                try {
                    startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
                } catch (Exception ignored) {
                }
            });
        }
        @JavascriptInterface public void testNotif() {
            Notifier.post(MainActivity.this, Notifier.CH_REMIND, 2999, "Lịch Việt", "Thông báo hoạt động bình thường ✓");
        }

        /* ---- sao lưu ---- */
        @JavascriptInterface public String exportSettings() { return SettingsIO.export(MainActivity.this); }
        /* ---- sao lưu tự động ---- */
        @JavascriptInterface public String getBackupInfo() {
            try {
                return new JSONObject().put("freq", AutoBackup.freq(MainActivity.this)).put("last", AutoBackup.last(MainActivity.this))
                        .put("name", AutoBackup.lastName(MainActivity.this)).put("dir", Build.VERSION.SDK_INT >= 29 ? "Tải về › LichViet" : "thư mục riêng của app").toString();
            } catch (Exception e) { return "{}"; }
        }
        @JavascriptInterface public void setBackupFreq(String f) { AutoBackup.setFreq(MainActivity.this, f); }
        @JavascriptInterface public String backupNow() { String n = AutoBackup.run(MainActivity.this); return n == null ? "" : n; }
        /* ---- cộng đồng: lượt tải, góp ý, icon riêng ---- */
        @JavascriptInterface public void loadRegional(final String kind, final boolean force) {
            new Thread(() -> { String s = WeatherPlus.regional(MainActivity.this, kind, force); js("window.LV && LV.onRegional && LV.onRegional(" + s + ")"); }, "wx-reg").start();
        }
        @JavascriptInterface public void loadDownloadStats() {
            new Thread(() -> { String s = CongDong.downloadStats(MainActivity.this); js("window.LV && LV.onDlStats && LV.onDlStats(" + s + ")"); }, "dl-stats").start();
        }
        @JavascriptInterface public void loadFeedback() {
            new Thread(() -> { String s = CongDong.feedbackList(MainActivity.this); js("window.LV && LV.onFeedback && LV.onFeedback(" + s + ")"); }, "feedback").start();
        }
        @JavascriptInterface public void sendFeedbackGithub(String kind, String title, String body) {
            final String url = CongDong.feedbackUrl(kind, title, body);
            main.post(() -> {
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
                catch (Exception e) { CrashLog.note("feedback open: " + e); }
            });
        }
        @JavascriptInterface public String iconPreview(String kind) {
            return "classic".equals(kind) ? CongDong.classicPreview(MainActivity.this) : "custom".equals(kind) ? CongDong.customPreview(MainActivity.this) : "";
        }
        @JavascriptInterface public void pickIconImage() {
            main.post(() -> {
                try {
                    startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), REQ_ICON);
                } catch (Exception e) { js("window.LV && LV.onIconPicked && LV.onIconPicked('')"); }
            });
        }
        @JavascriptInterface public void pickFont() {
            main.post(() -> {
                try { startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), REQ_FONT); }
                catch (Exception e) { js("window.LV && LV.onFontPicked && LV.onFontPicked({})"); }
            });
        }
        @JavascriptInterface public String listFonts() { return CongDong.listFonts(MainActivity.this); }
        @JavascriptInterface public String fontData(String id) { return CongDong.fontData(MainActivity.this, id); }
        @JavascriptInterface public boolean deleteFont(String id) { return CongDong.deleteFont(MainActivity.this, id); }
        @JavascriptInterface public String pinIcon(String kind, String label) { return CongDong.pinIcon(MainActivity.this, kind, label); }
        @JavascriptInterface public void pickBackup() {
            main.post(() -> {
                try {
                    Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
                            .putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"application/json", "text/plain", "application/octet-stream"});
                    startActivityForResult(i, REQ_PICK);
                } catch (Exception e) {
                    js("window.LV && LV.onBackupPicked && LV.onBackupPicked('')");
                }
            });
        }
        @JavascriptInterface public String importSettings(String json) {
            String r = SettingsIO.importJson(MainActivity.this, json == null ? "" : json);
            Reminders.schedule(MainActivity.this);
            return r;
        }
        /** Chia sẻ file do JS tạo: base64=true thì data là base64 (ảnh PNG), ngược lại là văn bản UTF-8 (.ics) */
        @JavascriptInterface public boolean shareFile(final String name, final String mime, final String data, final boolean base64, final String title) {
            try {
                if (name == null || !name.matches("[A-Za-z0-9._-]{1,80}") || data == null || data.length() > 12_000_000) return false;
                java.io.File f = new java.io.File(ShareProvider.dir(MainActivity.this), name);
                byte[] bytes = base64 ? android.util.Base64.decode(data, android.util.Base64.DEFAULT) : data.getBytes(java.nio.charset.StandardCharsets.UTF_8);
                try (java.io.FileOutputStream o = new java.io.FileOutputStream(f)) {
                    o.write(bytes);
                }
                final android.net.Uri u = ShareProvider.uriFor(name);
                main.post(() -> {
                    Intent i = new Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, u)
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    i.setClipData(android.content.ClipData.newRawUri(name, u));
                    startActivity(Intent.createChooser(i, title == null ? "Chia sẻ" : title).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
                });
                return true;
            } catch (Exception e) {
                CrashLog.note("shareFile: " + e);
                return false;
            }
        }
        /** Đọc thành tiếng bằng giọng tiếng Việt THẬT của máy (dò bộ đọc có giọng Việt). Trả "ok", "loading" hoặc "novi". */
        @JavascriptInterface public String speak(final String text) {
            if (text == null || text.trim().isEmpty()) return "ok";
            final String s = text.length() > 3900 ? text.substring(0, 3900) : text;
            if (vi.state().equals("novi")) return "novi";
            final String st0 = vi.state();
            main.post(() -> vi.speak(s, r -> { if ("novi".equals(r)) js("window.LV && LV.onNoViVoice && LV.onNoViVoice()"); }));
            return "ok".equals(st0) ? "ok" : "loading";
        }
        /** Mở chỗ cài giọng đọc: 1 = Google Text-to-Speech trên CH Play, 2 = cài dữ liệu giọng, 3 = cài đặt giọng nói của máy. */
        @JavascriptInterface public void openTtsSetup(final int what) {
            main.post(() -> {
                try {
                    Intent i;
                    if (what == 1) i = new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=com.google.android.tts"));
                    else if (what == 2) i = new Intent(android.speech.tts.TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA).setPackage("com.google.android.tts");
                    else i = new Intent("com.android.settings.TTS_SETTINGS");
                    startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                } catch (Exception e) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=com.google.android.tts")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception ignored) { }
                }
                vi.reset();   // lần đọc sau dò lại (sau khi người dùng cài giọng)
            });
        }
        @JavascriptInterface public void stopSpeak() { main.post(vi::stop); }

        /** In / lưu PDF khổ A4 qua dịch vụ in của Android (có sẵn "Lưu dưới dạng PDF"). */
        @JavascriptInterface public boolean printHtml(final String title, final String html) {
            if (html == null || html.length() > 2000000) return false;
            main.post(() -> {
                try {
                    final WebView wv = new WebView(MainActivity.this);
                    wv.getSettings().setJavaScriptEnabled(false);
                    wv.setWebViewClient(new android.webkit.WebViewClient() {
                        @Override public void onPageFinished(WebView v, String url) {
                            android.print.PrintManager pm = (android.print.PrintManager) getSystemService(PRINT_SERVICE);
                            String job = (title == null || title.isEmpty() ? "Lich Viet" : title);
                            pm.print(job, v.createPrintDocumentAdapter(job), new android.print.PrintAttributes.Builder()
                                .setMediaSize(android.print.PrintAttributes.MediaSize.ISO_A4).build());
                        }
                    });
                    printView = wv;
                    wv.loadDataWithBaseURL(null, html, "text/html", "utf-8", null);
                } catch (Exception e) {
                    CrashLog.note("printHtml: " + e);
                }
            });
            return true;
        }
        /** Kho khóa–giá trị nhỏ cho các công cụ Gia lễ (checklist, sổ hiếu hỷ, lựa chọn gần nhất). */
        @JavascriptInterface public String getKV(String k) {
            return k != null && k.matches("[a-z0-9_]{1,40}") ? Weather.prefs(MainActivity.this).getString("kv_" + k, "") : "";
        }
        @JavascriptInterface public boolean setKV(String k, String v) {
            if (k == null || !k.matches("[a-z0-9_]{1,40}") || v == null || v.length() > 200000) return false;
            Weather.prefs(MainActivity.this).edit().putString("kv_" + k, v).apply();
            return true;
        }
        /** Châm ngôn tự thêm: {text, mode: mix|mine} */
        @JavascriptInterface public String getMyQuotes() {
            try {
                return new org.json.JSONObject().put("text", Weather.prefs(MainActivity.this).getString("my_quotes", ""))
                        .put("mode", Weather.prefs(MainActivity.this).getString("q_mode", "mix")).toString();
            } catch (Exception e) { return "{}"; }
        }
        @JavascriptInterface public void setMyQuotes(String text, String mode) {
            Quotes.setMine(MainActivity.this, text, mode);
            WidgetRenderer.updateAllAsync(MainActivity.this);
        }
        /** Thông tin tín chủ cho văn khấn {name, addr} */
        @JavascriptInterface public String getTinChu() { return Weather.prefs(MainActivity.this).getString("tinchu", "{}"); }
        @JavascriptInterface public void setTinChu(String json) {
            try {
                org.json.JSONObject o = new org.json.JSONObject(json);
                String n = o.optString("name", ""), a = o.optString("addr", "");
                Weather.prefs(MainActivity.this).edit().putString("tinchu", new org.json.JSONObject()
                    .put("name", n.length() > 60 ? n.substring(0, 60) : n).put("addr", a.length() > 160 ? a.substring(0, 160) : a).toString()).apply();
            } catch (Exception ignored) {
            }
        }
        @JavascriptInterface public void shareText(final String subject, final String text) {
            main.post(() -> {
                Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain")
                    .putExtra(Intent.EXTRA_SUBJECT, subject).putExtra(Intent.EXTRA_TEXT, text);
                startActivity(Intent.createChooser(i, subject));
            });
        }

        /* ---- cập nhật ---- */
        @JavascriptInterface public void checkUpdateOnOpen() {
            final boolean stale = System.currentTimeMillis() - Weather.prefs(MainActivity.this).getLong("upd_ts", 0) > 30 * 60_000L;
            new Thread(() -> js("window.onUpdate && window.onUpdate(" + JSONObject.quote(UpdateChecker.check(MainActivity.this, stale)) + ",true)")).start();
        }
        @JavascriptInterface public void checkUpdate(final boolean force) {
            new Thread(() -> js("window.onUpdate && window.onUpdate(" + JSONObject.quote(UpdateChecker.check(MainActivity.this, force)) + ")")).start();
        }
        /** Tải bản mới + kiểm tra + cài. Tiến độ/trạng thái báo qua window.onUpdateProgress(p) và window.onUpdateState(state, msg). */
        @JavascriptInterface public void startUpdate(final String url) {
            if (updating) {
                return;
            }
            updating = true;
            new Thread(() -> {
                try {
                    String err = Updater.download(MainActivity.this, url, p -> js("window.onUpdateProgress && window.onUpdateProgress(" + p + ")"));
                    if (err != null) {
                        updState("error", err);
                    } else if (!Updater.canInstall(MainActivity.this)) {
                        updState("need_permission", "Cho phép Lịch Việt cài ứng dụng, rồi quay lại bấm Cài đặt");
                    } else {
                        String e2 = Updater.install(MainActivity.this);
                        updState(e2 == null ? "installing" : "error", e2 == null ? "Xác nhận cài đặt trong hộp thoại của Android" : e2);
                    }
                } finally {
                    updating = false;
                }
            }, "update").start();
        }
        @JavascriptInterface public boolean canInstall() { return Updater.canInstall(MainActivity.this); }
        @JavascriptInterface public boolean hasDownloadedUpdate() { return Updater.apkFile(MainActivity.this).exists(); }
        @JavascriptInterface public void installUpdate() {
            new Thread(() -> {
                String e = Updater.install(MainActivity.this);
                updState(e == null ? "installing" : "error", e == null ? "Xác nhận cài đặt trong hộp thoại của Android" : e);
            }, "install").start();
        }
        @JavascriptInterface public void openInstallSettings() {
            main.post(() -> {
                try {
                    startActivity(new Intent("android.settings.MANAGE_UNKNOWN_APP_SOURCES", Uri.parse("package:" + getPackageName())));
                } catch (Exception e) {
                    CrashLog.note("unknown sources: " + e);
                }
            });
        }
        @JavascriptInterface public String takeInstallError() {
            String s = Weather.prefs(MainActivity.this).getString("install_err", "");
            Weather.prefs(MainActivity.this).edit().remove("install_err").apply();
            return s;
        }
        @JavascriptInterface public void openUrl(final String url) {
            if (!UpdateRules.safeUrl(url)) {
                return;
            }
            main.post(() -> {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                } catch (Exception ignored) {
                }
            });
        }

        /* ---- nhật ký lỗi ---- */
        @JavascriptInterface public String getCrashLog() { return CrashLog.read(); }
        @JavascriptInterface public void clearCrashLog() { CrashLog.clear(); }
        @JavascriptInterface public void logJsError(String msg) {
            if (msg != null) {
                CrashLog.note("JS " + (msg.length() > 600 ? msg.substring(0, 600) : msg));
            }
        }
        @JavascriptInterface public String deviceInfo() {
            return "Lịch Việt " + BuildConfig.VERSION_NAME + " (" + BuildConfig.VERSION_CODE + ") · " + Build.MANUFACTURER + " " + Build.MODEL
                + " · Android " + Build.VERSION.RELEASE + " (API " + Build.VERSION.SDK_INT + ")";
        }
    }

    /* ======================= Thời tiết ======================= */
    private String cachedPayload() {
        String raw = Weather.cachedRaw(this);
        if (raw == null) {
            return "";
        }
        try {
            JSONObject o = new JSONObject().put("w", new JSONObject(raw)).put("place", Weather.place(this)).put("ts", Weather.cachedTs(this))
                .put("model", Weather.model(this)).put("fixed", Weather.isFixed(this));
            String cons = Weather.prefs(this).getString("w_cons", null), obs = Weather.prefs(this).getString("w_obs", null);
            try { if (cons != null) o.put("cons", new JSONObject(cons)); } catch (Exception ignored) { }
            try { if (obs != null) o.put("obs", new JSONObject(obs)); } catch (Exception ignored) { }
            return o.toString();
        } catch (Exception e) {
            return "";
        }
    }

    private void refreshInBackground() {
        new Thread(() -> {
            boolean ok = Weather.refresh(getApplicationContext());
            WidgetRenderer.updateAllAsync(getApplicationContext());
            WeatherAlerts.check(getApplicationContext());
            String err = ok ? "null" : JSONObject.quote(Weather.hasLocation(this) ? "Không tải được thời tiết (kiểm tra mạng)" : "Chưa có vị trí");
            js("window.onNativeWeather(" + JSONObject.quote(cachedPayload()) + "," + err + ")");
        }, "weather-refresh").start();
    }

    private boolean hasLocPermission() {
        return checkSelfPermission("android.permission.ACCESS_FINE_LOCATION") == 0 || checkSelfPermission("android.permission.ACCESS_COARSE_LOCATION") == 0;
    }

    private void startLocation() {
        if (Weather.isFixed(this)) {
            refreshInBackground();
            return;
        }
        if (!hasLocPermission()) {
            requestPermissions(new String[]{"android.permission.ACCESS_FINE_LOCATION", "android.permission.ACCESS_COARSE_LOCATION"}, REQ_LOC);
        } else {
            fetchLocation();
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_LOC) {
            if (hasLocPermission()) {
                fetchLocation();
            } else {
                sendError();
            }
        } else if (requestCode == REQ_CAL) {
            WidgetRenderer.updateAllAsync(this);
            js("window.onCalendarChanged && window.onCalendarChanged()");
        } else if (requestCode == REQ_NOTIF) {
            js("window.onPermChanged && window.onPermChanged()");
        }
    }

    private void fetchLocation() {
        try {
            final LocationManager lm = (LocationManager) getSystemService(LOCATION_SERVICE);
            Location last = null;
            for (String p : lm.getProviders(true)) {
                Location l = lm.getLastKnownLocation(p);
                if (l != null && (last == null || l.getTime() > last.getTime())) {
                    last = l;
                }
            }
            if (last != null && System.currentTimeMillis() - last.getTime() < 180_000 && last.getAccuracy() <= 100f) {
                sendLocation(last);
                return;
            }
            final Location fallback = last;
            List<String> providers = new ArrayList<>();
            if (lm.isProviderEnabled(LocationManager.GPS_PROVIDER)) providers.add(LocationManager.GPS_PROVIDER);
            if (lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) providers.add(LocationManager.NETWORK_PROVIDER);
            if (providers.isEmpty()) {
                if (fallback != null) sendLocation(fallback); else sendError();
                return;
            }
            final boolean[] done = {false};
            final Location[] best = {null};
            final LocationListener listener = new LocationListener() {
                @Override public void onLocationChanged(Location location) {
                    if (done[0]) return;
                    if (best[0] == null || location.getAccuracy() < best[0].getAccuracy()) best[0] = location;
                    if (location.getAccuracy() <= 60f) {
                        done[0] = true;
                        lm.removeUpdates(this);
                        sendLocation(location);
                    }
                }
                @Override public void onStatusChanged(String p, int s, Bundle b) { }
                @Override public void onProviderEnabled(String p) { }
                @Override public void onProviderDisabled(String p) { }
            };
            for (String p : providers) {
                lm.requestLocationUpdates(p, 0L, 0f, listener, Looper.getMainLooper());
            }
            main.postDelayed(() -> {
                if (done[0]) return;
                done[0] = true;
                lm.removeUpdates(listener);
                if (best[0] != null) sendLocation(best[0]);
                else if (fallback != null) sendLocation(fallback);
                else sendError();
            }, 15_000);
        } catch (Exception e) {
            CrashLog.note("location: " + e);
            sendError();
        }
    }

    private void sendLocation(Location l) {
        Weather.saveLocation(this, l.getLatitude(), l.getLongitude());
        Weather.prefs(this).edit().putLong("loc_ts", l.getTime()).apply();
        refreshInBackground();
    }

    private void sendError() {
        if (Weather.hasLocation(this)) {
            refreshInBackground();
        } else {
            js("window.onNativeWeather(\"\"," + JSONObject.quote("Chưa có quyền vị trí / GPS đang tắt – hoặc chọn vị trí cố định trong Cài đặt") + ")");
        }
    }

    /* ======================= Tràn viền (edge-to-edge) ======================= */
    private void applyBars() {
        boolean dark = WidgetRenderer.isNight(this);
        Window w = getWindow();
        w.setStatusBarColor(Color.TRANSPARENT);
        w.setNavigationBarColor(Color.TRANSPARENT);
        int flags = View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN;
        if (!dark) {
            flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        }
        w.getDecorView().setSystemUiVisibility(flags);
        if (Build.VERSION.SDK_INT >= 29) {
            w.setNavigationBarContrastEnforced(false);
            w.setStatusBarContrastEnforced(false);
        }
        if (web != null) {
            web.setBackgroundColor(Color.parseColor(dark ? "#0A0E19" : "#EEF2FB"));
        }
    }

    /** Vùng an toàn theo dp (= px CSS). */
    String insetsJson() {
        float dens = getResources().getDisplayMetrics().density;
        int top = 0, bottom = 0;
        try {
            WindowInsets in = getWindow().getDecorView().getRootWindowInsets();
            if (in != null) {
                top = in.getSystemWindowInsetTop();
                bottom = in.getSystemWindowInsetBottom();
            }
        } catch (Throwable ignored) {
        }
        if (top == 0) {
            int id = getResources().getIdentifier("status_bar_height", "dimen", "android");
            if (id != 0) top = getResources().getDimensionPixelSize(id);
        }
        return "{\"top\":" + (top / dens) + ",\"bottom\":" + (bottom / dens) + "}";
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        applyBars();
        js("window.setDark && window.setDark(" + WidgetRenderer.isNight(this) + ");window.applyInsets && window.applyInsets()");
        WidgetRenderer.updateAllAsync(this);
    }

    private long lastWidgetSync = 0;

    @Override
    protected void onPause() {
        super.onPause();
        // Dừng vẽ & hẹn giờ JS khi app ở nền: không tốn pin, không nóng máy, không giật app khác
        if (web != null) { web.onPause(); web.pauseTimers(); }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) { web.resumeTimers(); web.onResume(); }
        long now = System.currentTimeMillis();
        if (now - lastWidgetSync > 60_000L) { lastWidgetSync = now; WidgetRenderer.updateAllAsync(this); }
        js("window.onPermChanged && window.onPermChanged()");
    }

    @Override
    protected void onDestroy() {
        if (vi != null) vi.shutdown();
        super.onDestroy();
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == REQ_FONT) {
            final Uri u = res == RESULT_OK && data != null ? data.getData() : null;
            if (u == null) { js("window.LV && LV.onFontPicked && LV.onFontPicked({})"); return; }
            new Thread(() -> { String s = CongDong.importFont(MainActivity.this, u); js("window.LV && LV.onFontPicked && LV.onFontPicked(" + s + ")"); }, "font-pick").start();
            return;
        }
        if (req == REQ_ICON) {
            final Uri u = res == RESULT_OK && data != null ? data.getData() : null;
            if (u == null) { js("window.LV && LV.onIconPicked && LV.onIconPicked('')"); return; }
            new Thread(() -> {
                String url = "";
                try { url = CongDong.saveCustom(MainActivity.this, u); } catch (Exception e) { CrashLog.note("icon pick: " + e); }
                js("window.LV && LV.onIconPicked && LV.onIconPicked(" + JSONObject.quote(url) + ")");
            }, "icon-pick").start();
            return;
        }
        if (req != REQ_PICK) return;
        String text = "";
        if (res == RESULT_OK && data != null && data.getData() != null) {
            try (java.io.InputStream in = getContentResolver().openInputStream(data.getData())) {
                java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
                byte[] buf = new byte[8192];
                int n, total = 0;
                while (in != null && (n = in.read(buf)) > 0 && total < 4_000_000) { bo.write(buf, 0, n); total += n; }
                text = bo.toString("UTF-8");
            } catch (Exception e) {
                CrashLog.note("pick backup: " + e);
            }
        }
        js("window.LV && LV.onBackupPicked && LV.onBackupPicked(" + JSONObject.quote(text) + ")");
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        handleTestExtras(intent);
        String a = intent.getStringExtra(EXTRA_ACTION);
        if (a != null) {
            js("window.onLaunchAction && window.onLaunchAction(" + JSONObject.quote(a) + ")");
        }
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) {
            web.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
