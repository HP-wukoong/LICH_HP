package vn.cuong.lichviet;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.util.Calendar;
import org.json.JSONArray;
import org.json.JSONObject;
import vn.cuong.lichviet.CalendarEvents;
import vn.cuong.lichviet.WidgetConfigActivity;

public class WidgetConfigActivity extends Activity {
    public static final String EXTRA_FROM_APP = "from_app";
    private int widgetId = 0;
    private String type = "clock";

    @Override // android.app.Activity
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Intent in = getIntent();
        if (in != null && in.getExtras() != null) {
            this.widgetId = in.getExtras().getInt("appWidgetId", 0);
        }
        // Trả về OK ngay: nếu người dùng thoát màn tùy chỉnh, widget vẫn được giữ với kiểu mặc định
        setResult(RESULT_OK, new Intent().putExtra("appWidgetId", this.widgetId));
        if (this.widgetId == 0) {
            finish();
            return;
        }
        this.type = WidgetRenderer.typeOfId(this, this.widgetId);
        WidgetRenderer.render(this, AppWidgetManager.getInstance(this), this.widgetId, this.type);
        boolean dark = WidgetRenderer.isNight(this);
        int bg = Color.parseColor(dark ? "#0A0E19" : "#EEF2FB");
        getWindow().setStatusBarColor(bg);
        getWindow().setNavigationBarColor(bg);
        if (!dark) {
            getWindow().getDecorView().setSystemUiVisibility(8208);
        }
        WebView web = new WebView(this);
        web.setBackgroundColor(bg);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowContentAccess(false);
        s.setTextZoom(SettingsIO.textZoom(this));
        web.setWebViewClient(new SafeClient());
        web.addJavascriptInterface(new Bridge(), "CfgBridge");
        setContentView(web);
        web.loadUrl("file:///android_asset/widget-config.html");
    }

    class Bridge {
        private Bridge() {
        }

        @JavascriptInterface
        public String getType() {
            return WidgetConfigActivity.this.type;
        }

        @JavascriptInterface
        public boolean isDark() {
            return WidgetRenderer.isNight(WidgetConfigActivity.this);
        }

        @JavascriptInterface
        public String getBirth() {
            return Weather.birth(WidgetConfigActivity.this);
        }

        @JavascriptInterface
        public String getQuote() {
            return Quotes.today(WidgetConfigActivity.this);
        }

        @JavascriptInterface
        public boolean isWallLight() {
            return Wg.wallLight(WidgetConfigActivity.this);
        }

        @JavascriptInterface
        public String getEvents(int days) {
            JSONArray a = new JSONArray();
            try {
                for (CalendarEvents.Ev e : CalendarEvents.upcoming(WidgetConfigActivity.this, days)) {
                    Calendar t = Calendar.getInstance();
                    t.setTimeInMillis(e.start);
                    a.put(new JSONObject().put("y", e.y).put("m", e.m).put("d", e.d).put("title", e.title).put("kind", e.kind).put("time", e.allDay ? "" : WidgetRenderer.two(t.get(11)) + ":" + WidgetRenderer.two(t.get(12))));
                }
            } catch (Exception e2) {
            }
            return a.toString();
        }

        @JavascriptInterface
        public String getConfig() {
            return WidgetRenderer.cfgJson(WidgetConfigActivity.this, WidgetConfigActivity.this.widgetId);
        }

        @JavascriptInterface
        public String getWeather() {
            String raw = Weather.cachedRaw(WidgetConfigActivity.this);
            if (raw != null) {
                try {
                    return new JSONObject().put("w", new JSONObject(raw)).put("place", Weather.place(WidgetConfigActivity.this)).put("lat", Double.parseDouble(Weather.prefs(WidgetConfigActivity.this).getString("lat", "0"))).put("lon", Double.parseDouble(Weather.prefs(WidgetConfigActivity.this).getString("lon", "0"))).toString();
                } catch (Exception e) {
                    return "";
                }
            }
            return "";
        }

        @JavascriptInterface
        public void save(final String json) {
            WidgetConfigActivity.this.runOnUiThread(new Runnable() { // from class: vn.cuong.lichviet.WidgetConfigActivity$Bridge$$ExternalSyntheticLambda1
                @Override // java.lang.Runnable
                public final void run() {
                    WidgetConfigActivity.Bridge.this.lambda$save$0(json);
                }
            });
        }

        public /* synthetic */ void lambda$save$0(String json) {
            WidgetRenderer.saveCfg(WidgetConfigActivity.this, WidgetConfigActivity.this.widgetId, json);
            WidgetRenderer.render(WidgetConfigActivity.this, AppWidgetManager.getInstance(WidgetConfigActivity.this), WidgetConfigActivity.this.widgetId, WidgetConfigActivity.this.type);
            WidgetConfigActivity.this.setResult(-1, new Intent().putExtra("appWidgetId", WidgetConfigActivity.this.widgetId));
            WidgetConfigActivity.this.finish();
        }

        @JavascriptInterface
        public void cancel() {
            WidgetConfigActivity widgetConfigActivity = WidgetConfigActivity.this;
            final WidgetConfigActivity widgetConfigActivity2 = WidgetConfigActivity.this;
            widgetConfigActivity.runOnUiThread(new Runnable() { // from class: vn.cuong.lichviet.WidgetConfigActivity$Bridge$$ExternalSyntheticLambda0
                @Override // java.lang.Runnable
                public final void run() {
                    WidgetConfigActivity.this.finish();
                }
            });
        }
    }
}
