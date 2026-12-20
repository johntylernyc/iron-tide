#!/usr/bin/env bash
# The local iOS gate: builds the app, runs its tests (including the shared scenario replay) and takes launch
# screenshots on one simulator of each device class we play on. Run on macOS from the repo root.
#
#   scripts/ci-ios.sh --quick     feature PRs: iPhone Pro and iPad, any installed runtime; a missing class is skipped
#   scripts/ci-ios.sh [--release] release commits: iPhone Duo (folded, then open), iPhone Pro, iPhone Pro Max and
#                                 iPad, each the newest model on the newest runtime; a missing class fails
#   scripts/ci-ios.sh --duo-open  only the open Duo screenshots, after unfolding the gate's Duo in Simulator
#
# Pick another model with IOS_GATE_DUO, IOS_GATE_PRO, IOS_GATE_PROMAX or IOS_GATE_IPAD (a device type name, e.g.
# IOS_GATE_PRO="iPhone 17 Pro"). The gate uses its own simulators, named "IronTide gate <model>", creating them when
# missing and shutting them down afterwards, so simulators booted for other work are never touched.
# Screenshots: screenshots/ios/<class>-<mode>.png. When the gate applies: CONTRIBUTING.md, "Which gates a change needs".
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build screenshots/ios

mode=release
case "${1:-}" in
  --quick) mode=quick ;;
  ""|--release) mode=release ;;
  --duo-open) mode=duo-open ;;
  *) echo "usage: scripts/ci-ios.sh [--quick|--release|--duo-open]" >&2; exit 2 ;;
esac
case "$mode" in
  quick) classes="pro ipad" ;;
  release) classes="duo pro promax ipad" ;;
  duo-open) classes="duo" ;;
esac

resolve() { # $1 class, $2 mode -> "UDID<TAB>model<TAB>runtime"; exit 3 when the class isn't available
  python3 - "$1" "$2" <<'PY'
import json, os, re, subprocess, sys
cls, mode = sys.argv[1], sys.argv[2]
sim = lambda *a: json.loads(subprocess.run(["xcrun", "simctl", "list", *a, "-j"], check=True, capture_output=True, text=True).stdout)
types = sim("devicetypes")["devicetypes"]
runtimes = [r for r in sim("runtimes")["runtimes"] if r.get("platform") == "iOS" and r.get("isAvailable")]
vers = lambda r: tuple(int(x) for x in r["version"].split("."))
want = os.environ.get({"duo": "IOS_GATE_DUO", "pro": "IOS_GATE_PRO", "promax": "IOS_GATE_PROMAX", "ipad": "IOS_GATE_IPAD"}[cls])
pattern = {"duo": r"iPhone Duo", "pro": r"iPhone (\d+) Pro", "promax": r"iPhone (\d+) Pro Max", "ipad": r"iPad Pro 13-inch \(M(\d+)\)"}[cls]
if want:
    cands = [t for t in types if t["name"] == want]
else:
    cands = [t for t in types if re.fullmatch(pattern, t["name"])]
    cands.sort(key=lambda t: int(re.fullmatch(pattern, t["name"]).groups()[0]) if re.fullmatch(pattern, t["name"]).groups() else 0)
if not cands:
    print(f"no device type for {cls}" + (f" named {want!r}" if want else ""), file=sys.stderr); sys.exit(3)
dtype = cands[-1]
fits = [r for r in runtimes if any(s["identifier"] == dtype["identifier"] for s in r.get("supportedDeviceTypes", []))]
if not fits:
    print(f"no installed iOS runtime runs {dtype['name']}", file=sys.stderr); sys.exit(3)
fits.sort(key=vers)
runtime = fits[-1]
newest = max(vers(r) for r in runtimes)
if mode == "release" and vers(runtime) < newest:
    print(f"{dtype['name']} runs only up to iOS {runtime['version']}, older than the newest installed", file=sys.stderr); sys.exit(3)
name = f"IronTide gate {dtype['name']}"
devices = sim("devices", "available")["devices"].get(runtime["identifier"], [])
mine = [d for d in devices if d["name"] == name]
if mine:
    udid = mine[0]["udid"]
else:
    # the Duo is created without naming a runtime (apps/ios/README.md); it gets its own iOS build
    args = [name, dtype["identifier"]] + ([] if cls == "duo" else [runtime["identifier"]])
    udid = subprocess.run(["xcrun", "simctl", "create", *args], check=True, capture_output=True, text=True).stdout.strip()
print(f"{udid}\t{dtype['name']}\tiOS {runtime['version']}")
PY
}

lit() { # $1 png: false when the screen was dark (a black frame compresses to well under one byte per 20 pixels)
  python3 - "$1" <<'PY'
import os, struct, sys
with open(sys.argv[1], "rb") as f: head = f.read(24)
w, h = struct.unpack(">II", head[16:24])
sys.exit(0 if os.path.getsize(sys.argv[1]) * 20 > w * h else 1)
PY
}

PROJECT=apps/ios/IronTide.xcodeproj
summary=()
ran=0
for cls in $classes; do
  if ! dev=$(resolve "$cls" "$mode"); then
    if [[ "$mode" == quick ]]; then summary+=("$cls: skipped (not installed)"); continue; fi
    echo "The $cls class is required here. Install it in Xcode > Settings > Components, or pick a model with IOS_GATE_*." >&2
    exit 1
  fi
  IFS=$'\t' read -r udid model runtime <<<"$dev"
  echo "=== $cls: $model, $runtime ($udid)"
  xcrun simctl boot "$udid" 2>/dev/null || true
  xcrun simctl bootstatus "$udid" -b >/dev/null
  if [[ "$mode" != duo-open ]]; then
    rm -rf "build/gate-$cls.xcresult" # xcodebuild refuses to overwrite an existing result bundle
    # The UI tests are written for the iPhone and iPad layouts; the folded Duo's cover layout has no top bar. Until it
    # has its own UI tests (#246), the Duo runs the unit tests and its screenshots are checked by eye.
    skip=(); [[ "$cls" == duo ]] && skip=(-skip-testing:IronTideUITests)
    xcodebuild test -project "$PROJECT" -scheme IronTide -destination "id=$udid" ${skip[@]+"${skip[@]}"} \
      -derivedDataPath build/derived -resultBundlePath "build/gate-$cls.xcresult" CODE_SIGNING_ALLOWED=NO 2>&1 | tee "build/gate-$cls.log" | grep -E "error:|\*\* |Test Case.*(failed|passed)|Executed" || { echo "--- tail of build/gate-$cls.log"; tail -n 60 "build/gate-$cls.log"; exit 1; }
    app=$(find build/derived -name 'IronTide.app' -path '*iphonesimulator*' | head -1)
    xcrun simctl install "$udid" "$app"
  fi
  for demo in solo battle; do
    xcrun simctl launch --terminate-running-process "$udid" com.johntyler.irontide -demo "$demo" >/dev/null
    sleep 8
    if [[ "$cls" != duo ]]; then
      xcrun simctl io "$udid" screenshot "screenshots/ios/$cls-$demo.png" >/dev/null
    elif [[ "$mode" != duo-open ]]; then
      # a booted Duo is folded: display 1 is the outer screen
      xcrun simctl io "$udid" screenshot --display=1 "screenshots/ios/duo-folded-$demo.png" >/dev/null
    else
      # open: display 3 is the inner screen (some tools return a stale frame there; simctl doesn't)
      out="screenshots/ios/duo-open-$demo.png"
      xcrun simctl io "$udid" screenshot --display=3 "$out" >/dev/null
      lit "$out" || { rm -f "$out"; echo "The inner screen is dark: unfold \"IronTide gate $model\" in Simulator (Device menu), then run scripts/ci-ios.sh --duo-open again." >&2; exit 1; }
    fi
  done
  ran=$((ran + 1))
  if [[ "$cls" == duo && "$mode" == release ]]; then
    # simctl can't unfold a simulator, so the open screenshots are a second, short run
    summary+=("duo: $model, $runtime (folded; next: unfold it in Simulator and run scripts/ci-ios.sh --duo-open)")
    continue # stays booted for --duo-open
  fi
  summary+=("$cls: $model, $runtime")
  xcrun simctl shutdown "$udid" || true
done

echo "=== iOS gate ($mode)"
printf '  %s\n' "${summary[@]}"
[[ $ran -gt 0 ]] || { echo "No device class could run." >&2; exit 1; }
