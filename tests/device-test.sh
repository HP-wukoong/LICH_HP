#!/usr/bin/env bash
# Kiểm thử trên máy ảo Android (CI): cài APK, xuất ảnh mọi widget, chụp app, thử ghim widget ra màn hình chính.
set -u
PKG=vn.cuong.lichviet
OUT=${1:-device-out}
mkdir -p "$OUT"
# adb trên máy ảo CI đôi khi rớt kết nối: chờ máy & thử lại
ADB=$(command -v adb)
alive() { [ "$(timeout 10 "$ADB" get-state 2>/dev/null)" = "device" ]; }
adb() { timeout 60 "$ADB" wait-for-device >/dev/null 2>&1 || return 1; timeout 120 "$ADB" "$@"; }
APK=$(ls dist/*.apk | head -1)
echo "Cài $APK"
ok=0; for i in 1 2 3; do if adb install -r "$APK"; then ok=1; break; fi; sleep 10; "$ADB" reconnect >/dev/null 2>&1; done
[ $ok = 1 ] || { echo "::error::Không cài được APK"; exit 1; }
sleep 8; echo "boot=$(adb shell getprop sys.boot_completed)"
adb shell pm grant $PKG android.permission.POST_NOTIFICATIONS 2>/dev/null || true

# 1) Xuất ảnh widget (dữ liệu mẫu, không đụng dữ liệu thật)
adb shell am start -n $PKG/.MainActivity --es lv_export_widgets 1 >/dev/null
DIR=/sdcard/Android/data/$PKG/files/wprev
for i in $(seq 1 90); do alive || { echo "::error::Máy ảo đã dừng"; break; }; adb shell ls $DIR/done.txt >/dev/null 2>&1 && break; sleep 2; done
echo "chờ xuất ảnh: $i lần"
adb pull $DIR "$OUT/" >/dev/null || { echo "::error::Không lấy được ảnh widget"; exit 1; }
echo "---- nhật ký xuất widget ----"; cat "$OUT/wprev/done.txt"
FAIL=0
if grep -qE '^(ERR|NOBMP|FATAL)' "$OUT/wprev/done.txt"; then echo "::error::Có widget vẽ lỗi"; FAIL=1; fi
N=$(grep -c '^OK ' "$OUT/wprev/done.txt"); echo "Ảnh widget: $N"; [ "$N" -ge 100 ] || { echo "::error::Thiếu ảnh widget ($N)"; FAIL=1; }

# 2) Ảnh màn hình app
sleep 4; adb shell screencap -p /sdcard/app_open.png && adb pull /sdcard/app_open.png "$OUT/" >/dev/null

# 3) Thử ghim 3 widget ra màn hình chính qua launcher
for T in tolich gio clock; do
  alive || { echo "::warning::Máy ảo đã dừng – bỏ qua thử ghim"; break; }
  adb shell input keyevent HOME; sleep 2
  adb shell am start -n $PKG/.MainActivity --es lv_pin_test $T >/dev/null; sleep 7
  adb shell screencap -p /sdcard/pin.png && adb pull /sdcard/pin.png "$OUT/pin_${T}_dialog.png" >/dev/null
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb pull /sdcard/ui.xml "$OUT/ui_$T.xml" >/dev/null 2>&1
  XY=$(python3 - "$OUT/ui_$T.xml" <<'PY'
import re,sys
try: x=open(sys.argv[1],encoding='utf8').read()
except Exception: sys.exit()
for m in re.finditer(r'<node [^>]*>', x):
    n=m.group(0)
    t=(re.search(r'text="([^"]*)"',n) or [None,""])[1]
    if re.search(r'add|thêm', t, re.I) and 'clickable="true"' in n:
        b=re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',n)
        if b:
            a=list(map(int,b.groups())); print((a[0]+a[2])//2, (a[1]+a[3])//2); break
PY
)
  if [ -n "$XY" ]; then echo "Bấm Thêm ($T) tại $XY"; adb shell input tap $XY; sleep 4; else echo "::warning::Không thấy nút Thêm cho $T"; fi
done
adb shell input keyevent HOME; sleep 4
adb shell screencap -p /sdcard/home.png && adb pull /sdcard/home.png "$OUT/home_widgets.png" >/dev/null
adb shell dumpsys appwidget > "$OUT/appwidget.txt" 2>/dev/null
for C in ToLichWidget GioWidget ClockWidget; do
  if grep -q "$PKG/.$C\|$PKG.$C" "$OUT/appwidget.txt"; then echo "Đã ghim: $C"; else echo "::warning::Chưa thấy $C trên màn hình chính"; fi
done
# 4) Nhật ký lỗi của app
adb logcat -d -s AndroidRuntime:E > "$OUT/crash.txt" 2>/dev/null
if grep -q "$PKG" "$OUT/crash.txt"; then echo "::error::App bị crash"; cat "$OUT/crash.txt" | tail -40; FAIL=1; fi
# 5) Lỗi app tự ghi (vẽ widget, sao lưu…): phải sạch
adb logcat -d -s LichVietLog:W > "$OUT/applog.txt" 2>/dev/null
if grep -qiE "error|exception|render" "$OUT/applog.txt"; then echo "::error::App ghi lỗi"; tail -30 "$OUT/applog.txt"; FAIL=1; fi
exit $FAIL
