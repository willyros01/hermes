# FIDUNIO input probe — android — fix

| Check | What | Expected | Observed | |
|---|---|---|---|---|
| STARTUP-ONCE | After sign-in, count how many times each start-up step started | every step exactly once, in order | order: notification upkeep → conversations → blocked users → groups → HELP → activation → publish E2EE key → features / counts: {"notification upkeep":1,"conversations":1,"blocked users":1,"groups":1,"HELP":1,"activation":1,"publish E2EE key":1,"features":1} | as expected |
| COPY | Press and hold a message, tap Copy | sheet offers Copy; the phone clipboard then holds the message text | Copy button present; clipboard now: " Copy test 4417" | as expected |
| SELECT-TEXT | Press and hold a message, Select Text, press and hold one word, tap Copy, then Done | only that word is copied; Done goes back to the same chat | marked: "Copy"; copied: "Copy"; after Done: same chat | as expected |
| LINK | Send "Visit https://example.com today", tap the link: Cancel, then tap again: Open | "Open this link?" first; Cancel stays in the chat; Open shows the web page outside FIDUNIO | asked first: true; Cancel stayed in chat: true; after Open: org.chromium.webview_shell/.WebViewBrowserActivity | as expected |
| LINK-PREVIEW | The message "Visit https://example.com today" is in the chat | a preview card under the link with the page title "Example Domain" (read by the phone itself) | preview shown: "Example Domain example.com"; page reads: ["20:19:52 example.com read 576 characters"] | as expected |
| EDIT | Send "Edit me 101"; press and hold it, tap Edit, change it to "Edited 202", tap Save | the message now reads "Edited 202" with the word "Edited" (no extra bubble); the server has ONE new encrypted message (the edit, readable by older versions) and the original untouched; no plain text on the server | Save button visible above the keyboard: true; message under the box: ""; box started with "Edit me 101"; chat shows new text: true, old text gone: true; extra "✏️ Edited" bubble on screen: no; server: 1 new encrypted message(s), 0 changed; plain text on server: no | as expected |
| ONLINE | Bob opens FIDUNIO (his phone writes "online"); a little later he leaves it (writes "away") | green dot on Bob and "Online" in the chat header while he is online; both gone when he leaves; Alice's own phone tells the server she is online | header "Online" when Bob is online: true; gone when he leaves: true; green dot in the list: true; Alice's own mark on the server: online | as expected |
| FEATURES-OFF | Remove the features switch from the database (as before the owner runs the script); restart FIDUNIO; Bob tries to mark himself online; Alice sends "Off test 303" and presses and holds it | no green dot and no "Online"; Bob's online write is refused by the database; Alice's phone writes no online mark; Edit is still offered (it needs no switch); no error messages | Bob's online write refused: true; "Online" in header: false; green dot: false; Alice wrote an online mark: false; Edit offered: true; pop-ups: none; related warnings: none | as expected |
| SETTINGS-STEADY | Open Settings and touch nothing; measure where the buttons are at 0.3, 1, 2, 4 and 8 seconds | the buttons stay in place (moved less than 5 points) once Settings shows | button position (points) at 0.3 s, 1 s, 2 s, 4 s, 8 s: 749, 749, 749, 749, 749; first shown at 0.3 s; moved 0 points | as expected |
| PROFILE-PICTURE | Settings → Profile: tap "Choose picture", pick a wide photo, then Save Profile; Bob also has a picture | the photo is fitted into the round picture at once; after Save the server keeps a small picture (no web link typed); Bob's picture shows in the chat list | no web-link box: true; fitted picture: 192x192 ("Tap Save Profile to keep it."); save: "Profile updated."; server picture: data:image/jpeg;base64,… 1423 characters; Bob's picture in the list: true | as expected |
| PASTE | Press and hold the message box, tap the phone's Paste | the copied text appears in the message box | phone Copy (keyboard shortcut) used; phone Paste (keyboard shortcut) used; message box now: "Paste test 2286" | as expected |
| PICTURE-PASTE | A paste that carries a picture (what an iPhone sticker sends) | FIDUNIO sends it as a photo, and it really reaches the other person: it shows "Sent" and is on the server | bubble shown: true (8:26 PM Sent); shows Sent: true; on the server: true (5 → 6 messages); stuck-message warnings: none; retried and recovered: 0 | as expected |
| PICTURE-REPLY | Open the picture in large view, then tap the message box and type a reply | The large view closes, the message box has the keyboard, and the reply "Reply 404" is sent | large view closed: true; message box has the keyboard: true (focus on "messageBox"); reply in the chat: true ("Reply 404 8:26 PM Sent") | as expected |
| KEYBOARD-GIF | A GIF handed over by the keyboard (fix branch: native hand-over event) | FIDUNIO sends it as a photo | GIF message appeared | as expected |
| KEYBOARD-GIF-OFFER | Does the message box tell the keyboard it accepts GIFs? | yes on the fix branch | GIF types offered to the keyboard | as expected |
| CAMERA | Photo → Take a Picture | the camera opens | in front: com.android.camera2/com.android.camera.CaptureActivity | as expected |
| GRACE | Switch to another app for ~15 s, then back | FIDUNIO opens unlocked (5 min grace) | unlocked | as expected |
| BACK-CHAT | Back swipe from the edge while in a chat | goes back to the Messages list, FIDUNIO stays in front | Messages list shown | as expected |
| BACK-POPUP | Back swipe with a pop-up open | the pop-up closes first | pop-up was open; after Back: closed, chat still shown | as expected |
| BACK-MAIN | Back swipe on the Messages list | FIDUNIO goes to the background (still running) | started on Messages list; in front: com.android.settings/.Settings; FIDUNIO still running | as expected |
| BACK-RETURN | Return right after the Back swipe | unlocked (within grace) | unlocked | as expected |
| BACK-KEY | 3-button Back key while in a chat | goes back to the Messages list | Messages list shown | as expected |
| HELP-FIRST-NO-CHAT | First HELP ever, to Simulator Carol, who has NEVER chatted with Alice: choose Carol only, Save, hold HELP 3 s | "HELP is sent", no error message anywhere (screen or pop-up); the server has the alert and the HELP message in a new Alice–Carol chat | settings: "Saved."; screen: "HELP is sent Simulator Carol is being called. Stay where you are. You: HELP You: My location Open in Maps Send I'm OK now"; pop-ups: none; warnings/errors in the app: none; server: alert open for Carol, HELP message in new chat: yes | as expected |
| HELP-FIRST-GROUP | First HELP to TWO contacts who never chatted with Alice (Carol and Simulator Owner): choose both, Save, hold HELP 3 s | "HELP is sent", no error message anywhere; the server has the alert for both and the HELP message in a new HELP group | settings: "Saved."; screen: "HELP is sent Simulator Carol and Simulator Owner are being called. Stay where you are. You: HELP You: My location Open in Maps Send I'm OK now"; pop-ups: none; warnings/errors in the app: none; server: alert open for both, HELP group: made, HELP message in it: yes | as expected |
| HELP-SETTINGS | Settings → HELP: the contacts list is closed; tap "Choose HELP contacts", tick Simulator Bob, Save | list closed at first; "Saved."; the server has Bob as the only HELP contact | list closed at first: true; screen: "Saved.", "HELP contacts: Simulator Bob"; server: enabled=true, contacts=1 | as expected |
| HELP-SAVE-REPEAT | 5 times: untick Bob → Save, then tick Bob → Save; check the contacts line and the HELP bar each time | every Save shows the right contacts, and the HELP bar follows | all 10 saves right | as expected |
| HELP-BAR | Back to Messages | one red HELP bar on the Messages screen, no banners | HELP bar shown; banners: none | as expected |
| HELP-QUICK-TAP | HELP screen: a quick tap on the big button (not held) | nothing is sent (it needs a 2-second hold) | nothing sent | as expected |
| HELP-DARK | Dark mode on; open the HELP hold screen | the title, hint and back arrow are clearly readable (contrast 4.5 or more) | contrast of title / hint / back: [15.2,15.2,15.2] | as expected |
| HELP-SEND | Press and hold the HELP button for 3 seconds; allow location when the phone asks | red "HELP is sent — Simulator Bob is being called", the conversation on the same screen, "I'm OK now"; server has an open alert for Bob | screen: "HELP is sent Simulator Bob is being called. Stay where you are. You: HELP You: My location Open in Maps Send I'm OK now"; location prompts answered: none shown; server: open alert for Bob | as expected |
| HELP-WRITE | On the same HELP screen: type "Help chat 7731" in the big box and tap Send | the message shows in the conversation on the HELP screen (no separate chat screen) | conversation on HELP screen: You: HELP You: My location Open in Maps You: Help chat 7731; reached the server: yes (16→17); app warnings: - | as expected |
| HELP-COMING-SEEN | Alice starts typing "draft 88" (not sent); Bob answers "I'm coming" (from his phone) | green "Simulator Bob is coming" on the same screen; the conversation and the unsent "draft 88" are still there | green: true; screen: "Simulator Bob is coming Stay where you are. You: HELP You: My location Open in M"; unsent text kept: "draft 88"; conversation still shown: true | as expected |
| HELP-OK | Tap "I'm OK now", then open the regular chat with Bob | the alert closes (server: safe); the regular chat has everything from the HELP screen: HELP, "Help chat 7731", "I'm OK now" | server: safe; bar: "HELP"; regular chat has HELP + message + OK: true (nt You are now one of my HELP contacts. 8:36 PM Sent HELP 8:36 PM Sent My location Open in Maps 8:36 PM Sent Help chat 7731 8:37 PM Sent I'm OK now 8:37 PM Sent) | as expected |
| HELP-INCOMING | The chat with Bob is made as if BOB started it (member order Bob, Alice). Bob sends HELP to Alice; Alice taps "I'm coming", types "On my way 5512" and taps Send | red "Simulator Bob needs HELP" opens by itself; after "I'm coming" the conversation is on the same screen; the message is sent (no "Conversation could not be started"); the server has Alice's answer | chat made by Bob first: true; opened: "‹ Simulator Bob needs HELP Sent at 8:37 PM Location is on it"; server: Alice is coming; conversation: You: I'm OK now You: I'm coming You: On my way 5512; "could not be started": false | as expected |
| HELP-RESUME | Bob sends HELP while FIDUNIO is in the background; Alice opens FIDUNIO again — back from the background (no PIN) — and taps nothing | the red "Simulator Bob needs HELP" screen is there by itself | screen: helpAlert "‹ Simulator Bob needs HELP Sent at 8:38 PM Location is on it"; HELP trace ["20:35:51 settings card contacts=0","20:36:00 settings snapshot exists=true cache=false pending=true contacts=1","20:36:00 settings applied (this phone's save) contacts=1","20:36:00 saved contacts=1","20:36:00 settings snapshot exists=true cache=false pending=false contacts=1","20:36:00 contact chat ready xHabfp","20:36:00 settings card contacts=1 (Saved.)","20:36:51 HELP message: location follows later","20:36:52 HELP location sent after","20:38:15 HELP contact of 1"] | as expected |
| HELP-RESUME-RESTART | Bob sends HELP while FIDUNIO is in the background; Alice opens FIDUNIO again — FIDUNIO restarted and unlocked with the PIN — and taps nothing | the red "Simulator Bob needs HELP" screen is there by itself | screen: helpAlert "‹ Simulator Bob needs HELP Sent at 8:38 PM Location is on it"; HELP trace ["20:38:58 start","20:38:58 stop","20:38:58 settings snapshot exists=true cache=false pending=false contacts=1","20:38:58 settings applied (server read) contacts=1","20:38:59 HELP contact of 1"] | as expected |
| HELP-TAP-ALARM | Bob sends HELP; Alice sees it and goes back to Messages; FIDUNIO goes to the background; the HELP alarm notification arrives and Alice taps it | FIDUNIO opens on the big red "Simulator Bob needs HELP" screen (not the regular chat) | Android: launch with the notification data; screen: helpAlert "‹ Simulator Bob needs HELP Sent at 8:39 PM Location is on it" | as expected |
| HELP-TAP-CHAT | Same HELP still on: back to Messages, background; the CHAT notification of a message in the HELP conversation arrives and Alice taps it | the big red HELP screen opens (not the regular chat) | Android: launch with the notification data; screen: helpAlert "‹ Simulator Bob needs HELP Sent at 8:39 PM Location is on it" | as expected |
| HELP-TAP-CHAT-AFTER | Bob taps "I'm OK now" (HELP over); Alice taps a chat notification from Bob | the regular chat with Bob opens, as usual | Android: launch with the notification data; screen: chat | as expected |
| HELP-TAP-CHAT-FIRST | FIDUNIO asleep in the background; Bob sends HELP; Alice taps the CHAT notification first (FIDUNIO has not seen the HELP yet) | the big red "Simulator Bob needs HELP" screen opens, not the regular chat | Android: launch with the notification data; screen: red HELP screen; ["20:39:58 server HELP check: helping 0, sending 0","20:40:28 server HELP check: helping 1, sending 0","20:40:28 opened from notification"] | as expected |
| HELP-REACH | Alice's Settings → HELP with Bob chosen; Bob's notifications not confirmed, then Bob turns them on (from his phone) | first: "Simulator Bob can't hear HELP yet."; after Bob turns them on and Settings is opened again: no warning | before: "Simulator Bob can't hear HELP yet."; after: "no warning" | as expected |
| HELP-SIGNOUT | Settings: Sign Out button | no PIN asked for Sign Out (protection removed); not tapped | Sign Out shown: true; Protect/Test removed: true | as expected |
| PIN-MISSING-ASKS | Delete only the lock PIN record, restart FIDUNIO | password + PIN screen ("PIN record is missing"); no PIN-only screen; FIDUNIO not open | record before: true; deleted: true; password box: true; FIDUNIO open: false; screen: "FIDUNIO Private Messaging This device's PIN record is missing. Enter your password and PIN to unlock. Password Show pass" | as expected |
| PIN-MISSING-WRONG | Type the password and a WRONG PIN | stays locked, "Nothing was changed" | FIDUNIO open: false; PIN record written: false; message: "Could not unlock with this password and PIN. Nothing was changed." | as expected |
| PIN-MISSING-RIGHT | Type the password and the right PIN | FIDUNIO opens; the same PIN is saved back; after a restart the normal PIN screen unlocks with it | opened: true; PIN record saved back: true; next start PIN-only: true; same PIN unlocks: true | as expected |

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

### SETTINGS-STEADY — 13-settings-steady.png

![13-settings-steady.png](13-settings-steady.png)

### PROFILE-PICTURE — 14-profile-picture-fitted.png

![14-profile-picture-fitted.png](14-profile-picture-fitted.png)

### PROFILE-PICTURE — 15-profile-picture-list.png

![15-profile-picture-list.png](15-profile-picture-list.png)

### PASTE — 17-after-paste.png

![17-after-paste.png](17-after-paste.png)

### PICTURE-PASTE — 18-picture-paste.png

![18-picture-paste.png](18-picture-paste.png)

### PICTURE-REPLY — 19-picture-large-view.png

![19-picture-large-view.png](19-picture-large-view.png)

### PICTURE-REPLY — 20-picture-reply-sent.png

![20-picture-reply-sent.png](20-picture-reply-sent.png)

### KEYBOARD-GIF — 21-keyboard-gif.png

![21-keyboard-gif.png](21-keyboard-gif.png)

### CAMERA — 22-after-take-picture.png

![22-after-take-picture.png](22-after-take-picture.png)

### GRACE — 23-back-after-15s.png

![23-back-after-15s.png](23-back-after-15s.png)

### BACK-CHAT — 24-back-from-chat.png

![24-back-from-chat.png](24-back-from-chat.png)

### BACK-POPUP — 25-back-popup.png

![25-back-popup.png](25-back-popup.png)

### BACK-MAIN — 26-back-main.png

![26-back-main.png](26-back-main.png)

### BACK-RETURN — 27-return-after-back.png

![27-return-after-back.png](27-return-after-back.png)

### BACK-KEY — 28-back-key.png

![28-back-key.png](28-back-key.png)

### HELP-FIRST-NO-CHAT — 29-help-first-no-chat.png

![29-help-first-no-chat.png](29-help-first-no-chat.png)

### HELP-FIRST-GROUP — 30-help-first-group.png

![30-help-first-group.png](30-help-first-group.png)

### HELP-SETTINGS — 31-help-settings-closed.png

![31-help-settings-closed.png](31-help-settings-closed.png)

### HELP-SETTINGS — 32-help-settings-saved.png

![32-help-settings-saved.png](32-help-settings-saved.png)

### HELP-SAVE-REPEAT — 33-help-save-repeat.png

![33-help-save-repeat.png](33-help-save-repeat.png)

### HELP-BAR — 34-help-bar.png

![34-help-bar.png](34-help-bar.png)

### HELP-QUICK-TAP — 35-help-quick-tap.png

![35-help-quick-tap.png](35-help-quick-tap.png)

### HELP-DARK — 36-help-dark.png

![36-help-dark.png](36-help-dark.png)

### HELP-SEND — 37-help-sent.png

![37-help-sent.png](37-help-sent.png)

### HELP-WRITE — 38-help-chat-on-screen.png

![38-help-chat-on-screen.png](38-help-chat-on-screen.png)

### HELP-COMING-SEEN — 39-help-coming.png

![39-help-coming.png](39-help-coming.png)

### HELP-OK — 40-help-ok-regular-chat.png

![40-help-ok-regular-chat.png](40-help-ok-regular-chat.png)

### HELP-INCOMING — 41-help-incoming.png

![41-help-incoming.png](41-help-incoming.png)

### HELP-INCOMING — 42-help-im-coming-chat.png

![42-help-im-coming-chat.png](42-help-im-coming-chat.png)

### HELP-RESUME — 43-help-resume.png

![43-help-resume.png](43-help-resume.png)

### HELP-RESUME-RESTART — 44-help-resume-restart.png

![44-help-resume-restart.png](44-help-resume-restart.png)

### HELP-TAP-ALARM — 45-help-tap-alarm.png

![45-help-tap-alarm.png](45-help-tap-alarm.png)

### HELP-TAP-CHAT — 46-help-tap-chat.png

![46-help-tap-chat.png](46-help-tap-chat.png)

### HELP-TAP-CHAT-AFTER — 47-help-tap-chat-after.png

![47-help-tap-chat-after.png](47-help-tap-chat-after.png)

### HELP-TAP-CHAT-FIRST — 48-help-tap-chat-first.png

![48-help-tap-chat-first.png](48-help-tap-chat-first.png)

### HELP-REACH — 49-help-reach-warning.png

![49-help-reach-warning.png](49-help-reach-warning.png)

### HELP-REACH — 50-help-reach-ok.png

![50-help-reach-ok.png](50-help-reach-ok.png)

### HELP-SIGNOUT — 51-help-settings-kiss.png

![51-help-settings-kiss.png](51-help-settings-kiss.png)

### PIN-MISSING-ASKS — 52-pin-missing.png

![52-pin-missing.png](52-pin-missing.png)

### PIN-MISSING-WRONG — 53-pin-wrong.png

![53-pin-wrong.png](53-pin-wrong.png)

### PIN-MISSING-RIGHT — 54-pin-restored.png

![54-pin-restored.png](54-pin-restored.png)

### PIN-MISSING-RIGHT — 55-pin-normal-again.png

![55-pin-normal-again.png](55-pin-normal-again.png)
