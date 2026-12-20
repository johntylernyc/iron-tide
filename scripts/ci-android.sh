#!/usr/bin/env bash
# The local Android gate: builds debug, runs unit tests, boots one emulator of each device class, runs
# connectedDebugAndroidTest (including V8DeviceScenarioTest), verifies landscape orientation, and saves
# screenshots to screenshots/android/<class>-<mode>.png. Run from the repo root on macOS or Linux with
# Android SDK + emulator images installed.
#
#   scripts/ci-android.sh --quick     feature PRs: phone and tablet, any installed image; a missing class is skipped
#   scripts/ci-android.sh [--release] release commits: phone, tablet, and foldable (folded and open); a missing class fails
#
# Pick custom AVD names with ANDROID_GATE_PHONE, ANDROID_GATE_TABLET, or ANDROID_GATE_FOLDABLE.
# Pick a specific system image with ANDROID_GATE_IMAGE (default: newest installed API 36+ image, or newest available in --quick).
# The gate uses its own AVDs ("IronTide_gate_<class>") and shuts each emulator down afterwards so emulators
# booted for other work are never touched.
# When the gate applies: CONTRIBUTING.md, "Which gates a change needs".
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build screenshots/android

mode=release
case "${1:-}" in
  --quick) mode=quick ;;
  ""|--release) mode=release ;;
  *) echo "usage: scripts/ci-android.sh [--quick|--release]" >&2; exit 2 ;;
esac
case "$mode" in
  quick) classes="phone tablet" ;;
  release) classes="phone tablet foldable" ;;
esac

SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}"
[[ -d "$SDK" ]] || SDK="$HOME/Android/Sdk"
export ANDROID_HOME="$SDK"
if [[ -z "${JAVA_HOME:-}" && -d "/Applications/Android Studio.app/Contents/jbr/Contents/Home" ]]; then
  export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
fi
ADB="${SDK}/platform-tools/adb"
EMULATOR="${SDK}/emulator/emulator"
AVDMANAGER="$(command -v avdmanager || find "${SDK}/cmdline-tools" -name avdmanager 2>/dev/null | head -n 1 || true)"
GPU="${ANDROID_GATE_GPU:-$([[ "$(uname -s)" == "Darwin" ]] && echo host || echo swiftshader_indirect)}"

for bin in "$ADB" "$EMULATOR"; do
  if [[ ! -x "$bin" ]]; then
    echo "Missing required Android SDK tool: $bin (set ANDROID_HOME or install Android SDK command-line tools + emulator)." >&2
    exit 1
  fi
done

echo "=== Android debug build"
if command -v node >/dev/null 2>&1; then
  (cd apps/android && ./gradlew assembleDebug testDebugUnitTest --no-daemon)
else
  echo "Note: node not found on PATH; skipping Node-backed JVM scenario tests (V8DeviceScenarioTest still runs on each emulator)."
  (cd apps/android && ./gradlew assembleDebug --no-daemon)
fi
APK="apps/android/app/build/outputs/apk/debug/app-debug.apk"
[[ -f "$APK" ]] || { echo "Debug APK not found at $APK" >&2; exit 1; }

pick_image() {
  if [[ -n "${ANDROID_GATE_IMAGE:-}" ]]; then
    echo "$ANDROID_GATE_IMAGE"
    return 0
  fi
  local arch
  case "$(uname -m)" in
    arm64|aarch64) arch="arm64-v8a" ;;
    *) arch="x86_64" ;;
  esac
  # Prefer newest installed API image matching host ABI (API 36 required in --release unless overridden).
  python3 - "$SDK" "$arch" "$mode" <<'PY'
import glob, os, re, sys
sdk, arch, mode = sys.argv[1], sys.argv[2], sys.argv[3]
imgs = []
for p in glob.glob(os.path.join(sdk, "system-images", "android-*", "*", arch)):
    parts = p.split(os.sep)
    m = re.fullmatch(r"android-(\d+)", parts[-3])
    if not m:
        continue
    api = int(m.group(1))
    tag = parts[-2]
    # Prefer google_apis / default over wear/tv/automotive
    if any(bad in tag for bad in ("wear", "tv", "auto", "desktop")):
        continue
    prio = 2 if tag == "google_apis" else (1 if tag == "google_apis_playstore" else 0)
    imgs.append((api, prio, f"system-images;android-{api};{tag};{arch}"))
imgs.sort()
if not imgs:
    sys.exit(3)
api, _, pkg = imgs[-1]
if mode == "release" and api < 36:
    print(f"Newest installed image is API {api}; --release requires API 36+.", file=sys.stderr)
    sys.exit(3)
print(pkg)
PY
}

device_profile() {
  case "$1" in
    phone) echo "pixel_8" ;;
    tablet) echo "pixel_tablet" ;;
    foldable) echo "pixel_fold" ;;
  esac
}

avd_name() {
  case "$1" in
    phone) echo "${ANDROID_GATE_PHONE:-IronTide_gate_phone}" ;;
    tablet) echo "${ANDROID_GATE_TABLET:-IronTide_gate_tablet}" ;;
    foldable) echo "${ANDROID_GATE_FOLDABLE:-IronTide_gate_foldable}" ;;
  esac
}

ensure_avd() { # $1 class -> prints AVD name, or returns 3 if unavailable
  local cls="$1"
  local name
  name="$(avd_name "$cls")"
  if "$EMULATOR" -list-avds | grep -Fxq "$name"; then
    echo "$name"
    return 0
  fi
  [[ -n "$AVDMANAGER" && -x "$AVDMANAGER" ]] || return 3
  local img profile
  img="$(pick_image)" || return 3
  profile="$(device_profile "$cls")"
  echo "Creating AVD $name ($profile, $img)..." >&2
  echo "no" | "$AVDMANAGER" create avd --force -n "$name" -k "$img" -d "$profile" >/dev/null || return 3
  echo "$name"
}

check_landscape_and_lit() { # $1 png path
  python3 - "$1" <<'PY'
import os, struct, sys
with open(sys.argv[1], "rb") as f:
    head = f.read(24)
if len(head) < 24 or head[:8] != b"\x89PNG\r\n\x1a\n":
    print(f"{sys.argv[1]} is not a valid PNG (got {head[:24]!r})", file=sys.stderr)
    sys.exit(1)
w, h = struct.unpack(">II", head[16:24])
if w <= h:
    print(f"{sys.argv[1]} is not landscape ({w}x{h})", file=sys.stderr)
    sys.exit(1)
# Dark-theme full-screen cover views compress smaller than map scenes (~65-90 KB at 2092x1080),
# while blank/spinner frames sit well below (w * h / 50).
if os.path.getsize(sys.argv[1]) * 50 <= w * h:
    print(f"{sys.argv[1]} appears blank/dark ({w}x{h}, {os.path.getsize(sys.argv[1])} bytes)", file=sys.stderr)
    sys.exit(1)
PY
}

prep_device() { # $1 serial
  local serial="$1"
  "$ADB" -s "$serial" shell settings put secure immersive_mode_confirmations confirmed >/dev/null 2>&1 || true
  "$ADB" -s "$serial" shell input keyevent 224 >/dev/null 2>&1 || true
  "$ADB" -s "$serial" shell wm dismiss-keyguard >/dev/null 2>&1 || true
  "$ADB" -s "$serial" shell input keyevent 82 >/dev/null 2>&1 || true
}

wait_boot() { # $1 serial
  local serial="$1"
  "$ADB" -s "$serial" wait-for-device
  for _ in $(seq 1 120); do
    if [[ "$("$ADB" -s "$serial" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" == "1" ]]; then
      prep_device "$serial"
      return 0
    fi
    sleep 2
  done
  echo "Emulator $serial timed out waiting for boot." >&2
  return 1
}

active_display_id() { # $1 serial -> prints physical display ID when multiple displays exist, else empty
  local serial="$1"
  local sf disp
  sf="$("$ADB" -s "$serial" shell dumpsys SurfaceFlinger --display-id 2>/dev/null || true)"
  disp="$("$ADB" -s "$serial" shell dumpsys display 2>/dev/null || true)"
  python3 - "$sf" "$disp" <<'PY'
import re, sys
sf, disp = sys.argv[1], sys.argv[2]
ids = re.findall(r"Display\s+(\d+)", sf)
if len(ids) <= 1:
    sys.exit(0)
for block in re.split(r"(?=DisplayDeviceInfo\{)", disp):
    m_state = re.search(r"\bstate\s+(\w+)", block)
    m_uid = re.search(r'uniqueId\s+"local:(\d+)"', block)
    if m_uid and m_state and m_state.group(1) == "ON":
        print(m_uid.group(1))
        sys.exit(0)
print(ids[0])
PY
}

wait_demo_ready() { # $1 serial, $2 demo
  local serial="$1" demo="$2"
  local pattern
  case "$demo" in
    battle) pattern="Battle for|Pause|Continue" ;;
    *) pattern="Skip|Research|Japan" ;;
  esac
  for _ in $(seq 1 15); do
    if "$ADB" -s "$serial" shell uiautomator dump /data/local/tmp/gate_ui.xml >/dev/null 2>&1; then
      if "$ADB" -s "$serial" shell cat /data/local/tmp/gate_ui.xml 2>/dev/null | grep -Eq "$pattern"; then
        "$ADB" -s "$serial" shell rm -f /data/local/tmp/gate_ui.xml >/dev/null 2>&1 || true
        sleep 2
        return 0
      fi
    fi
    sleep 1
  done
  sleep 2
}

capture_demos() { # $1 serial, $2 prefix (e.g. phone, tablet, foldable-folded, foldable-open)
  local serial="$1" prefix="$2" disp_id
  disp_id="$(active_display_id "$serial")"
  for demo in solo battle; do
    "$ADB" -s "$serial" shell am force-stop com.johntyler.irontide
    "$ADB" -s "$serial" shell am start -W -n com.johntyler.irontide/.MainActivity --es demo "$demo" >/dev/null
    wait_demo_ready "$serial" "$demo"
    local out="screenshots/android/${prefix}-${demo}.png"
    local remote="/data/local/tmp/gate_cap.png"
    if [[ -n "$disp_id" ]]; then
      "$ADB" -s "$serial" shell screencap -p -d "$disp_id" "$remote" >/dev/null
    else
      "$ADB" -s "$serial" shell screencap -p "$remote" >/dev/null
    fi
    "$ADB" -s "$serial" pull "$remote" "$out" >/dev/null
    "$ADB" -s "$serial" shell rm -f "$remote" >/dev/null 2>&1 || true
    check_landscape_and_lit "$out"
  done
}

# Pick an unused emulator console port (even port >= 5570) so we never touch existing emulators.
free_port() {
  local p=5570
  while "$ADB" devices | grep -q "emulator-$p"; do
    p=$((p + 2))
  done
  echo "$p"
}

summary=()
ran=0
emu_pid=""
emu_serial=""
cleanup_emu() {
  if [[ -n "$emu_serial" ]]; then
    "$ADB" -s "$emu_serial" emu kill >/dev/null 2>&1 || true
    emu_serial=""
  fi
  if [[ -n "$emu_pid" ]]; then
    wait "$emu_pid" 2>/dev/null || true
    emu_pid=""
  fi
}
trap cleanup_emu EXIT

for cls in $classes; do
  if ! avd="$(ensure_avd "$cls")"; then
    if [[ "$mode" == quick ]]; then
      summary+=("$cls: skipped (AVD/image not installed)")
      continue
    fi
    echo "The $cls class is required here. Install JDK 21, Android cmdline-tools, emulator, and an API 36 system image, or set ANDROID_GATE_*." >&2
    exit 1
  fi
  port="$(free_port)"
  emu_serial="emulator-$port"
  echo "=== $cls: AVD $avd ($emu_serial)"
  "$EMULATOR" -avd "$avd" -port "$port" -no-window -no-audio -no-boot-anim -gpu "$GPU" \
    >"build/gate-android-$cls.emu.log" 2>&1 &
  emu_pid=$!
  wait_boot "$emu_serial"

  echo "Running connectedDebugAndroidTest on $emu_serial..."
  (cd apps/android && ANDROID_SERIAL="$emu_serial" ./gradlew connectedDebugAndroidTest --no-daemon)

  "$ADB" -s "$emu_serial" install -r "$APK" >/dev/null
  if [[ "$cls" == foldable ]]; then
    "$ADB" -s "$emu_serial" emu fold >/dev/null 2>&1 || true
    sleep 3
    prep_device "$emu_serial"
    "$ADB" -s "$emu_serial" shell input swipe 540 1800 540 400 300 >/dev/null 2>&1 || true
    sleep 1
    capture_demos "$emu_serial" "foldable-folded"
    "$ADB" -s "$emu_serial" emu unfold >/dev/null 2>&1 || true
    sleep 3
    prep_device "$emu_serial"
    capture_demos "$emu_serial" "foldable-open"
    summary+=("$cls: $avd (folded + open)")
  else
    capture_demos "$emu_serial" "$cls"
    summary+=("$cls: $avd")
  fi

  cleanup_emu
  ran=$((ran + 1))
done

echo "=== Android gate ($mode)"
printf '  %s\n' "${summary[@]}"
[[ $ran -gt 0 ]] || { echo "No Android device class could run." >&2; exit 1; }
