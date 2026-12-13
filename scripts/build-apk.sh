#!/usr/bin/env bash
# Build the Android debug APK for SecureVPN Pro (Capacitor).
# Needs: Node, JDK 21, Gradle, Android SDK (set ANDROID_HOME).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
JDK="${JDK_HOME:-C:/Users/Administrator/AndroidTools/jdk/jdk-21.0.13.1+2}"
GRADLE="${GRADLE_BIN:-C:/Users/Administrator/AndroidTools/gradle-8.13/bin/gradle}"

export JAVA_HOME="$JDK"
cd "$ROOT"

npm run build
npx cap sync android

cd "$ROOT/android"
"$GRADLE" assembleDebug --no-daemon

cp app/build/outputs/apk/debug/app-debug.apk "$ROOT/SecureVPN-Pro-debug.apk"
echo "APK ready: $ROOT/SecureVPN-Pro-debug.apk"
