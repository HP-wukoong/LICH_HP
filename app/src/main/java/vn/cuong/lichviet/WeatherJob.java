package vn.cuong.lichviet;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;

/** Cập nhật thời tiết định kỳ bằng JobScheduler (bền hơn với chế độ tiết kiệm pin). */
public class WeatherJob extends JobService {
    static final int JOB_ID = 4401;

    static void schedule(Context c) {
        JobScheduler js = c.getSystemService(JobScheduler.class);
        if (js == null) {
            return;
        }
        long period = Math.max(15, Weather.interval(c)) * 60_000L;
        JobInfo cur = js.getPendingJob(JOB_ID);
        if (cur != null && cur.getIntervalMillis() == period) {
            return; // đã hẹn đúng chu kỳ
        }
        JobInfo job = new JobInfo.Builder(JOB_ID, new ComponentName(c, WeatherJob.class))
            .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
            .setPeriodic(period, Math.min(period / 3, 10 * 60_000L))
            .setPersisted(true)
            .build();
        try {
            js.schedule(job);
        } catch (Exception e) {
            CrashLog.note("job schedule: " + e);
        }
    }

    @Override
    public boolean onStartJob(JobParameters params) {
        final Context app = getApplicationContext();
        try { AutoBackup.maybeRun(app); } catch (Throwable e) { CrashLog.note("bk: " + e); }
        if (!Weather.hasLocation(app)) {
            return false;
        }
        new Thread(() -> {
            try {
                Weather.tryUpdateLocation(app);
                Weather.refresh(app);
                WeatherAlerts.check(app);
                UpdateChecker.background(app);
            } catch (Throwable e) {
                CrashLog.note("job: " + e);
            } finally {
                WidgetRenderer.updateAll(app);
                jobFinished(params, false);
            }
        }, "weather-job").start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        return true;
    }
}
