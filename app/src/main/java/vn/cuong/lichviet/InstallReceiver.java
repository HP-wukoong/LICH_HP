package vn.cuong.lichviet;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;

/** Nhận kết quả từ PackageInstaller: mở hộp thoại xác nhận cài, hoặc báo lỗi. */
public class InstallReceiver extends BroadcastReceiver {
    @Override
    @SuppressWarnings("deprecation")
    public void onReceive(Context c, Intent i) {
        int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent confirm = i.getParcelableExtra(Intent.EXTRA_INTENT);
            if (confirm != null) {
                confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                try {
                    c.startActivity(confirm);
                } catch (Exception e) {
                    CrashLog.note("install confirm: " + e);
                }
            }
            return;
        }
        if (st == PackageInstaller.STATUS_SUCCESS) {
            return; // Android sẽ khởi động lại app ở bản mới
        }
        String msg = i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
        CrashLog.note("install status " + st + ": " + msg);
        String vi = st == PackageInstaller.STATUS_FAILURE_ABORTED ? "Bạn đã hủy cài đặt"
            : st == PackageInstaller.STATUS_FAILURE_STORAGE ? "Máy không đủ dung lượng"
            : st == PackageInstaller.STATUS_FAILURE_CONFLICT || st == PackageInstaller.STATUS_FAILURE_INCOMPATIBLE ? "Không cài đè được (khác chữ ký/phiên bản)"
            : "Cài đặt không thành công";
        Weather.prefs(c).edit().putString("install_err", vi).apply();
        Notifier.post(c, Notifier.CH_REMIND, 4001, "Cập nhật Lịch Việt", vi);
    }
}
