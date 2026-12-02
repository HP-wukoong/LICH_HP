# Lịch Việt (LICH_HP)

Lịch âm dương Việt Nam cho Android: âm lịch theo thuật toán thiên văn (UTC+7), xem ngày tốt xấu theo tuổi, thời tiết (Open-Meteo), nhắc việc âm lịch (xuất được sang Google Lịch), xem ngày tốt theo việc, nhiều hồ sơ tuổi trong gia đình, văn khấn, chia sẻ tờ lịch thành ảnh, 8 widget màn hình chính (Đồng hồ & Lịch, Ngày · Tuần · Âm lịch, Thanh gọn, Tổng hợp + Châm ngôn, Thời tiết, Lịch tháng, Tờ lịch xé, Ngày giỗ sắp tới), tab Gia lễ (sổ giỗ, phả hệ, tuổi làm nhà, hợp tuổi, sao hạn, Bát trạch, la bàn, Lỗ Ban, đặt tên con…), sao lưu tự động, tìm kiếm chung, chế độ người lớn tuổi, đọc thành tiếng. Hai kiểu trang chủ (**Kính lỏng** / **Tờ lịch xé**), tự sắp xếp bằng nhấn giữ & kéo; tối ưu cho vivo X200 Pro mini (chạy được Android 8.0+).

## Cài đặt / cập nhật
1. Tải `LichViet-x.y.z.apk` ở [Releases](https://github.com/HP-wukoong/LICH_HP/releases/latest).
2. Mở file, cho phép "Cài ứng dụng không rõ nguồn" nếu máy hỏi.
3. Bản sau: app tự báo khi có bản mới → bấm **Tải về** → cài đè (giữ nguyên dữ liệu).

> Từ bản **2.16 (gốc)** lên: phải **gỡ bản cũ trước** vì khóa ký khác. Từ 3.0 trở đi cài đè bình thường.

Trên vivo/OriginOS nên vào **Cài đặt › Pin › Lịch Việt** → cho phép chạy nền, để widget và nhắc việc hoạt động đúng giờ.

## Cấu trúc
```
app/src/main/
  java/vn/cuong/lichviet/   Phần Android (Java, không thư viện ngoài)
    MainActivity            WebView + cầu nối JS (AndroidBridge)
    Lunar, ReminderRules    Âm lịch & quy tắc nhắc việc (thuần Java, có test)
    Reminders, Notifier     Nhắc việc âm lịch, thông báo
    Weather, WeatherJob     Thời tiết, cập nhật nền (JobScheduler), WeatherAlerts
    UpdateChecker           Kiểm tra bản mới trên GitHub Releases
    SettingsIO, CrashLog    Sao lưu/khôi phục, nhật ký lỗi
    Wg                     bộ vẽ widget (ảnh đúng kích thước thật, sáng/tối)
    WidgetRenderer, *Widget 6 widget cấu hình được
    WidgetExport           xuất ảnh widget khi kiểm thử trên máy ảo CI
    AutoBackup             sao lưu tự động vào Tải về/LichViet
    ToLichWidget           widget Tờ lịch xé (‹ › lật ngày)
    GioWidget              widget Ngày giỗ sắp tới
    ShareProvider          chia sẻ ảnh tờ lịch / file .ics
  assets/                   Giao diện (HTML/CSS/JS) – sửa giao diện chỉ cần sửa ở đây
    index.html, style.css, app.js, features.js, home.js, viec.js, giadinh.js, chiase.js, ngaychitiet.js, phongthuy.js, tenhay.js, giale.js, tienich.js, lunar.js, wx.js, widget-config.html
tests/                      Kiểm thử (node + Java + Playwright)
tools/offline-build.sh      Build không cần Gradle (kiểm tra nhanh)
```

## Phát hành bản mới (tự động)
1. Sửa code, tăng `versionCode` và `versionName` trong `app/build.gradle`.
2. Ghi thay đổi vào `CHANGELOG.md` (mục `## x.y.z` – thành ghi chú phát hành).
3. Đẩy lên `main`. GitHub Actions tự: kiểm thử → build → ký → nếu `vX.Y.Z` chưa có thì **tạo Release** kèm `LichViet-X.Y.Z.apk`.
4. App trên điện thoại tự thấy bản mới (khi mở app, hoặc thông báo chạy nền mỗi ngày) → **Cập nhật ngay** → Android hỏi xác nhận → xong.

Chạy lại bằng tay: tab **Actions › Kiểm thử, build & phát hành › Run workflow**.

### Ký APK (làm 1 lần)
Vào **Settings › Secrets and variables › Actions › New repository secret**. Bắt buộc 2 secret đầu:

| Tên | Giá trị |
|---|---|
| `KEYSTORE_BASE64` | nội dung file `lichviet-release.jks` mã hóa base64 |
| `KEYSTORE_PASSWORD` | mật khẩu kho khóa |
| `KEY_ALIAS` | `lichviet` (không bắt buộc) |
| `KEY_PASSWORD` | không bắt buộc – để trống thì dùng `KEYSTORE_PASSWORD` |

File APK đính kèm Release phải tên `LichViet-<phiên bản>.apk` (workflow tự đặt đúng) – app dựa vào tên này khi API GitHub bị giới hạn.

Luôn dùng **đúng một** khóa ký; mất khóa thì người dùng phải gỡ app để cài bản mới. **Không** đưa file `.jks` vào repo (repo công khai).

## Build trên máy
- Android Studio: mở thư mục repo → Build › Build APK.
- Dòng lệnh: `gradle :app:assembleRelease` (JDK 17, Android SDK 35).
- Kiểm thử: `tests/run-tests.sh` (node + JDK) và `python3 tests/ui_test.py` (Playwright + Chrome).

## Mã nguồn bên thứ ba
- [Sakuga VFX](https://github.com/finktheartist/sakuga-vfx) © Justin Finkelman – giấy phép MIT (`app/src/main/assets/vendor/sakuga/LICENSE.txt`): hiệu ứng nút kiểu anime.

## Quyền ứng dụng
Internet (thời tiết, kiểm tra cập nhật) · Vị trí khi dùng app (có thể thay bằng vị trí cố định) · Đọc lịch máy (hiện sự kiện) · Thông báo (nhắc việc, cảnh báo thời tiết) · Chạy sau khởi động (hẹn lại nhắc việc/widget) · Cài gói ứng dụng (tự cập nhật – Android luôn hỏi xác nhận) · Rung (phản hồi khi kéo thả).
Ứng dụng không thu thập dữ liệu; chỉ gửi tọa độ tới Open-Meteo/OpenStreetMap để lấy thời tiết và tên địa điểm.
