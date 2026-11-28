package vn.cuong.lichviet;

import android.app.Activity;
import android.content.Context;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Chỉ cho WebView mở trang trong app; tự mở lại khi tiến trình hiển thị bị hệ thống tắt. */
public class SafeClient extends WebViewClient {
    @Override
    public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
        return !req.getUrl().toString().startsWith("file:///android_asset/");
    }

    @Override
    public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
        CrashLog.note("WebView renderer gone, crash=" + detail.didCrash());
        Context c = view.getContext();
        if (c instanceof Activity) {
            ((Activity) c).recreate();
        }
        return true;
    }
}
