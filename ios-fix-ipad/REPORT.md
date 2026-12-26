# FIDUNIO input probe — ios iPad — fix

| Check | What | Expected | Observed | |
|---|---|---|---|---|
| STARTUP-ONCE | After sign-in, count how many times each start-up step started | every step exactly once, in order | order: notification upkeep → conversations → blocked users → groups → HELP → activation → publish E2EE key → features / counts: {"notification upkeep":1,"conversations":1,"blocked users":1,"groups":1,"HELP":1,"activation":1,"publish E2EE key":1,"features":1} | as expected |
| IPAD-LAYOUT | iPad simulator, chat with Bob open | two-panel layout (list on the left, chat on the right) | two-panel with chat open | as expected |
| IPAD-BAR-LIVE | With the chat open, HELP contacts arrive from the server (Bob chosen on another device); touch nothing | the red HELP bar appears in the left panel within 20 s, without touching anything | HELP bar MISSING; still in chat: false; trace ["17:09:19 start","17:09:19 stop","17:09:20 settings snapshot exists=false cache=false pending=false contacts=-","17:09:20 settings applied (server read) contacts=0","17:09:20 reach saved false","17:09:21 HELP contact of 0","17:14:25 settings snapshot exists=true cache=false pending=false contacts=1","17:14:25 settings applied (server read) contacts=1"] | **DIFFERENT** |
| IPAD-BAR-RESTART-1 | Restart FIDUNIO, unlock with the PIN, touch nothing (round 1 of 3) | the red HELP bar is there within 20 s, without touching anything | unlocked: true; HELP bar shown; route: messages; trace ["17:15:30 start","17:15:30 stop","17:15:31 settings snapshot exists=true cache=false pending=false contacts=1","17:15:31 settings applied (server read) contacts=1","17:15:31 bar redrawn shown","17:15:31 notice shown","17:15:31 reach saved false","17:15:31 HELP contact of 0"] | as expected |
| IPAD-BAR-RESTART-2 | Restart FIDUNIO, unlock with the PIN, touch nothing (round 2 of 3) | the red HELP bar is there within 20 s, without touching anything | unlocked: true; HELP bar shown; route: messages; trace ["17:16:09 start","17:16:09 stop","17:16:09 settings snapshot exists=true cache=false pending=false contacts=1","17:16:09 settings applied (server read) contacts=1","17:16:09 bar redrawn shown","17:16:09 notice shown","17:16:10 reach saved false","17:16:10 HELP contact of 0"] | as expected |
| IPAD-BAR-RESTART-3 | Restart FIDUNIO, unlock with the PIN, touch nothing (round 3 of 3) | the red HELP bar is there within 20 s, without touching anything | unlocked: true; HELP bar shown; route: messages; trace ["17:16:45 start","17:16:45 stop","17:16:45 settings snapshot exists=true cache=false pending=false contacts=1","17:16:45 settings applied (server read) contacts=1","17:16:45 bar redrawn shown","17:16:45 notice shown","17:16:46 reach saved false","17:16:46 HELP contact of 0"] | as expected |
| IPAD-SETTINGS-FILL | Restart FIDUNIO, unlock, open Settings at once; touch nothing else | every part of Settings filled; the page is never rebuilt while loading | filled after 1.9 s; page rebuilt while open: 0 time(s); still filled 8 s later: true | as expected |
| IPAD-HELP-RESUME | Bob sends HELP to Alice while FIDUNIO is in the background (Home screen); Alice opens FIDUNIO again and taps nothing | the red "Simulator Bob needs HELP" screen is there by itself | screen: helpAlert "‹ Simulator Bob needs HELP Sent at 5:18 PM Location is on it"; HELP trace ["17:17:26 settings applied (server read) contacts=1","17:17:26 bar redrawn shown","17:17:26 notice shown","17:17:26 reach saved false","17:17:26 HELP contact of 0","17:17:29 settings card contacts=1","17:17:29 settings card contacts=1","17:18:19 HELP contact of 1"] | as expected |
| IPAD-HELP-FIRST-FOUR | Restart, unlock; Settings → HELP: choose Carol, Owner, Dave and Erin (none ever chatted with Alice), Save; then hold HELP 3 s | "Saved."; "HELP is sent"; no error message anywhere; on the server: the alert for all 4, the HELP group with the HELP message, and a new chat with each of the 4 | chosen: ["Simulator Carol","Simulator Dave","Simulator Erin","Simulator Owner"]; save: "Saved."; screen: "HELP is sent Simulator Carol, Simulator Dave, Simulator Erin and Simulator Owner are being called. Stay where you are. You: HELP Send I'm OK"; pop-ups: none; app warnings: none; server: alert for all 4: 1, HELP group: 1 with 1 message(s), new chats (messages each): [1,1,1,1] | as expected |

### IPAD-LAYOUT — 02-ipad-two-panel.png

![02-ipad-two-panel.png](02-ipad-two-panel.png)

### IPAD-BAR-LIVE — 03-ipad-bar-live.png

![03-ipad-bar-live.png](03-ipad-bar-live.png)

### IPAD-BAR-RESTART-1 — 04-ipad-bar-restart-1.png

![04-ipad-bar-restart-1.png](04-ipad-bar-restart-1.png)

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
