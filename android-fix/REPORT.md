# FIDUNIO input probe — android — fix

| Check | What | Expected | Observed | |
|---|---|---|---|---|
| STARTUP-ONCE | After sign-in, count how many times each start-up step started | every step exactly once, in order | order: notification upkeep → conversations → blocked users → groups → HELP → activation → publish E2EE key → features / counts: {"notification upkeep":1,"conversations":1,"blocked users":1,"groups":1,"HELP":1,"activation":1,"publish E2EE key":1,"features":1} | as expected |
| COPY | Press and hold a message, tap Copy | sheet offers Copy; the phone clipboard then holds the message text | Copy button present; clipboard now: " Copy test 4417" | as expected |
| SELECT-TEXT | Press and hold a message, Select Text, press and hold one word, tap Copy, then Done | only that word is copied; Done goes back to the same chat | marked: "Copy"; copied: "Copy"; after Done: same chat | as expected |
| LINK | Send "Visit https://example.com today", tap the link: Cancel, then tap again: Open | "Open this link?" first; Cancel stays in the chat; Open shows the web page outside FIDUNIO | asked first: true; Cancel stayed in chat: true; after Open: org.chromium.webview_shell/.WebViewBrowserActivity | as expected |
| LINK-PREVIEW | The message "Visit https://example.com today" is in the chat | a preview card under the link with the page title "Example Domain" (read by the phone itself) | preview shown: "Example Domain example.com"; page reads: ["23:51:41 example.com read 576 characters"] | as expected |
| EDIT | Send "Edit me 101"; press and hold it, tap Edit, change it to "Edited 202", tap Save | the message now reads "Edited 202" with the word "Edited" (no extra bubble); the server has ONE new encrypted message (the edit, readable by older versions) and the original untouched; no plain text on the server | Save button visible above the keyboard: true; message under the box: ""; box started with "Edit me 101"; chat shows new text: true, old text gone: true; extra "✏️ Edited" bubble on screen: no; server: 1 new encrypted message(s), 0 changed; plain text on server: no | as expected |
| ONLINE | Bob opens FIDUNIO (his phone writes "online"); a little later he leaves it (writes "away") | green dot on Bob and "Online" in the chat header while he is online; both gone when he leaves; Alice's own phone tells the server she is online | header "Online" when Bob is online: true; gone when he leaves: true; green dot in the list: true; Alice's own mark on the server: online | as expected |
| FEATURES-OFF | Remove the features switch from the database (as before the owner runs the script); restart FIDUNIO; Bob tries to mark himself online; Alice sends "Off test 303" and presses and holds it | no green dot and no "Online"; Bob's online write is refused by the database; Alice's phone writes no online mark; Edit is still offered (it needs no switch); no error messages | Bob's online write refused: true; "Online" in header: false; green dot: false; Alice wrote an online mark: false; Edit offered: true; pop-ups: none; related warnings: none | as expected |
| CALL-READY | After unlock, FIDUNIO registers this phone for calls | the phone has a call key vouched for Bob on the server, and the call button shows in the chat with Bob | vouched call key on the server: true; call button in the chat: false; call part ready on the phone: true (android) | **DIFFERENT** |
| CALL-OUT | Alice taps the call button in the chat with Bob; Bob's phone answers; both talk for 3 seconds; Alice taps Hang up | "Calling…", then the call connects; sound flows both ways (encrypted end to end); Hang up ends it for both; the chat shows the call | TEST ERROR: the button #callBtn is not on the screen | **DIFFERENT** |
| CALL-IN | Bob calls Alice; her phone rings; she answers; Bob talks for 3 seconds, then hangs up | her phone rings with Bob's name; after Answer the call connects with sound both ways; when Bob hangs up her phone ends the call; the chat shows the call | rang: ringing; Bob's name shown: true; answered and connected on Bob's side: true; Alice's phone in the call: active; sound Bob→Alice: 474 bytes; sound Alice→Bob: 160 packets; ended when Bob hung up: idle; chat shows the call: false | **DIFFERENT** |
| CALL-DECLINE | Bob calls; Alice taps Decline | Bob's phone is told "declined" (server); her phone stops ringing | rang: ringing; server says: ended/declined; her phone: idle | as expected |
| CALL-MISSED | Bob calls and gives up after 8 seconds (nobody answers) | her phone stops ringing by itself; the chat shows "Missed call" | rang: ringing; stopped by itself: idle; "Missed call" in the chat: false | **DIFFERENT** |
| CALL-NOT-READY | Bob's phone is on an older FIDUNIO (no call key), then on the new one but not opened since (no vouch); Alice taps call each time | plain words: "Simulator Bob needs to update FIDUNIO to take calls." then "… needs to open FIDUNIO once to take calls."; no call is made | TEST ERROR: the button #callBtn is not on the screen | **DIFFERENT** |
| SETTINGS-STEADY | Open Settings and touch nothing; measure where the buttons are at 0.3, 1, 2, 4 and 8 seconds | the buttons stay in place (moved less than 5 points) once Settings shows | button position (points) at 0.3 s, 1 s, 2 s, 4 s, 8 s: 749, 749, 749, 749, 749; first shown at 0.3 s; moved 0 points | as expected |
| PROFILE-PICTURE | Settings → Profile: tap "Choose picture", pick a wide photo, then Save Profile; Bob also has a picture | the photo is fitted into the round picture at once; after Save the server keeps a small picture (no web link typed); Bob's picture shows in the chat list | no web-link box: true; fitted picture: 192x192 ("Tap Save Profile to keep it."); save: "Profile updated."; server picture: data:image/jpeg;base64,… 1423 characters; Bob's picture in the list: true | as expected |
| PASTE | Press and hold the message box, tap the phone's Paste | the copied text appears in the message box | phone Copy (keyboard shortcut) used; phone Paste (keyboard shortcut) used; message box now: "Paste test 2286" | as expected |
| PICTURE-PASTE | A paste that carries a picture (what an iPhone sticker sends) | FIDUNIO sends it as a photo, and it really reaches the other person: it shows "Sent" and is on the server | bubble shown: true (11:59 PM Sent); shows Sent: true; on the server: true (5 → 6 messages); stuck-message warnings: none; retried and recovered: 0 | as expected |
| PICTURE-REPLY | Open the picture in large view, then tap the message box and type a reply | The large view closes, the message box has the keyboard, and the reply "Reply 404" is sent | large view closed: true; message box has the keyboard: true (focus on "messageBox"); reply in the chat: true ("Reply 404 12:00 AM Sent") | as expected |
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
| HELP-GROUP-HICCUP | Carol and Owner as HELP contacts; hold HELP; the database stops answering for 3 s just as the HELP message goes out | the HELP message still reaches the HELP group (on the server, shows "Sent") within 15 s of the database answering again | HELP group messages on the server: 3 → 5 (0.0 s after the database answered again); screen: "HELP is sent Simulator Carol and Simulator Owner are being called. Stay where you are. You: HELP You: My location Open in Maps Send I'm OK n" | as expected |
| REPLY-PICTURE | In a group: send a photo, press and hold it, tap Reply, type "Nice 505", send | the reply shows the photo small in its quote; tapping the small photo opens it large | small photo in the reply quote: true; tapping it opened the photo large: true | as expected |
| SEEN-BY | In the group: Carol has seen your last message, Owner has received it; press and hold that message | the menu says "Seen by: Simulator Carol" and "Received, not seen yet: Simulator Owner" | menu shows: "Seen by: Simulator Carol Received, not seen yet: Simulator Owner" | as expected |
| HELP-SETTINGS | Settings → HELP: the contacts list is closed; tap "Choose HELP contacts", tick Simulator Bob, Save | list closed at first; "Saved."; the server has Bob as the only HELP contact | list closed at first: true; screen: "Saved.", "HELP contacts: Simulator Bob"; server: enabled=true, contacts=1 | as expected |
| HELP-SAVE-REPEAT | 5 times: untick Bob → Save, then tick Bob → Save; check the contacts line and the HELP bar each time | every Save shows the right contacts, and the HELP bar follows | all 10 saves right | as expected |
| HELP-BAR | Back to Messages | one red HELP bar on the Messages screen, no banners | HELP bar shown; banners: none | as expected |
| HELP-QUICK-TAP | HELP screen: a quick tap on the big button (not held) | nothing is sent (it needs a 2-second hold) | nothing sent | as expected |
| HELP-DARK | Dark mode on; open the HELP hold screen | the title, hint and back arrow are clearly readable (contrast 4.5 or more) | contrast of title / hint / back: [15.2,15.2,15.2] | as expected |
| HELP-SEND | Press and hold the HELP button for 3 seconds; allow location when the phone asks | red "HELP is sent — Simulator Bob is being called", the conversation on the same screen, "I'm OK now"; server has an open alert for Bob | screen: "HELP is sent Simulator Bob is being called. Stay where you are. You: HELP You: My location Open in Maps Send I'm OK now"; location prompts answered: none shown; server: open alert for Bob | as expected |
| HELP-WRITE | On the same HELP screen: type "Help chat 7731" in the big box and tap Send | the message shows in the conversation on the HELP screen (no separate chat screen) | conversation on HELP screen: You: HELP You: My location Open in Maps You: Help chat 7731; reached the server: yes (16→17); app warnings: - | as expected |
| HELP-COMING-SEEN | Alice starts typing "draft 88" (not sent); Bob answers "I'm coming" (from his phone) | green "Simulator Bob is coming" on the same screen; the conversation and the unsent "draft 88" are still there | green: true; screen: "Simulator Bob is coming Stay where you are. You: HELP You: My location Open in M"; unsent text kept: "draft 88"; conversation still shown: true | as expected |
| HELP-OK | Tap "I'm OK now", then open the regular chat with Bob | the alert closes (server: safe); the regular chat has everything from the HELP screen: HELP, "Help chat 7731", "I'm OK now" | server: safe; bar: "HELP"; regular chat has HELP + message + OK: true (u are now one of my HELP contacts. 12:11 AM Sent HELP 12:12 AM Sent My location Open in Maps 12:12 AM Sent Help chat 7731 12:12 AM Sent I'm OK now 12:13 AM Sent) | as expected |
| HELP-INCOMING | The chat with Bob is made as if BOB started it (member order Bob, Alice). Bob sends HELP to Alice; Alice taps "I'm coming", types "On my way 5512" and taps Send | red "Simulator Bob needs HELP" opens by itself; after "I'm coming" the conversation is on the same screen; the message is sent (no "Conversation could not be started"); the server has Alice's answer | chat made by Bob first: true; opened: "‹ Simulator Bob needs HELP Sent at 12:13 AM Location is on i"; server: Alice is coming; conversation: You: I'm OK now You: I'm coming You: On my way 5512; "could not be started": false | as expected |
| HELP-RESUME | Bob sends HELP while FIDUNIO is in the background; Alice opens FIDUNIO again — back from the background (no PIN) — and taps nothing | the red "Simulator Bob needs HELP" screen is there by itself | screen: helpAlert "‹ Simulator Bob needs HELP Sent at 12:13 AM Location is on i"; HELP trace ["00:11:41 settings applied (this phone's save) contacts=1","00:11:41 saved contacts=1","00:11:41 settings card contacts=1 (Saved.)","00:11:41 settings snapshot exists=true cache=false pending=false contacts=1","00:11:42 settings card contacts=1 (Saved.)","00:11:42 settings card contacts=1 (Saved.)","00:11:42 contact chat ready Jran0f","00:12:33 HELP message: location follows later","00:12:34 HELP location sent after","00:13:58 HELP contact of 1"] | as expected |
| HELP-RESUME-RESTART | Bob sends HELP while FIDUNIO is in the background; Alice opens FIDUNIO again — FIDUNIO restarted and unlocked with the PIN — and taps nothing | the red "Simulator Bob needs HELP" screen is there by itself | screen: helpAlert "‹ Simulator Bob needs HELP Sent at 12:14 AM Location is on i"; HELP trace ["00:14:40 start","00:14:40 stop","00:14:42 settings snapshot exists=true cache=false pending=false contacts=1","00:14:42 settings applied (server read) contacts=1","00:14:42 HELP contact of 1"] | as expected |
| HELP-TAP-ALARM | Bob sends HELP; Alice sees it and goes back to Messages; FIDUNIO goes to the background; the HELP alarm notification arrives and Alice taps it | FIDUNIO opens on the big red "Simulator Bob needs HELP" screen (not the regular chat) | Android: launch with the notification data; screen: helpAlert "‹ Simulator Bob needs HELP Sent at 12:14 AM Location is on i" | as expected |
| HELP-TAP-CHAT | Same HELP still on: back to Messages, background; the CHAT notification of a message in the HELP conversation arrives and Alice taps it | the big red HELP screen opens (not the regular chat) | Android: launch with the notification data; screen: helpAlert "‹ Simulator Bob needs HELP Sent at 12:14 AM Location is on i" | as expected |
| HELP-TAP-CHAT-AFTER | Bob taps "I'm OK now" (HELP over); Alice taps a chat notification from Bob | the regular chat with Bob opens, as usual | Android: launch with the notification data; screen: chat | as expected |
| HELP-TAP-CHAT-FIRST | FIDUNIO asleep in the background; Bob sends HELP; Alice taps the CHAT notification first (FIDUNIO has not seen the HELP yet) | the big red "Simulator Bob needs HELP" screen opens, not the regular chat | Android: launch with the notification data; screen: red HELP screen; ["00:15:36 server HELP check: helping 0, sending 0","00:16:06 server HELP check: helping 1, sending 0","00:16:06 opened from notification"] | as expected |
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

### CALL-READY — 13-call-ready.png

![13-call-ready.png](13-call-ready.png)

### CALL-IN — 15-call-in-ringing.png

![15-call-in-ringing.png](15-call-in-ringing.png)

### CALL-IN — 16-call-in-talking.png

![16-call-in-talking.png](16-call-in-talking.png)

### CALL-IN — 17-call-in-done.png

![17-call-in-done.png](17-call-in-done.png)

### CALL-DECLINE — 18-call-declined.png

![18-call-declined.png](18-call-declined.png)

### CALL-MISSED — 19-call-missed.png

![19-call-missed.png](19-call-missed.png)

### SETTINGS-STEADY — 21-settings-steady.png

![21-settings-steady.png](21-settings-steady.png)

### PROFILE-PICTURE — 22-profile-picture-fitted.png

![22-profile-picture-fitted.png](22-profile-picture-fitted.png)

### PROFILE-PICTURE — 23-profile-picture-list.png

![23-profile-picture-list.png](23-profile-picture-list.png)

### PASTE — 25-after-paste.png

![25-after-paste.png](25-after-paste.png)

### PICTURE-PASTE — 26-picture-paste.png

![26-picture-paste.png](26-picture-paste.png)

### PICTURE-REPLY — 27-picture-large-view.png

![27-picture-large-view.png](27-picture-large-view.png)

### PICTURE-REPLY — 28-picture-reply-sent.png

![28-picture-reply-sent.png](28-picture-reply-sent.png)

### KEYBOARD-GIF — 29-keyboard-gif.png

![29-keyboard-gif.png](29-keyboard-gif.png)

### CAMERA — 30-after-take-picture.png

![30-after-take-picture.png](30-after-take-picture.png)

### GRACE — 31-back-after-15s.png

![31-back-after-15s.png](31-back-after-15s.png)

### BACK-CHAT — 32-back-from-chat.png

![32-back-from-chat.png](32-back-from-chat.png)

### BACK-POPUP — 33-back-popup.png

![33-back-popup.png](33-back-popup.png)

### BACK-MAIN — 34-back-main.png

![34-back-main.png](34-back-main.png)

### BACK-RETURN — 35-return-after-back.png

![35-return-after-back.png](35-return-after-back.png)

### BACK-KEY — 36-back-key.png

![36-back-key.png](36-back-key.png)

### HELP-FIRST-NO-CHAT — 37-help-first-no-chat.png

![37-help-first-no-chat.png](37-help-first-no-chat.png)

### HELP-FIRST-GROUP — 38-help-first-group.png

![38-help-first-group.png](38-help-first-group.png)

### HELP-GROUP-HICCUP — 39-help-group-hiccup.png

![39-help-group-hiccup.png](39-help-group-hiccup.png)

### REPLY-PICTURE — 40-reply-picture.png

![40-reply-picture.png](40-reply-picture.png)

### SEEN-BY — 42-seen-by.png

![42-seen-by.png](42-seen-by.png)

### HELP-SETTINGS — 43-help-settings-closed.png

![43-help-settings-closed.png](43-help-settings-closed.png)

### HELP-SETTINGS — 44-help-settings-saved.png

![44-help-settings-saved.png](44-help-settings-saved.png)

### HELP-SAVE-REPEAT — 45-help-save-repeat.png

![45-help-save-repeat.png](45-help-save-repeat.png)

### HELP-BAR — 46-help-bar.png

![46-help-bar.png](46-help-bar.png)

### HELP-QUICK-TAP — 47-help-quick-tap.png

![47-help-quick-tap.png](47-help-quick-tap.png)

### HELP-DARK — 48-help-dark.png

![48-help-dark.png](48-help-dark.png)

### HELP-SEND — 49-help-sent.png

![49-help-sent.png](49-help-sent.png)

### HELP-WRITE — 50-help-chat-on-screen.png

![50-help-chat-on-screen.png](50-help-chat-on-screen.png)

### HELP-COMING-SEEN — 51-help-coming.png

![51-help-coming.png](51-help-coming.png)

### HELP-OK — 52-help-ok-regular-chat.png

![52-help-ok-regular-chat.png](52-help-ok-regular-chat.png)

### HELP-INCOMING — 53-help-incoming.png

![53-help-incoming.png](53-help-incoming.png)

### HELP-INCOMING — 54-help-im-coming-chat.png

![54-help-im-coming-chat.png](54-help-im-coming-chat.png)

### HELP-RESUME — 55-help-resume.png

![55-help-resume.png](55-help-resume.png)

### HELP-RESUME-RESTART — 56-help-resume-restart.png

![56-help-resume-restart.png](56-help-resume-restart.png)

### HELP-TAP-ALARM — 57-help-tap-alarm.png

![57-help-tap-alarm.png](57-help-tap-alarm.png)

### HELP-TAP-CHAT — 58-help-tap-chat.png

![58-help-tap-chat.png](58-help-tap-chat.png)

### HELP-TAP-CHAT-AFTER — 59-help-tap-chat-after.png

![59-help-tap-chat-after.png](59-help-tap-chat-after.png)

### HELP-TAP-CHAT-FIRST — 60-help-tap-chat-first.png

![60-help-tap-chat-first.png](60-help-tap-chat-first.png)

### HELP-REACH — 61-help-reach-warning.png

![61-help-reach-warning.png](61-help-reach-warning.png)

### HELP-REACH — 62-help-reach-ok.png

![62-help-reach-ok.png](62-help-reach-ok.png)

### HELP-SIGNOUT — 63-help-settings-kiss.png

![63-help-settings-kiss.png](63-help-settings-kiss.png)

### PIN-MISSING-ASKS — 64-pin-missing.png

![64-pin-missing.png](64-pin-missing.png)

### PIN-MISSING-WRONG — 65-pin-wrong.png

![65-pin-wrong.png](65-pin-wrong.png)

### PIN-MISSING-RIGHT — 66-pin-restored.png

![66-pin-restored.png](66-pin-restored.png)

### PIN-MISSING-RIGHT — 67-pin-normal-again.png

![67-pin-normal-again.png](67-pin-normal-again.png)
