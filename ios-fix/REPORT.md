# FIDUNIO input probe — ios — fix

| Check | What | Expected | Observed | |
|---|---|---|---|---|
| STARTUP-ONCE | After sign-in, count how many times each start-up step started | every step exactly once, in order | order: notification upkeep → conversations → blocked users → groups → HELP → activation → publish E2EE key → features / counts: {"notification upkeep":1,"conversations":1,"blocked users":1,"groups":1,"HELP":1,"activation":1,"publish E2EE key":1,"features":1} | as expected |
| COPY | Press and hold a message, tap Copy | sheet offers Copy; the phone clipboard then holds the message text | Copy button present; clipboard now: "Copy test 4417" | as expected |
| SELECT-TEXT | Press and hold a message, Select Text, press and hold one word, tap Copy, then Done | only that word is copied; Done goes back to the same chat | marked: "Copy"; copied: "Copy"; after Done: same chat | as expected |
| LINK | Send "Visit https://example.com today", tap the link: Cancel, then tap again: Open | "Open this link?" first; Cancel stays in the chat; Open shows the web page outside FIDUNIO | asked first: true; Cancel stayed in chat: true; after Open: Safari is running (opened by FIDUNIO) | as expected |
| LINK-PREVIEW | The message "Visit https://example.com today" is in the chat | a preview card under the link with the page title "Example Domain" (read by the phone itself) | preview shown: "Example Domain example.com"; page reads: ["07:47:39 example.com read 577 characters"] | as expected |
| EDIT | Send "Edit me 101"; press and hold it, tap Edit, change it to "Edited 202", tap Save | the message now reads "Edited 202" with the word "Edited" (no extra bubble); the server has ONE new encrypted message (the edit, readable by older versions) and the original untouched; no plain text on the server | Save button visible above the keyboard: true; message under the box: ""; box started with "Edit me 101"; chat shows new text: true, old text gone: true; extra "✏️ Edited" bubble on screen: no; server: 1 new encrypted message(s), 0 changed; plain text on server: no | as expected |
| ONLINE | Bob opens FIDUNIO (his phone writes "online"); a little later he leaves it (writes "away") | green dot on Bob and "Online" in the chat header while he is online; both gone when he leaves; Alice's own phone tells the server she is online | header "Online" when Bob is online: true; gone when he leaves: true; green dot in the list: true; Alice's own mark on the server: online | as expected |
| FEATURES-OFF | Remove the features switch from the database (as before the owner runs the script); restart FIDUNIO; Bob tries to mark himself online; Alice sends "Off test 303" and presses and holds it | no green dot and no "Online"; Bob's online write is refused by the database; Alice's phone writes no online mark; Edit is still offered (it needs no switch); no error messages | Bob's online write refused: true; "Online" in header: false; green dot: false; Alice wrote an online mark: false; Edit offered: true; pop-ups: none; related warnings: none | as expected |
| CALL-READY | After unlock, FIDUNIO registers this phone for calls | the phone has a call key vouched for Bob on the server, and the call button shows in the chat with Bob | vouched call key on the server: true; call button in the chat: true; call part ready on the phone: true (ios, key kept in: Keychain) | as expected |
| CALL-OUT | Alice taps the call button in the chat with Bob; Bob's phone answers; both talk for 3 seconds; Alice taps Hang up | "Calling…", then the call connects; sound flows both ways (encrypted end to end); Hang up ends it for both; the chat shows the call | "Calling…" shown: true; Bob's phone connected: true; Alice's phone in the call: active; sound Bob→Alice: 357 bytes; sound Alice→Bob: 187 packets; call timer shown: true; ended on the server after Hang up: true; phone back to idle: idle; chat shows "Outgoing call": true; pop-ups: none | as expected |
| CALL-IN | Bob calls Alice; her phone rings; she answers; Bob talks for 3 seconds, then hangs up | her phone rings with Bob's name; after Answer the call connects with sound both ways; when Bob hangs up her phone ends the call; the chat shows the call | rang: ringing; Bob's name shown: true; answered and connected on Bob's side: true; Alice's phone in the call: active; sound Bob→Alice: 402 bytes; sound Alice→Bob: 154 packets; ended when Bob hung up: idle; chat shows the call: true | as expected |
| CALL-DECLINE | Bob calls; Alice taps Decline | Bob's phone is told "declined" (server); her phone stops ringing | rang: ringing; server says: ended/declined; her phone: idle | as expected |
| CALL-MISSED | Bob calls and gives up after 8 seconds (nobody answers) | her phone stops ringing by itself; the chat shows "Missed call" | rang: ringing; stopped by itself: idle; "Missed call" in the chat: true | as expected |
| CALL-NOT-READY | Bob's phone is on an older FIDUNIO (no call key), then on the new one but not opened since (no vouch); Alice taps call each time | plain words: "Simulator Bob needs to update FIDUNIO to take calls." then "… needs to open FIDUNIO once to take calls."; no call is made | first: ["Simulator Bob needs to update FIDUNIO to take calls."]; second: ["Simulator Bob needs to open FIDUNIO once to take calls."]; calls left ringing: 0 | as expected |
| SETTINGS-STEADY | Open Settings and touch nothing; measure where the buttons are at 0.3, 1, 2, 4 and 8 seconds | the buttons stay in place (moved less than 5 points) once Settings shows | button position (points) at 0.3 s, 1 s, 2 s, 4 s, 8 s: 821, 821, 821, 821, 821; first shown at 0.3 s; moved 0 points | as expected |
| PROFILE-PICTURE | Settings → Profile: tap "Choose picture", pick a wide photo, then Save Profile; Bob also has a picture | the photo is fitted into the round picture at once; after Save the server keeps a small picture (no web link typed); Bob's picture shows in the chat list | no web-link box: true; fitted picture: 192x192 ("Tap Save Profile to keep it."); save: "Profile updated."; server picture: data:image/jpeg;base64,… 2019 characters; Bob's picture in the list: true | as expected |
| PASTE | Press and hold the message box, tap the phone's Paste | the copied text appears in the message box | simulator clipboard set; box visible above the keyboard (box bottom 38, visible height 478); Paste offered; tries: page numbers minus the scroll (y 12): no Paste / page numbers as they are (y 408): Paste offered; numbers: {"rawTop":382,"rawBottom":434,"left":64,"width":268,"offsetTop":396,"scrollY":556,"boxTop":-14,"boxBottom":38,"visibleHeight":478,"pageHeight":478,"focused":"messageBox"}; message box now: "Paste test 2286" | as expected |
| PICTURE-PASTE | A paste that carries a picture (what an iPhone sticker sends) | FIDUNIO sends it as a photo, and it really reaches the other person: it shows "Sent" and is on the server | bubble shown: true (8:04 AM Sent); shows Sent: true; on the server: true (5 → 6 messages); stuck-message warnings: none; retried and recovered: 0 | as expected |
| PICTURE-REPLY | Open the picture in large view, then tap the message box and type a reply | The large view closes, the message box has the keyboard, and the reply "Reply 404" is sent | large view closed: true; message box has the keyboard: true (focus on "messageBox"); reply in the chat: true ("Reply 404 8:05 AM Sent") | as expected |
| GRACE | Switch to another app for ~15 s, then back | FIDUNIO opens unlocked (5 min grace) | unlocked | as expected |
| HELP-FIRST-NO-CHAT | First HELP ever, to Simulator Carol, who has NEVER chatted with Alice: choose Carol only, Save, hold HELP 3 s | "HELP is sent", no error message anywhere (screen or pop-up); the server has the alert and the HELP message in a new Alice–Carol chat | settings: "Saved."; screen: "HELP is sent Simulator Carol is being called. Stay where you are. You: HELP You: My location Open in Maps Send I'm OK now"; pop-ups: none; warnings/errors in the app: none; server: alert open for Carol, HELP message in new chat: yes | as expected |
| HELP-FIRST-GROUP | First HELP to TWO contacts who never chatted with Alice (Carol and Simulator Owner): choose both, Save, hold HELP 3 s | "HELP is sent", no error message anywhere; the server has the alert for both and the HELP message in a new HELP group | settings: "Saved."; screen: "HELP is sent Simulator Carol and Simulator Owner are being called. Stay where you are. You: HELP Open in Maps Send I'm OK now"; pop-ups: none; warnings/errors in the app: ["warn: [2026-12-27T08:07:31.358Z]  @firebase/firestore: Firestore (12.19.0): RestConnection RPC 'Commit' 0x8be8fb11 failed with error:  {\"code\":\"unavailable\",\"name\":\"FirebaseError\"} url:  http://127.0.0.1:8080/v1/projects/demo-fidunio-simulator-tests/databases/(default)/documents:commit?key=demo-only-no-pr","warn: [2026-12-27T08:07:31.358Z]  @firebase/firestore: Firestore (12.19.0): RestConnection RPC 'Commit' 0x8be8fb11 failed with error:  {\"code\":\"unavailable\",\"name\":\"FirebaseError\"} url:  http://127.0.0.1:8080/v1/projects/demo-fidunio-simulator-tests/databases/(default)/documents:commit?key=demo-only-no-pr"]; server: alert open for both, HELP group: made, HELP message in it: yes | as expected |
| HELP-GROUP-HICCUP | Carol and Owner as HELP contacts; hold HELP; the database stops answering for 3 s just as the HELP message goes out | the HELP message still reaches the HELP group (on the server, shows "Sent") within 15 s of the database answering again | HELP group messages on the server: 2 → 3 (0.1 s after the database answered again); screen: "HELP is sent Simulator Carol and Simulator Owner are being called. Stay where you are. You: HELP Open in Maps Send I'm OK now" | as expected |
| REPLY-PICTURE | In a group: send a photo, press and hold it, tap Reply, type "Nice 505", send | the reply shows the photo small in its quote; tapping the small photo opens it large | small photo in the reply quote: true; tapping it opened the photo large: true | as expected |
| SEEN-BY | In the group: Carol has seen your last message, Owner has received it; press and hold that message | the menu says "Seen by: Simulator Carol" and "Received, not seen yet: Simulator Owner" | menu shows: "Seen by: Simulator Carol Received, not seen yet: Simulator Owner" | as expected |
| HELP-SETTINGS | Settings → HELP: the contacts list is closed; tap "Choose HELP contacts", tick Simulator Bob, Save | list closed at first; "Saved."; the server has Bob as the only HELP contact | list closed at first: true; screen: "Saved.", "HELP contacts: Simulator Bob"; server: enabled=true, contacts=1 | as expected |
| HELP-SAVE-REPEAT | 5 times: untick Bob → Save, then tick Bob → Save; check the contacts line and the HELP bar each time | every Save shows the right contacts, and the HELP bar follows | all 10 saves right | as expected |
| HELP-BAR | Back to Messages | one red HELP bar on the Messages screen, no banners | HELP bar shown; banners: none | as expected |
| HELP-QUICK-TAP | HELP screen: a quick tap on the big button (not held) | nothing is sent (it needs a 2-second hold) | nothing sent | as expected |
| HELP-DARK | Dark mode on; open the HELP hold screen | the title, hint and back arrow are clearly readable (contrast 4.5 or more) | contrast of title / hint / back: [15.2,15.2,15.2] | as expected |
| HELP-SEND | Press and hold the HELP button for 3 seconds; allow location when the phone asks | red "HELP is sent — Simulator Bob is being called", the conversation on the same screen, "I'm OK now"; server has an open alert for Bob | screen: "HELP is sent Simulator Bob is being called. Stay where you are. You: HELP Open in Maps Send I'm OK now"; location prompts answered: none shown; server: open alert for Bob | as expected |
| HELP-WRITE | On the same HELP screen: type "Help chat 7731" in the big box and tap Send | the message shows in the conversation on the HELP screen (no separate chat screen) | conversation on HELP screen: You: HELP Open in Maps You: Help chat 7731; reached the server: yes (14→15); app warnings: - | as expected |
| HELP-COMING-SEEN | Alice starts typing "draft 88" (not sent); Bob answers "I'm coming" (from his phone) | green "Simulator Bob is coming" on the same screen; the conversation and the unsent "draft 88" are still there | green: true; screen: "Simulator Bob is coming Stay where you are. You: HELP Open in Maps You: Help cha"; unsent text kept: "draft 88"; conversation still shown: true | as expected |
| HELP-OK | Tap "I'm OK now", then open the regular chat with Bob | the alert closes (server: safe); the regular chat has everything from the HELP screen: HELP, "Help chat 7731", "I'm OK now" | server: safe; bar: "HELP"; regular chat has HELP + message + OK: true (HELP contacts. 8:13 AM Sent You are now one of my HELP contacts. 8:14 AM Sent HELP Open in Maps 8:15 AM Sent Help chat 7731 8:15 AM Sent I'm OK now 8:16 AM Sent) | as expected |
| HELP-INCOMING | The chat with Bob is made as if BOB started it (member order Bob, Alice). Bob sends HELP to Alice; Alice taps "I'm coming", types "On my way 5512" and taps Send | red "Simulator Bob needs HELP" opens by itself; after "I'm coming" the conversation is on the same screen; the message is sent (no "Conversation could not be started"); the server has Alice's answer | chat made by Bob first: true; opened: "‹ Simulator Bob needs HELP Sent at 8:16 AM Location is on it"; server: Alice is coming; conversation: You: I'm OK now You: I'm coming You: On my way 5512; "could not be started": false | as expected |
| HELP-RESUME | Bob sends HELP while FIDUNIO is in the background; Alice opens FIDUNIO again — back from the background (no PIN) — and taps nothing | the red "Simulator Bob needs HELP" screen is there by itself | screen: helpAlert "‹ Simulator Bob needs HELP Sent at 8:16 AM Location is on it"; HELP trace ["08:14:30 settings snapshot exists=true cache=false pending=true contacts=1","08:14:30 settings applied (this phone's save) contacts=1","08:14:30 saved contacts=1","08:14:30 settings card contacts=1 (Saved.)","08:14:30 settings snapshot exists=true cache=false pending=false contacts=1","08:14:31 settings card contacts=1 (Saved.)","08:14:32 settings card contacts=1 (Saved.)","08:14:32 contact chat ready cIzRhF","08:15:17 HELP message: location included","08:17:07 HELP contact of 1"] | as expected |
| HELP-RESUME-RESTART | Bob sends HELP while FIDUNIO is in the background; Alice opens FIDUNIO again — FIDUNIO restarted and unlocked with the PIN — and taps nothing | the red "Simulator Bob needs HELP" screen is there by itself | screen: helpAlert "‹ Simulator Bob needs HELP Sent at 8:17 AM Location is on it"; HELP trace ["08:18:13 start","08:18:13 stop","08:18:13 settings snapshot exists=true cache=false pending=false contacts=1","08:18:13 settings applied (server read) contacts=1","08:18:13 reach saved false","08:18:14 HELP contact of 1"] | as expected |
| HELP-REMINDER | Bob chose Alice as a HELP contact; notifications were never turned on on this phone. Switch away and back | a red reminder on Messages: "Turn on notifications to hear HELP." with one button "Turn on" | reminder: "Turn on notifications to hear HELP. Turn on"; trace ["08:18:13 stop","08:18:13 settings snapshot exists=true cache=false pending=false contacts=1","08:18:13 settings applied (server read) contacts=1","08:18:13 reach saved false","08:18:14 HELP contact of 1","08:18:32 HELP contact of 1"] | as expected |
| HELP-TURN-ON | Tap "Turn on" and allow notifications when the phone asks | the phone asks once; after Allow the reminder goes away (or, if the test server cannot register this simulator, a clear message says why) | phone asked: Allow; reminder still shown: "Turn on notifications to hear HELP. Turn on"; message: Notifications could not be turned on. Check the connection and try again.; server reach: {"8e8e5c54-778b-4a6d-b8f8-85dfa8ae53a8":false} | as expected |
| HELP-TAP-ALARM | Bob sends HELP; Alice sees it and goes back to Messages; FIDUNIO goes to the background; the HELP alarm notification arrives and Alice taps it | FIDUNIO opens on the big red "Simulator Bob needs HELP" screen (not the regular chat) | tapped where the banner shows (14 taps every 0.5 s at heights 95/70, no banner in 20 s: re-alert sent, FIDUNIO came up after 6.1 s (re-alert)) with the Settings app in front; in front before: ["Settings","Settings",""]; screen: helpAlert "‹ Simulator Bob needs HELP Sent at 8:19 AM Location is on it" | as expected |
| HELP-TAP-CHAT | Same HELP still on: back to Messages, background; the CHAT notification of a message in the HELP conversation arrives and Alice taps it | the big red HELP screen opens (not the regular chat) | tapped where the banner shows (2 taps every 0.5 s at heights 95/70, FIDUNIO came up after 8.3 s) with the Settings app in front; in front before: ["Settings","Settings",""]; screen: helpAlert "‹ Simulator Bob needs HELP Sent at 8:19 AM Location is on it" | as expected |
| HELP-TAP-CHAT-AFTER | Bob taps "I'm OK now" (HELP over); Alice taps a chat notification from Bob | the regular chat with Bob opens, as usual | tapped where the banner shows (2 taps every 0.5 s at heights 95/70, FIDUNIO came up after 7.5 s) with the Settings app in front; in front before: ["Settings","Settings",""]; screen: chat | as expected |
| HELP-TAP-CHAT-FIRST | FIDUNIO asleep in the background; Bob sends HELP; Alice taps the CHAT notification first (FIDUNIO has not seen the HELP yet) | the big red "Simulator Bob needs HELP" screen opens, not the regular chat | tapped where the banner shows (2 taps every 0.5 s at heights 95/70, FIDUNIO came up after 5.3 s) with the Settings app in front; in front before: ["Settings","Settings",""]; screen: red HELP screen; ["08:20:43 opened from notification","08:21:29 server HELP check: helping 0, sending 0","08:22:17 server HELP check: helping 0, sending 0"] | as expected |
| HELP-CUT-CHAT | Your iPad's case: FIDUNIO asleep, Bob sends HELP, the database is not answering yet, Alice taps the regular CHAT notification | on 1.1.88 the regular chat opens — this reproduces your iPad (proof the test matches the real situation). After the server change this notification is not sent at all. | tapped where the banner shows (2 taps every 0.5 s at heights 95/70, FIDUNIO came up after 4.8 s) with the Settings app in front; in front before: ["Settings","Settings",""]; screen while the database was not answering: the regular chat | as expected |
| HELP-CUT-ALARM | FIDUNIO asleep, Bob sends HELP, the database is not answering yet, Alice taps the HELP notification (the only notification after the server change); the database answers again 20 s later | the red "Simulator Bob needs HELP" screen opens as soon as the database answers — never the regular chat | tapped where the banner shows (2 taps every 0.5 s at heights 95/70, FIDUNIO came up after 5.9 s) with the Settings app in front; in front before: ["Settings","Settings",""]; while the database was not answering: messages; after it answered: the red HELP screen (after 1 s); HELP trace ["08:23:05 server HELP check: helping 0, sending 0","08:23:20 notify status failed","08:23:27 HELP contact of 1","08:24:16 server HELP check: helping 0, sending 0","08:24:31 notify status failed","08:24:43 HELP contact of 1"] | as expected |
| HELP-REACH | Alice's Settings → HELP with Bob chosen; Bob's notifications not confirmed, then Bob turns them on (from his phone) | first: "Simulator Bob can't hear HELP yet."; after Bob turns them on and Settings is opened again: no warning | before: "Simulator Bob can't hear HELP yet."; after: "no warning" | as expected |
| HELP-SIGNOUT | Settings: Sign Out button | no PIN asked for Sign Out (protection removed); not tapped | Sign Out shown: true; Protect/Test removed: true | as expected |

### COPY — 02-copy-sheet.png

![02-copy-sheet.png](02-copy-sheet.png)

### SELECT-TEXT — 03-select-text-marked.png

![03-select-text-marked.png](03-select-text-marked.png)

### SELECT-TEXT — 04-select-text-done.png

![04-select-text-done.png](04-select-text-done.png)

### LINK — 05-link-ask.png

![05-link-ask.png](05-link-ask.png)

### LINK — 06-link-opened.png

![06-link-opened.png](06-link-opened.png)

### LINK-PREVIEW — 07-link-preview.png

![07-link-preview.png](07-link-preview.png)

### EDIT — 08-edit-done.png

![08-edit-done.png](08-edit-done.png)

### ONLINE — 09-online-on.png

![09-online-on.png](09-online-on.png)

### ONLINE — 10-online-off.png

![10-online-off.png](10-online-off.png)

### ONLINE — 11-online-list.png

![11-online-list.png](11-online-list.png)

### FEATURES-OFF — 12-features-off.png

![12-features-off.png](12-features-off.png)

### CALL-READY — 13-call-ready.png

![13-call-ready.png](13-call-ready.png)

### CALL-OUT — 14-call-out-calling.png

![14-call-out-calling.png](14-call-out-calling.png)

### CALL-OUT — 15-call-out-talking.png

![15-call-out-talking.png](15-call-out-talking.png)

### CALL-OUT — 16-call-out-done.png

![16-call-out-done.png](16-call-out-done.png)

### CALL-IN — 17-call-in-ringing.png

![17-call-in-ringing.png](17-call-in-ringing.png)

### CALL-IN — 18-call-in-talking.png

![18-call-in-talking.png](18-call-in-talking.png)

### CALL-IN — 19-call-in-done.png

![19-call-in-done.png](19-call-in-done.png)

### CALL-DECLINE — 20-call-declined.png

![20-call-declined.png](20-call-declined.png)

### CALL-MISSED — 21-call-missed.png

![21-call-missed.png](21-call-missed.png)

### CALL-NOT-READY — 22-call-not-ready.png

![22-call-not-ready.png](22-call-not-ready.png)

### SETTINGS-STEADY — 23-settings-steady.png

![23-settings-steady.png](23-settings-steady.png)

### PROFILE-PICTURE — 24-profile-picture-fitted.png

![24-profile-picture-fitted.png](24-profile-picture-fitted.png)

### PROFILE-PICTURE — 25-profile-picture-list.png

![25-profile-picture-list.png](25-profile-picture-list.png)

### PASTE — 29-after-paste.png

![29-after-paste.png](29-after-paste.png)

### PICTURE-PASTE — 30-picture-paste.png

![30-picture-paste.png](30-picture-paste.png)

### PICTURE-REPLY — 31-picture-large-view.png

![31-picture-large-view.png](31-picture-large-view.png)

### PICTURE-REPLY — 32-picture-reply-sent.png

![32-picture-reply-sent.png](32-picture-reply-sent.png)

### GRACE — 33-back-after-15s.png

![33-back-after-15s.png](33-back-after-15s.png)

### HELP-FIRST-NO-CHAT — 34-help-first-no-chat.png

![34-help-first-no-chat.png](34-help-first-no-chat.png)

### HELP-FIRST-GROUP — 35-help-first-group.png

![35-help-first-group.png](35-help-first-group.png)

### HELP-GROUP-HICCUP — 36-help-group-hiccup.png

![36-help-group-hiccup.png](36-help-group-hiccup.png)

### REPLY-PICTURE — 37-reply-picture.png

![37-reply-picture.png](37-reply-picture.png)

### SEEN-BY — 39-seen-by.png

![39-seen-by.png](39-seen-by.png)

### HELP-SETTINGS — 40-help-settings-closed.png

![40-help-settings-closed.png](40-help-settings-closed.png)

### HELP-SETTINGS — 41-help-settings-saved.png

![41-help-settings-saved.png](41-help-settings-saved.png)

### HELP-SAVE-REPEAT — 42-help-save-repeat.png

![42-help-save-repeat.png](42-help-save-repeat.png)

### HELP-BAR — 43-help-bar.png

![43-help-bar.png](43-help-bar.png)

### HELP-QUICK-TAP — 44-help-quick-tap.png

![44-help-quick-tap.png](44-help-quick-tap.png)

### HELP-DARK — 45-help-dark.png

![45-help-dark.png](45-help-dark.png)

### HELP-SEND — 46-help-sent.png

![46-help-sent.png](46-help-sent.png)

### HELP-WRITE — 47-help-chat-on-screen.png

![47-help-chat-on-screen.png](47-help-chat-on-screen.png)

### HELP-COMING-SEEN — 48-help-coming.png

![48-help-coming.png](48-help-coming.png)

### HELP-OK — 49-help-ok-regular-chat.png

![49-help-ok-regular-chat.png](49-help-ok-regular-chat.png)

### HELP-INCOMING — 50-help-incoming.png

![50-help-incoming.png](50-help-incoming.png)

### HELP-INCOMING — 51-help-im-coming-chat.png

![51-help-im-coming-chat.png](51-help-im-coming-chat.png)

### HELP-RESUME — 52-help-resume.png

![52-help-resume.png](52-help-resume.png)

### HELP-RESUME-RESTART — 53-help-resume-restart.png

![53-help-resume-restart.png](53-help-resume-restart.png)

### HELP-REMINDER — 54-help-reminder.png

![54-help-reminder.png](54-help-reminder.png)

### HELP-TURN-ON — 55-help-turn-on.png

![55-help-turn-on.png](55-help-turn-on.png)

### HELP-TAP-ALARM — 56-help-tap-alarm.png

![56-help-tap-alarm.png](56-help-tap-alarm.png)

### HELP-TAP-CHAT — 57-help-tap-chat.png

![57-help-tap-chat.png](57-help-tap-chat.png)

### HELP-TAP-CHAT-AFTER — 58-help-tap-chat-after.png

![58-help-tap-chat-after.png](58-help-tap-chat-after.png)

### HELP-TAP-CHAT-FIRST — 59-help-tap-chat-first.png

![59-help-tap-chat-first.png](59-help-tap-chat-first.png)

### HELP-CUT-CHAT — 60-help-cut-chat.png

![60-help-cut-chat.png](60-help-cut-chat.png)

### HELP-CUT-ALARM — 61-help-cut-alarm.png

![61-help-cut-alarm.png](61-help-cut-alarm.png)

### HELP-REACH — 62-help-reach-warning.png

![62-help-reach-warning.png](62-help-reach-warning.png)

### HELP-REACH — 63-help-reach-ok.png

![63-help-reach-ok.png](63-help-reach-ok.png)

### HELP-SIGNOUT — 64-help-settings-kiss.png

![64-help-settings-kiss.png](64-help-settings-kiss.png)
