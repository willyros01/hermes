# FIDUNIO voice calls — build plan (owner approved 26 Dec 2026, 5:43 pm: "everything is good. go")

READ THIS FIRST before any calls work. Follow it; record status at the bottom.

## Owner decisions (26 Dec 2026)
- Voice only. Step 1 = one-to-one calls (own release). Step 2 = group calls up to 6 (own release).
- Apps only: iPhone, iPad, Android. Website shows "Calls work in the FIDUNIO app." Mac: no ringing in Step 1 (like HELP).
- A = YES: ring when the app is closed / phone locked (iPhone/iPad: Apple call screen = CallKit, woken by VoIP push = PushKit; Android: full-screen call alert + foreground service).
- Calling engine built INTO the app (native Google WebRTC library), not the web layer's engine: WKWebView cuts the mic in background/locked and conflicts with CallKit (WebKit bug 233419; Apple forum 685268/689182).
- Free only: Cloudflare Realtime TURN (1,000 GB/month free, no card) for relay; STUN stun.cloudflare.com (free). No paid servers.
- Apple push key: owner's existing APNs key, Key ID UF7A77Q2QM, Team VXMLKHF72B. Stored ONLY as a Firebase secret by the owner's Cloud Shell script (run from his Mac). Never commit it.
- Calls listed in the chat ("Missed call", "Call, 5 min"); NOT in the iPhone Phone app's Recents (includesCallsInRecents=false).
- HELP always wins over a call. Ringing follows the phone's own Focus/Silent settings.
- Older app version on the other side: caller sees "[Name] needs to update FIDUNIO to take calls."
- Every fix: full simulator run (iPhone + iPad on xcode-27, Android) all checks passing before any build.

## Architecture (same shared code everywhere; device parts in one same-named module)
- call-platform-adapter.js — one module, same name on every device:
  iOS -> native plugin FidunioCall (Swift: CallKit + PushKit + WebRTC via SPM binary package),
  Android -> native plugin FidunioCall (Java: full-screen notification, foreground service type phoneCall|microphone, WebRTC from Maven),
  web -> unsupported (plain message).
- call-owner.js — shared call state machine + screens (serialized, never fire-and-forget; every state from the database).
- Signalling: Firestore calls/{callId} (participants, state, timestamps) + calls/{callId}/sig/{id}.
  Offer/answer/ICE bodies are ENCRYPTED with FIDUNIO's existing direct-message E2EE (encryptAccountDirectMessage), so Firebase and the relay never see call keys.
- Server (separate Firebase codebase functions-call, like functions-help; existing functions untouched):
  - onCreate calls/{id}: VoIP push to callee iOS VoIP tokens via APNs HTTP/2 (topic io.github.willyros01.fidunio.voip, push-type voip), high-priority FCM data to Android tokens.
  - callable callIceServers: short-lived TURN credentials from Cloudflare (secret CF_TURN_KEY_ID / CF_TURN_KEY_TOKEN).
  - call end/timeout cleanup (missed call after 45 s).
- Firestore rules: calls collection (only participants read/write; server-only fields).
- Apple rule: every VoIP push MUST report a call to CallKit (even if already ended -> report then end at once).

## App Design Guideline (read in full 26 Dec) applied
- Server decides who may call whom (must share a chat, not blocked, max 6, one active call per person) in functions-call + rules; the app only shows screens.
- Wording and limits (ring time 45 s, max 6, messages) live in Firestore settings/calls, read by the app.
- Secrets (APNs key, Cloudflare key) only as Firebase secrets.
- Server tasks short: no waiting inside functions; missed-call timeout done by the app/next write, plus a short scheduled sweep only if needed.
- Script: sets project first, checks live code, writes a rollback first, deploys only what changed, clear SUMMARY.

## Owner setup (ONE Cloud Shell script, run from his Mac — 3-character name, .txt)
- Sets project fidunio-fef13; stores APNs .p8 as secret; tests it with Apple ("Apple key OK"); creates Cloudflare TURN key via API token and stores it; deploys functions-call + rules. Summary stays on screen; output saved to a short-named file.

## Testing
- Unit tests for call-owner, adapter, server core.
- Simulator probe checks: a Node WebRTC peer (werift, pure JS) on the CI runner plays "Bob": calls the simulator app, answers its call, exchanges real audio packets; checks ringing screen, answer, decline, hang-up, missed call entry, no-answer timeout, older-version message, HELP during call.
- Not testable in simulators (owner real-device checklist): locked-phone ringing via VoIP push, real sound/echo, Bluetooth, speaker/earpiece.

## Status log
- 26 Dec 17:45 — plan written; Step 1 started.
- 26 Dec 17:50 — server task codebase functions-call + database rules written on branch feat/calls-android; backend tests all pass on GitHub (run 52020522962): server logic, Apple wake-up format, 42 rules checks, HELP rules unchanged. Not deployed (owner's script later).
- NEXT: native iPhone/iPad plugin FidunioCall (CallKit + PushKit + WebRTC), then Android plugin, then shared call-owner.js + screens, then simulator checks.

## Owner decision 26 Dec 18:00 — "A": per-device call key (answer from the lock screen)
Why: the FIDUNIO PIN is part of the account key, so a locked app cannot decrypt call setup. Messages stay behind the PIN.
Design (no change to the account vault or message format):
- Each device makes its own P-256 call key on first unlock after the update; secret half in iOS Keychain / Android Keystore-wrapped storage, never leaves the device. Public half in users/{uid}/callDevices/{installationId}.callPub.
- Endorsement (so the server cannot swap in a fake key): while unlocked, the owner's app writes, for each chat partner P,
  endorse[P] = HMAC-SHA256(HKDF(ECDH(ownerAccountPriv, P_accountPub), "fidunio-call-endorse-v1"), uid|installationId|callPub).
  Only the owner and P can compute it. Recomputed on every unlock (new chats get theirs then). A device with no endorsement for the caller does not ring for that caller.
- Offer (caller is always unlocked, JS): for each callee device D with a valid endorsement:
  AES-GCM key = HKDF(ECDH(callerAccountPriv, D.callPub), "fidunio-call-offer-v1"|callId|D). Complete SDP (all candidates gathered; no trickle).
  The callee device decrypts natively with ECDH(D.callPriv, callerAccountPub) -> this also proves it came from the caller.
- Answer (callee device, native, works locked): AES-GCM with HKDF(ECDH(D.callPriv, callerAccountPub), "fidunio-call-answer-v1"|callId|D).
  Caller JS decrypts with ECDH(callerAccountPriv, D.callPub) after checking D's endorsement for the caller.
- First device to answer takes the call (Firestore rule: ringing->active once); others stop: "Answered on another device".
- Native signalling on the callee works with the app closed/locked: Firestore REST with a Firebase ID token from the refresh token kept in Keychain/Keystore (saved at unlock, deleted at sign-out).
- Sign-out: device deletes its call key, refresh token and callDevices doc.
- Timeline moved: Step 1 ~ Jan 4.
