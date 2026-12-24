# FIDUNIO input probe — ios — fix

| Check | What | Expected | Observed | |
|---|---|---|---|---|
| STARTUP-ONCE | After sign-in, count how many times each start-up step started | every step exactly once, in order | order: notification upkeep → conversations → blocked users → groups → HELP → activation → publish E2EE key → features / counts: {"notification upkeep":1,"conversations":1,"blocked users":1,"groups":1,"HELP":1,"activation":1,"publish E2EE key":1,"features":1} | as expected |
| COPY | Press and hold a message, tap Copy | sheet offers Copy; the phone clipboard then holds the message text | Copy button present; clipboard now: "Copy test 4417" | as expected |
| SELECT-TEXT | Press and hold a message, Select Text, press and hold one word, tap Copy, then Done | only that word is copied; Done goes back to the same chat | marked: "Copy"; copied: "Copy"; after Done: same chat | as expected |
| LINK | Send "Visit https://example.com today", tap the link: Cancel, then tap again: Open | "Open this link?" first; Cancel stays in the chat; Open shows the web page outside FIDUNIO | the address is not a link | **DIFFERENT** |
| LINK-PREVIEW | The message "Visit https://example.com today" is in the chat | a preview card under the link with the page title "Example Domain" (read by the phone itself) | no preview card (none) | **DIFFERENT** |
| EDIT | Send "Edit me 101"; press and hold it, tap Edit, change it to "Edited 202", tap Save | the message now reads "Edited 202" with the word "Edited"; the server has the new encrypted text (still encrypted, no plain text) | Save button visible above the keyboard: true; message under the box: ""; box started with "Edit me 101"; chat shows new text: true, old text gone: true; server: new encrypted text + edit time; plain text on server: no | as expected |
| ONLINE | Bob opens FIDUNIO (his phone writes "online"); a little later he leaves it (writes "away") | green dot on Bob and "Online" in the chat header while he is online; both gone when he leaves; Alice's own phone tells the server she is online | header "Online" when Bob is online: true; gone when he leaves: true; green dot in the list: true; Alice's own mark on the server: online | as expected |
| SETTINGS-STEADY | Open Settings and touch nothing; measure where the buttons are at 0.3, 1, 2, 4 and 8 seconds | the buttons stay in place (moved less than 5 points) once Settings shows | button position (points) at 0.3 s, 1 s, 2 s, 4 s, 8 s: 820, 820, 820, 820, 820; first shown at 0.3 s; moved 0 points | as expected |
| PROFILE-PICTURE | Settings → Profile: tap "Choose picture", pick a wide photo, then Save Profile; Bob also has a picture | the photo is fitted into the round picture at once; after Save the server keeps a small picture (no web link typed); Bob's picture shows in the chat list | no web-link box: true; fitted picture: 192x192 ("Tap Save Profile to keep it."); save: "Profile updated."; server picture: data:image/jpeg;base64,… 2019 characters; Bob's picture in the list: true | as expected |
| PASTE | Press and hold the message box, tap the phone's Paste | the copied text appears in the message box | simulator clipboard set; NO Paste found by the touch layer; message box now: "" | **DIFFERENT** |
| PICTURE-PASTE | A paste that carries a picture (what an iPhone sticker sends) | FIDUNIO sends it as a photo | a new message appeared ( 8:12 AM Sent ) | as expected |
| GRACE | Switch to another app for ~15 s, then back | FIDUNIO opens unlocked (5 min grace) | unlocked | as expected |
| HELP-FIRST-NO-CHAT | First HELP ever, to Simulator Carol, who has NEVER chatted with Alice: choose Carol only, Save, hold HELP 3 s | "HELP is sent", no error message anywhere (screen or pop-up); the server has the alert and the HELP message in a new Alice–Carol chat | settings: "Saved."; screen: "HELP is sent Simulator Carol is being called. Stay where you are. You: HELP Open in Maps Send I'm OK now"; pop-ups: none; warnings/errors in the app: none; server: alert open for Carol, HELP message in new chat: yes | as expected |
| HELP-FIRST-GROUP | First HELP to TWO contacts who never chatted with Alice (Carol and Simulator Owner): choose both, Save, hold HELP 3 s | "HELP is sent", no error message anywhere; the server has the alert for both and the HELP message in a new HELP group | settings: "Saved."; screen: "HELP is sent Simulator Carol and Simulator Owner are being called. Stay where you are. You: HELP Open in Maps Send I'm OK now"; pop-ups: none; warnings/errors in the app: ["warn: [2026-12-24T08:15:06.872Z]  @firebase/firestore: Firestore (12.19.0): RestConnection RPC 'BatchGetDocuments' 0x620ed148 failed with error:  {\"code\":\"unavailable\",\"name\":\"FirebaseError\"} url:  http://127.0.0.1:8080/v1/projects/demo-fidunio-simulator-tests/databases/(default)/documents:batchGet?key=de","warn: [2026-12-24T08:15:06.872Z]  @firebase/firestore: Firestore (12.19.0): RestConnection RPC 'BatchGetDocuments' 0x620ed148 failed with error:  {\"code\":\"unavailable\",\"name\":\"FirebaseError\"} url:  http://127.0.0.1:8080/v1/projects/demo-fidunio-simulator-tests/databases/(default)/documents:batchGet?key=de"]; server: alert open for both, HELP group: made, HELP message in it: yes | as expected |
| HELP-SETTINGS | Settings → HELP: the contacts list is closed; tap "Choose HELP contacts", tick Simulator Bob, Save | list closed at first; "Saved."; the server has Bob as the only HELP contact | list closed at first: true; screen: "Saved.", "HELP contacts: Simulator Bob"; server: enabled=true, contacts=1 | as expected |
| HELP-SAVE-REPEAT | 5 times: untick Bob → Save, then tick Bob → Save; check the contacts line and the HELP bar each time | every Save shows the right contacts, and the HELP bar follows | all 10 saves right | as expected |
| HELP-BAR | Back to Messages | one red HELP bar on the Messages screen, no banners | HELP bar shown; banners: none | as expected |
| HELP-QUICK-TAP | HELP screen: a quick tap on the big button (not held) | nothing is sent (it needs a 2-second hold) | nothing sent | as expected |
| HELP-DARK | Dark mode on; open the HELP hold screen | the title, hint and back arrow are clearly readable (contrast 4.5 or more) | contrast of title / hint / back: [15.2,15.2,15.2] | as expected |
| HELP-SEND | Press and hold the HELP button for 3 seconds; allow location when the phone asks | red "HELP is sent — Simulator Bob is being called", the conversation on the same screen, "I'm OK now"; server has an open alert for Bob | screen: "HELP is sent Simulator Bob is being called. Stay where you are. You: HELP Open in Maps Send I'm OK now"; location prompts answered: none shown; server: open alert for Bob | as expected |
| HELP-WRITE | On the same HELP screen: type "Help chat 7731" in the big box and tap Send | the message shows in the conversation on the HELP screen (no separate chat screen) | conversation on HELP screen: You: HELP Open in Maps You: Help chat 7731 ; reached the server: yes (11→12); app warnings: - | as expected |
| HELP-COMING-SEEN | Alice starts typing "draft 88" (not sent); Bob answers "I'm coming" (from his phone) | green "Simulator Bob is coming" on the same screen; the conversation and the unsent "draft 88" are still there | green: true; screen: "Simulator Bob is coming Stay where you are. You: HELP Open in Maps You: Help cha"; unsent text kept: "draft 88"; conversation still shown: true | as expected |
| HELP-OK | Tap "I'm OK now", then open the regular chat with Bob | the alert closes (server: safe); the regular chat has everything from the HELP screen: HELP, "Help chat 7731", "I'm OK now" | server: safe; bar: "HELP"; regular chat has HELP + message + OK: true (ELP contacts. 8:18 AM Sent You are now one of my HELP contacts. 8:19 AM Sent HELP Open in Maps 8:20 AM Sent Help chat 7731 8:20 AM Sent I'm OK now 8:20 AM Sent ) | as expected |
| HELP-INCOMING | The chat with Bob is made as if BOB started it (member order Bob, Alice). Bob sends HELP to Alice; Alice taps "I'm coming", types "On my way 5512" and taps Send | red "Simulator Bob needs HELP" opens by itself; after "I'm coming" the conversation is on the same screen; the message is sent (no "Conversation could not be started"); the server has Alice's answer | chat made by Bob first: true; opened: "‹ Simulator Bob needs HELP Sent at 8:21 AM Location is on it"; server: Alice is coming; conversation: You: I'm OK now You: I'm coming You: On my way 5512 ; "could not be started": false | as expected |
| HELP-RESUME | Bob sends HELP while FIDUNIO is in the background; Alice opens FIDUNIO again — back from the background (no PIN) — and taps nothing | the red "Simulator Bob needs HELP" screen is there by itself | screen: helpAlert "‹ Simulator Bob needs HELP Sent at 8:21 AM Location is on it"; HELP trace ["08:19:16 settings card contacts=0 (Saved.)","08:19:16 settings snapshot exists=true cache=false pending=false contacts=0","08:19:28 settings card contacts=0","08:19:31 settings card contacts=0","08:19:36 settings snapshot exists=true cache=false pending=true contacts=1","08:19:36 settings applied (this phone's save) contacts=1","08:19:36 saved contacts=1","08:19:36 settings snapshot exists=true cache=false pending=false contacts=1","08:19:37 settings card contacts=1 (Saved.)","08:22:03 HELP contact of 1"] | as expected |
| HELP-RESUME-RESTART | Bob sends HELP while FIDUNIO is in the background; Alice opens FIDUNIO again — FIDUNIO restarted and unlocked with the PIN — and taps nothing | the red "Simulator Bob needs HELP" screen is there by itself | screen: helpAlert "‹ Simulator Bob needs HELP Sent at 8:22 AM Location is on it"; HELP trace ["08:23:06 start","08:23:06 stop","08:23:07 settings snapshot exists=true cache=false pending=false contacts=1","08:23:07 settings applied (server read) contacts=1","08:23:07 reach saved false","08:23:07 HELP contact of 1"] | as expected |
| HELP-REMINDER | Bob chose Alice as a HELP contact; notifications were never turned on on this phone. Switch away and back | a red reminder on Messages: "Turn on notifications to hear HELP." with one button "Turn on" | reminder: "Turn on notifications to hear HELP. Turn on "; trace ["08:23:06 stop","08:23:07 settings snapshot exists=true cache=false pending=false contacts=1","08:23:07 settings applied (server read) contacts=1","08:23:07 reach saved false","08:23:07 HELP contact of 1","08:23:33 HELP contact of 1"] | as expected |
| HELP-TURN-ON | Tap "Turn on" and allow notifications when the phone asks | the phone asks once; after Allow the reminder goes away (or, if the test server cannot register this simulator, a clear message says why) | phone asked: Allow; reminder still shown: "Turn on notifications to hear HELP. Turn on "; message: Notifications could not be turned on: The operation couldn’t be completed. No APNS token specified before fetching FCM Token. Check the connection and try again.; server reach: {"df6919b5-6601-41fd-b467-2f94d94a9980":false} | as expected |
| HELP-TAP-ALARM | Bob sends HELP; Alice sees it and goes back to Messages; FIDUNIO goes to the background; the HELP alarm notification arrives and Alice taps it | FIDUNIO opens on the big red "Simulator Bob needs HELP" screen (not the regular chat) | TEST ERROR: the notification tap did not bring FIDUNIO to the front (in front: Settings) — tapped where the banner shows (201,95) with the Settings app in front; in front before: ["Settings","Settings",""] | **DIFFERENT** |
| HELP-TAP-CHAT | Same HELP still on: back to Messages, background; the CHAT notification of a message in the HELP conversation arrives and Alice taps it | the big red HELP screen opens (not the regular chat) | tapped where the banner shows (201,95) with the Settings app in front; in front before: ["Settings","Settings",""]; screen: helpAlert "‹ Simulator Bob needs HELP Sent at 8:24 AM Location is on it" | as expected |
| HELP-TAP-CHAT-AFTER | Bob taps "I'm OK now" (HELP over); Alice taps a chat notification from Bob | the regular chat with Bob opens, as usual | TEST ERROR: the notification tap did not bring FIDUNIO to the front (in front: Settings) — tapped where the banner shows (201,95) with the Settings app in front; in front before: ["Settings","Settings",""] | **DIFFERENT** |
| HELP-TAP-CHAT-FIRST | FIDUNIO asleep in the background; Bob sends HELP; Alice taps the CHAT notification first (FIDUNIO has not seen the HELP yet) | the big red "Simulator Bob needs HELP" screen opens, not the regular chat | tapped where the banner shows (201,95) with the Settings app in front; in front before: ["Settings","Settings",""]; screen: red HELP screen; ["08:24:51 server HELP check: helping 1, sending 0","08:24:51 opened from notification","08:26:07 server HELP check: helping 0, sending 0"] | as expected |
| HELP-CUT-CHAT | Your iPad's case: FIDUNIO asleep, Bob sends HELP, the database is not answering yet, Alice taps the regular CHAT notification | on 1.1.88 the regular chat opens — this reproduces your iPad (proof the test matches the real situation). After the server change this notification is not sent at all. | TEST ERROR: the notification tap did not bring FIDUNIO to the front (in front: Settings) — tapped where the banner shows (201,95) with the Settings app in front; in front before: ["Settings","Settings",""] | **DIFFERENT** |
| HELP-CUT-ALARM | FIDUNIO asleep, Bob sends HELP, the database is not answering yet, Alice taps the HELP notification (the only notification after the server change); the database answers again 20 s later | the red "Simulator Bob needs HELP" screen opens as soon as the database answers — never the regular chat | TEST ERROR: the notification tap did not bring FIDUNIO to the front (in front: Settings) — tapped where the banner shows (201,95) with the Settings app in front; in front before: ["Settings","Settings",""] | **DIFFERENT** |
| HELP-REACH | Alice's Settings → HELP with Bob chosen; Bob's notifications not confirmed, then Bob turns them on (from his phone) | first: "Simulator Bob can't hear HELP yet."; after Bob turns them on and Settings is opened again: no warning | before: "Simulator Bob can't hear HELP yet."; after: "Simulator Bob can't hear HELP yet." | **DIFFERENT** |
| HELP-SIGNOUT | Settings: Sign Out button | no PIN asked for Sign Out (protection removed); not tapped | Sign Out shown: true; Protect/Test removed: true | as expected |

### COPY — 02-copy-sheet.png

![02-copy-sheet.png](02-copy-sheet.png)

### SELECT-TEXT — 03-select-text-marked.png

![03-select-text-marked.png](03-select-text-marked.png)

### SELECT-TEXT — 04-select-text-done.png

![04-select-text-done.png](04-select-text-done.png)

### LINK — 05-link-missing.png

![05-link-missing.png](05-link-missing.png)

### LINK-PREVIEW — 06-link-preview.png

![06-link-preview.png](06-link-preview.png)

### EDIT — 07-edit-done.png

![07-edit-done.png](07-edit-done.png)

### ONLINE — 08-online-on.png

![08-online-on.png](08-online-on.png)

### ONLINE — 09-online-off.png

![09-online-off.png](09-online-off.png)

### ONLINE — 10-online-list.png

![10-online-list.png](10-online-list.png)

### SETTINGS-STEADY — 11-settings-steady.png

![11-settings-steady.png](11-settings-steady.png)

### PROFILE-PICTURE — 12-profile-picture-fitted.png

![12-profile-picture-fitted.png](12-profile-picture-fitted.png)

### PROFILE-PICTURE — 13-profile-picture-list.png

![13-profile-picture-list.png](13-profile-picture-list.png)

### PASTE — 15-after-paste.png

![15-after-paste.png](15-after-paste.png)

### PICTURE-PASTE — 16-picture-paste.png

![16-picture-paste.png](16-picture-paste.png)

### GRACE — 17-back-after-15s.png

![17-back-after-15s.png](17-back-after-15s.png)

### HELP-FIRST-NO-CHAT — 18-help-first-no-chat.png

![18-help-first-no-chat.png](18-help-first-no-chat.png)

### HELP-FIRST-GROUP — 19-help-first-group.png

![19-help-first-group.png](19-help-first-group.png)

### HELP-SETTINGS — 20-help-settings-closed.png

![20-help-settings-closed.png](20-help-settings-closed.png)

### HELP-SETTINGS — 21-help-settings-saved.png

![21-help-settings-saved.png](21-help-settings-saved.png)

### HELP-SAVE-REPEAT — 22-help-save-repeat.png

![22-help-save-repeat.png](22-help-save-repeat.png)

### HELP-BAR — 23-help-bar.png

![23-help-bar.png](23-help-bar.png)

### HELP-QUICK-TAP — 24-help-quick-tap.png

![24-help-quick-tap.png](24-help-quick-tap.png)

### HELP-DARK — 25-help-dark.png

![25-help-dark.png](25-help-dark.png)

### HELP-SEND — 26-help-sent.png

![26-help-sent.png](26-help-sent.png)

### HELP-WRITE — 27-help-chat-on-screen.png

![27-help-chat-on-screen.png](27-help-chat-on-screen.png)

### HELP-COMING-SEEN — 28-help-coming.png

![28-help-coming.png](28-help-coming.png)

### HELP-OK — 29-help-ok-regular-chat.png

![29-help-ok-regular-chat.png](29-help-ok-regular-chat.png)

### HELP-INCOMING — 30-help-incoming.png

![30-help-incoming.png](30-help-incoming.png)

### HELP-INCOMING — 31-help-im-coming-chat.png

![31-help-im-coming-chat.png](31-help-im-coming-chat.png)

### HELP-RESUME — 32-help-resume.png

![32-help-resume.png](32-help-resume.png)

### HELP-RESUME-RESTART — 33-help-resume-restart.png

![33-help-resume-restart.png](33-help-resume-restart.png)

### HELP-REMINDER — 34-help-reminder.png

![34-help-reminder.png](34-help-reminder.png)

### HELP-TURN-ON — 35-help-turn-on.png

![35-help-turn-on.png](35-help-turn-on.png)

### HELP-TAP-CHAT — 37-help-tap-chat.png

![37-help-tap-chat.png](37-help-tap-chat.png)

### HELP-TAP-CHAT-FIRST — 39-help-tap-chat-first.png

![39-help-tap-chat-first.png](39-help-tap-chat-first.png)

### HELP-REACH — 42-help-reach-warning.png

![42-help-reach-warning.png](42-help-reach-warning.png)

### HELP-REACH — 43-help-reach-ok.png

![43-help-reach-ok.png](43-help-reach-ok.png)

### HELP-SIGNOUT — 44-help-settings-kiss.png

![44-help-settings-kiss.png](44-help-settings-kiss.png)
