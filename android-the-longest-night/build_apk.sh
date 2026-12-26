#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
SDK="${ANDROID_HOME:-/opt/android-sdk}"
BT="$SDK/build-tools/35.0.0"
PLATFORM="$SDK/platforms/android-35/android.jar"

APP_DIR="$DIR/app/src/main"
BUILD="$DIR/build-apk"
OUT="$DIR/dist"

rm -rf "$BUILD"
mkdir -p "$BUILD/res-compiled" "$BUILD/gen" "$BUILD/classes" "$BUILD/dex" "$OUT"

# Sync latest game files into assets/www (excluding notes/)
GAME_SRC="$DIR/../100-agents-the-longest-night"
if [ -d "$GAME_SRC" ]; then
  mkdir -p "$APP_DIR/assets/www"
  rsync -a --delete --exclude 'notes' \
    "$GAME_SRC/index.html" "$GAME_SRC/LICENSES.md" "$GAME_SRC/src" "$GAME_SRC/vendor" "$GAME_SRC/assets" \
    "$APP_DIR/assets/www/"
fi

# 1. Compile Android XML resources
"$BT/aapt2" compile --dir "$APP_DIR/res" -o "$BUILD/res.zip"

# 2. Link resources + manifest + assets (keep media/models uncompressed for fast mmap)
"$BT/aapt2" link \
  -I "$PLATFORM" \
  --manifest "$APP_DIR/AndroidManifest.xml" \
  --min-sdk-version 24 \
  --target-sdk-version 35 \
  --version-code 2 \
  --version-name "1.0.1" \
  -A "$APP_DIR/assets" \
  -0 .mp3 -0 .bin -0 .webp -0 .woff2 -0 .jpg \
  --java "$BUILD/gen" \
  -o "$BUILD/unaligned.apk" \
  "$BUILD/res.zip"

# 3. Compile Java sources
javac --release 11 \
  -classpath "$PLATFORM" \
  -d "$BUILD/classes" \
  "$BUILD/gen/com/longestnight/game/R.java" \
  "$APP_DIR/java/com/longestnight/game/MainActivity.java"

# 4. Convert .class -> classes.dex
"$BT/d8" --min-api 24 --lib "$PLATFORM" --output "$BUILD/dex" $(find "$BUILD/classes" -name '*.class')

# 5. Add classes.dex into APK
(cd "$BUILD/dex" && zip -q "$BUILD/unaligned.apk" classes.dex)

# 6. Align APK
"$BT/zipalign" -f -p 4 "$BUILD/unaligned.apk" "$BUILD/aligned.apk"

# 7. Sign with debug keystore (create if missing)
KEYSTORE="$DIR/debug.keystore"
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -v -keystore "$KEYSTORE" -storepass android -alias androiddebugkey \
    -keypass android -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Android Debug,O=Android,C=US" >/dev/null 2>&1
fi

APK_OUT="$OUT/TheLongestNight-android-debug.apk"
"$BT/apksigner" sign \
  --v1-signing-enabled true \
  --v2-signing-enabled true \
  --v3-signing-enabled true \
  --ks "$KEYSTORE" \
  --ks-pass pass:android \
  --key-pass pass:android \
  --out "$APK_OUT" \
  "$BUILD/aligned.apk"

"$BT/apksigner" verify "$APK_OUT"
ls -lh "$APK_OUT"
