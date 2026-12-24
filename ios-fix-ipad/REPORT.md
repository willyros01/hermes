# FIDUNIO input probe — ios iPad — fix

| Check | What | Expected | Observed | |
|---|---|---|---|---|
| STARTUP-ONCE | After sign-in, count how many times each start-up step started | every step exactly once, in order | order: notification upkeep → conversations → blocked users → groups → HELP → activation → publish E2EE key → features / counts: {"notification upkeep":1,"conversations":1,"blocked users":1,"groups":1,"HELP":1,"activation":1,"publish E2EE key":1,"features":1} | as expected |
| IPAD-LAYOUT | iPad simulator, chat with Bob open | two-panel layout (list on the left, chat on the right) | two-panel with chat open | as expected |
| IPAD-BAR-LIVE | With the chat open, HELP contacts arrive from the server (Bob chosen on another device); touch nothing | the red HELP bar appears in the left panel within 20 s, without touching anything | HELP bar shown; still in chat: true; trace ["20:43:50 stop","20:43:51 settings snapshot exists=false cache=false pending=false contacts=-","20:43:51 settings applied (server read) contacts=0","20:44:05 notify status failed","20:44:05 HELP contact of 0","20:44:27 settings snapshot exists=true cache=false pending=false contacts=1","20:44:27 settings applied (server read) contacts=1","20:44:27 bar redrawn shown"] | as expected |
| IPAD-BAR-RESTART-1 | Restart FIDUNIO, unlock with the PIN, touch nothing (round 1 of 3) | the red HELP bar is there within 20 s, without touching anything | TEST ERROR: the app did not answer | **DIFFERENT** |
| IPAD-BAR-RESTART-2 | Restart FIDUNIO, unlock with the PIN, touch nothing (round 2 of 3) | the red HELP bar is there within 20 s, without touching anything | unlocked: true; HELP bar shown; route: messages; trace ["20:49:28 start","20:49:28 stop","20:49:29 settings snapshot exists=true cache=false pending=false contacts=1","20:49:29 settings applied (server read) contacts=1","20:49:29 bar redrawn shown"] | as expected |
| IPAD-BAR-RESTART-3 | Restart FIDUNIO, unlock with the PIN, touch nothing (round 3 of 3) | the red HELP bar is there within 20 s, without touching anything | unlocked: true; HELP bar shown; route: messages; trace ["20:50:11 start","20:50:11 stop","20:50:11 settings snapshot exists=true cache=false pending=false contacts=1","20:50:11 settings applied (server read) contacts=1","20:50:11 bar redrawn shown"] | as expected |
| IPAD-SETTINGS-FILL | Restart FIDUNIO, unlock, open Settings at once; touch nothing else | every part of Settings filled; the page is never rebuilt while loading | filled after 18.6 s; page rebuilt while open: 0 time(s); still filled 8 s later: true | as expected |
| IPAD-HELP-RESUME | Bob sends HELP to Alice while FIDUNIO is in the background (Home screen); Alice opens FIDUNIO again and taps nothing | the red "Simulator Bob needs HELP" screen is there by itself | screen: helpAlert "‹ Simulator Bob needs HELP Sent at 8:51 PM Location is on it"; HELP trace ["20:50:57 settings card contacts=1","20:50:57 settings card contacts=1","20:50:57 settings card contacts=1","20:50:57 settings card contacts=1","20:51:08 notify status failed","20:51:08 HELP contact of 0","20:52:01 reach saved false","20:52:02 HELP contact of 1"] | as expected |
| IPAD-HELP-FIRST-FOUR | Restart, unlock; Settings → HELP: choose Carol, Owner, Dave and Erin (none ever chatted with Alice), Save; then hold HELP 3 s | "Saved."; "HELP is sent"; no error message anywhere; on the server: the alert for all 4, the HELP group with the HELP message, and a new chat with each of the 4 | chosen: ["Simulator Carol","Simulator Dave","Simulator Erin","Simulator Owner"]; save: "Saved."; screen: "HELP is sent Simulator Carol, Simulator Dave, Simulator Erin and Simulator Owner are being called. Stay where you are. No messages yet. Send"; pop-ups: none; app warnings: none; server: alert for all 4: 1, HELP group: 1 with 0 message(s), new chats (messages each): [1,1,1,1] | **DIFFERENT** |

### IPAD-LAYOUT — 02-ipad-two-panel.png

![02-ipad-two-panel.png](02-ipad-two-panel.png)

### IPAD-BAR-LIVE — 03-ipad-bar-live.png

![03-ipad-bar-live.png](03-ipad-bar-live.png)

### IPAD-BAR-RESTART-2 — 05-ipad-bar-restart-2.png

![05-ipad-bar-restart-2.png](05-ipad-bar-restart-2.png)

### IPAD-BAR-RESTART-3 — 06-ipad-bar-restart-3.png

![06-ipad-bar-restart-3.png](06-ipad-bar-restart-3.png)

### IPAD-SETTINGS-FILL — 07-ipad-settings-filled.png

![07-ipad-settings-filled.png](07-ipad-settings-filled.png)

### IPAD-HELP-RESUME — 08-ipad-help-resume.png

![08-ipad-help-resume.png](08-ipad-help-resume.png)

### IPAD-HELP-FIRST-FOUR — 09-ipad-help-four-saved.png

![09-ipad-help-four-saved.png](09-ipad-help-four-saved.png)

### IPAD-HELP-FIRST-FOUR — 10-ipad-help-four-sent.png

![10-ipad-help-four-sent.png](10-ipad-help-four-sent.png)
