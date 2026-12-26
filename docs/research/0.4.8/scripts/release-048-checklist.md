# 0.4.8 release checklist (balance: ai.ts, query.ts, data/ironTide.json)
[V] = verified in repo, logs or session history. [I] = inferred. Run from the release/0.4.8 checkout root.
Plan #314, milestone "0.4.8 Balance retune" [V]; plan text: ~/.claude/jobs/4e7bb77f/tmp/plan-048.md. Feature PRs target release/0.4.8; admin merge to main is pre-authorized there.

## 0. Order
merge scope PRs -> regenerate -> version commit -> gates on that commit -> staging -> TestFlight -> PR to main, merge -> production (auto) -> post-merge steps

## 1. Version commit (model: 8de636a) [V]
- [ ] packages/engine/src/version.ts: APP_VERSION="0.4.8", MIN_CLIENT_VERSION="0.4.8" (lives here); add a clause to the header comment saying why (starting setup changed)
- [ ] apps/ios/project.yml: MARKETING_VERSION: 0.4.8 (CURRENT_PROJECT_VERSION stays 8)
- [ ] `cd apps/ios && xcodegen`, commit IronTide.xcodeproj/project.pbxproj (two MARKETING_VERSION lines). **It is stale at 0.4.6 today** (0.4.7 skipped it). ci-ios.sh does not run xcodegen, so it would test a 0.4.6 app
- [ ] apps/android/app/build.gradle.kts ~line 139: versionName fallback "0.4.8" (versionCode: property IRONTIDE_VERSION_CODE, default 1; no edit)
- [ ] apps/server/src/version-gate.test.ts line 28: add "0.4.7", "0.4.6" to the refused list
- [ ] docs/RELEASE.md: new "## 0.4.8: ..." section above "## 0.4.7"
- package.json files are all 0.0.0: no edit. Server has no version of its own (imports the engine's). No DB migration; next is 24.
- 8de636a touched exactly: build.gradle.kts, project.pbxproj, project.yml, version-gate.test.ts, RELEASE.md, version.ts.

RELEASE.md format, 0.4.6 as shipped [V] (bullets abridged here; full text: `sed -n '/^## 0.4.6/,/^## 0.4.5/p' docs/RELEASE.md`):

    ## 0.4.6: play-test fixes
    Branch `release/0.4.6` (main `5d54899`, plus the eight `feat/046-*` branches). Plan: #295. All from @johntylernyc's play test on 2026-12-23.
    - **Transport pickups in attack moves (R046-01, #289).** <what the player sees>   (one bold-led bullet per change)
    - **Compatibility**
      - No database migration. The next is still 24.
      - `MIN_CLIENT_VERSION` is now 0.4.6, because the rules changed: older apps get the update message.
      - Online games already running carry on. A turn with old per-army loss orders converts on load.
    - **Balance.** Bot games, research on, 1,500 games at 8de636a: **72.5% Axis** [70.2, 74.7] (target 50–55%; ...). @johntylernyc chose ... (#306).

0.4.5/0.4.7 also end with gate checkboxes (gates on commit, TestFlight, PR to main + production health, post-merge steps) [V]. 0.4.5 shipped with "BAL_ON" placeholders still in it; fill in numbers.

## 2. Regenerate after engine/setup changes [V]
- [ ] `pnpm scenarios:record` -> packages/scenarios/scenarios/*.json (review the summaries)
- [ ] `pnpm rules:md` -> rules/RULES.md (edit only RULES.template.md)
- [ ] `pnpm ios:assets` -> apps/ios/IronTide/Resources/Generated/ (engine.js, rulebook.json, map.json, models, art). Run last, after version.ts is bumped; commit
- `pnpm tokens` only if tokens.json changed. Android has no own step: Gradle stages Generated engine.js/rulebook.json/map.json and the scenarios.
- On engine.js merge conflicts take either side and regenerate once.
Text to refresh by hand:
- [ ] packages/rulebook/src/chapters.ts ~311-325, "How each power wins" (web, iOS, Android). No digits allowed. Claims to recheck against the new setup: "nine games in ten", "three games in four", Germany's Mediterranean fleet, "US starts small"; header comment says 0.4.5 setup. Then rerun ios:assets
- [ ] docs/BALANCE-FINDINGS.md: all tables and date (still run 188, pre-0.4.5: already stale)
- Rulebook/RULES.md starting income and neutral garrisons come from the engine automatically [V]; no chapter found listing each power's starting units [I, grep only]
- Engine tests that assume the old setup may fail [I]. docs/PARITY.md has old setup history notes (no edit needed).

## 3. Gates on the release commit
- [ ] `node scripts/needs-gates.mjs` (against origin/main): expect balance, ios, android all yes [V from path rules]
- [ ] `pnpm parity` (1.5-4 min, measured). Needs local Postgres: docker container iron-tide-pg is up [V]. Use a private DB: `docker exec iron-tide-pg createdb -U game game_test_048` then `TEST_DATABASE_URL=postgres://game:game@localhost:5432/game_test_048 pnpm parity`; drop after
- [ ] `pnpm --filter @game/web build` then `docker build -f apps/server/Dockerfile .` (about 1 min cached)
- [ ] `scripts/ci-ios.sh --release` (about 15-20 min [I]). Simulators "IronTide gate" Duo, iPhone 18 Pro, 18 Pro Max, iPad Pro 13 (M5) exist [V]
- [ ] Duo open: unfold "IronTide gate iPhone Duo", then `scripts/ci-ios.sh --duo-open`. Never completed in past releases (Xcode 27 has no Simulator.app; needs a manual unfold). Record as owed if not possible
- [ ] `JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home ANDROID_HOME=$HOME/Library/Android/sdk scripts/ci-android.sh --release` (about 10 min [I]; API 36; phone, tablet, foldable)
- [ ] `node packages/balance/cli.mjs run --games 1500 --research --first-seed 20001 --label "048: holdout"` (1500 games took 1821 s for 0.4.6; longer if the machine is loaded). Research off: same without --research
- [ ] Ship rule (plan): 47-58% Axis; outside that, hold before main. Any failing gate stops.
- [ ] docs/PARITY.md reviewed (section 7). GitHub CI (web + android jobs) and the release-plan status on the PR.

## 4. Deploys (Railway CLI, project "Iron Tide", service `server`)
- URLs [V]: staging https://staging.irontide1942.com, production https://irontide1942.com. Health `/health` -> {"ok":true} (no version in it; there is no /version route)
- [ ] Staging: push the release branch, then `railway redeploy --service server --environment staging --commit <full 40-char sha> --yes` (short sha is not what worked) [V]
- [ ] Wait: `railway deployment list --service server --environment staging` (line 2 = latest; SUCCESS)
- [ ] `curl -s https://staging.irontide1942.com/health`
- [ ] Version gate: `curl -s -o /dev/null -w '%{http_code}\n' -H 'x-iron-tide-version: 0.4.7' https://staging.irontide1942.com/games` -> 426; with 0.4.8 -> not 426 (401 expected [I])
- [ ] New-game smoke test (plan)
- [ ] Production: merging to main auto-deploys from GitHub once CI passes (staging too) [V: deployment metadata]. No `railway up`. Then health + the same 426 probes; check the deployment's commit is the merge sha
- `railway up` from home times out / fails; the FAILED entries at 07:53 and 08:00 UTC on 25 Dec are such CLI uploads. The live ones (main 1a05168) are SUCCESS [V]
- Anything else merged to main redeploys staging over your release-branch deploy [I]

## 5. TestFlight (plan: upload; earlier releases uploaded before the production deploy, so older apps are not locked out without an update)
- [ ] `apps/ios/scripts/testflight.sh K2D5T4JT6T` [V] (runs xcodegen, xcodebuild archive, then -exportArchive with a generated export.plist, method app-store-connect, destination upload). Success: "Upload succeeded" / "** EXPORT SUCCEEDED **"
- Build number = `date -u +%Y%m%d%H%M` (UTC), set by the script [V]
- Credentials: the Apple account signed in to Xcode + automatic signing with -allowProvisioningUpdates (login keychain). No API key file is used by the script [V]; never open .p8 files
- Run `pnpm assets:fetch` first so the licensed soldier is in the build [I from CLAUDE.md]; Apple processing 10-30 min
- [ ] Afterwards `git status`: xcodegen may rewrite project.pbxproj

## 6. After merge (CLAUDE.md) 
- [ ] `git -C ~/AA1942 pull` (main checkout; untracked apps/web/.vite/ is harmless) then `pnpm install --frozen-lockfile`
- [ ] Preview artifact [V from 0.4.7 session]:
      `pnpm --filter @game/web exec vite build --base ./ --outDir ~/.claude/jobs/4e7bb77f/tmp/preview` (absolute path)
      `sed -i '' 's#<title>Strategy Game</title>#<title>Iron Tide</title>#' <out>/index.html`; delete *.woff (keep woff2)
      Republish artifact slug fc45377d-f262-41a5-b591-e7e45b93cb52 (= https://claude.ai/artifact/Y9nPCkQ4MmX4GNo8xn3Fcm, now about v118): index.html + new hashed assets, remove old ones; get_artifact first for base_version
- [ ] Dev builds on iPhone Duo (and iPad once paired) over Wi-Fi via the Mac Remote Control thread. **Never on the iPhone 14 Pro Max.** Physical Duo shows "unavailable" now [V]; then install on simulators and record as owed. Command (xcodebuild for the device id, then `xcrun devicectl device install app`) [I]. Debug builds talk to staging
- [ ] PR release/0.4.8 -> main: `gh pr merge <n> --merge --admin` (authorized in the plan) once checks are green
- [ ] Close scope PRs/issues with a pointer, tick #314, close the milestone; update memory. Batch issue closes were blocked by the permission classifier in 0.4.6 [V]

## 7. docs/PARITY.md open rows (Missing-on not "-") [V]
- Home screen ordering on web: "John to re-confirm or close it"
- Online beta limits: resolved, "John to confirm and remove this row"
- 3D scenery rocks.glb (iOS); battle environment sky/fog/water (iOS)
- Turn flow duplicated in web and native bridge (structural debt)
- Map Recentre on-screen button (iOS)
- Unsent online orders surviving reload: missing on iOS; no acceptance recorded in the row
- Deco UI skin: web and Android, accepted for 0.4.7 only (says follow-up release)
- Modal dialogs row lists remaining iOS VoiceOver gaps
- "Android (not released)" table (14 items): does not block this release
None is created by 0.4.8. A balance-only change needs no new row.
