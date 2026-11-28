package vn.cuong.lichviet;

import android.app.Application;

public class App extends Application {
    @Override
    public void onCreate() {
        super.onCreate();
        CrashLog.init(this);
        final Thread.UncaughtExceptionHandler prev = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((t, e) -> {
            CrashLog.crash(t, e);
            if (prev != null) {
                prev.uncaughtException(t, e);
            }
        });
        Notifier.createChannels(this);
    }
}
