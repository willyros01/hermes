## 1.2.0 (owner 26–27 Dec) — voice calls Step 1

- [x] One-to-one voice calls, ring when closed/locked, end-to-end encrypted (CALLS-PLAN.md).
- [ ] Owner runs cal.txt (Apple key, Cloudflare relay key, calls server task, rules, calls switch).
- [ ] Owner's real-device check: locked-phone ringing, sound, speaker/earpiece, Bluetooth.
- [ ] Step 2: group calls up to 6.

## 1.1.93 (owner 26 Dec)

- [x] Group chats: who has seen your message (press and hold it).

## 1.1.92 (owner 25 Dec)

- [x] Reply to a photo shows the photo in the quote.
- [x] HELP contacts Save no longer waits for the chats ("Saving…" 40 s+).
- [x] Opening FIDUNIO retries a passing connection problem by itself.

## 1.1.91 (owner 25 Dec)

- [x] Reply while a picture is open: tapping the message box closes the large view and opens the keyboard; quick replies work.
- [x] HELP group message re-sent at once after a database hiccup (was stuck at Sending 40 s+).

## 1.1.90 (owner 24 Dec) — all fixes simulator tested on Xcode 27 (iPhone, iPad) and Android

- [x] Edit a sent message works on every version: the edit is sent as a new encrypted message; older versions show "✏️ Edited: <text>".
- [x] Online mark switched on by the owner's script `onl.txt` (Cloud Shell); until then it stays off.
- [x] HELP contacts (Jax, 21 Dec): each new contact's chat is retried until made (Jocelyn's chat failed silently); Settings says plainly who is not reached yet.
- [x] HELP message never waits more than 3 s for the location ("Allow location?" held it back 30 s on Jax's iPad); the location follows in a "My location" card.
- [x] Sending: a message that never left the phone stays Waiting and is retried by itself, never Failed; plain words only, never the database's own error text (the "database failure" pop-up).
- [x] iPhone: the message box stays above the keyboard (Paste reachable).
- [x] Owner ran `onl.txt` (25 Dec, SUCCESS): Online mark is on; firestore.rules now equals the deployed rules.

## 1.1.89 (owner 24 Dec) — built and simulator tested; owner steps

**RELEASED 24 Dec 2026:** TestFlight 1.1.89 (103) VALID (run 51575630995; GitHub had no Mac free for ~1.5 h, re-run until it got one); signed APK run 51575635199 success, Cuberoot publication dispatched; web main published. Final simulator run 51564302209: Android 43/43, iPad 8/8, iPhone 31 (Paste and notification-tap checks: simulator limits, same as 1.1.88 since 2 Dec).

- [x] Edit a sent message (switched on by edp.txt).
- [x] Online indicator (switched on by edp.txt).
- [x] Profile picture: Choose picture / Take a picture, fitted automatically.
- [x] Link previews (apps; web shows the plain link).
- [ ] **Owner runs `edp.txt` in Cloud Shell** to switch on Edit message and the online mark. After it runs, Claude copies firestore.next.rules into firestore.rules (live = repo, needed by the next TestFlight build).
- [ ] First HELP "database failure" with no earlier chat: NOT reproduced (simulator, 1 and 2 contacts). Owner: the exact words of the message, and which device, if it happens again.
- [ ] iPhone Paste: the simulator cannot reach the iPhone Paste menu; owner checks on a real iPhone.
- [x] iPad Settings slow / HELP bar missing after unlock: fixed in 1.1.84/1.1.85 (simulator: Settings filled in 1.7 s, HELP bar after every restart).
- [x] Settings page moving when first opened: measured, does not move (0 points over 8 s).

## 2026-11-28 — Current status reconciliation (documentation only)

Current source version is **1.1.88**. The historical NOT STARTED entries below for Copy/Select Text, keyboard-rich input, Android camera, Back, grace and tappable links were implemented in the 1.1.82 series; they are not authorization to build them again. Link previews and encrypted voice calls remain deferred. Physical keyboard/sticker and final cross-device acceptance must be recorded separately from implementation.

The 1.1.88 server-check route fix supersedes the 1.1.87 cached-list-only notification decision. Final owner iPad/iPhone/Fire HELP tap acceptance remains open. Current iPhone probe records plain Paste unavailable to the touch layer, banner-tap foreground errors and a reachability-card timeout; retain these limits.

The rebuild plan records hl2.txt run on 25 November and hl4.txt on 27 November; do not rerun a live script due to an older unchecked entry. TestFlight already uses Xcode 27; its separate shell inspection stays on Xcode 26. Critical Alerts entitlement approval, HELP review video completion and precise-location disclosure confirmation remain tracked until evidenced.

Illustrated 1.1.88 [user guide](https://www.cuberoot-systems.com/fidunio/guide/), [HELP guide](https://www.cuberoot-systems.com/fidunio/help/), and [program reference](docs/HELP-PROGRAM-DOCUMENTATION.md) now describe the current implementation. This update changed documentation only.

---

## Owner to-do (added 4 Dec 2026) — not started, build only on owner's go

- [ ] **Profile picture: pick a photo, no URL** (owner, 4 Dec): in Settings > Profile, replace the "Profile picture URL" box with a simple "Choose picture" button. The photo can come from the **photo gallery, Files, or the camera**. Once selected, it is **automatically fitted and resized** to the round profile picture slot (centred, cropped to a square, shrunk to avatar size) — no manual cropping, no typing of a web link. Then Save. Picture stored safely for the account; works the same on iPhone, iPad, Android, Fire and web.

## 1.1.88 (owner 27 Nov)

- [x] Chat notification tapped first while FIDUNIO was asleep -> now the red HELP screen (server check before deciding).

## 1.1.87 (owner 27 Nov) — done

- [x] Every HELP notification tap opens the big HELP screen (alarm + chat of an open HELP).
- [x] Reminder when notifications are off (HELP contacts and senders), Settings warning; server hl4.txt run by owner.
- [ ] Apple Critical Alerts (owner submitted the request 27 Nov): when approved, entitlement + ask once + reminder
      with "Open Settings" and "Don't show this again" (stops for good); server marks HELP alarms critical. Next build.
- [ ] Owner to record the HELP part of the App Review video on 1.1.87; Claude adds it to FIDUNIO.review.v1.mp4.

## Next FIDUNIO build (batched, owner 26 Nov 11:52)

- [ ] **iOS shell check on Xcode 27**: its screen-reading helper (Vision text recognition, build/ios-startup-smoke.sh) crashes on the Xcode 27 machine (nilError), so that check stays on macos-26 for now; TestFlight builds on Xcode 27.
- [x] **Apple SDK 27** (owner, 26 Nov): iPhone builds move to GitHub's Xcode 27 machine (`runs-on: xcode-27`, macOS 27) for the TestFlight build and the iOS shell check. First run of the next build proves it.
- [x] **HELP hold screen in dark mode** (Fire 8) — 1.1.86, plus the HELP typing box and the Abuse Reports highlight: title, back arrow and hint were dark text on dark background — fixed in help.css (uses --ink); add a dark-mode check of every HELP screen to the simulator test.

## 2026-11-26 — FIDUNIO 1.1.84 build (scheduled 08:05)

- [x] **TOP: HELP bar sometimes does not appear** — FIXED in 1.1.84 (iPad simulator: missing 3/3 on 1.1.83, shown 3/3 + live on 1.1.84) (owner, 25 Nov; seen since the first HELP build). Find the cause with evidence; the bar must show from the last server-confirmed HELP contacts kept on the device, never wait for a live answer.
- [ ] **iPad two-panel redraw (long-standing)**: Settings is very slow to fill in User Management, Invitations etc. the first time after a restart or long break; the HELP bar goes missing after unlock. Measure first; owner decides scope.
- [x] **HELP alarm sound** — in 1.1.84 (needs hl3.txt on the server) on iPhone, iPad, Android and Fire (today only the ordinary notification sound / "bonk").
- [x] **HELP "Write a message"** fix — 1.1.84: open the existing chat; never rewrite its members ("Conversation could not be started" on Fire 8).
- [x] **Option A** — 1.1.84: the HELP conversation on the big HELP screen; the regular conversation is also updated with everything that happens there (same messages, same order).
- [x] **Abuse reports in Settings** — 1.1.84: collapsed by default; highlighted when a report is outstanding.
- [x] **Delete the "Install FIDUNIO" section** — 1.1.84 from Settings.
- [x] **Remove "Functional Prototype"** — 1.1.84 (main notes and section titles trimmed; legal/deletion texts left as they are) from the logo/app (it is in the App Store); scan the whole app and cut unnecessary wording.
- [ ] Ask owner: Apple "critical alert" request (sound on silent)?

## 2026-11-25 — FIDUNIO 1.1.83 (PIN record repair + KISS HELP) — OPEN items

- [ ] **Owner runs `hl2.txt` in Cloud Shell** (functions only): HELP rings every 30 seconds until answered. Until then HELP re-alerts every 2 minutes, at most 5 times.
- [ ] **Owner real-device checks:** iPad/iPhone/Fire HD 8: PIN unlock; if the iPad shows "This device's PIN record is missing", enter password + PIN once (same PIN). HELP: Settings → Safety → HELP → Choose HELP contacts → tick → Save; HELP bar → hold → helper's phone rings → "I'm coming" → "Write a message" both ways → "I'm OK now".
- [ ] **Close old 1.1.82 test HELP alerts** if any still show as open.
- [ ] **Apple: Xcode 27 / iOS 27 SDK** required for App Store uploads from April 2027 — move the TestFlight workflow before then.
- [ ] **App Store privacy: location** — "Precise location, linked to user, App functionality (HELP)" must be declared in App Store Connect before App Store review.
- [ ] **Old 1.1.82 Fire phones** do not show the new "HELP — <name>" ADM text until they update to 1.1.83.
- [x] **Start-up double start — FIXED in 1.1.83**: one start-up place; each step started once and waited for (proven on both simulators: every step exactly once).
- [ ] **Settings page settles after opening**: on the iPhone simulator a tap right after Settings opened twice hit empty space because the page was still moving; check the page does not jump.
- [x] **HELP contacts vanishing after Save — FIXED in 1.1.83**: an out-of-date server answer is now checked with a direct server read (proven: 20/20 saves right).
- [ ] **Root cause of the lost PIN record on the iPad** is not proven (the iPad app was deleted before the evidence was captured). 1.1.83 makes the case safe (password + PIN restores the same PIN; settings changes can no longer write over it). Rule: never delete or reset a misbehaving device before saving the evidence.

## 2026-10-26 — iOS 1.1.80 group emoji attribution owner PASS; web now released

Owner confirmed actual iOS TestFlight 1.1.80 emoji reaction author list **works perfectly** and emojis appear immediately. Treat this as user acceptance of the observed iOS feature, not 88-scenario whole-product release certification. iOS release pipeline #40412535254 PASS and exact iOS source remain unchanged by subsequent web-only fixes.

Web `main` 1.1.80 has now shipped via PR #7, production release source `ac20e73203a586ebf693979121f10efd9c79ec30`; Pages #40423292186 PASS, public served-file byte verification #40423601161 PASS, security #40423293061 PASS. Cross-account web Chromium/WebKit emoji UI test #40422983596 PASS using isolated Firebase emulator, not live peer decryption. Root causes: previously unmerged production web feature and a web-only pending reaction preview blocking immediate second tap. No change to native iOS application, notification, E2EE or Firebase.

New persistent regression coverage in `simulator-tests`: web `FN-009A`, iPhone/Android native `R10`; test standard `docs/simulator/REACTION-AUTHORS-CROSS-PLATFORM.md`. Web physical device acceptance and the full 88-case release manifest remain OPEN. Supersedes earlier "candidate/not deployed" records.

## 2026-10-26 — FIDUNIO 1.1.80 reaction attribution and web-only latency (CANDIDATE / NOT DEVICE ACCEPTED)

- Owner observation: iPhone iOS and Fire HD 8 Android show emojis immediately; the delay is limited to the web app so far. Web-only feedback candidate projects a selected reaction promptly in the existing chat render owner, reconciles with the authoritative Firestore snapshot and rolls back on denial. No change to Firebase service initialization, rules, groups, E2EE, notification, receipt or Outbox authority.
- New cross-platform feature: tap a reaction chip on an authorized **group** message to see which signed-in members attached that emoji. Existing message `reactions` maps UIDs to emojis; the existing group membership projection supplies display names. Unknown/not-current IDs are presented as “Former member” without exposing account IDs. Direct-message chips remain non-interactive.
- Scope: branch-specific isolated candidates for `ios`, `Android`, `main-3` and protected production `main`; no blind cross-branch merges. Source is versioned 1.1.80. These notes are candidate-state only, not proof of release or test completion.
- Required validation: reaction apply/change/remove, multiple authors, unknown former member, malformed emojis, mobile accessible tap + keyboard/hold interaction, direct/group isolation, mixed message attachments, account permission boundaries, Firestore transaction retry, two-device cross-account convergence, offline and error rollback, browser Chromium/WebKit, iOS shell/TestFlight release gates, Android ADM + signing + publisher gates, web exact-SHA Pages/security gates, all 88 release-manifest scenarios and physical iPhone/Fire HD 8/web acceptance.
- **Status: NOT FULLY TESTED.** GitHub Action results must be checked on final source SHA, then the owner must confirm actual devices. Do not claim fully certified from code presence, prior 1.1.79 simulator results or a signed artifact alone.

## 2026-10-25 Toronto — CURRENT TODO after isolated simulator run #40 (no release approval)

- [ ] **FID-EMOJI-20261024 / [GitHub issue #3](https://github.com/willyros01/hermes/issues/3) — OPEN, RELEASE VALIDATION BLOCKER.** [Run #40](https://github.com/willyros01/hermes/actions/runs/40163182169) finished FAILURE. iPhone native: **22 PASS, 1 FAIL**. The group R07 stress test completed its first full six-emoji cycle and 👍/❤️ in cycle 2, but **😂 removal failed in cycle 2**. The group message was already **Sent**. Firestore still stored the owner's 😂 after 50 seconds, and the iPhone still displayed the chip. The programmatic WebView click was received once, the reaction dialog closed, and **no hidden inspector replay/duplicate evaluation was detected**. Do not claim an identified transaction root cause from this evidence. The owner has independently reported intermittent emoji-removal failures on a physical device.
- [ ] **Diagnose the group reaction write, without changing production code yet.** Instrument an isolated simulator test copy to log the setCloudMessageReaction transaction's original value, computed next map, retries, commit/error, and subsequent listener/server state; check possible group receipt/document contention. Repeat iPhone R07, R08, and targeted physical-device/peer checks. A single green rerun must not close issue #3. Run #40 iPhone direct R08 passed all 24 add/remove pairs; Android native **23/23 PASS**, including all 24 group and 24 direct reaction pairs.
- [ ] **Group send interruption — TRUE IN-FLIGHT TEST STILL PENDING.** New R09 passed on iPhone and Android: navigate away after Send, return, and verify exactly one encrypted message remains Sent. **Limitation:** both platforms' messages were *already Sent before navigation*, so this did **not** reproduce an interrupted Queued/Sending Outbox or actual network loss. Build a deterministic local-emulator scenario that verifies the message is pending **before** navigation, backgrounding, or a controlled connection interruption; restore and assert exactly-one delivery, no plaintext, and native Sent UI. The older R07 unsent-message dialog was a test-precondition problem, not proof of a production send defect.
- [ ] **Intermittent iPhone startup:** earlier run #39 N01 failed and N01R recovered; run #40 N01 passed. Preserve the intermittent record; investigate only if it recurs rather than claiming resolved from one pass.
- [ ] **Release gate and physical acceptance remain outstanding.** Complete the unverified items in the **88-scenario** manifest, especially real iPhone/iPad group reaction, pending-send interruption, peer E2EE, biometric/PIN, APNs/ADM, attachments, and offline/reconnect cases. Release validation remains BLOCKED pending evidence and explicit authorization. No release build, TestFlight/APK, live Firebase, or production-branch change is authorized by this simulator work.
- **Run #40 evidence:** [overall report](https://github.com/willyros01/hermes/blob/simulator-evidence/logs/run-40-ad77334/REPORT.md), [iPhone details](https://github.com/willyros01/hermes/blob/simulator-evidence/logs/run-40-ad77334/ios/auth/REPORT.md), [iPhone R07 failure capture](https://github.com/willyros01/hermes/blob/simulator-evidence/logs/run-40-ad77334/ios/auth/28-R07-failure.png), [Android details](https://github.com/willyros01/hermes/blob/simulator-evidence/logs/run-40-ad77334/android/auth/REPORT.md). Test-only harness commit: ad7733429cb1d836294a759dc2a9b4aa358495e6. Historical run #36/#39 failures remain preserved.

## 2026-10-09 — PIN / biometric unlock source correction (no TestFlight)

- `ios` commit `5a6ee14`: `app.js` now serializes PIN verification when the sixth-digit completion callback and Unlock with PIN button are triggered together. Pending verification cannot be duplicated; a failed/timed-out attempt clears the pending flag and re-enables input.
- Earlier `add380f` closes late IndexedDB opens after the PIN-storage timeout and retains biometric adapter ownership.
- Face ID-first UI and fallback behavior are unchanged. Actual iPhone/iPad Face ID, cancelled biometric prompt, incorrect/empty PIN, timeout, background/foreground and repeated attempt tests remain **NOT YET VERIFIED**. No TestFlight build or production backend deployment was performed.

## 2026-10-09 — Non-release PIN storage reliability correction

- `ios` commit `add380f`: `local-security.js` closes an IndexedDB connection that arrives after the bounded eight-second open timeout, avoiding a stranded connection. Consolidated imports from the existing biometric adapter; authentication and unlock ownership unchanged.
- Source fix only: PIN/Face ID real-device regression remains pending. No TestFlight build, live backend deployment, or production `main` modification was authorized or performed as part of this work.

# FIDUNIO / Hermes — Deferred TODO

## SINGLE-BUILD ACTION ITEM — Security, architecture, and release reconciliation (2026-10-09)

**Implementation record (2026-10-09):** Staged `firestore.rules` commits `4b0888f` (deny member create during group deletion) and `1d36df7` (require E2EE v3 for direct message create), **not deployed**, pending emulator rules regression tests and approval.  `ios` commits `692f099` (reject non-E2EE-v3 writes at `sendCloudMessage`) and `900bf4e` (explicit warning prefix on legacy direct-message display). These are source changes only: regression testing, exact-head CI, cross-platform reconciliation, live backend audit, and release readiness remain OPEN. No live Firebase deployment and no production `main` modification.

**Lease and rules-test record (2026-10-09, Claude):** `notification-token-lease.test.mjs` now exists and passes 22/22 locally; three lease defects repaired (bounded logout retry, commit-or-rollback Settings, revoke tombstone against cross-account fallback). Rules tests updated for E2EE-v3-only and the deletion barrier; emulator runs pending in CI. Lease Functions change and staged rules remain NOT deployed. See FIDUNIO-BUILD-CHECKLIST.md 1.1.76 entry.

**Status: IN PROGRESS — ONE COORDINATED VALIDATED BUILD; NOT YET TESTED OR ACCEPTED.** This is one integrated release candidate, not separate phased deliveries. The following items must be addressed and tested together before the candidate is declared ready. Scope initial implementation to `ios` and appropriate nonproduction web branch (`main-3` where available); **do not modify production `main` without explicit approval**. Never deploy live Firebase/Firestore/Functions/IAM/App Check changes without separate explicit approval. Do not bypass legitimate validation gates. No automatic production promotion.

| Finding / issue | Required correction and acceptance evidence |
| --- | --- |
| Direct-message E2EE downgrade / plaintext-capable client write | Require authenticated E2EE v3 ciphertext, IV, KDF version and sender/recipient key IDs at the Firebase write owner; remove plaintext send fallback. Reject malformed/non-v3 outgoing messages. Add negative tests proving no plaintext writes or fallback, plus sender/recipient decryption tests. |
| Plaintext / legacy messages rendered as ordinary secure messages | Do not silently label or display unencrypted content as E2EE. User requires **encryption, not merely a warning**. **For this build only:** display an explicit warning for plaintext/legacy rows (not E2EE), preserve message content and history, and add rendering tests. Historical re-encryption is DEFERRED pending a separately approved design; do not modify/delete existing message records. |
| Historical September 7 plaintext exposure | **Assigned to Claude by user:** read-only count of direct messages lacking E2EE v3, grouped by creation timestamp and conversation, without exposing message bodies; verify affected window and deployment timeline. Count currently UNKNOWN. Do not block unrelated local source investigation on missing direct Firestore connector, but do not certify backend audit green without actual evidence. |
| Firestore plaintext / legacy direct-message create authorization | Prepare stricter rule requiring E2EE v3 only and update emulator rules tests to assert plaintext and v1/v2 creates fail; verify valid v3 writes and receipt updates. **Stage only** until explicit authorization to deploy; coordinate with historical data compatibility. |
| Group member creation while group deletion is underway | Restore deletion-state guard to `/groups/{groupId}/members/{uid}` create rule. Add emulator regression test: member create denied during deletion, valid add allowed before deletion, no accidental change to removal/leave flows. Stage rules; do not deploy live without approval. |
| App Check not enforced on callable/functions | Inventory each function's App Check status, document rollout/compatibility for web and iOS, telemetry, exclusions, emergency rollback, and test matrix. Enforcement is a public-release gate requiring explicit live-deployment approval; do not silently turn on or relax it. |
| `local-security.js` iOS platform detection bypasses biometric adapter | Move platform-specific detection behind the established adapter owner, with unchanged PIN, Face ID, fallback and recovery semantics; add iPhone/iPad/web regression coverage. |
| Production visible version stale (reported 1.1.56) | Reconcile displayed version, release metadata, source SHA, deployed web build and documentation. Correct the release/version owner on an authorized branch; do not modify `main` solely as a side effect of this plan. |
| TestFlight release gate fails to enforce backend-audit policy | Audit workflow triggers and conditions; require explicit **live backend audit GREEN** evidence before TestFlight upload, not merely four CI checks. Prevent uploads from documentation-only/memory-only changes, and make upload eligibility depend on authorized release scope and exact SHA. Add tests proving an absent/failed audit blocks upload. Do not weaken existing four checks. |
| Notification-token lease tests missing from required gates | Identify the lease/revoke/expiry test suite, add it to mandatory exact-head validation or a required dependent gate, and prove a failing lease test blocks TestFlight. Preserve immediate logout revocation and stale-token cleanup contracts. |
| Release marker stale at 1.1.61 | Verify actual release marker filename, current iOS/TestFlight version and build number against exact source SHA; reconcile marker and documentation without inventing an Apple build status or changing production `main`. |
| Documentation / release gates | Update README, hermes-memory, coding/security and release checklists, TODO and test references; execute all required exact-head validation workflows, including negative security regression tests, then a single authorized TestFlight candidate; verify Apple processing and real-device E2EE, PIN/biometrics, group membership, notifications and web compatibility. No claim of completion based only on source inspection or a successful upload. |

**Single-build release criterion:** No candidate is accepted until all applicable code/tests are green on the exact release SHA, historical plaintext exposure and warning-only interim treatment are explicitly documented, all required live backend enforcement changes are approved/deployed/verified or the build is explicitly held from public release, and real-device acceptance is recorded. User approval for this consolidated plan does **not** authorize live Firebase changes or production `main` modifications.


These items are intentionally deferred unless explicitly activated by the user.

1. **Message emoji reactions — DEVICE ACCEPTED / CLOSED 2026-09-12** — implemented in 1.1.43 and accepted on real devices. No composer emoji picker is added because the native keyboard already provides emoji entry. Press-and-hold continues to use the existing single Message actions owner. The action sheet provides six large reactions (👍 ❤️ 😂 😮 😢 🙏) in a spacious 3 x 2 section separated from Delete for Me / Delete for Everyone. One account has at most one reaction per authoritative message; selecting another replaces only that account reaction and selecting the same one again removes it. Reactions sync as bounded message metadata through the central Firebase owner. Firestore reaction rules were deployed successfully with `mr.txt`. The user confirmed the reactions work as expected and both delete actions still work. A minor temporary photo/reaction overlap was observed while some images settle; 1.1.44 reduces photo display footprint on iPhone/iPad and keeps reaction chips below the photo in normal layout flow. Item 1 is device accepted and closed.
2. **Persistence of FIDUNIO on trusted local devices / encrypted vault reconnection — DEVICE ACCEPTED / CLOSED 2026-09-13** — the portable encrypted `.fidunio` whole-account recovery path is accepted on both iPhone and iPad in FIDUNIO 1.1.53. Real-device destructive testing created and preserved the recovery file outside Safari/FIDUNIO, removed the Home Screen installation and browser website data, reinstalled FIDUNIO, signed back into the same account, and restored/imported successfully with the existing six-digit PIN/server recovery authority. Current cloud-authorized message history repopulated from Firestore and normal recovered operation passed. The initial iPhone run exposed an iOS Files chooser defect where the `.fidunio` file was visible but not selectable; 1.1.53 removed only the restrictive browser `accept` filter while leaving all vault cryptographic, UID, keyId, revision, reconciliation, Outbox anti-replay and atomic-activation validation unchanged. No Firebase/backend change was required. Item 2 is closed for the required iPhone/iPad matrix; Fire 8 remains a separate platform follow-up only if explicitly activated.
3. **Administrator-authorized account recovery — DEVICE ACCEPTED / CLOSED 2026-09-12** — implemented in 1.1.45 under Settings → User Administration → selected user → **Start Account Recovery**. Authorization is exact-UID, single-use, revocable, and valid for 30 minutes. The administrator never receives the user's password, PIN, private encryption key, recovery unlock key, messages, or attachments. The existing E2EE recovery owner restores the same account identity. The five recovery functions were deployed successfully after correcting the Firebase Functions codebase-qualified deployment filter. Real-device acceptance passed: the user confirmed recovery completed successfully, reuse of the same recovery authorization failed as required, and administrator revocation also worked. Item 3 is closed.
4. **Mass-delete messages sent by the owner — DEVICE ACCEPTED / CLOSED 2026-09-11** — **Delete My Sent Messages** is available from Direct Chat Info and Group Info. One confirmation starts bounded server pages that select only authoritative `senderUid == authenticated UID` rows, revalidate membership/sender authority per message, remove attachment/group-history/receipt traces through the established deletion owner, and then physically delete the source. `deleteMyMessagesForEveryoneV1` is deployed and ACTIVE. The first direct test exposed a temporary sender-row repaint from an intermediate listener snapshot; 1.1.33 suppresses only server-confirmed IDs in memory until authoritative absence. The user subsequently confirmed the corrected direct path and the group mass-delete path both work. Messages from other senders and queued/failed unsent Outbox rows remain untouched. Item 4 is device accepted and closed.
5. **Delete or archive a conversation from the Messages list — DEVICE ACCEPTED / CLOSED 2026-09-12** — implemented and deployed in 1.1.35. Every direct/group row in the Messages list has the established Conversation actions control. Archive is installation-local and preserves shared history; Delete is permanent for all participants through the sole server callable, with typed `DELETE` confirmation and the existing deletion barriers. `deleteConversationForEveryoneV1` is ACTIVE and the deletion-barrier Firestore rules are deployed. The user explicitly accepted Item 5 as complete on 2026-09-12. Item 5 is closed.
6. **Enforce “Large attachments on Wi-Fi only” — 1.1.42 CORRECTION; PARTIAL DEVICE ACCEPTANCE PASS** — threshold remains **5 MiB**. The 1.1.41 silent-send fallback for unknown network type is rejected. On real iPhone testing with the setting enabled, a **19 MB LTE send correctly produced the unverifiable-network warning; Cancel prevented sending; repeating and choosing Send Anyway deliberately allowed the transfer.** The first LTE override attempt timed out, while the second completed; that timeout is tracked as transport reliability evidence, not a failure of the Wi-Fi-only safeguard. The same 19 MB file over actual Wi-Fi produced the same warning because iPhone Safari does not reliably disclose Wi-Fi versus cellular; choosing Send Anyway completed successfully. This behavior is accepted for iPhone Safari: if Wi-Fi/Ethernet is positively reported, proceed; if cellular/WiMAX or offline is positively reported, wait; if transport is unknown/unverifiable, fail closed and require explicit **Send Anyway**. Cancellation performs no file read, encryption, Outbox staging or upload. Existing attachment/E2EE/Firebase/direct/group/Outbox/receipt/delete/notification/PIN owners remain unchanged. Keep item 6 open only for the remaining direct/group photo/file/audio/video acceptance matrix and related regression checks.
7. **Make “FIDUNIO is installed” actionable** — the Install-panel control must be selectable when FIDUNIO is not installed and must invoke the browser-supported installation flow from that explicit user action. If FIDUNIO is already running from the Home Screen/standalone installation, show the installed state and disable the control. Preserve platform-specific Safari/Android/Fire/desktop handling and keep invitation redemption separate. Do not restore or adapt the rejected 0.9.4.12–0.9.4.15 automatic invite/install code.
8. **Restore the accepted full invitation letter — DEVICE ACCEPTED / CLOSED 2026-09-12** — release 1.1.40 restored the exact accepted subject and full letter from the validated 0.9.5.1 checkpoint and safe 0.9.4.10 stabilization branch. Copy Invitation, Email Invitation and Share use the same restored inviter introduction, assigned role, expiry, clean single-use Join URL, personal/non-forward warning, clean Quick Start Guide URL, guide summary and FIDUNIO sign-off. The user confirmed the invitation is back to its original accepted form. The current serialized invitation owner and invitation/install separation remain authoritative; rejected 0.9.4.12–0.9.4.15 automatic invite/install code remains absent.
9. **Add or remove members in an existing group conversation — DEVICE ACCEPTED / CLOSED 2026-09-13** — Group Info administrator Add Member / Remove uses the established serialized membership and E2EE epoch-rotation authority. Final real-device acceptance passed Add Member, join-time history exclusion, owner member projection, Remove, Re-add, exclusion of messages sent while removed, post-rejoin bidirectional messaging with Sent→Read, explicit Grant Access → From beginning, background return through the six-digit PIN, persistence of granted earlier history, and FCM notification tap → PIN → exact notified group/message routing. The accepted repair chain is 1.1.47 owner projection, 1.1.50 bounded one-copy-at-a-time history-grant writes, and 1.1.51 immediate unlocked render before asynchronous cloud activation. Corrected group rules were already deployed through the successful 1.1.43 full rules deployment. Direct conversations remain exactly two accounts. Item 9 is closed.
10. **Show password while typing — DEVICE ACCEPTED / CLOSED 2026-09-12** — implemented in 1.1.46 with a large **Show password / Hide password** checkbox through one bounded presentation-only owner. The allow-list covers Sign In, Join, secure-messaging password entry, Profile/Change Password, Security, and Administrator-authorized Account Recovery password fields. The owner only switches the DOM input between `password` and `text`; it does not read, store, log, submit, or transform the password. Six-digit FIDUNIO PIN fields remain masked and outside the visibility owner. Real-device acceptance passed: the user confirmed Show/Hide works and the PIN remains protected. Item 10 is closed.

## Administrator-authorized account recovery boundary

- Entry point: Settings → User Administration → selected user → Start Account Recovery, with explicit confirmation.
- Accepted release: **1.1.45**.
- Recovery authorization is bound to exactly one UID, single-use, revocable, and valid for **30 minutes**.
- Owner may authorize eligible User/Admin accounts; Admin may authorize eligible User accounts. No caller may authorize self or the Owner.
- Administrator-visible state is limited to authorization creation, expiry, pending/started/completed/expired/revoked/failed status, initiating administrator, and audit timestamps.
- The administrator never sees or supplies the user's password, PIN, private encryption key, recovery unlock secret, decrypted messages, or attachments.
- The user opens the recovery link, requests/uses the normal Firebase password-reset email, signs in with the new password, and privately enters the existing six-digit PIN.
- The existing recovery/E2EE owner restores the same account key. Recovery does not create a replacement identity, disclose content, change roles/membership, or expand message/history permissions.
- Successful use consumes the authorization. Expired, revoked, reused, wrong-user, or incomplete attempts fail closed.
- Keep **Repair This Installation** distinct: it handles a known password/PIN and matching local identity, while **Administrator-authorized Account Recovery** handles an administrator-approved recovery opportunity.
- `ar.txt` deploys only `createAdminRecoveryAuthorizationV1`, `listAdminRecoveryAuthorizationsV1`, `revokeAdminRecoveryAuthorizationV1`, `startAdminAuthorizedRecoveryV1`, and `completeAdminAuthorizedRecoveryV1` in the `recovery` Functions codebase.
- Real-device closure passed on 2026-09-12: successful recovery, single-use replay rejection, and revocation were all confirmed.

## Item 2 — encrypted installation vault and reconnection design

### Existing foundation and limitation

FIDUNIO already maintains `fidunio-account-vault-v3`, containing per-account snapshots of encrypted application state, encrypted history cache, encrypted Outbox data, device-identity records, and account metadata. This is a useful same-origin/account-switching foundation, but it is not a portable backup. Its AES local-storage key is a separate non-exportable browser `CryptoKey`; some identity metadata is not secret-encrypted; structured-cloned device keys cannot simply be written to a portable file; and clearing the website origin can remove both the live database and internal vault. A direct IndexedDB copy is therefore neither sufficient nor an approved restore format.

### Two-level target

1. **Portable encrypted vault — ACTIVE and DEVICE ACCEPTED in 1.1.53:** allow the user to create one `.fidunio` recovery file containing the encrypted account snapshot plus a securely wrapped Vault Backup Key. It survives icon removal, origin-data loss or reinstall without exposing usable data to possession of the file alone.
2. **Same-device rolling checkpoint — not an independent recovery deliverable:** an internal checkpoint may support safe activation/rollback, but it does not satisfy recovery from origin deletion and is not presented as completion of Item 2.

### Portable contents

Include encrypted application state, encrypted history cache, encrypted Outbox, settings/trusted-peer state, UID, account `keyId` and revision, backup schema and FIDUNIO versions, creation time, and cryptographic integrity/authenticity data. The minimum public envelope may identify format, version and account binding but must not contain plaintext messages, attachments, passwords, PINs, private keys, recovery secrets, drafts or Outbox payloads.

Do not restore Firebase authentication sessions, FCM tokens, biometric credentials, temporary notification routes, device-specific notification installation IDs, stale membership/role authority, or unverified receipt state. Device-bound keys that cannot be safely exported must be recreated and re-registered rather than serialized unsafely.

### Opening authority

Opening a portable vault requires the matching authenticated Firebase UID, the existing six-digit FIDUNIO PIN, and the existing server recovery authority. The file alone and the PIN alone must be insufficient for offline decryption. Restore preserves the same account E2EE identity/keyId; it must never silently generate a replacement identity or expand message/group/history entitlement.

### Single-owner restore and activation

The sole storage/startup owner imports into quarantine and holds the normal application UI closed while it:

1. validates format, supported schema, size bounds and cryptographic integrity;
2. verifies authenticated UID and authoritative cloud `keyId` binding;
3. invokes the established PIN/server recovery boundary to restore the same account identity and unwrap the Vault Backup Key;
4. decrypts and validates the candidate without overwriting live state;
5. compares revisions and refuses to replace newer authoritative identity state;
6. refreshes account status, group membership/history entitlement, deletion state and receipts from Firebase/Firestore;
7. reconciles every restored Outbox ID against authoritative server state so sent/deleted rows are not resent and legitimate unsent rows remain queued;
8. recreates device-specific notification/biometric registrations through their existing owners;
9. atomically activates the verified vault, rereads it, then releases startup; and
10. retains the pre-restore state in quarantine until activation is confirmed, with deterministic rollback on failure.

No listener, renderer, Settings module, service worker or import callback may bypass this serialized activation owner.

### User-facing reconnection cases

- **Icon removed but origin data remains:** detect the verified internal account vault after Firebase sign-in and offer **Reconnect Existing Installation**; no file selection is needed.
- **Website/origin data removed or new installation:** offer **Reconnect from FIDUNIO Vault**, accept the `.fidunio` file, then perform the authenticated PIN/server-controlled restore above.

### Acceptance closeout

The required destructive iPhone/iPad recovery matrix passed on 2026-09-13 in FIDUNIO 1.1.53. Export/import, site-data loss, reinstall, same-account sign-in, file selection, authenticated restore, and normal recovered operation passed on both iOS devices. Permanent repository tests continue to cover cryptographic and ownership failure cases. Fire 8 browser behavior remains an optional platform follow-up if separately activated and does not reopen Item 2.

## Current focus

- Item 2 / portable encrypted recovery vault is DEVICE ACCEPTED / CLOSED on iPhone and iPad on 2026-09-13 in FIDUNIO 1.1.53.
- Item 10 / Show password while typing is DEVICE ACCEPTED / CLOSED on 2026-09-12 after successful real-device Show/Hide testing with PIN masking preserved.
- Item 3 / administrator-authorized account recovery is DEVICE ACCEPTED / CLOSED on 2026-09-12 after successful live recovery, single-use replay rejection, and revocation testing.
- Item 5 / delete or archive conversation is DEVICE ACCEPTED / CLOSED on 2026-09-12.
- Message emoji reactions are DEVICE ACCEPTED / CLOSED on 2026-09-12 after successful rules deployment and real-device confirmation of reaction behavior plus Delete for Me / Delete for Everyone regression checks. 1.1.44 also reduces photo display footprint and reserves reaction layout beneath images.
- Notification tap routing, exact-message priority projection, newest positioning and composer stability are DEVICE ACCEPTED on iPhone and iPad at the FIDUNIO 1.1.24 checkpoint.
- N6 group + multi-device notifications are DEVICE ACCEPTED on FIDUNIO 1.1.29: the user reports cold and warm notification tests passed on both iPad and iPhone with no repeated permission banner.
- FIDUNIO 1.1.30 corrects the sender-side gap where an outgoing bubble could disappear between its first optimistic render and the Sent confirmation. The permanent gate covers listener-snapshot retention, not only source ordering.
- Item 9 / existing-group membership administration is DEVICE ACCEPTED / CLOSED on 2026-09-13. The accepted path includes the 1.1.47 owner-member projection repair, 1.1.50 bounded history-grant writes, and 1.1.51 immediate post-PIN render; add/remove/re-add, history boundary/grant, messaging/receipts, PIN/background return, and FCM exact-message routing all passed real-device acceptance.


## 11. Reply to a message in group chat — 🟡 DEPLOYED DEVICE CANDIDATE

- FIDUNIO 1.1.54 adds **Reply** to the existing group-message press-and-hold action sheet.
- Reply target sender + bounded preview are shown above the composer and inside the resulting reply bubble. When replying to your own message, the composer says **Replying to yourself** while the durable reply descriptor keeps the real sender identity for recipients.
- Reply metadata stays inside the existing encrypted group text payload; no Firebase schema/rules/backend change.
- Disappearing targets are intentionally excluded so quoted content cannot outlive the disappearing source.
- First candidate supports text replies; send or cancel the reply before attaching a file.
- Required acceptance: iPhone + iPad, reply to incoming/outgoing/attachment target, close/reopen persistence, Cancel/draft preservation, reactions/delete regression, Sent→Read, direct-chat unchanged, and FCM exact-message routing.
- **Status:** device acceptance pending.


## 2026-10-09 — Notification sender-name and lease acceptance

Production `main` commit `b57ea951` and native `ios` commit `f586060c` passed their respective GitHub notification validation gates. User device testing confirmed the sender-name preference fix works on both platforms. Each installation stores its own sender-name preference; successful bounded Firestore updates are followed by local preference persistence, and lease renewal carries the preference forward. Do not bypass logout revocation, rotate tokens, or redeploy Firebase rules as part of this documentation update. Pending acceptance: multi-account/offline logout, stale lease cleanup, unexpected multiple-notification inbox prompt, and full cross-platform regression. GitHub TestFlight workflow passed; Apple processing and App Store release are separate states.
