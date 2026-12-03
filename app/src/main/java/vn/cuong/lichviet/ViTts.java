package vn.cuong.lichviet;

import android.content.Context;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Giọng đọc tiếng Việt "thật": nhiều máy (vivo, OPPO, Xiaomi…) dùng bộ đọc mặc định của hãng – nhận lệnh
 * setLanguage(vi) mà không báo lỗi nhưng không có giọng Việt, nên đọc bằng giọng Trung/Anh.
 * Lớp này dò lần lượt các bộ đọc (ưu tiên Google), chỉ nhận bộ có Voice tiếng Việt, rồi đặt đúng Voice đó.
 * Chạy trên luồng chính.
 */
final class ViTts {
    interface Cb { void done(String state); }   // "ok" | "novi"

    private final Context ctx;
    private TextToSpeech tts;
    private String state = "idle";              // idle | init | ok | novi
    private final List<String> engines = new ArrayList<>();
    private int idx = -1;
    private String pending;
    private Cb cb;
    String engineName = "";

    ViTts(Context c) { ctx = c.getApplicationContext(); }

    String state() { return state; }

    void speak(String text, Cb onReady) {
        pending = text;
        cb = onReady;
        if ("ok".equals(state)) { say(); return; }
        if ("novi".equals(state)) { if (cb != null) cb.done("novi"); return; }
        if ("init".equals(state)) return;
        state = "init";
        // lần đầu: mở bộ mặc định để lấy danh sách bộ đọc trong máy
        tts = new TextToSpeech(ctx, st -> {
            if (st == TextToSpeech.SUCCESS) {
                try {
                    for (TextToSpeech.EngineInfo e : tts.getEngines()) engines.add(e.name);
                    String def = tts.getDefaultEngine();
                    engines.remove("com.google.android.tts");
                    engines.add(0, "com.google.android.tts");   // Google trước (giọng Việt tốt, phổ biến)
                    if (def != null && engines.remove(def)) engines.add(1, def);
                } catch (Exception ignored) { }
                if (pickVoice()) { engineName = safeEngine(); finishOk(); return; }
            }
            next();
        });
    }

    /** Thử bộ đọc kế tiếp trong danh sách. */
    private void next() {
        shutdownQuiet();
        idx++;
        if (idx >= engines.size()) { state = "novi"; CrashLog.note("tts: không bộ đọc nào có giọng tiếng Việt " + engines); if (cb != null) cb.done("novi"); return; }
        final String eng = engines.get(idx);
        try {
            tts = new TextToSpeech(ctx, st -> {
                if (st == TextToSpeech.SUCCESS && pickVoice()) { engineName = eng; finishOk(); } else next();
            }, eng);
        } catch (Exception e) { next(); }
    }

    /** Chọn Voice tiếng Việt (ưu tiên giọng cài sẵn, chất lượng cao). Trả false nếu bộ này không có giọng Việt thật. */
    private boolean pickVoice() {
        try {
            Locale vi = new Locale("vi", "VN");
            int r = tts.isLanguageAvailable(vi);
            if (r < TextToSpeech.LANG_AVAILABLE) return false;
            Voice best = null;
            java.util.Set<Voice> vs = tts.getVoices();
            if (vs != null) for (Voice v : vs) {
                if (v.getLocale() == null || !"vi".equals(v.getLocale().getLanguage())) continue;
                boolean needNet = v.isNetworkConnectionRequired();
                boolean missing = v.getFeatures() != null && v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED);
                if (missing) continue;
                if (best == null || (best.isNetworkConnectionRequired() && !needNet) || (best.isNetworkConnectionRequired() == needNet && v.getQuality() > best.getQuality())) best = v;
            }
            if (best == null) return false;               // bộ này báo "hỗ trợ" nhưng không có giọng Việt → bỏ qua
            if (tts.setVoice(best) != TextToSpeech.SUCCESS) return false;
            tts.setLanguage(vi);
            tts.setSpeechRate(0.95f);
            return true;
        } catch (Exception e) { return false; }
    }

    private String safeEngine() { try { return tts.getDefaultEngine(); } catch (Exception e) { return ""; } }

    private void finishOk() { state = "ok"; say(); if (cb != null) cb.done("ok"); }

    private void say() {
        if (tts != null && pending != null) tts.speak(pending, TextToSpeech.QUEUE_FLUSH, null, "lv");
        pending = null;
    }

    void stop() { if (tts != null) try { tts.stop(); } catch (Exception ignored) { } }

    void reset() { shutdownQuiet(); state = "idle"; engines.clear(); idx = -1; }

    void shutdown() { shutdownQuiet(); }

    private void shutdownQuiet() { if (tts != null) { try { tts.stop(); tts.shutdown(); } catch (Exception ignored) { } tts = null; } }
}
