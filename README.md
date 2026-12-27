## FIDUNIO 1.2.0 — voice calls, Step 1 (one-to-one) — 2026-12-27

- Voice calls between two people, iPhone/iPad and Android apps (owner plan CALLS-PLAN.md, 26 Dec). Call button in a chat; calls ring with the app closed or the phone locked (iPhone/iPad: Apple's call screen; Android: FIDUNIO's own call screen).
- End-to-end encrypted: each device has its own call key (Keychain / Android Keystore), vouched for each chat partner; the server and the relay never see call keys or sound.
- Built-in calling engine (Google WebRTC) in the apps; free Cloudflare relay when a direct link is not possible.
- Calls listed in the chat ("Missed call", "Call, 5 min"); plain words for "needs to update FIDUNIO", "needs to open FIDUNIO once", busy, declined.
- Website: the call button says "Calls work in the FIDUNIO app."
- Calls stay hidden until the owner runs the one-time setup script cal.txt (calls switch in system/features).
- Simulator tested: iPhone 47/47 and iPad 9/9 on Xcode 27, Android 54/54.

## FIDUNIO 1.1.93 — who has seen a group message — 2026-12-26

- In a group, press and hold your own message: the menu shows Seen by / Received, not seen yet / Not received yet, by name (owner 26 Dec).
- Simulator tested: iPhone and iPad on Xcode 27, Android 48/48.

## FIDUNIO 1.1.92 — reply photo, faster HELP Save, startup retry — 2026-12-25

- A reply to a photo shows the photo small in its quote; tap it to see it large (owner 25 Dec).
- HELP contacts Save says "Saved." at once; the HELP group and contacts' chats are made right after.
- Opening FIDUNIO retries a passing connection problem by itself (4 tries), plain words only.
- Simulator tested: iPhone 40/40 and iPad on Xcode 27, Android 47/47.

## FIDUNIO 1.1.91 — reply while a picture is open — 2026-12-25

- With a picture open in large view, tapping the message box closes it and brings up the keyboard; a quick reply is sent (owner 25 Dec).
- A HELP group message still "Sending" after 8 s / 20 s reconnects and re-sends at once (a database hiccup held it 40 s+).
- Simulator tested: iPhone and iPad on Xcode 27, Android (incl. a database pause during HELP).

## FIDUNIO 1.1.90 — HELP and sending fixes — 2026-12-24

1.1.89 -> 1.1.90 (owner, 24 Dec). Simulator tested on Xcode 27 (iPhone, iPad) and Android.
- HELP contacts: each new contact's chat is retried until it is made; Settings says plainly who is not reached yet (Jax, 21 Dec).
- HELP message never waits more than 3 s for the location; the location follows in a "My location" card.
- Sending: a message that never left the phone stays Waiting and is retried; plain words only, never the database's own error text.
- Edit works for every version (edit sent as a new encrypted message).
- iPhone: the message box stays above the keyboard.

## FIDUNIO 1.1.89 — profile picture, edit message, online mark, link previews — 2026-12-24

1.1.88 -> 1.1.89 (owner to-do, go given 24 Dec 00:15).

- Profile picture: Settings → Profile → **Choose picture** (photo gallery or Files) or **Take a picture**. The photo is
  fitted automatically (centred, square, 192 px) and kept with the profile; no web link to type. Family members'
  pictures show in the chat list.
- Edit message: press and hold your own text message → **Edit** → Save. Others see the new text and "Edited". The new
  text is encrypted exactly like a new message. Not for photos/files, HELP cards, group replies or disappearing messages.
- Online mark: a green dot on the person in the chat list and "Online" in the chat header while their FIDUNIO is open.
- Edit message and the online mark are switched on from the database (system/features). They stay OFF until the owner
  runs **edp.txt** (new database rules from firestore.next.rules + the switch). firestore.rules (= live) is unchanged.
- Link previews: the iPhone, iPad and Android apps read the linked page themselves and show its title and picture under
  the link (the FIDUNIO server never sees the link). Web app: plain tappable link.
- First HELP with no earlier chat: could not be reproduced in the simulator with one or two contacts (now tested every run).

## 2026-11-28 — HELP documentation and 1.1.88 current-source checkpoint

Current application version is **1.1.88** on production web `main`, native `ios`, and capital-`Android`. `main2` and `main-3` remain retired notices. This documentation update changes no application source, visible version, service-worker shell revision, Firebase deployment, signing or release artifact.

Current user instructions: [illustrated full guide](https://www.cuberoot-systems.com/fidunio/guide/), [quick start](https://www.cuberoot-systems.com/fidunio/quick-start/), and [HELP guide](https://www.cuberoot-systems.com/fidunio/help/). Program reference: [docs/HELP-PROGRAM-DOCUMENTATION.md](docs/HELP-PROGRAM-DOCUMENTATION.md), including function/resource ownership, diagrams, server data boundaries and remaining validation limits. Older records below are chronological history.

HELP setup is Settings → Safety → HELP → Choose HELP contacts → Save (up to five). Messages → HELP → hold two seconds creates the alert. A helper chooses I'm coming; the sender chooses I'm OK now to close it. The big HELP view and ordinary chat use the same encrypted conversation. HELP does not place a telephone call or contact emergency services. Notification availability, sound/Focus, network and location permissions affect behavior; Apple Critical Alerts approval remains pending.

1.1.88 release evidence: web Pages 46079882799 and security 46079884194; iOS TestFlight 46079874858; signed Android APK 46079879409. Cuberoot manifest confirms the Android artifact published on 27 November 2026 at 23:04:06 UTC. Distinguish successful CI/build publication from owner physical-device acceptance; the iPhone probe still records Paste/banner-tap/reachability limitations.


---

## FIDUNIO 1.1.88 — a tapped notification always checks the server for an open HELP — 2026-11-27

1.1.87 -> 1.1.88 (owner real-device test on 1.1.87: HELP arrived while the iPad's FIDUNIO was asleep; the chat
notification, tapped first, opened the regular chat because FIDUNIO's live HELP list had not caught up).

- Any tapped notification first asks the server for open HELP alerts (at most 8 s), then opens the red HELP screen or
  the chat. HELP screen: a photo/video/file in the HELP conversation shows as one word, not raw data.
- Simulator: the owner's case (FIDUNIO asleep, HELP sent, chat notification tapped first -> red screen) passes on
  Android and on the iPhone (real banner tap, FIDUNIO brought to the front from the Settings app).

## FIDUNIO 1.1.87 — HELP notifications open the HELP screen; reminder when notifications are off — 2026-11-27

1.1.86 -> 1.1.87 (owner real-device test 27 Nov: iPad as HELP contact heard nothing; a tapped HELP notification
opened the regular chat).

- Tapping the HELP alarm opens the big red HELP screen (iPhone/iPad, Android, Fire). Tapping a chat notification of a
  HELP that is still going on also opens it; once the HELP is over, chat notifications open the chat as before.
- Google Android: a notification tapped while FIDUNIO was closed is now read at start-up.
- "Turn on notifications to hear HELP." [Turn on] on Messages, for HELP contacts and people with HELP on, while
  notifications are off on that device (no "don't show again"; "Open Settings" when the phone refuses).
- Settings → HELP: "<name> can't hear HELP yet." for a chosen contact whose notifications are off or not confirmed.
- Server (owner ran hl4.txt 27 Nov): rules for the HELP contact look-up and helpReach; on iPhone/iPad each new ring
  replaces the previous HELP notification (apns-collapse-id).
- Simulator tests: notification reminder, Turn on, tapping each kind of notification, HELP arriving while FIDUNIO is in
  the background (iPhone, iPad, Android) and after a restart.

## FIDUNIO 1.1.86 — dark mode fixes, built with Apple's iOS 27 SDK — 2026-11-27

1.1.85 -> 1.1.86 (owner-scheduled build, 27 Nov 04:30).

- HELP hold screen in dark mode (owner, Fire 8): title, hint and back arrow were dark text on a dark background because
  help.css asked for a non-existent `--text` colour (fallback dark). Now uses the app's `--ink`.
- HELP big-screen typing box: white background with dark text in every theme (it was dark-on-dark in dark mode).
- Settings → Abuse Reports highlight: readable in dark mode (dark text on its light highlight).
- iPhone/iPad builds: GitHub's Xcode 27 machine (`runs-on: xcode-27`, iOS 27 SDK), as Apple asks.
- Simulator test: new dark-mode contrast check of the HELP screen.

## FIDUNIO 1.1.85 — Settings opens fast after a restart — 2026-11-26

1.1.84 -> 1.1.85 (owner go 26 Nov 10:24, same test cycle as 1.1.84).

- Slow Settings right after a restart or a long break (owner, long-standing): code-traced cause — every redraw rebuilt the
  whole Settings page and restarted every part's loading, and right after a restart several background jobs (E2EE key
  publish, HELP contacts/alerts, chat-list errors) asked for redraws, so the loading kept starting over. Now a background
  job never rebuilds Settings (only the HELP card refreshes, never while contacts are being ticked); the parts that need
  no server answer are drawn at once, then each server part (account deletion, notifications, safety/abuse reports) loads
  in order, each waited for (serialization guideline). Proven on the iPad simulator: time to fill Settings after a restart,
  1.1.84 vs 1.1.85, and no rebuild while it loads.

## FIDUNIO 1.1.84 — HELP bar on iPad, HELP alarm sound, HELP conversation on the big screen — 2026-11-26

1.1.83 -> 1.1.84 (owner-scheduled build, 26 Nov 08:05). TestFlight (ios), Android APK (Android, Cuberoot website), web (main).

- HELP bar missing on the iPad after a restart or unlock (owner, since the first HELP build): code-traced cause — on the
  two-panel layout a background redraw patched only the open chat and the list and returned, so the HELP bar (outside the
  list) was never drawn when the HELP contacts arrived. Now `render()` also redraws the HELP bar slot on that path
  (`helpOwner.refreshBar()`); proven on the iPad simulator (live arrival + 3 restarts/unlocks, touch nothing).
- "Write a message" on the helper's phone failed ("Conversation could not be started"): `startDirectConversation` rewrote an
  existing chat's member list in the other order, which the rules refuse. An existing direct chat is now opened as it is.
- Option A (owner): the HELP conversation is on the big HELP screen (large messages, one text box, Send, "I'm OK now"); it is
  the same conversation as the regular chat, which shows everything that happened. Typing survives screen changes.
- HELP alarm sound: iPhone/iPad play the bundled 15-second `help_alarm.caf` (server asks for it; Time Sensitive kept);
  Android and Fire use a new "HELP alarm" channel (`fidunio-help-alarm`) with `res/raw/help_alarm` on the ALARM volume.
  Server change = functions only (owner runs the Cloud Shell script).
- Settings: Abuse Reports collapsed (Show reports) and highlighted, with the Safety menu item, when a report is waiting;
  report details load one at a time (serialization guideline). "Install FIDUNIO" removed. "Functional Prototype" removed;
  prototype/test notes removed; long notes and section subtitles shortened.

## FIDUNIO 1.1.83 — PIN record repair, KISS HELP, same-named device modules — 2026-11-25

1.1.82 -> 1.1.83 (owner-authorized rebuild, Willy 24 Nov 22:34). Released to TestFlight (ios), the Android APK (Android branch, published on the Cuberoot website) and the web (main).

Why: on the owner's iPad, 1.1.82 refused the PIN. The device still held its saved key copy but its lock PIN record was gone, and two code paths ignored the owner's recovery design (lock PIN = encryption PIN). The 1.1.82 HELP alert was also judged "half baked, unusable" by the owner.

PIN (lock PIN and encryption PIN stay the same; nothing in Firebase changes):
- `auth-ui-clean.js`: saved key present but no lock PIN record -> password + PIN screen, checked only with `unlockAccountE2EE({uid,password,pin})`; success saves the SAME PIN back with `setLocalPin`; failure stays locked and changes nothing. Never PIN-only, never open without a PIN.
- Password sign-in stays password-only when the PIN record is present (owner, 24 Nov 22:39); it asks the PIN only when the record is missing.
- `app.js` in-app lock: the "Continue to FIDUNIO" path with no PIN is gone; the lock screen reloads into the password + PIN gate.
- `local-security.js queueConfigMutation`: every change is applied to the freshly read stored record, so lock-time / Face ID changes can never write over the PIN.

HELP (KISS, storyboard https://claude.ai/artifact/RKFose2qr6mm1SShgjyWDw): one red HELP bar on Messages; hold 2 s; red "HELP is sent — <names> is being called"; "Write a message" opens the HELP chat (direct chat, or the group "HELP — <name>" for 2+ contacts) where both sides can write; helper sees red "<name> needs HELP" with Open in Maps and "I'm coming"; child sees green "<name> is coming"; "I'm OK now" closes it. Settings → Safety → HELP: contacts list collapsed until "Choose HELP contacts" (like Manage Users). Removed: Protect this account, Sign Out PIN, Test button, picture buttons, note box, 5-second Cancel, Wi-Fi name, banners. Names are always the FIDUNIO profile display names.

Server (needs the owner's Cloud Shell script `hl2.txt`, functions only, rules unchanged): HELP rings every 30 seconds until someone answers or the sender is OK (no limit); body "HELP — <name>", "<name> is OK now". Until `hl2.txt` runs, 1.1.83 works with the 1.1.82 server (re-alerts every 2 minutes, at most 5).

One main program, same-named device modules: `back-platform-adapter.js` (was android-back-platform-adapter.js; Android Back, iOS/web no-op), `app-state-platform-adapter.js` (app left / came back, used by local-security.js), `help-platform-adapter.js` (Android urgent channel, location). Removed: the iOS shell change (FidunioViewController, storyboard class) and the Wi-Fi plugins (iOS Swift, Android Java, wifi-info entitlement). Shared files are byte-identical on ios, Android and main.

Validation: all unit tests on the three branches (only the pre-existing failures: Firestore rules tests need the emulator, build/ios-browser-release on every branch, and the Android-branch pre-existing notification/app-check/platform-boundary tests); simulator probe on the Android emulator and the iPhone simulator (KISS HELP journeys, missing PIN record: wrong PIN stays locked, right password + PIN restores the same PIN). Real-device checks remain with the owner.

Earlier in this series: 1.1.81 (released), 1.1.82 (copy/select text, stickers, Android camera, keyboard GIFs, Android Back, lock grace period, tappable links, first HELP alert) — superseded by 1.1.83 for the reasons above.

## Current documentation snapshot — 2026-10-15 (documentation-only)

**Standing change policy:** Product development is frozen unless the owner explicitly authorizes a build or fix; documentation, analysis, testing records and backups may continue. Documentation edits must not change application code, workflows, Firebase data/rules, signing or release artifacts. Do not trigger a TestFlight or APK build for documentation. Historical notes below remain a record of earlier states, not current authorization.

**Branch boundaries:** `main` = protected web production authority; `main-3` = web reconciliation/functional-parity branch; `ios` = iOS/TestFlight native line; capital-`Android` = isolated Fire/Android native migration. Never conflate `Android` with lowercase `android`, touch `main2` legacy branch, blindly merge platform-specific fixes, or introduce new repositories. The required rule is **functional equivalence, not identical code**: any iOS user-facing behavior change must be evaluated and implemented in `main-3` through its browser/platform-adapter boundary in the same work item, with tests on both branches. One deterministic feature/state owner; preserve E2EE, serialized resource ownership, large readable fonts and high contrast.

**Migration acceptance:** The user-confirmed Fire HD 8 FIDUNIO direct-notification **receipt is PASS (15 Oct)**, after a wrong Firebase `FIDUNIO_ADM_CLIENT_ID` was corrected. The matching Client Secret was already right; post-repair private comparison PASS and Amazon OAuth HTTP 200. Group ADM receipt and notification tap → PIN/biometric → **correct** message have **not** been separately confirmed. The two notification functions share a Firebase backend; avoid broad deployment or claiming cross-platform iOS/web regression PASS without testing. Amazon detailed chronology is documented **only on `Android`**, in `docs/ADM-LIVE.md` and `docs/ANDROID-ACCEPTANCE.md`.

**Documentation reliability:** A passing build, ACTIVE function or file's existence never proves device behavior. Label CI PASS, owner device PASS, FAILED and UNTESTED separately. Keep secrets out of documentation; the OAuth Client Secret shared during diagnosis should be rotated in a separately authorized, low-risk maintenance window after continuity planning. Only the Android branch should describe its app installation steps as current.

---

**This branch:** Fire HD 8 Android/A3L implementation and permanently signed published APK; owner confirmed installed alongside Wire after fixing a conflicting A3L provider authority. Device provider Amazon ADM and eligible lease verified, direct notification receipt PASS. Client ID mismatch diagnosis and live correction are documented in `docs/ADM-LIVE.md`; `docs/ANDROID-ACCEPTANCE.md` keeps explicit pending tap/PIN/deep-link, group push and cross-platform regression tests. Never rerun the earlier `af.txt` repair/rollback blindly. The GitHub Actions Client ID secret was subsequently corrected by owner, without redeploying Firebase. Do not print or commit credentials.

## 2026-10-14 ~21:30 EDT — FIDUNIO Android ADM live handoff (latest)

The owner verified a full, private, versioned backup of both original deployed notification function sources/configurations/checksums at `gs://fidunio-fef13-notify-backup-130339622893/20261015T002242Z`, then deployed ADM support with `adm33.txt`: both existing Gen2 direct/group notification functions are **ACTIVE**, the two ADM sender secrets are mounted, and triggers/service account were preserved. **Do not repeat backup or activation.**

The first physical Fire HD 8 direct-message notification **FAILED**: no notification received despite notifications ON. Fire group and post-deployment web/iOS notifications are NOT YET TESTED/REVERIFIED. Root cause is not proven: inspect actual authenticated `android-adm` token lease and live direct sender/Amazon logs before changing code/Firebase. Signed APK build `38655432189` / artifact `11937041460` is published in Cuberoot metadata under historical `android-fcm-beta` label. Preserve emergency rollback, existing FCM/APNs/Web Push, E2EE, token ownership, blocking and PIN/deep-link routing. All iOS/TestFlight builds frozen; Hermes `main`/`main-3` and Wire remain untouched. The earlier staged/not-deployed paragraph below is retained as rollout history and superseded.

---

## 2026-10-14 — FIDUNIO Android/Fire ADM migration (branch-local)

The `Android` branch contains native Android adapters and a **staged** Amazon Device Messaging backend. Existing `ios`, `main`, `main-3` branch code remains untouched by this Android migration. Both Amazon server OAuth secrets have been placed in Firebase Secret Manager, but the live shared Firebase notification functions **have not yet been deployed** to ADM. GitHub regression tests passed; no real-device Fire notification acceptance is claimed. All iOS branches/builds are frozen. For safe production backup → two-function activation → rollback, see `docs/ADM-LIVE.md`; the backup has **not** yet been verified. Do not promote Android source indiscriminately to other branches.

---

## 2026-10-11 — Mandatory ios/main-3 functional equivalence

**Functional equivalence dictates the code written on `main-3`. Identical source code is not the acceptance criterion.**

After the user-confirmed completion of the current sync, every change on `ios` must be assessed and implemented on `main-3` in the same work item so both versions deliver equivalent functionality. This includes features, fixes, security/privacy behavior, state transitions, error handling and lifecycle behavior. Do not defer the web implementation until a later bulk sync.

Use the existing abstraction/platform-adapter layer: preserve shared feature owners and contracts, and implement browser and native capabilities behind their bounded adapters. The implementation on `main-3` is selected by the required functional outcome, not by copying the iOS patch. Different code or platform presentation is acceptable when it delivers the same operation, result and security guarantees. Do not scatter platform conditionals or create duplicate feature/state/Firebase/E2EE owners.

Native packaging/signing/plugin mechanics may remain iOS-specific, but “native-only” is not an exemption for user-facing behavior. Record the corresponding web behavior or a reasoned no-functional-impact assessment. An unavailable browser capability is an explicit unresolved parity gap; it is not proof of equivalence.

For every iOS change:
- Record the required behavior and the corresponding `main-3` implementation/adapter boundary.
- Preserve one-resource/one-owner serialization, deterministic lifecycle results, large fonts and high contrast.
- Validate the changed functionality and neighboring regressions on both exact branch revisions, including relevant offline/failure/security paths.
- Record branch commits, tests and remaining device checks in the applicable checklist and cumulative `hermes-memory.txt`.
- Do not close the change or claim functional equivalence from source presence, a matching diff, or a green build alone. Device-dependent claims require applicable real-device evidence.

`main` remains the protected production web/shared-backend authority. This rule does not authorize blind merges, production promotion, live Firebase changes or a new release. It supersedes older workflow wording that allowed iOS behavior changes to accumulate before web reconciliation.

**Checkpoint:** the user reported the sync complete on 2026-10-11. Independent functional-equivalence audit remains pending; this documentation update does not certify parity.

## 2026-10-09 documentation reconciliation and direct-message E2EE audit status

- This entry supersedes any interpretation of the 2026-10-04 iOS migration checkpoint as the latest release status; older entries remain historical evidence.
- The current iOS source path in `app.js` calls `prepareAccountDirectMessage` before `sendCloudMessage`, sending `text:""` with the resulting encrypted envelope. The receive path calls `decryptAccountDirectMessage`. `e2ee-account-message-service.js` requires account identities and rejects non-v3 encrypted direct-message rows. These are source observations, NOT proof of deployed device-to-device confidentiality or Firestore ciphertext inspection.
- An external audit has alleged that direct messages are no longer encrypted. Treat this as an OPEN, SECURITY-SENSITIVE VERIFICATION ITEM until the auditor's branch, SHA, file/line evidence and runtime test are reconciled. Inspect all active deployed branches, including production, before concluding whether a regression exists. Do not weaken encryption checks, alter backend rules, or claim this issue resolved based solely on the presence of crypto code.
- Branch scope: this documentation reconciliation is on `ios` only. Production `main` is protected and must not be changed without separate explicit authorization. No Firebase/Firestore/Functions/IAM/App Check changes are authorized by this entry.
- This is documentation-only; it does not certify CI gates, Apple processing, or device acceptance for the resulting documentation commit. Verify exact-head checks after publication.

## iOS migration status — 2026-10-04

FIDUNIO's native iOS migration keeps one shared application with thin platform adapters. The exact 1.1.57 TestFlight parser failure has been traced to invalid executable quote escaping in `settings-lifecycle.js`, which was imported by `app.js` after secure recovery. The 1.1.59 repair candidate removes that defect, parses the complete packaged iOS JavaScript set, and uses bounded Firebase/background/startup/notification adapters rather than separate iOS feature implementations. Repository gates are green on the pre-documentation candidate; real TestFlight acceptance is still required before IOS-AUTH-002/003 are closed.

## FIDUNIO 1.1.59 iOS auth/recovery root-cause checkpoint — 2026-10-04

Exact 1.1.57 TestFlight release commit `b51b3f757a4d13fa7a609a2b11dd21f87220c9ff` contains invalid JavaScript in `settings-lifecycle.js`: the native Notifications placeholder used literal escaped quote delimiters (`\'...\'`) in executable source. `app.js` at that same commit imports `./settings-lifecycle.js`, and 1.1.57 recovery called `startApp() -> import("./app.js")` inside the recovery UI catch. This is source-confirmed evidence for IOS-AUTH-002: successful PIN/E2EE recovery could be followed by a JavaScriptCore/WebKit parser failure during post-recovery application startup, then be displayed as though recovery itself failed. The shared recovery protocol and cryptographic owners remain unchanged.

1.1.57 also wrapped successful Firebase sign-in, account-E2EE binding, and later application startup in one sign-in catch that reset/signs out on any later failure. This is a source-confirmed misclassification mechanism relevant to IOS-AUTH-003, but the defect remains OPEN until real-device TestFlight proves persisted native auth/restart behavior.

Current iOS candidate uses the approved adapter architecture: `firebase-platform-adapter.js` owns bounded Firebase SDK/Auth/App Check bootstrap policy; `background-platform-adapter.js` owns web Service Worker vs native no-op background capability; `startup-platform-adapter.js` owns native startup-failure presentation; and `notification-platform-adapter.js` reports web-push vs native-pending notification capability so Settings no longer branches directly on iOS. No fake `navigator.serviceWorker` is introduced. Native APNs/FCM remains a later adapter implementation.

Repository evidence before this documentation commit: commit `c922255516c6ac3697fbc729ace8df8ce4b7276c` passed Capacitor iOS branch preflight, Chromium and WebKit browser release regressions, and the complete Rebuild Baseline Security Gate through all 108 substantive checks. Documentation changes require a fresh exact-head gate cycle before any TestFlight release marker. IOS-AUTH-002 and IOS-AUTH-003 remain OPEN / DEVICE ACCEPTANCE REQUIRED.

FIDUNIO 1.1.54 GROUP MESSAGE REPLY — 2026-09-13: TODO Item 11 is a deployed device candidate. In an authoritative cloud group, press-and-hold an accepted non-disappearing message and choose Reply. The composer shows the target sender and bounded preview with an explicit cancel control; the outgoing reply carries a versioned reply descriptor entirely inside the existing encrypted group text payload, so Firestore outer schema/rules, group E2EE epochs, Outbox ownership, receipts, notifications, attachments, reactions, deletion and membership authority remain unchanged. Reply-to-disappearing-message preview copying is intentionally disabled so a permanent reply cannot preserve content that is scheduled to disappear. This first candidate supports text replies; attachment sends require sending or cancelling the active reply first. Device acceptance is required on iPhone and iPad before closure.

FIDUNIO 1.1.52 PORTABLE ACCOUNT RECOVERY VAULT — 2026-09-13: TODO Item 2 advances as a complete-recovery deployed device candidate. Settings → Data can create and restore an encrypted `.fidunio` recovery file that survives browser-origin deletion. Opening requires matching authenticated UID, existing six-digit PIN and established server recovery authority. Import reconciles current direct/group access, deleted messages and Outbox IDs; attempted-but-absent sends remain failed and cannot auto-replay. Activation atomically replaces only app state/history/Outbox and rolls back after interruption or failed reread. Auth sessions, PIN verifier, biometrics, FCM tokens/routes and device identity are not restored. No Firebase/backend/rules change is included. Commit `47d864f4a4dd41b1a6b6fe91bb4bc4f290555505` passed full Rebuild Baseline Security Gate `34761472319`; GitHub Pages run `34761471712` succeeded. Destructive iPhone/iPad site-data-loss testing remains required.

FIDUNIO 1.1.51 ITEM 9 DEVICE ACCEPTANCE CLOSEOUT — 2026-09-13: TODO Item 9, add/remove members in an existing group conversation, is DEVICE ACCEPTED / CLOSED. Real-device acceptance passed Add Member, join-time history boundary, owner member projection, Remove, Re-add, removed-period history exclusion, post-rejoin bidirectional messaging and Sent→Read, explicit Grant Access → From beginning, normal background return through the six-digit PIN, persistence of granted earlier history, and a final FCM regression check proving notification tap → PIN → exact notified group/message still routes correctly. The 1.1.50 bounded one-copy-at-a-time history-grant correction and 1.1.51 immediate post-PIN render are accepted. Membership/epoch authority, E2EE, Firestore rules, receipts, notifications, attachments, deletes, Firebase Auth and direct two-account behavior remain unchanged.

FIDUNIO 1.1.51 ITEM 9 PIN/RETURN CORRECTION — 2026-09-13: Real-device acceptance after the successful 1.1.50 From beginning history grant exposed FDA-GROUP-006 on the re-added/history-target member: returning to FIDUNIO and entering the correct local PIN could remain on the disabled unlock screen and appear hung before the final background/PIN test began. Root cause is local presentation ordering: `unlockLocalApp()` set authoritative `state.unlocked=true` but deferred the first unlocked render until the broader serialized app-activation owner completed notification/cloud work. 1.1.51 keeps the same single lock owner but renders immediately after successful local PIN verification, then signals the existing activation owner asynchronously. Membership, granted-history crypto/copies, E2EE epochs, Firestore rules, messaging, receipts, notifications, attachments and Firebase ownership are unchanged. Real-device re-acceptance passed on 2026-09-13, including normal PIN/background return, retained granted history, new group-message delivery, and FCM notification tap → PIN → exact-message routing; Item 9 is DEVICE ACCEPTED / CLOSED.

FIDUNIO 1.1.43 MESSAGE REACTIONS — 2026-09-12: TODO item 1 is implemented as per-message reactions, not a composer emoji picker. The existing 650 ms press-and-hold Message actions owner remains singular and unchanged; its action sheet adds six large reaction choices (👍 ❤️ 😂 😮 😢 🙏) in a spacious 3 x 2 grid, physically separated from Delete for Me / Delete for Everyone to reduce tap errors. One account may hold one reaction per authoritative message; choosing another replaces only that account's entry and choosing the same reaction again removes it. Reactions are message metadata only and do not alter plaintext/ciphertext, E2EE, Outbox, receipts, notifications, attachments, PIN, deletion authority or the long-press lifecycle. `firebase.js` remains the sole Firebase owner and performs reaction changes in a Firestore transaction. Firestore rules allow a direct/group participant to modify only that participant's reaction-map key and only to the six approved values; group join-time source-read boundaries remain enforced, so grant-only historical copies gain no reaction write path. Direct and group Firestore emulator reaction matrices passed before publication. Runtime/cache advance 1.1.42 -> 1.1.43 / `1.1.43-message-reactions`. Root `mr.txt` is the controlled Firestore-rules deployment handoff. Device acceptance remains required before TODO item 1 is closed.

FIDUNIO 1.1.42 LARGE-ATTACHMENT DEVICE CORRECTION — 2026-09-12: Real-device testing on iPhone cellular sent a 19 MB attachment because Safari did not disclose Wi-Fi versus cellular and 1.1.41 Option 2 allowed unknown network type. That behavior is rejected. For >=5 MiB with Settings → Data → Large attachments on Wi-Fi only enabled, unknown/unverifiable network type now fails closed. FIDUNIO warns that Wi-Fi cannot be verified and requires an explicit Send Anyway confirmation before any file read/encryption/Outbox/upload. Positively reported cellular/WiMAX and offline states still wait; positively reported Wi-Fi/Ethernet proceeds. Attachment/E2EE/Firebase/Outbox/receipt/delete/notification/PIN ownership is unchanged. TODO item 6 remains open pending repeat device acceptance.

## FIDUNIO 1.1.41 — large attachments on Wi-Fi only

FIDUNIO LARGE-ATTACHMENT NETWORK PREFERENCE — 1.1.41: TODO item 6 is implemented as a pre-send browser network-policy boundary with an authoritative 5 MiB threshold. When Settings → Data → Large attachments on Wi-Fi only is enabled, attachments smaller than 5 MiB remain unrestricted; large selections wait while offline or when the browser positively reports cellular/WiMAX, proceed on positively reported Wi-Fi/Ethernet, and also proceed when the browser does not disclose network type (the required Option 2 behavior for iPhone/iPad Safari). A blocked selection displays `Waiting for Wi-Fi`, retains only one in-memory pending File, rejects a second attachment selection, and automatically re-evaluates on online/offline, browser connection-type, foreground, or Data-setting changes. The file is not read with `arrayBuffer()`, encrypted, placed into the existing encrypted Outbox, or uploaded until the initial policy allows it. `attachment-send-service.js`, E2EE, Firebase Storage ownership in `firebase.js`, direct/group publication, receipts, deletion, notifications and PIN ownership are unchanged. Runtime/cache advance to 1.1.41 / `1.1.41-large-attachment-network-policy`. The waiting File is intentionally page-memory-only in this candidate; iOS termination/reload requires reselection, and an upload already started is not paused if the network changes mid-upload. Local validation is green: 88/88 non-emulator regression checks and 193/193 JavaScript/module syntax checks pass; the protected `firebase-config.js` remains at blob `b81026dcc07b7374d1f48d0cb094764ce28319bd`, `config-firestore.js` is absent, and whitespace checks are clean. Remote publication/workflow/Pages verification are still required; real-device acceptance remains pending and TODO item 6 stays open.

FIDUNIO 1.1.40 INVITATION DEVICE ACCEPTANCE — 2026-09-12: The user confirmed the restored invitation is back to its original accepted form. TODO item 8 / the full invitation-letter restoration is DEVICE ACCEPTED / CLOSED. The accepted invitation mutation owner and invitation/install separation remain unchanged.

FCM N3 REPOSITORY CANDIDATE — 1.1.1: Deterministic Settings now has a Notifications panel. Permission is requested only from the explicit Enable Notifications user gesture. One installation ID is retained locally; firebase.js remains sole Firebase owner and reads/writes only users/{uid}/notificationDevices/{installationId}. Exact owner-only Firestore rules + emulator matrix are included. Public VAPID configuration remains intentionally empty in notification-config.js pending the controlled Google/Firebase handoff; no live rules or Messaging configuration has been changed. N2 stale attachment-cache regression assertion was made release-agnostic without weakening attachment purge coverage. Disappearing attachments are device accepted across direct photo/file/audio/video and group photo, including reopen anti-resurrection.

### 1.1.0 — FCM N2 ownership foundation

Begins FIDUNIO 1.1 notification work without activating live push: central Firebase owner gains bounded Messaging APIs, with separate pure registration/policy owners and permanent ownership tests. Disappearing attachments from 0.9.9.19 are device accepted across direct photo/file/audio/video and group photo tests.

## 0.9.9.19 disappearing-attachment candidate

Disappearing selection now covers future encrypted attachments as well as text. Server deletion stays behind the existing serialized purge executor/repository: deterministic Storage ciphertext prefix first, Firestore source last after revalidation. Client delete permissions are unchanged. Live Storage IAM + Function redeployment and real-device acceptance are still required.

### 0.9.9.13 group sender-name labels

**Status: DEVICE CANDIDATE.**

0.9.9.13 is a bounded group-chat presentation change. Every group-message row now resolves the sender UID against the already-owned group member projection and shows that member's FIDUNIO display name above the bubble. This includes incoming and outgoing group bubbles. Direct-message bubbles are unchanged. No Firebase schema/rules, group E2EE, receipt, Outbox, disappearing-message, attachment, PIN, or responsive-layout authority changes are included. A permanent baseline gate verifies that sender identity remains carried by the existing group conversation projection and that rendering is group-only. Device acceptance must confirm names on iPhone and iPad and verify direct chats remain unchanged.

# FIDUNIO / Hermes

### Disappearing text activation — 0.9.9.12

**Status: REPOSITORY CANDIDATE; LIVE SCHEDULER DEPLOYMENT REQUIRED.**

The previously visible compose selector had policy, immutable metadata, server eligibility, physical Firestore purge repositories, authoritative local convergence and reconnect anti-resurrection foundations, but no scheduled server owner was deployed. 0.9.9.12 adds the missing scheduled Function owner `purgeDisappearingMessagesV1`. Only newly created text messages explicitly stamped `disappearingPurgeVersion: 1` are discoverable by the scheduler. This is an activation boundary: old pre-activation rows and attachment descriptors are intentionally excluded. The scheduler runs from server time, invokes the existing serialized purge executor/revalidated repository path, and never authorizes deletion from a browser clock. Attachments remain non-disappearing in this activation build until Storage trace deletion can satisfy the source-delete-last contract. Live Firebase rules/Function/IAM remain unchanged until the reviewed deployment handoff is run and verified.

## FIDUNIO 1.1 Message Notifications — authoritative plan

The approved durable design is `FCM-NOTIFICATION-ARCHITECTURE.md`. It governs all future FCM/Web Push notification implementation, testing, deployment, token registration, server notification triggers, service-worker notification handling, and tap routing. FCM must remain a generic wake-up/notification layer; authoritative messages continue to come only from Firestore through the existing E2EE path. The N1 architecture checkpoint changes documentation only and does not enable FCM or change live Firebase configuration.

## 0.9.9.11 iOS recorded-audio MIME normalization

**Status: DEVICE CANDIDATE.**

Real-device 0.9.9.10 evidence: Audio chooser passed, microphone recorder opened correctly, and the camera did not open; after **Stop & Send**, the recorded clip was rejected before send as `Unsupported attachment type`. Source review showed the recorder was passing `MediaRecorder.mimeType` verbatim into the attachment validator. Browser recorder MIME values may include codec parameters (for example `audio/mp4;codecs=...`), while FIDUNIO's attachment authority deliberately validates canonical media types. 0.9.9.11 normalizes only the recorded-audio MIME to the lower-case base media type before constructing the File. It does not accept video MIME as audio and does not change encryption, Storage, Outbox, limits, or recipient handling.

## 0.9.9.10 Audio source chooser and microphone recorder

**Status: DEVICE CANDIDATE.**

Observed on iPhone: tapping Audio invoked a camera/video capture path; the returned video MIME was then correctly rejected by the audio validator as an unsupported attachment type and showed the 25 MB audio limit. The Audio tool no longer uses the generic capture hint. It now opens **Record Audio / Choose Audio File / Cancel**. Record Audio uses microphone-only `getUserMedia({audio:true, video:false})` plus `MediaRecorder`; Choose Audio File opens `audio/*` without any capture attribute. Both sources converge on the same existing attachment validation, encryption, Storage upload, Outbox/publication and receipt path. No Firebase or E2EE authority changed.

## 0.9.9.9z iPhone composer clearance and video source chooser

**Status: DEVICE CANDIDATE — Issue 3.**

The phone chat no longer assumes a fixed 170px composer footprint. After each phone chat render, and whenever the textarea grows, FIDUNIO measures the actual fixed composer height and applies that exact bottom inset to the message area before scrolling to the bottom. Wide/iPad layout retains its prior scroll path and two-pane behavior.

Video now opens a source chooser with **Photo Library**, **Camera**, and **Cancel**. Both choices feed the existing accepted `chooseAndSendAttachment("video", "video/*", capture)` owner, so attachment validation, picker-session locking, encryption, upload, publication, and the 50 MiB video boundary are unchanged.

## 0.9.9.9y — LTE optimistic outgoing-message candidate

Issue 2 is isolated to sender visibility during Wi-Fi → LTE transition. `sendCurrent()` now renders the newly staged outgoing row before awaiting encrypted local Outbox creation or state persistence. Durable send authority, Firebase synchronization, E2EE, receipts, attachments, and responsive layout are unchanged. A permanent regression gate enforces render-before-Outbox ordering and failed-attempt visibility. Real iPhone/iPad LTE acceptance remains required before this issue is closed.

## Storage download CORS repair

If an encrypted attachment uploads successfully but Safari reports `Manifest download failed (storage/unknown): Load failed`, run the root-level `s.txt` script once in Google Cloud Shell with `bash s.txt`. It grants only the FIDUNIO GitHub Pages origin permission to read Storage objects through browser CORS; Storage security rules and authenticated membership checks remain authoritative.

Current device candidate **0.9.9.9x** repairs longer iOS camera capture continuity. The native file input is mounted in the document for the full system-camera session, and FIDUNIO defers its background lock only while that trusted picker is active. Normal locking resumes as soon as the camera returns a file or is cancelled. This prevents a longer recording from losing its browser callback and leaving no message trace.

FIDUNIO is the public product name for the Hermes private-messaging project. This repository contains the web/PWA implementation, Firebase integration, account-authoritative E2EE work, deterministic UI/runtime architecture, and the complete rebuild now in progress.

## Current authoritative state

- Repository: `willyros01/hermes`
- Product name: **FIDUNIO**
- Internal/project name: **Hermes**
- Sole authoritative development/deployment branch: `main`
- Historical rebuild checkpoint branch: `fidunio-complete-rebuild` — read-only; no new work
- Current checkpoint version: **1.1.54**
- Current weighted FIDUNIO 1.0 completion: **96%**
- `version.js` is the only authoritative runtime release-number source.
- GitHub Pages from `main` is the current full Firebase-connected device-test surface.
- The former rebuild-to-main documentation mirror is retired.
- Firebase Cloud Messaging is deferred to FIDUNIO 1.1.
- Firebase App Check production enforcement is deferred to FIDUNIO 1.2 and remains OFF during the first rebuild.

The rebuild is deliberately conservative: previously validated behavior is preserved unless a replacement is fully integrated and validated. The core architecture rule is:

**ONE RESOURCE -> ONE OWNER -> ONE PREDEFINED AREA -> ONE SERIALIZED WRITE PATH.**

## README maintenance rule

This README is the durable human-readable release/build-history ledger for the repository.

Whenever the release number is **incremented, reset, rolled back, or otherwise reassigned**, the same work session must update this README. The update must record the old version, new version, reason for the change, significant implementation changes, rollback/rejection status where applicable, validation evidence, and any important follow-on constraints.

A version-number change is incomplete until all of the following are reconciled:

1. `version.js` contains the intended authoritative release number.
2. `README.md` records the release/reset/rollback and its significant build history.
3. `hermes-memory.txt` records the durable project state and consequences.
4. `FIDUNIO-BUILD-CHECKLIST.md` reflects the true completion state and evidence.
5. Every additional architecture/security/runtime/UI/setup/bug document affected by the change is updated.

Do not create version-numbered replacement README, memory, or setup files. Keep one cumulative root `README.md`, one cumulative root `hermes-memory.txt`, and one reusable root `hermes-setup.txt`.

## Protected files and release discipline

- Never overwrite or regenerate `firebase-config.js`.
- Never overwrite or regenerate `config-firestore.js` if present in the user's workflow.
- Release ZIPs must not include those protected configuration files.
- Do not restore rejected invite/install/icon code from the 0.9.4.12-.15 line.
- Preserve established iPhone single-pane behavior, prominent Back behavior, iPhone wrap-around fixes, and iPad/tablet/desktop two-pane layout.
- Preserve the established navy/teal/gray visual language; do not introduce gold.
- Do not replace real authorization or lifecycle rules with timing fixes, reloads, broad MutationObservers, source rewriting, or duplicate Firebase owners.

## Current security/runtime architecture

### Firebase ownership

`firebase.js` is the sole Firebase SDK/service owner. It owns Firebase Auth, Firestore, Functions access, and App Check client initialization. No second Firebase initializer is permitted.

### Account-authoritative E2EE

The current rebuild uses one durable E2EE identity per Firebase Auth UID rather than treating an installation/device as the durable cryptographic identity.

- Identity algorithm: ECDH P-256.
- Stable account `keyId` independent of device identity.
- Private identity stored only through wrapped encrypted account material.
- Normal wrapper: PBKDF2-HMAC-SHA256, 600,000 iterations, AES-256-GCM.
- Account E2EE PIN: exactly six digits and separate from the local app-lock PIN.
- Recovery restores the same durable identity/keyId and must never silently create a replacement identity.
- Recovery uses exactly three components: verified Firebase account/UID, exact six-digit E2EE PIN, and Google-hosted recovery authority using the protected server recovery secret.
- There is no supplemental verifier, security question, extra PIN, or fourth recovery factor.

### Direct messages

Current account-authoritative direct messages use `e2ee:3` with ECDH P-256, HKDF-SHA256, and AES-256-GCM. Device IDs are excluded from durable decryptability. Legacy `e2ee:1` and `e2ee:2` remain receive/read compatibility only for historical messages.

### Groups

Current account-authoritative group messages use `e2ee:4` and versioned key epochs. Membership changes require an epoch rotation before another message is accepted. A removed or leaving member receives no envelope for the replacement epoch.

Default group history policy is `fromJoin`: a new member receives only the new epoch and cannot decrypt earlier history by default.

Explicit earlier-history sharing is now defined as an administrator-selected starting point/date, including **Beginning of conversation**. The boundary must be enforced cryptographically at message granularity. A grant may not hand the target an old epoch key if that would reveal messages before the chosen boundary.

### Offline behavior

- Firestore is the durable encrypted authority.
- UID-scoped IndexedDB/local cache is rebuildable offline state.
- The encrypted Outbox is temporary pending-send authority.
- A pending Outbox record is removed only after Firestore confirms the write.
- Reconnect/retry paths must be serialized and idempotent.

### Service worker

The service worker is now cache/transport only. It must not rewrite `app.js`, inject runtime semantics, own E2EE, or become a second authority.

## Significant build history

### 0.1-0.4 — UX prototype phase

The project began as a Firebase-free UX prototype. Early work established the conversation list, New Message/New Group flows, group member selection, Group Info, quick compose, Settings, A/A+/A++ text sizing, Auto/Light/Dark appearance, initial offline simulation, and the core group-history privacy rule. FIDUNIO branding and the approved winged-messenger artwork were introduced during this period.

### 0.5 — first durable local build

0.5 moved from pure UI simulation to a functional local PWA foundation. It added IndexedDB persistence, AES-GCM-protected local state, an encrypted persistent Outbox, offline queue survival, app-shell caching, and stable client-generated message IDs.

### 0.6-0.6.5 — Firebase transport and offline hardening

0.6 introduced Firebase Auth, Firestore direct-conversation transport, real live listeners, and real queued cloud delivery.

0.6.1-0.6.5 were driven by real iPad/iPhone failure testing. Important fixes included authoritative Outbox persistence, transaction-completion waiting, cold-start queue reconstruction, foreground listener reattachment, dedicated encrypted history storage, Safari IndexedDB transaction corrections, and the final local-first rule: remote/cache snapshots must never erase locally durable information. Firebase data transport is never service-worker cached.

### 0.7.0-0.7.3 — first direct-message E2EE and version centralization

0.7.0 introduced the first direct-message E2EE foundation. 0.7.1 established `version.js` as the single version authority and consolidated project memory into one root `hermes-memory.txt`. 0.7.2 repaired peer-UID continuity required for encryption. 0.7.3 stabilized live receive/reconnect behavior and became an important transport checkpoint.

### 0.8.0-0.8.1.9 — device identity, security UX, and responsive tablet work

0.8.0 added stable installation device IDs and device public-key publication. 0.8.1 added local contact-key verification/key-change detection. The 0.8.1.x line then concentrated on the visual and responsive experience: 2D color-coded icons, compact attachment tools, iPhone overflow corrections, and the iPad/tablet two-pane layout.

0.8.1.9 was considered essentially complete for that UI generation, with the principal remaining tablet issue being Group Info landscape width treatment.

### 0.9.x — account, settings, receipts, identity continuity, and rebuild preparation

The 0.9.x line expanded account/invitation/settings behavior and exposed architectural weaknesses that ultimately motivated the controlled rebuild.

Important validated checkpoints preserved from this period include:

- **0.9.4.11** — stable pre-invite/install UI behavior, including the prominent iPhone Back fix and iPhone wrap-around fix.
- **0.9.5.1** — Settings lifecycle checkpoint.
- **0.9.5.4** — message receipt checkpoint.
- **0.9.5.7** — prevention of E2EE device-identity proliferation/startup race.

## Rollback and rejected-build history

### 0.9.4.12-.15 rollback — rejected invite/install implementation

The most important product rollback occurred after the stable 0.9.4.10/0.9.4.11 line. Automatic invitation/install/icon work introduced regressions that broke previously working Settings/two-panel iPad behavior and recreated problems that had already been solved.

The user directed the project to stop adapting that implementation and return to the known-good baseline. The recovery path was:

- return to the stable 0.9.4.10 foundation;
- reapply only the small proven iPhone wrap-around correction;
- reapply the prominent Back-button correction;
- establish the resulting stable behavior as 0.9.4.11;
- reject and purge the nonfunctional 0.9.4.12-.15 line;
- rebuild invitation/install integration later from first principles instead of adapting rejected code.

**0.9.4.12-.15 remain rejected and must never be treated as a source of truth or copied back into the rebuild.**

### Recovery architecture reversal — supplemental verifier removed

During the September 2026 rebuild, prototype recovery code/docs had accumulated an additional supplemental verifier. That architecture was explicitly rejected and removed. The durable recovery design is exactly three components: authenticated account/UID, exact six-digit account-E2EE PIN, and Google-hosted recovery authority. Tests and deployment source were reconciled to the three-component design.

### Firebase/App Check ownership reversal — duplicate owner removed

A second App Check/Firebase ownership path briefly violated the single-owner architecture. The extra Firebase/App Check owner was removed, `firebase.js` was restored as the sole Firebase SDK/service owner, and the runtime-authority gate was strengthened so this regression is rejected automatically.

### Hidden service-worker semantics retired

Earlier builds relied on service-worker rewriting of `app.js` to inject E2EE/runtime behavior. The controlled rebuild materialized or superseded those transformations in source and reduced the service worker to cache/transport only. This was not merely cleanup: it removed a hidden second source of application semantics.

### September 5-6 process-integrity reset

A rebuild session exposed the risk of changing code from conversational memory instead of rereading the repository authority. That process was corrected by making repository-first recovery mandatory before consequential changes. Current work must reread the authoritative documents, identify the owner/write path, inspect the actual source, and then modify. A green CI result never overrides a published architecture invariant.

## Complete rebuild — September 2026

The current complete rebuild consolidates the application around deterministic ownership, account-authoritative E2EE, real Firestore authority, serialized writes, and explicit UI lifecycle control.

### Baseline and authority

The initial protected rebuild baseline was created on September 5, 2026. The current authoritative development branch is `fidunio-complete-rebuild`; older baseline branches/checkpoints remain historical rollback references and do not supersede the current branch.

The rebuild deliberately avoids coding from reconstructed memory. `hermes-memory.txt`, `FIDUNIO-BUILD-CHECKLIST.md`, security contracts, runtime ownership maps, lifecycle docs, and bug ledger are mandatory working references.

### Account E2EE and recovery

The rebuild implemented the durable account identity manager, exact Firestore identity schema/rules, direct-message account E2EE v3, recovery server crypto/session controls, client recovery integration, and three Recovery Functions in `us-central1`.

The recovery Functions are live and verified ACTIVE under the dedicated recovery runtime service account. The recovery master secret is restricted to enrollment/completion as designed. App Check enforcement remains OFF.

A parallel PIN-guess race discovered during review was fixed by serializing recovery completion through a Firestore `PENDING -> VERIFYING` reservation before PIN cryptography.

### Direct-message runtime cutover

Raw `app.js` now sends/decrypts new direct messages through the account-authoritative `e2ee:3` runtime/service path. New sends fail closed unless the account E2EE identity is READY. Legacy v1/v2 receive compatibility remains for historical messages.

### Group E2EE and administration

Group account-authoritative E2EE was materialized with `e2ee:4`, per-account epoch envelopes, membership-aware receipts, epoch-aware Outbox retry, and real group conversation integration.

Cloud-backed Group Info administration now includes rename, add member, remove member, and non-owner leave. Membership changes atomically update membership and create the replacement E2EE epoch. Owner removal/leave remains forbidden until a deliberate ownership-transfer design exists.

### Earlier-history grant work

The user approved administrator-selected starting point/date history sharing, including Beginning of conversation. `e2ee-account-group-history-crypto.js` now provides message-granular account-to-account re-encryption so the selected lower boundary cannot be bypassed by disclosure of an old epoch key.

The persistence/runtime foundation is repository-validated, and 0.9.6.8 adds deterministic granted-history conversation projection. A target account can now merge active message-granular grant copies into the normal group conversation without allowing a grant to override an already decryptable ordinary message. The earlier-history runtime and Group Info grant controls are now repository-validated; final responsive Group Info completion and real-device acceptance remain in the allocated 0.9.9.x release-candidate phase.

### 0.9.6.6 bounded wiring repair

A repository-first audit found that `e2ee-account-group-app-integration.js` exposed Group Info administration wrappers without importing the corresponding controller delegates. The defect was repaired in commit `8b72f00744cc4b882c7fb1df0ce48d3959f563ec`, the integration gate was strengthened to check all four delegates, and the checkpoint advanced to 0.9.6.6.

The full Rebuild Baseline Security Gate run **34046337123** passed after that repair. Earlier important green runs include **34011735357** for the hardened recovery/account-E2EE baseline, **34045259037** for real group administration, and **34046083575** for the group-history cryptographic foundation.

## Current first-rebuild completion state

Exactly **96.0 / 100.0 weighted product points (reported as 96%)** of the first complete rebuild acceptance criteria are repository-validated. This deterministic ledger excludes FCM 1.1 and App Check 1.2 work.

Major completed areas include deterministic runtime/Firebase ownership, account E2EE identity/recovery, direct/group E2EE and administration, earlier-history grant UI/runtime, disappearing text and attachment anti-resurrection foundations, encrypted attachment send/receive/offline/lifecycle/purge, invitation-only enrollment, and independent safe install guidance.

Major unfinished first-release areas are the allocated 0.9.9.x release-candidate work: Group Info completion, Direct Chat Info completion, remaining prototype/simulation cleanup, responsive/lifecycle hardening, complete 1.0 repository candidate gate, final docs/package reconciliation, atomic `htest` deployment, real-device acceptance, any acceptance-only stabilization, and 1.0 promotion readiness.

## Disappearing-content requirement

Disappearing content is not a soft-delete feature. When content expires, FIDUNIO must physically purge every application-controlled trace: Firestore message document, ciphertext/plaintext copies, receipts/references, attachment metadata and encrypted blobs/chunks, thumbnails/previews, IndexedDB/history/cache copies, decrypted object URLs/cache, Outbox copies, and app-controlled notification payload/cache records. No per-message tombstone or retained `expired:true` message record is permitted. Stale/offline devices must not resurrect expired content.

History-grant copies are subject to the same rule. If a source message expires, every grant copy/reference that exists only for that message must also be removed.

## Release roadmap

### First complete rebuild

The first rebuild release covers core private messaging, account E2EE, groups, attachments, disappearing content, invitations/install, responsive UI, offline behavior, receipts, and final device validation.

### FIDUNIO 1.1

Firebase Cloud Messaging will be added as a privacy-preserving notification/wake transport. Firestore/E2EE remains message authority. Push payloads must not contain plaintext message or attachment content by default, and Fire OS/non-FCM fallback remains required.

### FIDUNIO 1.2

Firebase App Check production enforcement will be considered only after legitimate supported-device/client/recovery traffic is validated and rollout testing proves that enforcement will not lock out legitimate users.

## Authoritative project documentation

Before consequential rebuild work, read and reconcile the repository documentation appropriate to the task. The central durable references are:

- `hermes-memory.txt` — cumulative project state, decisions, checkpoints, regressions, and next state.
- `FIDUNIO-BUILD-CHECKLIST.md` — authoritative first-rebuild completion ledger.
- `CODING-GUIDELINES.md` — reusable implementation and process rules.
- `architecture-ownership.txt` — resource/module ownership and write-path boundaries.
- `RUNTIME-AUTHORITY-MAP.md` — runtime authority boundaries.
- `DETERMINISTIC-UI-LIFECYCLE.md` — UI navigation/render/lifecycle authority.
- `ACCOUNT-E2EE-FIRESTORE-AUTHORITY.md` — durable account E2EE storage authority.
- `ACCOUNT-E2EE-DIRECT-MESSAGE-FORMAT.md` — direct-message v3 contract.
- `ACCOUNT-E2EE-GROUP-MESSAGE-FORMAT.md` — group-message/history policy contract.
- `E2EE-IDENTITY-LIFECYCLE.md` and `E2EE-RECOVERY-PROTOCOL.md` — identity and recovery contracts.
- `FIRESTORE-E2EE-V1-RULES.md`, `FIRESTORE-GROUP-E2EE-V1-RULES.md`, and emulator-test docs — security-rule authority and validation.
- `BUG-LIST.md` — concise durable defect ledger.
- `DEVICE-ACCEPTANCE-BUGS.md` — critical detailed ledger for real-device acceptance and RC-stabilization defects.
- `REBUILD-BASELINE-AUDIT.md` — baseline keep/remove/audit history.
- `hermes-setup.txt` — reusable setup/deployment/recovery/testing instructions.
- `DISAPPEARING-PURGE-AUTHORITY.md` — disappearing-content physical purge ownership, trace-set, server-time, revalidation, and anti-resurrection contract.

## Development rule

Do not declare a feature complete because code merely exists. A rebuild item is DONE only when it is integrated into the real application and its applicable tests/security gates pass. If a regression is found, the checklist must move backward rather than preserve a false green state.

The README must likewise tell the truth about release history: successful versions, rejected versions, resets, rollbacks, protected checkpoints, and significant architecture changes must remain visible rather than being rewritten out of history.

## FIDUNIO 0.9.6.7 — bounded group-history persistence foundation

Release transition: **0.9.6.6 -> 0.9.6.7**.

- Added exact Firestore schema/rules for explicit group-history grant metadata and message-granular encrypted copies under `groups/{groupId}/historyGrants/{grantId}`.
- Only a current group administrator can create/activate a grant; the target must be another current active group member with the authoritative durable account key.
- A grant begins in `building` state. The target cannot read grant metadata or copies until the grantor explicitly activates it; this prevents partial chunked history from becoming visible during construction.
- Source-message timestamps are rule-bound to retained group messages, and timestamp grants reject copies earlier than the selected lower boundary. `Beginning of conversation` remains supported without disclosing historical epoch keys.
- `firebase.js` remains the sole Firebase owner and now transports opaque grant metadata/copy records in bounded chunks.
- `e2ee-account-group-runtime.js` serializes grant construction, decrypts only source messages the admin can already read, re-encrypts them message-by-message through `e2ee-account-group-history-crypto.js`, and provides target-side grant decryption.
- Runtime and Firestore emulator coverage were expanded for creation, boundary enforcement, activation visibility, outsider denial, and target decrypt.
- Group Info UI remains deliberately disabled for earlier-history sharing until date-selection UI, conversation merge/display, disappearing-content purge/anti-resurrection linkage, and final real-app validation are complete.
- Repository rules changed in this release but **live Firebase rules were not deployed**. Live Firebase remains untouched pending the controlled Firebase handoff.
- Overall first-rebuild estimate remains approximately 65% until the full history-sharing user path and purge linkage are integrated.

### 0.9.6.7 validation and build-process note

The first 0.9.6.7 materialization used a newly added one-shot workflow that GitHub did not register for execution on the same creation push, producing zero-job/failure noise; it was not an application or security-test failure. The materialization was then performed through a previously registered bounded runner. Repository inspection caught a rules-test chronology fixture defect before final validation: the valid group message had been given a fixed timestamp despite the rule requiring `createdAt == request.time`, and the history-grant matrix ran after its target member had been removed. The test fixture was repaired to use the authoritative server timestamp and an isolated restored-member setup for the separate grant matrix.

After temporary materializer/repair files were removed, the cleaned-branch **Rebuild Baseline Security Gate run 34047570212 passed completely**, including Firestore E2EE rules, direct-message rules, expanded group E2EE/history-grant rules, group crypto/runtime/service/Outbox/conversation/controller/integration gates, recovery, App Check ownership, Functions scaffold, and runtime authority/transform gates. This validates the 0.9.6.7 repository foundation; it does not enable the unfinished Group Info history-sharing UI and does not deploy the changed rules to live Firebase.

### 0.9.6.8 — granted-history conversation projection

Release transition: **0.9.6.7 -> 0.9.6.8**.

- Added `e2ee-account-group-history-projection.js`, a pure deterministic projection helper for merging active earlier-history grant copies with ordinary retained group rows.
- Ordinary successfully decrypted group messages remain authoritative; a grant may replace only the undecryptable body for the same source message ID. Duplicate source messages are collapsed and the final projection is ordered by authoritative source time/message ID.
- `e2ee-account-group-conversation.js` now loads active granted history through the existing group runtime/service owner and projects it through the same bounded conversation callback used by `app.js`; no Firebase or crypto ownership moved into the UI.
- Normal Delivered/Read receipts are no longer written for historical ciphertext that the current account cannot decrypt. Explicit granted-history copies are projected without retroactive normal-message receipt mutation.
- The group conversation gate now executes projection behavior, checking deterministic order, deduplication, grant replacement only for undecryptable rows, ordinary-message precedence, and removal of internal decrypt markers.
- Rebuild Baseline Security Gate run `34048452887` passed all substantive steps on the implementation commit.
- This release does **not** enable the Group Info history-grant control. Date/beginning selection and grant creation remain deliberately unavailable until physical disappearing-content purge/anti-resurrection is integrated and validated.
- Live Firebase, `htest`, FCM and App Check enforcement were not changed. Overall first-rebuild estimate remains approximately 65%.

### 0.9.6.9 — authoritative earlier-history source selection

Release transition: **0.9.6.8 -> 0.9.6.9**.

- Removed caller/UI-provided source rows from production earlier-history grant creation. The serialized group runtime now obtains retained encrypted source rows through the bounded group Firebase adapter.
- The adapter reuses `firebase.js`'s sole central group-message subscription owner and waits for a server-backed (`fromCache == false`) snapshot before a grant may be built. Local/app projected rows cannot become cryptographic grant authority.
- Date/Beginning boundaries are applied to those authoritative retained rows inside `e2ee-account-group-runtime.js`; tests prove forged caller rows cannot change either the selected source message or the lower-bound decision.
- Production grant IDs are now generated inside the group runtime with `crypto.randomUUID()`. The bounded controller/app-integration bridge accepts only group ID, target UID and boundary intent; it does not accept ciphertext/source rows or own Firebase/crypto.
- Rebuild Baseline Security Gate run `34048905157` passed every substantive step on the source-authority/intent-bridge implementation.
- Group Info still does not enable the earlier-history action. Physical disappearing-content purge/anti-resurrection remains a prerequisite before the control can be exposed to users.
- No live Firebase deployment, no `htest` deployment, no FCM activation and no App Check enforcement change. Overall first-rebuild estimate remains approximately 65%.

### Disappearing-content timer semantics — September 6, 2026

The product decision for disappearing messages is fixed-time-after-read for both direct and group messaging. Each recipient account starts its own timer from its first authoritative Read event. In a group, one member reading does not start other members' timers. Recipient-local visibility/cache must expire independently, while the shared Firestore source can be physically deleted only after all applicable recipient read windows have elapsed or those recipients are no longer entitled to the message. Final purge remains trace-free and includes grant copies/references and attachments.

### 0.9.6.10 — immutable first-Read authority foundation

Release transition: **0.9.6.9 -> 0.9.6.10**.

- Added `disappearing-content-policy.js` as the pure decision owner for recipient expiry and group shared-source purge eligibility. It owns no Firebase, DOM, cryptography, storage, timer, or deletion path.
- Direct-message receipt rules now allow only the recipient to advance `sent -> delivered` or the first `sent/delivered -> read`. The first Read requires a server-backed `readAt == request.time`; repeat Read updates cannot move that timestamp.
- Group receipt records now use a state-sensitive exact schema: Delivered has `uid,state,updatedAt`; Read additionally has immutable server-backed `readAt`. A group member can mutate only that member's own receipt.
- `firebase.js`, still the sole Firebase SDK/service owner, now serializes direct and group receipt mutations with Firestore transactions. Repeat Read is a no-op and `markCloudConversationRead()` delegates through the same authoritative direct receipt path.
- Emulator tests cover sender denial, missing `readAt`, first Read success, repeat-Read timestamp denial, group per-account isolation, and ciphertext-tamper denial. A dedicated source/ownership gate checks the transactional first-read write paths and is part of the normal security gate.
- This release establishes timer-start authority only. It does **not** yet physically purge messages, history-grant copies, receipts, local cache, Outbox traces, attachments, or stale-device material. Purge execution and anti-resurrection remain IN PROGRESS.
- Repository Firestore rules changed but were **not deployed to live Firebase**. `htest` was not touched; FCM remains deferred to 1.1 and App Check enforcement remains OFF/deferred to 1.2.
- Overall first-rebuild estimate remains approximately 65%.

### 0.9.6.11 — user-selected disappearing duration policy

Release transition: **0.9.6.10 -> 0.9.6.11**.

- Product decision: the user chooses the disappearing duration rather than FIDUNIO forcing one universal duration.
- The pure `disappearing-content-policy.js` owner now defines one canonical per-message metadata field, `disappearAfterSeconds`, with `off` represented by absence of that field.
- A disappearing duration is normalized to an exact integer number of seconds. Current policy bounds are 1 second through 31,536,000 seconds (one year).
- UI presets or conversation defaults may be added later for convenience, but they are not authority. Each sent disappearing message must persist its resolved immutable duration so changing a later preference cannot retroactively alter an already-sent message's expiry window.
- Expiry still starts from the recipient account's immutable server-backed first `readAt` established in 0.9.6.10. In groups, each recipient has an independent first-Read clock.
- This checkpoint defines and gates duration-selection semantics only. Message-schema persistence/rules, physical purge, local/offline convergence, attachment purge, anti-resurrection, and final UI remain unfinished.
- No live Firebase deployment, no `htest` deployment, no FCM activation, and no App Check enforcement change.
- Overall first-rebuild estimate remains approximately 65%.

### 0.9.6.12 — immutable outer disappearing-message metadata

Release transition: **0.9.6.11 -> 0.9.6.12**.

- `disappearAfterSeconds` is now carried as optional outer message metadata for current account-authoritative direct (`e2ee:3`) and group (`e2ee:4`) sends. It is deliberately not part of either exact cryptographic envelope.
- The central `firebase.js` owner normalizes the user-selected duration and writes it only when disappearing content is enabled. The accepted range remains 1..31,536,000 seconds; absence means off.
- Direct encrypted Outbox records preserve the resolved duration across offline/reconnect. Group Outbox/runtime/service/controller/integration similarly preserve and forward the resolved duration while re-encrypting only ciphertext when epochs change.
- Firestore Rules accept only the bounded optional integer and receipt transitions cannot mutate it because existing receipt diff constraints remain authoritative.
- Direct/group emulator matrices now cover valid duration, zero/over-max/non-integer rejection, and direct receipt mutation denial. A dedicated source gate verifies metadata ownership and that crypto-envelope modules remain untouched.
- This checkpoint still does not implement physical deletion. Purge ownership, deletion authorization, grant-copy/attachment/local-cache purge, and stale-client anti-resurrection remain prerequisites before user-facing disappearing controls or earlier-history controls are enabled.
- Repository rules changed but are not deployed to live Firebase. `htest` remains untouched; FCM remains deferred to 1.1; App Check enforcement remains OFF/deferred to 1.2.
- Overall first-rebuild estimate remains approximately 65%.

### 0.9.6.13 — deterministic purge-eligibility policy

Release transition: **0.9.6.12 -> 0.9.6.13**.

- Cleaned 0.9.6.12 Rebuild Baseline Security Gate run `34052064381` passed every step after the bounded group app-integration assertion was updated to recognize the new outer-duration argument.
- Added pure `disappearing-purge-policy.js`. It owns only deterministic purge eligibility and performs no Firebase, Admin SDK, local-storage, timer, UI or deletion writes.
- Direct disappearing source purge becomes eligible only after its sole recipient has an authoritative first Read and that message's immutable `disappearAfterSeconds` window has elapsed.
- Group final-source eligibility is derived from the source epoch's member set, excluding the sender, intersected with members who remain entitled now. A later-added member outside that source epoch does not become a retroactive retention blocker; a removed member no longer blocks final purge.
- Every still-entitled original recipient independently blocks final group-source purge until that recipient has Read and the recipient-specific duration window has elapsed. An unread still-entitled original recipient therefore keeps the source.
- A history grant cannot extend the lifetime of a disappearing source. Grant copies remain subordinate traces and must disappear when the source becomes purge-eligible.
- Production deletion authorization must use server-side time. A device clock is never sufficient authority for cloud purge.
- This is a decision/policy foundation only. No delete rules, scheduled server purge, local cache purge, attachment cleanup or stale-client anti-resurrection executor is enabled yet.
- Live Firebase and `htest` remain untouched; FCM remains deferred to 1.1; App Check enforcement remains OFF/deferred to 1.2.
- Overall first-rebuild estimate remains approximately 65%.

### 0.9.6.14 — serialized purge-executor authority

Release transition: **0.9.6.13 -> 0.9.6.14**.

- Added `DISAPPEARING-PURGE-AUTHORITY.md`, the binding single-owner contract for future physical deletion. The contract explicitly forbids browser/client delete rules, per-message tombstones, and device-clock deletion authority.
- Added `disappearing-purge-executor.js` as the single serialized purge coordination owner. It consumes the already-authoritative pure direct/group purge decisions, owns no Firebase/Admin SDK, and can reach physical deletion only through one injected repository interface.
- The executor requires an explicit server-time provider, one opaque repository `basis` for every evaluation, and a commit result that confirms physical deletion. Ineligible sources never enter the mutable delete owner.
- The future server repository must re-read/revalidate the basis inside its transaction/precondition path. A stale basis fails closed and is not automatically retried from stale state; a later evaluation starts a new read/decision cycle.
- One executor instance serializes direct and group purge attempts. This queue is supplemental; cross-instance correctness remains a required server transaction/precondition responsibility.
- Added `disappearing-purge-executor.test.mjs` and normal security-gate coverage for eligible direct commit, unread retention, per-recipient group blocking, removed-member handling, stale-basis fail-closed behavior, serialization, and explicit server-time authority.
- This checkpoint still does **not** physically delete Firestore/Storage/local traces and does not add a scheduler or new Cloud Function. The next implementation boundary is the dedicated server repository/adapter that enumerates and atomically/reliably deletes source + receipts + history-grant copies/references, followed by local cache/Outbox anti-resurrection and attachment cleanup.
- Live Firebase and `htest` remain untouched; no delete rules were opened; FCM remains deferred to 1.1; App Check enforcement remains OFF/deferred to 1.2.
- Overall first-rebuild estimate remains approximately 65%.

### 0.9.6.15 — server Firestore purge repository foundation

Release transition: **0.9.6.14 -> 0.9.6.15**.

- Clean 0.9.6.14 Rebuild Baseline Security Gate run `34053227630` passed every step, including the serialized purge-executor gate.
- Added server-only `disappearing-purge-firestore-admin-adapter.mjs`. Firebase Admin Firestore is injected; the adapter does not initialize/import a competing Firebase SDK owner.
- Direct purge reads the authoritative direct conversation/message, derives the non-sender recipient, and binds an opaque purge basis to Firestore snapshot update times. Eligible direct source deletion is a Firestore transaction that re-reads the same authority and deletes the message only if the basis is unchanged. A stale basis fails closed; an already-absent source is idempotent success.
- Group purge reads the source message, exact source epoch membership, current group entitlement membership, and per-account receipts into one opaque update-time basis. This is sufficient for the existing pure group eligibility policy without making the adapter a second policy owner.
- Group physical deletion deliberately remains fail-closed with `GROUP_PURGE_TRACE_DELETE_NOT_READY`. The source will not be removed until history-grant copy/reference cleanup and receipt deletion can be coordinated without leaving FIDUNIO-controlled traces.
- Added `disappearing-purge-firestore-admin-adapter.test.mjs` and normal gate coverage for direct basis/read/delete/idempotency/stale rejection, group authority reads, server-only SDK ownership, and the explicit group fail-closed boundary. Rebuild Baseline Security Gate run `34053462019` passed all steps on the implementation/gate commit.
- This is repository-only. No scheduled purge Function was added or deployed, no client delete rule was opened, live Firebase and `htest` were untouched, FCM remains deferred to 1.1, and App Check enforcement remains OFF/deferred to 1.2.
- Next secure slice: materialize group history-grant trace planning/reconciliation and receipt deletion so a group source can be physically removed only after subordinate traces are safely handled; then add UID-scoped local cache/Outbox anti-resurrection convergence.
- Overall first-rebuild estimate remains approximately 65%.

### 0.9.6.16 — group history-grant purge trace planning

Release transition: **0.9.6.15 -> 0.9.6.16**.

- Clean 0.9.6.15 Rebuild Baseline Security Gate run `34053702432` passed every step before this slice.
- Added pure `disappearing-group-grant-trace-plan.js`. It owns only deterministic reconciliation of group earlier-history grant metadata/copies when one disappearing source is removed; it has no Firebase/Admin SDK, storage, UI, timer, crypto or delete ownership.
- A matching grant copy is planned for deletion. If it was the grant's only copy, the grant metadata is planned for deletion. If retained copies remain, the plan recomputes `totalCopies`, `firstSharedMessageId`, and `firstSharedAt` from the earliest still-retained source rather than leaving stale grant metadata.
- The planner fails closed when grant metadata and actual copy count disagree, a copy belongs to another group/grant, or duplicate source copies exist. A partially written/building grant therefore blocks final source purge until its trace set becomes internally consistent or is handled by a later cleanup owner.
- `disappearing-purge-firestore-admin-adapter.mjs` now reads history-grant metadata and copies as part of authoritative group purge state, includes their Firestore update times in the opaque purge basis, and returns the pure grant trace plan to the serialized executor path.
- Group source deletion remains deliberately fail-closed. This checkpoint does not yet perform receipt/grant/source mutation because a race-safe grant-creation barrier and one transaction/precondition commit path must exist first.
- Added dedicated planner tests plus repository integration tests. Rebuild Baseline Security Gate run `34054137154` passed all steps including the new group grant trace plan and Firestore purge repository gates.
- No live Firebase rules/functions/deletes, no `htest` deployment, no client delete permission, no App Check enforcement change, and no FCM activation.
- Next secure slice: bind new history-grant creation to the group authority update-time so concurrent grant creation invalidates a purge basis, then materialize one revalidated group commit that deletes receipts, source grant copies/reconciles grant metadata, and finally deletes the source without partial trace loss.
- Overall first-rebuild estimate remains approximately 65%.

### 0.9.6.17 — history-grant purge barrier

Release transition: **0.9.6.16 -> 0.9.6.17**.

- Clean Rebuild Baseline Security Gate run `34054522196` passed every substantive step on the cleaned barrier implementation, including the group emulator matrix and dedicated history-grant purge-barrier gate.
- New earlier-history grant creation now atomically updates the authoritative group `updatedAt` in the same Firestore transaction that creates the building grant. The grant and group touch share one `serverTimestamp()` authority.
- Firestore Rules now require `historyGrantBarrier(groupId)`: a grant create is accepted only when the same write changes exactly group `updatedAt` to `request.time`. A standalone grant create is denied.
- This closes the purge-basis phantom-grant race: group purge basis already includes the group document update time, so a concurrent new history grant invalidates/retries the purge transaction rather than escaping the previously observed grant/copy trace set.
- Idempotent retry of an already-existing matching building grant does not create another barrier write.
- Added `group-history-grant-purge-barrier.test.mjs` plus emulator coverage proving missing barrier denial and atomic barrier success.
- Group physical purge remains deliberately fail-closed. The next repository slice is the one revalidated group commit that removes receipts, affected grant copies, deletes/reconciles grant metadata, and only then removes the source.
- Repository Firestore Rules changed, but **no live Firebase rules were deployed**. `htest` remains untouched; App Check enforcement remains OFF; FCM remains deferred to 1.1.
- Overall first-rebuild estimate remains approximately 65%.

### 0.9.6.18 — history-copy purge barrier

Release transition: **0.9.6.17 -> 0.9.6.18**.

- Clean Rebuild Baseline Security Gate run `34054991773` passed every substantive step after the history-copy barrier materialization and temporary-workflow cleanup.
- `writeCloudGroupHistoryGrantCopies` now uses one `serverTimestamp()` for each non-empty new-copy chunk and atomically updates parent-group `updatedAt` in the same Firestore batch as those new copy documents.
- Firestore Rules require the existing `historyGrantBarrier(groupId)` for history-grant copy creation. A standalone history-copy write is denied; a valid copy write must be accompanied by the exact parent-group `updatedAt == request.time` touch.
- This closes the remaining purge-basis phantom-copy race for building grants. The group purge basis already includes the group document update time, so any newly written grant copy invalidates/retries a concurrent purge before final deletion.
- Idempotent retry that finds every requested copy already present performs no group touch and no duplicate write.
- Added `group-history-copy-purge-barrier.test.mjs` plus group emulator tests proving standalone copy denial and atomic barrier success.
- Group physical deletion remains fail-closed. With new-grant and new-copy creation now basis-visible, the next secure repository slice is the bounded revalidated group trace commit: receipts + affected grant copies + grant metadata reconciliation/deletion + final source delete.
- Repository Firestore Rules changed only; **no live Firebase rule deployment** occurred. `htest` remains untouched; App Check enforcement remains OFF; FCM remains deferred to 1.1.
- Overall first-rebuild estimate remains approximately 65%.

### 0.9.6.19 — group receipt purge barrier

Release transition: **0.9.6.18 -> 0.9.6.19**.

- Clean Rebuild Baseline Security Gate run `34055638377` passed every step, including the new group receipt purge barrier and expanded group Firestore emulator matrix.
- New encrypted group messages now begin with `receiptRevision: 0` as outer non-cryptographic purge-concurrency metadata.
- Every actual group Delivered/Read receipt mutation is serialized in the existing Firebase transaction with the parent message and atomically advances `receiptRevision` by exactly one.
- Firestore Rules permit a parent group-message update only for that exact +1 revision and only when the caller's receipt in the same atomic request has `updatedAt == request.time`. Receipt create/update likewise requires the matching parent revision barrier.
- Repeat Delivered/Read no-ops do not advance the revision. Ciphertext, epoch, sender, disappearing duration and all other message authority remain immutable.
- This closes the orphan-receipt race: a newly created or advanced receipt necessarily changes the parent message already included in the server purge basis, forcing stale purge plans to retry.
- Group physical deletion remains fail-closed pending the bounded server trace commit and local/offline anti-resurrection work.
- Repository Firestore Rules changed only; **no live Firebase deployment** occurred. `htest` remains untouched; App Check enforcement remains OFF; FCM remains deferred to 1.1.
- Overall first-rebuild estimate remains approximately 65%.

### 0.9.6.20 — atomic group physical trace commit

Release transition: **0.9.6.19 -> 0.9.6.20**.

- The server-only disappearing purge Firestore repository now materializes the previously fail-closed group commit path.
- Final group purge re-reads group, source message, source epoch, all message receipts, all history-grant metadata and all grant copies inside one Firestore transaction, recomputes the complete trace plan, and rejects any stale basis before writes.
- An eligible commit physically deletes every observed message receipt, every subordinate history-grant copy for the source, any grant made empty by that removal, reconciles retained grant metadata, then deletes the shared encrypted source in the same atomic commit.
- The existing 0.9.6.17-.19 grant/copy/receipt barriers make permitted concurrent browser writes basis-visible; a concurrent change therefore aborts/retries rather than creating an orphan trace.
- Browser/client delete authority remains closed. No tombstone or `expired:true` record was introduced.
- This checkpoint does not add a scheduler and does not yet complete local IndexedDB/Outbox/object-URL/notification anti-resurrection convergence or attachment purge.
- No live Firebase deployment occurred. `htest` remains untouched; App Check enforcement remains OFF; FCM remains deferred to 1.1.
- Overall first-rebuild estimate remains approximately 65%.

### 0.9.6.21 — local anti-resurrection decision foundation

Release transition: **0.9.6.20 -> 0.9.6.21**.

- Added `disappearing-local-convergence.js` as a pure decision owner for local disappearing-message convergence after authoritative cloud absence.
- Only a message explicitly known to have been server-backed, carrying valid disappearing metadata, and absent from an authoritative server-backed snapshot can be planned for local cache/Outbox removal.
- Cache-only absence, offline cold-start incompleteness, device time, and never-server-backed queued work cannot authorize local purge.
- The planner emits physical-removal IDs only and creates no tombstone or `expired:true` record.
- Added focused tests and the planner to the normal Rebuild Baseline Security Gate.
- This checkpoint deliberately does not yet wire IndexedDB mutation into `app.js`; persistent cross-restart Outbox suppression, group projection metadata, object URLs, attachments and notification traces remain unfinished.
- No live Firebase deployment occurred. `htest` remains untouched; App Check enforcement remains OFF; FCM remains deferred to 1.1.
- Overall first-rebuild estimate remains approximately 65%.

### 0.9.6.22 — UID-scoped local physical purge wiring
Release transition: **0.9.6.21 -> 0.9.6.22**. `app.js`, the existing owner of live application state, encrypted Outbox and encrypted history cache, now has one serialized UID-guarded local purge path. The path physically removes planned message IDs from in-memory message state, encrypted history records and matching Outbox records, then persists the cleaned state. Restored queued messages retain `disappearAfterSeconds` and are explicitly `serverBacked:false`; no tombstone/`expired:true` record is created. A pure local-storage plan and focused gate test were added. Authoritative snapshot invocation remains allocated to 0.9.6.23, so this build does not let cache-only absence trigger purge. Full Rebuild Baseline Security Gate `34058248816` completed SUCCESS, including the dedicated local physical purge wiring step and all protected baseline gates. No live Firebase or htest change.

## 0.9.6.23 — authoritative direct/group projection convergence

Runtime version advanced from **0.9.6.22** to **0.9.6.23** because the server/cache projection boundary is now wired into both direct and group message projections.

Significant changes:
- `disappearing-authoritative-projection.js` is the pure server-vs-cache projection decision owner. A cache snapshot can merge but cannot authorize purge; a server-backed snapshot marks observed rows `serverBacked:true` and can plan physical removal of previously server-backed disappearing rows that are now absent.
- `app.js` invokes the existing serialized active-UID local physical purge owner before committing an authoritative direct/group projection, including matching encrypted Outbox removal.
- Direct and group projections preserve `disappearAfterSeconds`; legitimate never-server-backed queued work survives authoritative snapshots.
- Group snapshot metadata is propagated through the existing group conversation owner. Earlier-history grant reads now require server reads so a stale cached grant copy cannot be treated as authoritative after server purge; offline/cache projections preserve the already encrypted local projection rather than gaining delete authority.
- No tombstone, `expired:true`, client-clock purge authority, competing Firebase owner, service-worker semantic owner, live Firebase deployment, or htest deployment was introduced.

Validation: full `Rebuild Baseline Security Gate` run **34059145963** completed **SUCCESS**, including the permanent `Disappearing authoritative projection convergence` step and all prior E2EE/rules/recovery/runtime gates.

Rollback/rejection status: no validated checkpoint was rejected or rolled back. The historical rejected 0.9.4.12–0.9.4.15 invite/install implementation remains excluded.

Follow-on constraint: 0.9.6.24 owns cold-start/restart/reconnect ordering proof. In particular, an authoritative server snapshot must converge/purge stale server-backed disappearing traces before any reconnect Outbox replay can recreate them. The existing reconnect retry timers are not accepted as purge authority and must not be used as a semantic rescue mechanism.

### 0.9.6.23 final grant-source authority strengthening
Final review caught and closed a subtle group-history resurrection boundary: a grant-only projected copy is not proof that its original source message still exists. `e2ee-account-group-history-projection.js` now marks ordinary retained source rows `authoritativeSource:true` and grant-only rows `authoritativeSource:false`; `disappearing-authoritative-projection.js` excludes grant-only rows from authoritative source-presence IDs and suppresses a grant-only row when authoritative source absence plans that disappearing ID for purge. The permanent projection and group-conversation gates cover this distinction. Full baseline security gate `34059145963` passed on the strengthened implementation. Live Firebase and `htest` were not touched.

### Mandatory build reallocation after 0.9.6.23
Repository review reconfirmed the known 0.9.6.20 omission: group physical purge still lacks an explicit conservative transaction write-count ceiling. Per the pre-allocation rule, this security repair is allocated **before implementation** as 0.9.6.24. The previous 0.9.6.24–0.9.6.29 work shifts to 0.9.6.25–0.9.6.30. The weighted denominator remains 100: 0.9.6.24 receives 0.5 point and restart/reconnect 0.9.6.25 receives 0.5 point; later shifted builds retain their prior points. Current earned completion remains 69%.

### 0.9.6.24 bounded group-purge transaction writes
The known 0.9.6.20 write-limit omission is closed. `disappearing-purge-firestore-admin-adapter.mjs` now computes the complete group purge transaction write count before scheduling any mutation and caps it at 400. Exactly 400 writes are accepted; 401 fails closed with `PURGE_TRACE_TOO_LARGE` and zero scheduled writes. Oversized traces remain intact for a future safe lease/chunk design; there is no source-first chunking, tombstone, browser delete permission, or live Firebase change. Full baseline security gate `34059468538` passed. Runtime version is 0.9.6.24. Weighted ledger is 69.5/100, reported as **70%**. Next allocated build is 0.9.6.25 restart/reconnect stale-client anti-resurrection proof.

### 0.9.6.25 restart/reconnect replay barrier — IN PROGRESS
Runtime version is now **0.9.6.25**. `disappearing-reconnect-recovery.js` is the pure restart/reconnect Outbox decision owner. `firebase.js` remains the sole client Firebase owner and now exposes explicit server-only direct/group source-ID probes; `app.js` remains the sole local mutation/controller owner and serializes reconnect reconciliation before any cloud/group Outbox replay. Server-present Outbox IDs are treated as already accepted, prior-server-backed disappearing IDs that are authoritatively absent are physically purged before retry, and only never-server-backed absent work may replay. Cache-only absence and client time remain non-authoritative; no tombstone is created. Full baseline security gate **34060082292** passed on head `cb05fadc749fd42cdbbccc64fc3bb1972b854d41`.

The build is deliberately **not** marked repository-validated for the 1.0 ledger because one exact crash/idempotency boundary remains unresolved: if Firestore accepts a send and the browser crashes before the Outbox is deleted or any durable `serverBacked:true` observation is recorded, then the source later expires and is physically purged before that device returns, restart state is indistinguishable from genuinely never-sent queued work. A per-message tombstone/accepted-ID registry would violate the current trace-free rule; delaying purge until sender acknowledgement can violate disappearance semantics; a durable per-device/replay-channel high-water mark may solve replay but would intentionally retain non-content anti-replay state caused by expired traffic and therefore needs an explicit architecture/privacy decision before adoption. The contract records `postCommitPreObservationCrashGapClosed:false`. No live Firebase or `htest` change was made. The allocated 0.5 point remains unearned, so weighted completion stays **69.5/100 (70% normal status)**. Do not begin 0.9.6.26 until this boundary is resolved.
### Version checkpoint 0.9.6.24 -> 0.9.6.25
Reason: materialize the allocated restart/reconnect anti-resurrection barrier. Significant change: cloud/group encrypted Outbox replay is now preceded by explicit Firestore server-authority reads and a serialized app-owned reconciliation step. Validation: full `Rebuild Baseline Security Gate` run `34060082292` succeeded. This is **not** a rollback or rejected build, but the build remains IN PROGRESS because the post-commit/pre-observation crash window still requires an architecture decision. Follow-on constraint: do not advance to 0.9.6.26 and do not touch live Firebase/`htest` until that boundary is resolved.

### 0.9.6.25 fail-closed reconnect checkpoint
The restart/reconnect anti-resurrection slice is repository-validated. FIDUNIO now persists a local Outbox send-attempt marker before direct/group cloud transmission and refuses automatic replay when an attempted ID is later absent from authoritative Firestore, preventing the rare crash/expiry sequence from resurrecting disappearing content without retaining server tombstones. Full baseline gate `34060880885` passed. Weighted first-rebuild completion is **70%**; next allocated build is 0.9.6.26 multi-device expiry convergence. Live Firebase and `htest` were not changed.

### 0.9.6.26 + 0.9.6.27 combined build pass
Per user instruction these two pre-allocated checkpoints were built in one continuous pass while retaining separate exit criteria. 0.9.6.26 adds permanent same-UID multi-device disappearance convergence proof: independent installations converge source/history/Outbox traces only from authoritative server absence, and stale attempted Outbox work cannot resurrect a purged source. 0.9.6.27 adds the user-facing disappearing-text selection (Off, 5 minutes, 1 hour, 1 day, 7 days) directly at the composer and snapshots that choice into each new direct/group message's immutable `disappearAfterSeconds`. Changing the preference later does not alter already-sent messages. Runtime version advanced 0.9.6.25 -> 0.9.6.27 because both allocated builds completed together. Full Rebuild Baseline Security Gate `34061730677` passed on `b3086fb894b2e9d904264300b60c04a68668f3dc`. Both are REPOSITORY-VALIDATED; weighted completion is **72%**. No live Firebase or `htest` change.

## 0.9.6.27 -> 0.9.6.30 combined validated pass — 2026-09-06
Reason: complete the three pre-attachment checkpoints in one controlled pass while preserving separate build ownership and exit criteria.

- **0.9.6.28:** added a permanent end-to-end disappearing-text matrix covering immutable duration policy, authoritative absence, cache-only non-authority, physical local/history/Outbox removal, and restart/reconnect anti-replay.
- **0.9.6.29:** Group Info administrators can deliberately grant retained earlier history either from the beginning or from a selected date. The UI delegates target/boundary intent through the existing bounded group app/controller/runtime owner; it does not select cached source rows or manufacture local grant state.
- **0.9.6.30:** removed the duplicate direct-message pre-projection Read mutation path so direct receipts have one deterministic subscription write path; retained foreground/pageshow subscription recovery and the existing serialized group receipt projection.
- Permanent focused gates were added to the normal Rebuild Baseline Security Gate. Full gate **34062508968** passed SUCCESS.
- No rollback or rejected 0.9.4.12-.15 code was restored. No live Firebase or `htest` deployment occurred.
- Follow-on: attachment transport/data authority begins at 0.9.7.0. Real iPhone/iPad receipt and responsive acceptance remains scheduled for the release-candidate device gate.

## 0.9.7.0–0.9.7.4 attachment send checkpoint — repository validated

Builds 0.9.7.0 through 0.9.7.4 establish one attachment send owner and wire photo, file, audio and video selection/capture through bounded local AES-256-GCM chunk encryption, encrypted Outbox staging, ciphertext-only Firebase Storage upload through `firebase.js`, and the existing direct/group E2EE message commit path. Attachment keys travel only inside E2EE message ciphertext. Size limits are photo 12 MiB, file 20 MiB, audio 25 MiB, video 50 MiB. Storage client delete is denied; disappearing attachment deletion remains reserved for the purge owner in 0.9.7.8. Full Rebuild Baseline Security Gate `34063327957` SUCCESS. No live Firebase or htest deployment occurred. Runtime version is 0.9.7.4. Next build is 0.9.7.5 receive/decrypt/display/play.

## 0.9.7.5–0.9.7.9 attachment phase closeout — repository validated

Runtime 0.9.7.9 completes the allocated attachment phase: integrity-checked receive/decrypt with explicit object-URL lifecycle; UID-scoped offline/cache recovery policy; message-level receipt authority; trace-free disappearing-attachment purge planning and serialized storage/local-before-source execution; and the permanent attachment closeout matrix. Firebase Storage download remains solely in `firebase.js`. Client Storage deletion remains denied; server purge dependencies are injected into the dedicated purge executor and no live Firebase deployment occurred. Full Rebuild Baseline Security Gate `34064314857` SUCCESS. Next allocated build is 0.9.8.0 invitation deterministic-owner rebuild; rejected 0.9.4.12-.15 invite/install logic remains forbidden.

## 0.9.8.0–0.9.8.5 invitation/install checkpoint — repository validated

Runtime 0.9.8.5 completes the invitation/join/install phase. `invitation-owner.js` is the sole serialized invitation mutation coordinator while `firebase.js` remains the sole Firebase repository/SDK owner. Pure `invitation-policy.js` enforces single-use lifecycle, issuer roles and target roles. Auth and Settings request invitation work through that owner. Firestore emulator coverage proves anonymous validation of a known token, unauthorized issuance/revocation denial, owner issuance/revocation, atomic accepted-invitation + active-profile enrollment, and second-redemption denial. Joined active profiles flow into existing direct/group discovery without device binding.

`install-guidance.js` owns only an optional predefined Settings Install panel. It never mutates invitation, account, messaging or service-worker state and never uses automatic install prompting. iOS uses Safari Share -> Add to Home Screen; Android/Fire and desktop use browser-provided install/add/shortcut commands when available. The rejected 0.9.4.12–0.9.4.15 invite/install logic was not restored or adapted. Protected iPhone Back/wrap, Settings deterministic ownership and two-pane architecture remain gated. Full Rebuild Baseline Security Gate `34065528714` SUCCESS. No live Firebase or htest deployment occurred. Next allocated build: 0.9.9.0 Group Info completion.


### 0.9.9.0-0.9.9.5 — repository release-candidate closeout

Group Info now uses the established tablet-responsive secondary-screen owner, including the previously deferred landscape treatment, while retaining the validated earlier-history grant controls. Direct Chat Info exposes only real cloud security information; unsupported local-only placeholder behavior was removed. Prototype test banners, fake local receipt timers, and unsupported Contact/Checklist/Schedule/Saved tool alerts were retired; legacy local-only transport now fails closed instead of manufacturing delivery states.

The permanent `release-candidate-ui.test.mjs` gate protects these decisions alongside the existing runtime, receipt, Settings, attachment, invitation, disappearing-content, group, recovery and E2EE gates. Full Rebuild Baseline Security Gate **34066875377** completed SUCCESS on the clean candidate source. 0.9.9.5 reconciles cumulative documentation and prepares the coherent candidate for one atomic `htest` deployment. Live Firebase remains untouched; real iPhone/iPad acceptance remains a separate 0.9.9.7 requirement.


### 0.9.9.6 — atomic `htest` candidate deployment

Runtime version advanced 0.9.9.5 -> 0.9.9.6 solely to materialize the deployment candidate. Full Rebuild Baseline Security Gate **34067021824** completed SUCCESS on commit `31dac2c0b551429a5a4ba7cf7c967e6316e9a9e6`. The `htest` branch was then created directly at that exact commit, so the deployed test source and version are identical to the gated candidate. No live Firebase configuration, rules, Functions, App Check enforcement or production branch was changed.

The next checkpoint is 0.9.9.7 and is intentionally **BLOCKED — USER DEVICE PROOF** until real iPhone/iPad/two-account/offline/disappearing/attachment/invitation/install/recovery acceptance is performed.


### 0.9.9.6 — atomic `htest` candidate deployment

Runtime version advanced 0.9.9.5 -> 0.9.9.6 solely to materialize the deployment candidate. Full Rebuild Baseline Security Gate **34067021824** completed SUCCESS on commit `31dac2c0b551429a5a4ba7cf7c967e6316e9a9e6`. The `htest` branch was then created directly at that exact commit, so the deployed test source and version are identical to the gated candidate. No live Firebase configuration, rules, Functions, App Check enforcement or production branch was changed.

The next checkpoint is 0.9.9.7 and is intentionally **BLOCKED — USER DEVICE PROOF** until real iPhone/iPad/two-account/offline/disappearing/attachment/invitation/install/recovery acceptance is performed.


## 0.9.9.8 Firebase Storage connectivity repair — IN PROGRESS — 2026-09-06
The 0.9.9.7 pre-acceptance connectivity check proved that the prior 0.9.7.x attachment gates were repository-only dependency-injection/source tests, not a real Firebase-backed attachment test. The live default bucket `fidunio-fef13.firebasestorage.app` was then created in `US-CENTRAL1`, the reviewed `storage.rules` compiled and deployed, and Firebase granted the required Storage-Rules-to-Firestore cross-service role. Firestore rules, Functions, Hosting, Auth, App Check, GitHub branches and protected Firebase configuration were not changed by that live setup.

Repository stabilization now registers `storage.rules` in `firebase.json` and adds a permanent Storage deployment-wiring gate. Runtime advances 0.9.9.6 -> 0.9.9.8 because 0.9.9.7 is the device-acceptance gate, not an implementation build. This does not complete attachment acceptance: authenticated real-device upload/download/authorization/offline/purge proof remains required. The 0.9.9.8 point remains unearned until the full repository gate is green and acceptance defects are closed. Overall ledger remains 96.0/100 (96%).


### 0.9.9.8 repository validation checkpoint — 2026-09-06
Commit `34c8d237eb8f08b8228f670b8ca958038b553aef` registers `storage.rules` in `firebase.json`, adds the permanent `storage-deployment-wiring.test.mjs` gate, advances runtime to 0.9.9.8, and preserves `firebase-config.js` unchanged at blob `b81026dcc07b7374d1f48d0cb094764ce28319bd`. Full Rebuild Baseline Security Gate `34072294756` completed SUCCESS, including the new Firebase Storage deployment-wiring step. This proves repository deployability, not real attachment operation. 0.9.9.8 remains IN PROGRESS pending authenticated iPhone/iPad upload, second-device download/decrypt, unauthorized denial, offline/reconnect and disappearing-attachment purge proof. No additional completion credit is earned; overall remains 96.0/100 (96%).


## 0.9.9.7 iPad acceptance failure — 2026-09-06

Real-device testing on the promoted `main` build exposed three release-candidate blockers: missing conversation widgets, materially regressed iPad text size, and conversation-pane overlap. The durable detailed records are FDA-IPAD-001 through FDA-IPAD-003 in `DEVICE-ACCEPTANCE-BUGS.md`. These are user-observed device failures, not repository simulations. Build 0.9.9.7 remains FAILED/BLOCKED; 0.9.9.8 remains the allocated RC stabilization build and earns no point until repair, full required gates, redeployment and repeated user acceptance. Overall completion remains 96.0/100.0 (96%).


## 0.9.9.8 iPad RC repair candidate — 2026-09-07

The bounded repair candidate addresses FDA-IPAD-001 through FDA-IPAD-003 without changing Firebase/E2EE/storage ownership. It separates Sign Out from the constrained tablet icon cluster, makes tablet brand/navigation/tool labels scale from the established root A/A+/A++ owner, changes the obsolete eight-slot tablet attachment grid to the four supported tools, and distinguishes Firebase conversation discovery from authoritative empty/error state. It does not fabricate conversations or restore quarantined cross-account data. Targeted iPad stabilization, release-candidate UI/lifecycle and Storage-wiring gates pass locally. Full baseline, promotion to `main`, Pages deployment and repeated user-device acceptance remain pending. Defects remain OPEN; 0.9.9.8 earns no point and total completion remains 96.0/100.0 (96%).


## 0.9.9.8 second iPad acceptance evidence — 2026-09-07

The first repair restored the real cloud conversation and composer/widgets and removed the horizontal Sign Out collision. The user screenshot also exposed FDA-IPAD-004 (standalone status-bar header clipping) and FDA-IPAD-005 (unused right-side viewport). A tablet-only follow-up candidate adds a bounded safe-top fallback and gives the existing `#app`/tablet-shell owner full flex width. Targeted iPad, candidate UI and receipt-lifecycle gates pass locally. All five device defects remain open until full baseline, `main` deployment and repeated user acceptance. Completion remains 96.0/100.0 (96%).


## 0.9.9.8 third iPad acceptance finding — 2026-09-07

The second screenshot confirms the safe-area and full-width repairs visually, while exposing FDA-IPAD-006: iPad painted the native disappearing selector white inside the dark composer. The bounded CSS-only candidate themes the existing selector with the established panel/accent/ink variables and preserves an accessible 42px target. No render, Firebase, storage, E2EE or receipt owner changes. Targeted gates and user acceptance remain required; completion remains 96%.

## 0.9.9.8 deferred selector alignment — 2026-09-07

The deployed selector theme is readable and removes the white native control, but user-device evidence shows that its size, shape, spacing and alignment do not match the quick-reply widgets. Per explicit user direction, no isolated cosmetic repair is made now. FDA-IPAD-006 remains OPEN — DEFERRED for the next necessary 0.9.9.8 acceptance repair. No ownership boundary changes and no completion credit result from this documentation-only disposition; completion remains 96%.

## 0.9.9.8 direct-send acceptance blocker — 2026-09-07

Real-device testing exposed FDA-DM-001: an iPad cloud direct message remained at Sending for more than one minute. The message is staged in the encrypted Outbox before an unbounded authoritative Firebase reconciliation wait, so the UI can remain Sending before the actual Firestore send is attempted. The defect is open and must be repaired only through the existing serialized Outbox/reconnect owner with fail-closed status semantics. Completion remains 96%.

## 0.9.9.8 bounded Firebase reconciliation candidate — 2026-09-07

FDA-DM-001 is addressed inside the existing serialized Outbox/reconnect owner with a 12-second authoritative Firebase reconciliation boundary. An unattempted Outbox-backed message returns from Sending to Queued on timeout, the encrypted Outbox remains intact, and the sender receives a clear Firebase timeout message. Attempted messages retain the established fail-closed anti-replay treatment; Sent/Delivered/Read are never simulated. A permanent gate is in the normal baseline. Full repository validation, `main` deployment and device acceptance remain pending; completion remains 96%.

## 0.9.9.8 expanded direct-send candidate — 2026-09-07

The first reconciliation-only timeout failed device acceptance: the original Failed row returned to Sending and two new rows remained Sending beyond one minute. The expanded candidate serializes the full reconcile/encrypt/send cycle, bounds all Firebase-dependent stages, prevents attempted-message replay, and adds the new dependency to a deterministically revised service-worker shell cache. Runtime remains 0.9.9.8 because this is continued work under the allocated stabilization build. Full baseline, `main` publication and user acceptance remain pending; completion remains 96%.

### Expanded candidate validated and deployed — 2026-09-07

Expanded repair commit `90460aea19c0d5204c91b2542d59905b1edff246` passed full baseline `34085040014`. Main promotion `321d182cbd08cb690fa4df7caf96221ef69d09b4` passed Pages run `34085354728`, and live full-cycle/cache anchors were verified. This is repository and deployment evidence only. FDA-DM-001 stays open until installed-iPad and authenticated Firebase communication/receipt acceptance pass. Completion remains 96%.

### Device result: safe queue confirmed; Firebase communication unresolved — 2026-09-07

After the required second launch, the two preserved iPad messages display Queued. The expanded repair therefore prevents indefinite Sending, preserves encrypted Outbox authority and does not create false receipts. Authenticated Firebase communication still did not complete and remains the critical FDA-DM-001 blocker. Minor deferred FDA-IOS-001 records a blank iPhone startup/login interval; a visible accessible spinner/loading message should be added with later minor acceptance work. Completion remains 96%.

### 0.9.9.8 authenticated-session/verification-path repair candidate — 2026-09-07

The Verify handler's direct queue flush bypassed the established serialized authoritative Outbox cycle. The candidate routes it through that owner and force-refreshes Firebase Auth through `firebase.js` before reconciliation, with bounded stage-specific failure messages. Verification is a stored trust decision, not proof of a fingerprint comparison; no key reset occurred. Firebase rules and protected configuration remain unchanged. Full gate, `main` deployment and device acceptance remain required; completion stays 96%.

Candidate `6e6d5e84beb7e12173a5708835842512d44a92d4` passed full baseline `34087534090` and was promoted to `main` as `529a56d1f8e45d463a47d8c6150f95b4937ee87b`. Pages `34087730948` succeeded and live repair/config anchors were verified. Real two-device Sent → Delivered → Read acceptance remains required; completion stays 96%.

### 0.9.9.8 retry-backlog/startup/PIN fail-closed candidate — 2026-09-07

Device retest found a two-minute blank startup, iPhone PIN presented as unset, and a new direct message returned Sending → Queued. The candidate coalesces stacked recovery triggers, avoids unnecessary forced token refresh, displays connection-stage errors, adds a large startup spinner, and keeps the app locked if PIN storage is unavailable. It does not reset the PIN, keys, Firebase rules or protected configuration. Full gate/deployment/device acceptance remain required; completion stays 96%.

Authoritative `429855f037c3f9f0fb2a0f31ff1371a21f273922` passed full baseline `34125430406` and was promoted to `main` as `2dcbd8a558ed8bf355ebec1c6bbc82e59948b29f`. Pages `34125666157` and live checks succeeded. Device acceptance remains required; completion stays 96%.

### Device evidence — startup/PIN pass; Account E2EE locked

The user confirmed the large spinner on iPhone/iPad and successful unlock with the original iPhone local PIN. The current direct-send blocker is now explicit: the iPad Account E2EE identity is locked, so encryption correctly fails closed before Firestore send. No keys should be reset and the changed fingerprint must not be verified without comparison. Completion remains 96% pending Account Encryption unlock and receipt testing.

### 0.9.9.8 sender-side v3 read candidate

After both device accounts became Account Encryption READY, real queued rows reached Sent but the iPad could not read its own accepted ciphertext. The candidate adds the missing outgoing direction inside the existing account E2EE service, selected from authoritative sender UID and protected by exact keyId/AAD checks. Legacy compatibility-device trust is explicitly separated from account-authoritative E2EE. Direct tests pass; full baseline, promotion and device acceptance remain pending. Completion remains 96%.

Repository validation: corrected authoritative commit `fbfb296b2c29ce367fae7c38abc2b5147f14d509` passed full baseline `34130779064`. Promotion and real-device receipt proof remain pending; completion remains 96%.

### 0.9.9.8 Safari readonly-Outbox-row repair candidate

The iPad exposed `Attempted to assign to readonly property` when the established Outbox owner advanced a disappearing-message row from Queued to Sending/Sent. The disappearing compose policy had frozen the entire copied application row even though only the stamped expiry choice is immutable. The candidate preserves the one-time expiry stamp but returns a mutable transport row so the sole serialized `app.js` Outbox owner can update its state. No Firebase configuration, rules, E2EE owner, receipt owner or storage owner changes. Full baseline, `main` deployment and real-device acceptance remain required; completion stays 96%.

### 0.9.9.8 pending-message deletion candidate

Outgoing Queued, Sending and Failed messages now expose press-and-hold Delete Message/Cancel controls. Delete coordinates with the sole encrypted Outbox cycle and physically removes local message/history/Outbox traces. It adds no client Firestore delete authority. Gate, deployment and device acceptance remain required; completion stays 96%.

### Controlled deletion and one-PIN UX decision

Sender-owned accepted direct messages use a new server-only `deleteDirectMessageForEveryoneV1` authority; attachment traces are removed before the Firestore source. The callable and client are repository candidates only until the dedicated service account is provisioned and the Function is explicitly deployed. `MESSAGE-DELETION-AUTHORITY.md` is the critical deletion contract.

The approved fresh-account UX retains email/password plus one six-digit FIDUNIO PIN. Local unlock and account-encryption use separate internal derivations from that one PIN; device, direct, group, attachment and fingerprint details move to the background. `USER-ACCESS-KEY-UX.md` is the critical presentation/security contract. Completion remains 96%.

The 0.9.9.8 candidate now implements that ordinary Settings presentation: Account, one Security area, one six-digit FIDUNIO PIN, optional device unlock, and plain encryption status. Existing differing PINs fail closed rather than being overwritten. Focused gates pass locally; full baseline/deployment/device evidence remains outstanding, so the version and 96% ledger do not advance.

Commit `5e22a9484029d02f9f6691b82329a55d4695c848` passed full baseline `34139245770`; Pages `34139244639` succeeded. Device proof remains outstanding. The accepted-message cloud-delete control is still off until the dedicated server authority is explicitly activated. Completion remains 96%.

## FIDUNIO 1.1.6 notification routing checkpoint — 2026-09-09

- N4 real-device acceptance passed: a backgrounded iPhone received the generic `FIDUNIO — New message` notification after the live Eventarc/Cloud Run invocation permission was corrected.
- Live N4 trigger: `notifyDirectMessageCreatedV1`; Eventarc trigger region is `nam5`; the trigger service account has `roles/run.invoker` only on the N4 Cloud Run service.
- N5 candidate adds deterministic notification-tap routing. The service worker may focus/open FIDUNIO and pass only opaque direct-message routing intent. `app.js` remains the route/message owner and resolves the conversation through existing Firestore/E2EE state.
- Notification metadata never creates a message row, decrypts content, or writes receipts. Cold-open routing waits behind the normal local PIN/auth gates.
- Device acceptance still required for N5 warm-open and cold-open taps before N5 is closed.

## FIDUNIO 1.1.9 — optional sender display-name notifications — 2026-09-09

**Status: REPOSITORY CANDIDATE; live Firestore rules + N4 Function deployment and device acceptance required.** Private notifications remain the default. Each notification installation may explicitly opt in with `showSenderName: true`. The server resolves the sender only from authoritative `users/{senderUid}.displayName`, never from message `senderName`, and sends `FIDUNIO — New message from <display name>` only to opted-in installations. Non-opted installations remain `FIDUNIO — New message`. Message text, attachment names, email, UID, phone, ciphertext and decrypted content remain excluded. This changes no Firestore/E2EE/message/receipt authority.


## 2026-09-10 documentation-only investigation checkpoint

The restored release remains FIDUNIO 1.1.9 at commit `a3830afd8a01f88448e42703ac4b803058451ef8`. Backend and Firestore-rule restoration through `fcm.txt` was confirmed successful. Fresh testing shows notification tap routing fails on both iPhone and iPad: after PIN, the previous Settings screen remains selected. No runtime repair is included.

Before any lifecycle/reconnect/subscription cleanup, read [ROGUE-CODE-RAMIFICATIONS.md](ROGUE-CODE-RAMIFICATIONS.md). It explicitly lists the affected screens, functionality, ownership paths and mandatory real-device retests. Notification routing, lifecycle cleanup and message-display latency are separate release boundaries.


## FIDUNIO 1.1.17 — data-only service-worker notification owner — 2026-09-10

**Status: IMPLEMENTED REPOSITORY CANDIDATE; LIVE FUNCTION DEPLOYMENT AND DEVICE ACCEPTANCE REQUIRED.** The server notification core now sends one opaque data-only FCM payload per eligible installation. The payload contains only type, conversationId, messageId and the bounded OS-visible notification body (private “New message” or the installation-opted authoritative sender display name). It has no common FCM notification object, message text, attachment information, ciphertext, keys, PIN or recovery material.

The existing FIDUNIO service worker is registered as a module and initializes a named Firebase Messaging-only worker app using the unchanged protected firebase-config.js. It initializes no Auth, Firestore, App Check, Functions or Storage service. Firebase Messaging onBackgroundMessage is the one background display owner; it validates the payload, suppresses display when a FIDUNIO window is visible, and attaches the opaque route to the notification. The existing notificationclick -> routed URL -> PIN -> app.js path remains unchanged. app.js remains route/message owner and Firestore + E2EE remain message authority.

No rogue lifecycle, Outbox, receipt, subscription, Settings host, group, attachment, disappearing-message or direct projection code changed. Version advances from 1.1.9 to 1.1.17 because 1.1.9.1 through 1.1.16 are rejected historical experiments. Full baseline, exact Pages verification, live N4 Function deployment and iPhone/iPad device acceptance remain required.

## FIDUNIO 1.1.18 — REJECTED and removed — 2026-09-10

1.1.18 attempted to supplement the 1.1.17 routed `openWindow()` click with a route message to the returned window client. Device testing showed no iPad benefit: notification → PIN still returned to Settings twice. The user also found the accepted 1.1.17 iPhone path more stable and better performing. All 1.1.18 runtime and test-expectation code is removed and the visible frontend/cache revision is restored exactly to 1.1.17. The successfully deployed 1.1.17 data-only backend remains unchanged. No backend, Firebase configuration/rules, PIN, Settings, lifecycle/reconnect, Outbox, receipts, E2EE, group, attachment, disappearing-content or message-projection code changed in the restoration.

## FIDUNIO 1.1.19 — one-shot intensive notification diagnostics — 2026-09-10

This diagnostic-only release preserves the exact 1.1.17 notification action and adds one serialized IndexedDB diagnostic ledger shared by the service worker and page. It correlates worker install/activate, full bounded FCM payload, notification display/click, route validation, pre/post `openWindow()` clients, requested/actual URLs, bootstrap/controller state, PIN completion, hydration/Firebase state, pending-route gates, conversation lookup, route selection, render/lifecycle events, subscription projection/cache/persist/render timing and errors. Settings exposes one report page with Refresh, Copy Full Report and Clear and Start Test. Full opaque UIDs/conversation/message IDs are retained. PINs, passwords, private/recovery keys and authentication/FCM tokens are never captured; only presence/length/suffix metadata is allowed for security secrets. No route, backend, Firebase rules/configuration, message, receipt, Outbox or E2EE behavior changes.

**Result:** the iPad worker received the correct data-only payload and displayed the notification, but no FIDUNIO `notificationclick` or `openWindow()` event occurred. The PWA resumed at plain `/hermes/` with no pending route. Its post-PIN direct-chat appearance came from the already-saved matching conversation selection, not notification routing. The message itself loaded authoritatively; approximately four seconds of projection plus repeated subscription passes is a separate performance/lifecycle finding. No further diagnostic release is planned. The bounded repair will replace click-only handoff with an installation-local pending-notification inbox, using direct sole-item consumption and a multiple-item chooser, then remove the diagnostic instrumentation.

## FIDUNIO 1.1.20 — installation-local notification handoff

For supported background notifications, the worker persists the validated opaque direct-message route before showing the OS notification. After the normal PIN/auth and application-ready gates, FIDUNIO consumes that route on the same installation. One pending conversation opens directly; multiple pending conversations show a chooser. The existing routed click URL remains available where iOS dispatches it. No notification contains message text, attachments, email, keys or tokens, and the inbox never becomes message or receipt authority. On the affected iPad, a manual launch following a displayed notification cannot be distinguished from a tap and may open the sole pending conversation. Version 1.1.20 removes all temporary 1.1.19 diagnostic runtime/UI while retaining its conclusions in documentation.

## FIDUNIO 1.1.21 — single activation owner and composer-safe projection candidate

Device evidence proved 1.1.20 could route twice on iPad and then stop, while iPhone failed. Source review found the process-lifetime `notificationInboxLoaded` flag prevented later foreground activations from rereading newly stored routes. Version 1.1.21 removes that stale cache and routes initial hydration, PIN unlock, Firebase-auth readiness, foreground return, online/offline change and worker messages through one coalescing activation owner. The owner decides notification priority before rendering and consumes the local record only after the direct-chat state is persisted and rendered.

The same review confirmed async Firestore, receipt, attachment, peer-name and Outbox callbacks could replace the entire chat DOM while a user typed. One composer owner now retains an in-memory draft per conversation, focus, selection and scroll state. Background projections update only the owned chat/status/sidebar regions and do not replace the textarea. Drafts are cleared on sign-out and are not persisted as a new plaintext store. Firebase backend/rules, notification payload, E2EE, receipts, message authority and Outbox authority are unchanged. Device acceptance remains required.

## FIDUNIO 1.1.22 — cold-route and immediate message projection correction

Device testing rejected 1.1.21 as complete. Background iPhone/iPad launches reached the direct conversation but displayed the new message only after ten seconds or more; a terminated iPhone opened the Messages list; and both devices opened direct conversations at the oldest message. Source review proved three distinct boundaries. A cold activation could inspect a stale local conversation record before the cloud subscription marked it authoritative, reject it, and consume the notification route. Every message snapshot sequentially re-fetched E2EE peer authority and decrypted the complete history, then awaited local cache/state persistence and server Read recovery before repainting. Finally, 1.1.21 persisted viewport position in the per-conversation composer map, so a later intentional entry restored an obsolete top position.

Version 1.1.22 resolves questionable cold-route metadata through a server-authoritative conversation read before rejection and retains the pending route until the exact target composer is mounted. Known immutable e2ee:3 rows reuse their already authenticated plaintext; only new or previously unavailable rows decrypt. The central render owner projects the merged in-memory snapshot before IndexedDB durability and Read-receipt work. Draft/focus/caret remain per-conversation and memory-only, while scroll becomes a one-render transient handoff: background updates preserve the current viewport and intentional conversation/notification entries open at the latest message.

Changed runtime files are limited to `app.js`, one bounded server-read API in `firebase.js`, `version.js`, and the deterministic service-worker cache revision. No worker notification behavior, backend Function, Firestore rule, payload, token registration, PIN/authentication, E2EE format/key, receipt mutation, Outbox, group, attachment, disappearing-content or Settings owner changed. Permanent notification-route/projection and ownership gates cover the new ordering. Device acceptance remains required.

## FIDUNIO 1.1.23 — deterministic activation, latest snapshot and viewport owner

Real-device testing rejects 1.1.22: background routing usually reached the direct chat but message visibility remained inconsistent; terminated iPhone fell to Messages; and both devices alternated between oldest and newest scroll positions. Source review found three release races. An activation reason could be queued while the current promise was releasing and remain without an owner. Re-entry transferred a direct listener but also launched a competing full-history read, while every snapshot joined an unbounded FIFO projection chain. Finally, an entry-to-latest animation frame could be invalidated by a background render that captured the newly mounted pane at scroll position zero.

Version 1.1.23 keeps the same single owners and closes their release boundaries. The activation owner synchronously starts a new serialized drain if a reason exists when its promise releases. The Firebase direct-message owner retains one live listener, transfers callback ownership without `getDocs()`, and keeps only the latest waiting snapshot while one projection is active. The render owner assigns every render a generation and retains a latest-entry viewport intent until the winning frame applies it; stale frames cannot move the current conversation.

Runtime scope remains `app.js`, `firebase.js`, `version.js`, service-worker cache identity, and permanent gates. Touched screens are startup/PIN transition, Messages-to-chat entry, direct message list, active composer/scroll, and iPad direct pane/sidebar. Required regressions are Settings/Profile/User Administration loading, notification chooser, text send/receipts, offline Outbox, group chat, and one attachment. No notification payload/display, Firebase backend/rules/config, PIN/auth, E2EE format/key, receipt mutation, Outbox semantics, group/attachment/disappearing-content authority, or Settings owner changes.

## FIDUNIO 1.1.24 — keyed notification-priority semaphore

Version 1.1.24 addresses the remaining warm-iPad delay without adding another listener or renderer. A pending direct-message notification supplies the exact `(conversationId, messageId)` key to the existing per-conversation delivery owner. That owner performs one exact server read when the live listener has not already projected the row, runs it at the next safe boundary ahead of snapshot maintenance, and merges it non-authoritatively by message ID. The PIN transition says “Opening message…” until this attempt finishes. The pending record is consumed only after the exact row and conversation-bound composer are mounted; a bounded miss shows “Loading new message…” and remains retryable.

Affected UI is limited to notification → PIN → direct chat, the direct-message row projection, newest-message entry, and the notification loading banner. Normal PIN unlock, Messages, Settings/Profile/User Administration, groups, attachments, Outbox, receipts, and disappearing messages must be regression-tested but their authorities and data formats are unchanged. No Firebase Function, Firestore rule, notification payload, E2EE format/key, or protected configuration changes are included.

**Checkpoint status (2026-09-10): DEVICE ACCEPTED.** The user exercised every defined notification scenario at least five times on both iPhone and iPad and reported that all behaved as expected. FIDUNIO 1.1.24 is the documented checkpoint/rollback baseline for subsequent work.

## FIDUNIO 1.1.25 — password-change PIN bridge correction

The Settings password-change path previously passed the entered six-digit FIDUNIO PIN under an ambiguous `pin` property, while the existing E2EE rewrap owner requires explicit `oldPin` and `newPin` properties. The owner therefore rejected every attempt before Firebase password mutation. Version 1.1.25 supplies the same user PIN explicitly for both sides of the password-only rewrap and applies the identical mapping to the Firebase-failure rollback. The Change Password card now owns its own clearly located Current Password field and clears all transient password/PIN inputs after success.

The correction preserves the existing E2EE identity, public key, `keyId`, message history and six-digit PIN. It does not alter password-reset recovery, ordinary PIN/biometric unlock, Firebase rules/configuration, notifications, messages, receipts, Outbox, groups, attachments, disappearing content, Profile saving, or User Administration. A permanent repository gate covers the forward bridge, rollback bridge, form ownership and secret-field cleanup.

## FIDUNIO 1.1.26 — local identity revision repair

Password-change acceptance found a second boundary: successful E2EE rewrap increments its cloud revision, so the device-local identity must be refreshed before the user signs out. Version 1.1.26 does that on both successful completion and Firebase-failure rollback. An installation already affected by 1.1.25 may resynchronize only when its local UID/keyId match the authoritative identity and only after the new Firebase password and existing six-digit PIN unlock the current wrapper. This preserves the same private key and message history and does not weaken new-device rejection.

## FIDUNIO 1.1.27 — Firebase reset plus secure-message recovery

Forgot Password is now one pre-application recovery lifecycle. Firebase still owns the reset email and password mutation. FIDUNIO records only a non-secret, expiring local handoff; after the new password authenticates, the authentication gate requires the existing PIN and invokes the established server recovery protocol. The same private identity is rewrapped under the new password, its current revision is saved locally, and the handoff is deleted only after success. No administrator, browser record, reset email, or Firebase password alone can decrypt messages. Server session expiry, attempt limits, account holds, UID/keyId/revision binding, and single-use consumption are unchanged.

## FIDUNIO 1.1.28 — N6 group notifications

Version 1.1.28 extends the device-accepted 1.1.24 notification ownership pattern to encrypted groups. The new server trigger derives recipients only from the group's current `memberUids`, excludes the sender, and sends a data-only generic notification to each enabled installation in batches of at most 500. Payloads contain only `group-message`, opaque conversation/message IDs and the bounded notification body. Notification delivery never grants group or history access.

After PIN unlock, the existing activation mutex validates current group access through `firebase.js`, starts the existing group read/decrypt/receipt owner, and gives the exact message ID priority over queued snapshots. The row is decrypted and projected through the existing owner before cache/persistence or receipt maintenance, then the central render owner opens the group at the latest message. Missing or unauthorized targets fail closed; transient failures retain the installation-local route. No new listener, renderer, Firebase initializer or message store is introduced.

Touched screens/functions: notification display/tap, PIN-to-chat transition, pending-notification chooser, group chat message list/loading banner, group list/sidebar metadata, and optional sender-name notification preference. Direct notifications, ordinary PIN unlock, message composing/sending, group membership/history controls, receipts, Outbox, Settings/Profile/User Administration, attachments, disappearing content and Forgot Password require regression testing but retain their authorities. Repository/workflow, Pages, live Function deployment and repeated iPhone/iPad group-device acceptance are required before N6 is closed.
## FIDUNIO 1.1.29 — stable group-notification retrieval

Version 1.1.29 corrects the intermittent permission banner observed after an otherwise successful group notification route. Repeated activation now reuses the active group conversation stream, matching the accepted direct-message owner. Once replaced, an old stream cannot project, load history, write receipts, report errors or retain a late priority request. The backend group-notification deployment, Firestore rules, FCM payload, encryption, membership and Outbox are unchanged.

Cold and warm group-notification acceptance passed on iPad and iPhone on 2026-09-11.

## FIDUNIO 1.1.30 — continuous Sending visibility

Version 1.1.30 closes a listener-projection race in the sender UI. A text or attachment that has been staged and painted remains visible as Sending/Queued while direct or group Firestore snapshots arrive. The exact authoritative server row replaces it normally, and deletion/sign-out cannot resurrect it. This memory-only projection rule supplements the earlier render-before-Outbox ordering gate without moving encrypted Outbox, transport, Firebase, E2EE, receipt, notification or membership authority.

## FIDUNIO 1.1.31 — restore accepted direct messaging

Device feedback rejected the direct portion of 1.1.30. Version 1.1.31 removes the group-only optimistic reservation from direct listener projection and direct text/attachment staging, restoring the accepted 1.1.29 direct behavior. Group handling remains separate. A permanent isolation gate prevents this ownership crossover from recurring.

## FIDUNIO 1.1.32 — mass delete my sent messages

Version 1.1.32 adds **Delete My Sent Messages** to Direct Chat Info and Group Info. After an explicit irreversible confirmation, one serialized client operation calls the existing server deletion authority in pages of at most 25 authoritative rows selected by `senderUid == authenticated UID`. Every row is revalidated as sender-owned and membership-authorized; attachments are removed before the source, and group receipts/history-grant copies are cleaned through the established group deletion repository. Confirmed IDs are physically purged from local message/history/Outbox projections and attachment URLs, with visible progress.

The feature does not grant system owners or group administrators authority over another sender's content. Messages from other people and Queued/Sending/Failed unsent rows are preserved. No client Firestore delete, tombstone, second Firebase owner, message/E2EE/receipt/Outbox format change, notification change, or conversation-delete/archive behavior is introduced. The new callable must be deployed under the existing dedicated message-delete service account before device testing. Permanent core and UI/ownership gates cover direct/group selection, bounded paging, attachment-before-source order, confirmation wording, serialization, and local purge.

## FIDUNIO 1.1.33 — immediate mass-delete convergence

The first direct device test proved both selected messages were physically deleted on sender and receiver, but one sender row disappeared only after the final Firestore snapshot arrived. The backend removes a page sequentially, so the listener may briefly receive an intermediate snapshot containing a later row. Version 1.1.33 adds one conversation-keyed, memory-only projection owner: only IDs already confirmed deleted by the server are suppressed, including from in-flight/intermediate snapshots, until a full server-backed snapshot proves each source absent. Cache/partial absence cannot release the suppression.

This correction adds no persistent hidden-ID decision or tombstone, no client/server deletion authority, and no new Firebase listener. The existing callable and deployed backend remain unchanged. Sending, Sent/Delivered/Read, encrypted Outbox, E2EE, notifications, single-message deletion, groups, attachments, PIN/auth and protected Firebase configuration are untouched.

Exact tree `1ce5eab49c7573622a028cfeb800755173d3fdfe` is published on `main`. Rebuild Baseline, all dedicated E2EE gates and GitHub Pages completed successfully. No backend redeployment is required for 1.1.33; repeat direct and group device acceptance remains open.

The repeated direct test passed on 1.1.33; direct immediate convergence is device accepted. Group matrix coverage remains open. The deferred list now also records administrator add/remove-member controls for an existing group conversation; this acceptance/documentation update changes no runtime.

Group mass-delete testing subsequently passed on 2026-09-11. Direct and group paths are now DEVICE ACCEPTED, closing mass-delete TODO item 4 and FDA-MASSDEL-001.

## FIDUNIO 1.1.34 — group membership lifecycle convergence

The group membership mutation was already atomic: it updates parent membership, deletes or creates the member document, and rotates the encrypted key epoch through one serialized runtime/Firebase path. Version 1.1.34 corrects the read/UI side. Overlapping group snapshot assemblies are latest-only, member cards are constrained by parent `memberUids`, and a full server-backed non-pending snapshot removes groups the account no longer belongs to from both Messages and Groups. A successful local Leave removes that projection immediately. Cache-only absence cannot revoke or rewrite state.

Add Member user discovery now has a bounded 12-second wait, Cancel, explicit connection error and Try Again. Each request has a revision so a late prior read cannot overwrite the current modal. No Firestore rule, E2EE format, membership writer, backend Function, direct-chat membership, message/receipt/notification/Outbox authority or protected configuration changes.

Exact runtime tree `0b614b97fa14a3d5ac0bdf8b2409c4dbde5c55f9` is published on `main`. Rebuild Baseline `34650618943` and Pages `34650618536` completed successfully. No backend deployment is required; iPhone/iPad group membership acceptance remains open.

Device acceptance completed on 2026-09-11. The user reports all defined TODO item 9 tests passed positively. Existing-group add/remove/leave behavior and the corrected membership/list/member-discovery lifecycle are DEVICE ACCEPTED; item 9 and FDA-GROUP-002 are closed.

## FIDUNIO 1.1.35 — permanent conversation archive and deletion

Version 1.1.35 implements the permanent Messages-list Conversation actions feature. Each direct/group row on iPhone and iPad exposes an accessible actions button. Archive is deliberately installation-local: it moves the row out of the normal list, preserves all shared history and membership, remains archived when new messages arrive, and can be restored from the Archived view.

Delete for Everyone is permanently destructive. Either participant may delete a direct conversation; only the group owner may delete a group. The user must type `DELETE`. The new `deleteConversationForEveryoneV1` callable revalidates server authority, stamps a server-time deletion barrier that Firestore rules use to stop new writes, deletes all message attachment objects, and recursively removes messages, receipts, group history copies/grants, epochs, member rows and the parent. Client Firestore delete remains denied. Full server-backed list absence converges every participant installation and removes the conversation's encrypted history and queued Outbox rows locally; cache-only absence cannot purge.

The runtime advances from 1.1.34 to 1.1.35. This build also includes the previously held local device-acceptance closeouts for mass delete item 4 and group membership item 9. All 84 non-emulator workflow steps and all six Firestore emulator suites, including the new deletion-barrier suite, pass locally. Exact implementation tree `82c6f1636bef2c9e5356ebc0718abc933f0af557` is published on `main` as `ca265dfe2f5bafc87bdba34e5c9fe4afc1968023`; pinned deploy script follow-up is `522be7b3801456e9d49aac4daa7bf1a73f96a976`. The user reported that pinned deployment completed successfully on 2026-09-11: `deleteConversationForEveryoneV1` is ACTIVE and the deletion-barrier Firestore rules are deployed. GitHub workflow/Pages verification and repeated direct/group iPhone/iPad multi-device acceptance remain required.

## FIDUNIO 1.1.36 — group join-time history boundary correction

After the accepted add/remove/leave matrix, a newly added/re-added group account displayed `Group epoch envelope does not match this account` and an encrypted-message placeholder after returning from background through PIN unlock. PIN did not rotate or replace the E2EE identity. The read-side group owner was subscribing to every retained source row even though each member document already stored `historyFrom`; attempting to decrypt a legitimate pre-join epoch then surfaced as a misleading Firebase connection error.

Version 1.1.36 keeps the membership transaction, epoch rotation and explicit history-grant system unchanged. `firebase.js`, the sole Firebase SDK owner, now reads the signed-in member record before opening the group stream. Non-admin subscriptions query only `createdAt >= historyFrom`; group administrators retain the full source query required to build deliberate encrypted history grants. Firestore rules deny direct pre-boundary message reads, receipt mutations for inaccessible sources and epoch reads when the account has no envelope. Explicit active history-grant copies remain readable through their existing separate path.

The installed PWA advances to 1.1.36 with shell revision `1.1.36-group-history-boundary`. The permanent group-conversation gate now requires the bounded query/rules wiring. The group emulator adds rejoin-boundary, bounded-query, inaccessible-epoch and post-rejoin-epoch cases and passes 46/46 assertions. All 84 non-emulator workflow steps and all six Firestore emulator suites pass locally. Exact implementation tree `5ec21d002765f91f091ba9e6b950fd63e02bf3f0` is published on `main` as `5a6449c9165228a0f7cf75418f3dbecadc736f99`; pinned script follow-up is `a3ce9e61927aab8b79c9c5ca63ca140053381392`. Rebuild Baseline `34669079121`, E2EE Rules `34669079149`, Firebase Adapter `34669079128`, Pages `34669186160`, and follow-up baseline `34669187077` completed successfully. Live Pages serves 1.1.36 / `1.1.36-group-history-boundary`. The user reported successful Firestore-rules deployment on 2026-09-12. iPhone/iPad device re-acceptance remains required.

## FIDUNIO 1.1.37 — group authority recovery

The deployed 1.1.36 epoch-envelope guard converted a legitimate absent pre-join envelope into a Firestore permission denial. Because group display, sending, receipts and membership all share the epoch loader, existing group work could broadly surface `Missing or insufficient permissions`. The ordinary administrator chat stream also retained the unbounded query used for deliberate history grants.

Version 1.1.37 bounds every ordinary group stream, including administrators, at the current member document's `historyFrom`. A new administrator-only one-shot server read in `firebase.js` supplies retained ciphertext solely to the explicit history-grant runtime. Epoch documents return to current-member read authority; their encrypted envelopes remain account-bound, so an absent envelope still cannot yield a group key or plaintext. Direct pre-boundary message reads and receipts remain denied. All 85 workflow run steps and all six Firestore emulator suites pass locally; the expanded group matrix passes 48/48. Exact implementation tree `42498a160b2765243a94e311a2f8bdcf2008c497` is on `main` as `0b2d104d8b94b44144fd7bf6698d95d5d223e91a`; corrective rules script `hr.txt` is published in follow-up `f0ed67f05e2debedd927330d20365b20af19362f` and pinned to the implementation. Rebuild Baseline `34671731563`, E2EE Rules `34671731548`, Firebase Adapter `34671731547`, and Pages `34671731357` completed successfully. Live Pages serves 1.1.37 / `1.1.37-group-authority-recovery`. Corrected rules deployment and device acceptance remain required.

## FIDUNIO 1.1.38 — terminal group-stream recovery

Device testing proved 1.1.37 group send and Delete for Everyone were authorized: the missing incoming message and completed deletion both became visible after force-closing the owner app. The failure was a terminated Firestore group-message listener still recorded as active, so same-group activation incorrectly reused a dead stream and its permission banner remained sticky.

Version 1.1.38 adds one generation-bound lifecycle owner around the existing group stream. Only the terminal message-listener error invalidates the stream; receipt, decrypt, history and projection errors remain nonterminal. Foreground, online, reselect and authoritative group-list events can reattach the same group without polling or duplicate listeners. Late callbacks cannot close or project over a replacement, and the group-scoped banner clears only after a server-backed snapshot. Rules, group membership, E2EE, receipts, deletion, Outbox, notifications, backend Functions and protected Firebase configuration are unchanged. Shell revision is `1.1.38-group-stream-recovery`.
FIDUNIO PIN + DIRECT ATTACHMENT FORWARD PROGRESS — 1.1.39: Real-device evidence on 1.1.38 showed two independent lifecycle stalls. Opening a direct-message notification and entering the six-digit PIN could leave iOS permanently at Checking because the local WebCrypto verification promise had no completion boundary. Direct photo encryption/upload could complete and durably queue its message, but a stalled first authoritative Outbox reconciliation left no retry trigger until restart. 1.1.39 bounds only the unlock-screen PIN wait at 12 seconds; timeout/error renders a fresh enabled PIN screen with a truthful Try Again message and does not label the PIN incorrect. After a direct attachment commit attempts the existing authoritative Outbox cycle, the exact message ID is checked; if it remains pending, the app reuses the existing immediate/1.5s/4s reconnect recovery owner. Successful sends schedule nothing. Group attachment/text paths, Storage upload, Firebase auth, notification routing, PIN storage, E2EE, rules, receipts and delete authority are unchanged. Runtime/cache advance to 1.1.39 / `1.1.39-pin-attachment-forward-progress`. Device acceptance is pending.
FIDUNIO FULL INVITATION LETTER RESTORATION — 1.1.40: TODO item 8 restores the exact accepted invitation subject and full letter from the validated 0.9.5.1 checkpoint and safe 0.9.4.10 stabilization branch. Copy Invitation, Email Invitation and Share all use the same restored text: inviter identity, FIDUNIO introduction, assigned role, expiration, clean single-use Join URL, personal/non-forward warning, clean public Quick Start Guide URL, guide summary and FIDUNIO sign-off. The existing invitation owner, Firestore schema/lifecycle, redemption, revocation and install separation remain unchanged; the already-authoritative inviter name written during creation is now returned to the share renderer. Rejected 0.9.4.12–0.9.4.15 automatic invite/install code remains absent. Runtime/cache advance to 1.1.40 / `1.1.40-share-copy-restoration`. Device acceptance is pending.

FIDUNIO 1.1.39 DEVICE ACCEPTANCE — 2026-09-12: The user confirmed notification-to-PIN unlock passed; direct photo sent without restart, advanced through Queued/Sent and arrived on iPhone with some delay; group send, receive and delete regression passed. The 1.1.39 PIN and direct-attachment forward-progress correction is device accepted.


## FIDUNIO 1.1.47 — Item 9 owner member-projection correction

Final Item 9 device acceptance passed Add Member and join-time-history messaging, then exposed FDA-GROUP-005: owner Group Info showed zero members while the newly added member showed the complete list. The membership/epoch authority remained intact. The defect was a projection overwrite: `getCloudGroupFromServer()` intentionally returns `members: []`, and `mergeCloudGroup()` allowed that incomplete server-authority shell to replace the existing subscribed member directory. 1.1.47 preserves an existing populated member projection when the incoming shell is empty; genuine non-empty subscription results still replace it. Targeted syntax and group-membership lifecycle regression checks passed before publication. No Firebase rules/backend, E2EE epoch, membership transaction, history grant, messaging, receipt, notification, PIN, attachment, or deletion authority changed. Device re-acceptance remains required before closing TODO Item 9.


## FIDUNIO 1.1.48 — Item 9 earlier-history grant eligibility correction

During final Item 9 device acceptance, add/remove/re-add and join-time history behavior passed, but an owner attempt to grant a re-added member retained history **From beginning** returned Firestore `Missing or insufficient permissions`. The history-grant Firestore authority intentionally permits copies only from current encrypted group messages (`e2ee == 4`). The runtime had been feeding every retained group row into the grant builder, including legacy pre-v4 rows, so a legacy source could reach the stricter grant rule. 1.1.48 filters retained grant sources to `e2ee == 4` / `fidunio-group-message-v1` before boundary selection, encryption, grant creation, and copy writes. If no eligible encrypted history exists for the requested range, the user gets an explicit safe message instead of a permission error. No Firestore rules/backend, membership transaction, epoch rotation, normal group-message visibility, receipts, notifications, PIN, attachments, deletion, or reaction authority changed. Device acceptance of From beginning and selected-date grants remains required before closing Item 9.


## FIDUNIO 1.1.49 — Item 9 exact history timestamp correction

Real-device retest proved 1.1.48 still returned Firestore `Missing or insufficient permissions` for History access → From beginning. Further review found the grant builder converted each authoritative Firestore `createdAt` Timestamp through JavaScript `Date` before writing `firstSharedAt` and copy `sourceCreatedAt`. Firestore history-grant rules intentionally require exact equality with the retained source message timestamp; Date conversion can discard sub-millisecond Timestamp precision and therefore fail the rule even for a valid E2EE-v4 source. 1.1.49 keeps a Date only for local boundary comparison/sorting, while preserving the original authoritative Firestore Timestamp object for all grant/copy writes. The public runtime return remains a Date. No Firestore rules/backend, membership transaction, epoch rotation, message visibility, receipts, notifications, PIN, attachments, deletion, reaction, or normal E2EE send path changed. Device re-acceptance remains required.


## FIDUNIO 1.1.55 — biometric unlock and iPad Security panel

1.1.55 preserved the existing exact enrolled WebAuthn credential path, internal platform authenticator and required user verification, changed the main application biometric wording to **Unlock with Face ID or Biometric**, and assigned **Privacy & Access** explicitly to the Settings **Security** group so the iPad panel is no longer displaced to General. Six-digit PIN fallback and all security authorities remained unchanged. Device testing later exposed that the separate remembered-session authentication surface still retained the old **Unlock with device** label; that follow-up is FDA-BIO-001 / 1.1.56.


## FIDUNIO 1.1.56 — returning-session biometric label completion

Real-device acceptance of 1.1.55 exposed FDA-BIO-001: the installed PWA showed the correct 1.1.55 version but the remembered-session authentication surface still said **Unlock with device**. Source review found two independent unlock render paths. The main application lock screen had been updated, while the existing `auth-ui-clean.js` returning-session owner retained the old label and fallback text.

Version 1.1.56 changes only that existing authentication surface to **Unlock with Face ID or Biometric**, **Waiting for Face ID or biometric…**, and the matching biometric fallback message. The existing WebAuthn credential selection, platform-authenticator requirement, user-verification requirement, six-digit PIN fallback, account E2EE restoration, Firebase/auth lifecycle, messaging, receipts, Outbox, notifications, groups, attachments, Settings ownership and protected configuration are unchanged. The permanent biometric gate now covers both unlock render paths. Shell revision advances to `1.1.56-auth-biometric-label` so the installed PWA receives the corrected module.
## Native iOS coexistence preparation — 2026-10-03

FIDUNIO is beginning an iOS coexistence track in the same repository using the Scorecard-style **Capacitor + shared JavaScript** model. `main` remains the production web/PWA and shared application/backend authority; `ios` contains the Capacitor/iOS integration and TestFlight work while keeping the established HTML/CSS/JavaScript application synchronized with `main`. iOS-only capabilities such as direct Face ID, Keychain, APNs/FCM lifecycle and App Attest are hidden behind narrow JavaScript-facing platform adapters instead of duplicating messaging/E2EE logic in Swift. The iOS distribution shares the same Firebase account/backend and preserves the same account E2EE identity/keyId. GitHub Pages remains `main` only. See `IOS-NATIVE-ARCHITECTURE.md` and `IOS-MIGRATION-CHECKLIST.md`. The visible web version is unchanged.


## Capacitor iOS Phase 1 completed — 2026-10-03

The dedicated `ios` branch now has a working deterministic Capacitor shell foundation. Capacitor Core/iOS/CLI are pinned to 8.5.2 with a committed npm lockfile. The configured/proposed native application identifier is `io.github.willyros01.fidunio`; Apple/Firebase registration remains Phase 2 and has not been performed by this checkpoint.

The iOS package is assembled from the root shared FIDUNIO HTML/CSS/JavaScript through an explicit `build/www-files.txt` allow-list and `build/prepare-ios-web.mjs`; there is no second application source tree. The generated `www/` and `ios/` trees are ignored build products. `.github/workflows/ios-capacitor-shell.yml` installs the exact lock, verifies the payload, generates a fresh default Capacitor iOS project, syncs it, and compiles an unsigned iOS Simulator shell on macOS 26. Exact Phase 1 validation head `c5cc8e641b9dcdadab17f579ee1db208076145cf`: Capacitor iOS branch preflight run `37137850059` SUCCESS; Rebuild Baseline Security Gate run `37137850079` SUCCESS; Capacitor iOS shell run `37137850047` SUCCESS. No live web runtime version, Firebase backend/rules/Functions, E2EE, messaging, notification or App Check enforcement changed.


## iOS 1.1.57 startup/icon repair candidate — 2026-10-03

User-device report on TestFlight 1.1.56 (1): IOS-STARTUP-001 (blocking) remains on the initial “Opening your secure local data” screen; IOS-ICON-001 (branding) shows the Capacitor placeholder icon. Device: iPhone 18 Pro Max, iOS 27.0.1 (App Store Connect tester observation). Expected: cold launch reaches Sign In and home-screen icon uses the established FIDUNIO logo. The initial text alone does not identify a storage failure.

1.1.56 → 1.1.57 applies a native-only Firebase auth initialization without the unused browser popup/redirect resolver, preserving IndexedDB/local/session persistence and web getAuth defaults. Bootstrap owns only its original startup host, reports native load failures/30-second stalls, and retries through a full page reload without clearing storage or bypassing authentication/PIN. Firebase remains the sole service initializer; platform-runtime owns platform selection. The user approved resizing the existing opaque logo to 1024×1024 with macOS sips; build tooling installs it in the generated Xcode icon catalog.

Status: repair candidate, NOT device-accepted. A fresh iOS Simulator cold-start gate must visibly reach Sign In/Email/Password before TestFlight upload. Repository tests and signed upload results must be recorded separately after completion. Exit criteria: required checks green, user updates TestFlight and repeatedly reaches sign-in/correct icon, then existing-account/PIN/E2EE acceptance. No completion credit earned. main remains production 1.1.56; no live Firebase/config/rules/Functions/App Check enforcement changes. Native Face ID and push remain later phases. External tester wrosales@cuberoot-systems.com exists in FIDUNIO External Testing; no build access until Apple beta-review prerequisites are supplied and review succeeds.


### Scorecard-style pre-upload regression gate — 2026-10-03

The user requested automated verification before another TestFlight build. Reviewed Scorecard main `8320c6cf02a9bbf38fa3fa7171235d2954f1d873`: reusable required release suite, Chromium/WebKit matrix, isolated emulator tests, deterministic build audits, release-marker trigger, and saved failure artifacts. Hermes now adds `ios-browser-release.yml` (both engines; native-mode actual SDK startup/reload, sign-in/join/validation/password visibility, failed-load/retry, stalled-startup fail-closed diagnostics; test-only demo config and outbound backend blocking). Existing full security/rules/emulator baseline remains required. `ios-testflight.yml` requires this fourth workflow at the exact release commit. Actual Capacitor iOS Simulator cold-launch and opaque-logo/icon audit are also required. See `IOS-PREUPLOAD-TESTS.md` for scope and limits.

TestFlight run `37159557103` was explicitly cancelled by the user before archive/upload (gates cancelled; testflight job cancelled with no steps). No build 2 was submitted by this run. Browser suite is initially unverified until GitHub execution; local browser launch is sandbox-blocked. Do not mark device defects closed or trigger another release marker until these checks pass. No production-backend mutations, copied Scorecard credentials/test accounts/export-compliance answers, or main branch changes.


### Verified 1.1.57 pre-upload checkpoint — 2026-10-03

All four required workflows succeeded at `19d1a2911441913ad5c048bae839fd5b990d3b2e`: native preflight `37161083339`, complete security baseline `37161083345`, Chromium AND WebKit browser regression suite `37161083342`, and actual Capacitor iOS Simulator startup `37161083343`. Simulator OCR explicitly confirmed FIDUNIO 1.1.57 with Sign In/Email/Password; artifact `11287488574` stores screenshot and screen text. The apparent log stall was a redirected second compilation (23:20:45 → 23:24:33 UTC), not proof of an app hang. The workflow now installs its already-compiled simulator app and prints stage progress; test-only browser harness edits no longer request unnecessary Simulator recompilation. Those workflow changes must still pass the release's exact-commit checks.

The new release marker (revision 3) requests one gated 1.1.57 upload after all four checks at its source commit succeed. Cancelled run 2 submitted nothing. Upload/Apple processing/internal-group distribution results remain pending until verified. IOS-STARTUP-001 and IOS-ICON-001 stay user-device OPEN. This is no new acceptance credit and no change to main/production Firebase/App Check enforcement/E2EE protocols.


## iOS 1.1.57 TestFlight authentication/recovery blockers — 2026-10-03

Device acceptance found two critical release blockers, recorded as IOS-AUTH-002 and IOS-AUTH-003 in DEVICE-ACCEPTANCE-BUGS.md. IOS-AUTH-002: first native sign-in accepts valid credentials, reaches Recover Secure Messaging, then PIN recovery fails with `Invalid escape in identifier: '\\'`; the exact lower-level source remains unproven. IOS-AUTH-003: after failed recovery and restart, native sign-in reports invalid email/password for credentials verified in the web app and reproduced with two accounts; native auth persistence is only an investigation lead. Both are OPEN / INVESTIGATING and release-blocking. This checkpoint documents defects only; no corrective code or production-service change is authorized. Closure requires root cause, focused regression coverage, required green gates, and repeated real-device TestFlight acceptance.


## FIDUNIO 1.1.58 — native authentication/recovery boundary repair candidate — 2026-10-03

IOS-AUTH-002 / IOS-AUTH-003 remain release-blocking until real-device TestFlight acceptance, but the repair is now deliberately confined to the native Firebase Auth boundary. Comparison of first TestFlight commit `9b5efe5f9db91a80c93e2cd0b67b2bb17b1e8a50` with failing 1.1.57 commit `b51b3f757a4d13fa7a609a2b11dd21f87220c9ff` confirms that the PIN, account-E2EE recovery client/runtime/identity manager/crypto and recovery Functions were unchanged; the relevant authentication-runtime change was the native-only Firebase `initializeAuth()` persistence stack.

1.1.58 preserves web/PWA behavior exactly on Firebase Web SDK 12.18.0 + `getAuth(app)`. Native iOS alone loads Firebase Web SDK 12.19.0 and keeps custom `initializeAuth()` (therefore still omitting the browser popup/redirect resolver that contributed to the earlier native startup problem), but uses only `browserLocalPersistence`. Native Firebase Auth no longer owns IndexedDB or sessionStorage persistence. FIDUNIO's own local-security/account-E2EE IndexedDB remains unchanged and remains its existing owner. Firebase 12.19.0 contains upstream iOS/iPadOS Auth persistence repairs, including IndexedDB reconnection after pagehide, fallback when persistence storage initialization fails, and preservation of underlying persistence errors.

Protected areas unchanged: web Firebase SDK/runtime, PIN semantics, recovery callables, E2EE identity/keyId, recovery cryptography, Firestore/Functions schemas, App Check enforcement, local-security IndexedDB, messaging and production `main`. Permanent iOS startup regression coverage now requires localStorage-only native Auth persistence, no popup redirect resolver, native SDK 12.19.0, and web SDK 12.18.0. Device defects remain OPEN / IMPLEMENTED CANDIDATE until TestFlight proves initial sign-in -> six-digit PIN recovery -> established identity/messages, then close/restart -> retained valid Firebase session without false invalid-credential presentation.


## FIDUNIO 1.1.59 architecture checkpoint — 2026-10-03

1.1.58 is superseded before device acceptance. 1.1.59 restores the approved platform-adapter boundary: firebase-platform-adapter.js owns platform-specific Firebase bootstrap choices and firebase.js remains the shared Firebase owner. Shared PIN, recovery, E2EE and backend contracts are unchanged. IOS-AUTH-002 and IOS-AUTH-003 remain open pending real-device proof. The WebKit release gate now parses the post-auth app.js graph because the recovery UI catch also covers the later startApp() import.


## FIDUNIO 1.1.60 — iOS photo-download transport candidate — 2026-10-04

User-device evidence on TestFlight 1.1.59 (8): text messages load, while sent/received photo rows show `Manifest download failed (storage/unknown): Load failed`. IOS-ATTACH-001 is OPEN / IMPLEMENTED CANDIDATE. The user separately confirmed that a fresh reinstall prompts for the established PIN after email/password; no PIN repair is included. Web notifications resumed in both directions after installation registration was disabled/re-enabled. The reported delayed direct Sent -> Read transition remains a separate open investigation and is not repaired by this release.

1.1.59 -> 1.1.60 preserves Firebase URL lookup and the shared attachment receive/decryption/display owners. `attachment-download-platform-adapter.js` owns only encrypted-object download transport: browser uses the existing no-store fetch + AbortSignal; native iOS uses the already bundled CapacitorHttp request bridge. Only HTTPS Firebase Storage media URLs for the configured bucket are accepted by the native path; redirects are disabled, requests have a bounded timeout, each object retains the 1 MiB limit, and application/json responses and ciphertext JSON text are normalized into bytes for the unchanged verifier/decryptor. No global fetch/XHR patch, independent Firebase initialization, authentication change, second attachment owner, plaintext transport, Storage rule change or production backend deployment is included. main remains unchanged.

Cause confidence: the screenshot and source establish a failure before decryption at the attachment download boundary. They do not by themselves prove CORS or a particular iOS network restriction. This is a tested native-transport repair candidate, not a claim that the exact device network failure has been reproduced.

Validation: local adapter tests passed for web/native encrypted multi-chunk round trips, exact byte equality, tamper rejection, URL bounds, HTTP failure, size limit, timeout and unavailable bridge. Existing attachment UI/lifecycle and native bootstrap boundary tests passed. The permanent CI gate includes the adapter test. A disposable Simulator-only app fixture checks the actual built-in native HTTP bridge through the production adapter and shared receive/decrypt owner to image decode; it uses local encrypted fixtures and no live Firebase credentials/requests/writes. The fixture substitutes only its local server URL at the injected test bridge, and its test HTTP allowance and entry page are never packaged in TestFlight. Exact-commit full security, browser, preflight and Simulator gates remain required before upload; live Firebase download and repeated iPhone/iPad acceptance remain required before IOS-ATTACH-001 closes.

Rollback: keep 1.1.59 (8) available in TestFlight. The last accepted source checkpoint is `b0960b8bcb99d4c549f7478e33d6c254089bf0d4`. Revert this isolated transport candidate in ios if rejected; no server/data rollback is necessary because it makes no production configuration or data change. TestFlight build availability and upload are verified separately from repository checks.
