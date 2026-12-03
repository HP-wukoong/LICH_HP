#!/usr/bin/env bash
# Chạy toàn bộ kiểm thử không cần Android SDK: node + JDK 11+.
set -euo pipefail
cd "$(dirname "$0")/.."
node tests/lunar.test.js
node tests/viec.test.js
node tests/phongthuy.test.js
node tests/ngaychitiet.test.js
for f in app/src/main/assets/*.js; do node --check "$f"; done
OUT=build/test-classes; rm -rf "$OUT"; mkdir -p "$OUT"
javac -encoding UTF-8 -d "$OUT" app/src/main/java/vn/cuong/lichviet/Lunar.java app/src/main/java/vn/cuong/lichviet/ReminderRules.java app/src/main/java/vn/cuong/lichviet/UpdateRules.java tests/java/LunarCheck.java
node tests/lunar_dump.js 1900 2100 | java -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8 -cp "$OUT" LunarCheck
javac -encoding UTF-8 -d "$OUT" app/src/main/java/vn/cuong/lichviet/Metar.java tests/java/MetarCheck.java
java -Dstdout.encoding=UTF-8 -cp "$OUT" vn.cuong.lichviet.MetarCheck
