#!/usr/bin/env bash
# Đóng gói APK không cần Gradle hay Android Studio.
# Ubuntu/Debian: sudo apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java default-jdk-headless
# Ký: đặt KEYSTORE, KEYSTORE_PASS (và KEY_ALIAS). Nếu bỏ trống, script tạo khóa mới ở android/keys/ (không đưa lên git).
set -euo pipefail
cd "$(dirname "$0")"
VERSION_NAME=${VERSION_NAME:-1.0.0}; VERSION_CODE=${VERSION_CODE:-1}
JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
OUT=build; rm -rf $OUT; mkdir -p $OUT/classes ../dist keys
if [ -z "${KEYSTORE:-}" ]; then
  KEYSTORE=keys/puppy.jks; KEY_ALIAS=puppy
  if [ ! -f $KEYSTORE ]; then
    head -c 24 /dev/urandom | base64 | tr -dc A-Za-z0-9 > keys/password.txt
    keytool -genkeypair -keystore $KEYSTORE -storepass "$(cat keys/password.txt)" -alias puppy -keyalg RSA -keysize 2048 -validity 12000 -dname "CN=Puppy Pro English" 2>/dev/null
  fi
  KEYSTORE_PASS=$(cat keys/password.txt)
fi
export KEYSTORE_PASS
javac -nowarn -Xlint:-options --release 8 -encoding UTF-8 -classpath "$JAR" -d $OUT/classes $(find src -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output=$OUT/classes.dex $OUT/classes
aapt package -f -M AndroidManifest.xml -S res -A ../www -I "$JAR" -F $OUT/raw.apk --min-sdk-version 24 --target-sdk-version 35 --version-code "$VERSION_CODE" --version-name "$VERSION_NAME"
(cd $OUT && aapt add raw.apk classes.dex >/dev/null)
zipalign -f 4 $OUT/raw.apk $OUT/aligned.apk
apksigner sign --ks "$KEYSTORE" --ks-pass env:KEYSTORE_PASS --ks-key-alias "${KEY_ALIAS:-puppy}" --min-sdk-version 24 --out ../dist/VocaFarm.apk $OUT/aligned.apk
rm -f ../dist/*.idsig; apksigner verify --min-sdk-version 24 --print-certs ../dist/VocaFarm.apk | head -2
ls -la ../dist/VocaFarm.apk
