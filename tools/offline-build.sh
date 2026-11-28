#!/usr/bin/env bash
# Build APK KHÔNG cần Gradle/Android Studio (dùng để kiểm tra nhanh).
# Cần: JDK 17+, android.jar (API 35), aapt2, r8.jar (d8). Đặt đường dẫn qua biến môi trường.
#   ANDROID_JAR=... AAPT2=... R8_JAR=... tools/offline-build.sh
# Kết quả: build-offline/app-unsigned.apk
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
M="$ROOT/app/src/main"; OUT="$ROOT/build-offline"
: "${ANDROID_JAR:?}"; : "${AAPT2:?}"; : "${R8_JAR:?}"
VC=$(grep -E 'versionCode' "$ROOT/app/build.gradle" | grep -oE '[0-9]+' | head -1)
VN=$(grep -E 'versionName' "$ROOT/app/build.gradle" | grep -oE '"[^"]+"' | tr -d '"' | head -1)
rm -rf "$OUT"; mkdir -p "$OUT"/{res,gen,classes,dex}
sed 's#<manifest xmlns:android="http://schemas.android.com/apk/res/android">#<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="vn.cuong.lichviet">#' "$M/AndroidManifest.xml" > "$OUT/AndroidManifest.xml"
"$AAPT2" compile --dir "$M/res" -o "$OUT/res.zip"
"$AAPT2" link -o "$OUT/base.apk" -I "$ANDROID_JAR" --manifest "$OUT/AndroidManifest.xml" \
  --rename-manifest-package vn.cuong.lichviet --custom-package vn.cuong.lichviet \
  --min-sdk-version 26 --target-sdk-version 35 --version-code "$VC" --version-name "$VN" \
  --java "$OUT/gen" -A "$M/assets" "$OUT/res.zip" --auto-add-overlay
# BuildConfig tối thiểu
mkdir -p "$OUT/gen/vn/cuong/lichviet"
cat > "$OUT/gen/vn/cuong/lichviet/BuildConfig.java" <<J
package vn.cuong.lichviet;
public final class BuildConfig { public static final boolean DEBUG = false; public static final String APPLICATION_ID = "vn.cuong.lichviet";
  public static final int VERSION_CODE = $VC; public static final String VERSION_NAME = "$VN"; }
J
find "$M/java" "$OUT/gen" -name '*.java' > "$OUT/sources.txt"
javac -encoding UTF-8 --release 11 -Xlint:-options -nowarn -cp "$ANDROID_JAR" -d "$OUT/classes" @"$OUT/sources.txt"
java -cp "$R8_JAR" com.android.tools.r8.D8 --release --min-api 26 --lib "$ANDROID_JAR" --output "$OUT/dex" $(find "$OUT/classes" -name '*.class')
cp "$OUT/base.apk" "$OUT/app-unsigned.apk"
(cd "$OUT/dex" && zip -q -j "$OUT/app-unsigned.apk" classes*.dex)
echo "OK -> $OUT/app-unsigned.apk ($VN / $VC)"
