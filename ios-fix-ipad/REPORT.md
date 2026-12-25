# FIDUNIO input probe — ios iPad — fix

| Check | What | Expected | Observed | |
|---|---|---|---|---|
| STARTUP-ONCE | After sign-in, count how many times each start-up step started | every step exactly once, in order | order: notification upkeep → conversations → blocked users → groups → HELP → activation → publish E2EE key → features / counts: {"notification upkeep":1,"conversations":1,"blocked users":1,"groups":1,"HELP":1,"activation":1,"publish E2EE key":1,"features":1} | as expected |
| IPAD-LAYOUT | iPad simulator, chat with Bob open | two-panel layout (list on the left, chat on the right) | two-panel with chat open | as expected |
| IPAD-BAR-LIVE | With the chat open, HELP contacts arrive from the server (Bob chosen on another device); touch nothing | the red HELP bar appears in the left panel within 20 s, without touching anything | HELP bar shown; still in chat: true; trace ["20:25:39 stop","20:25:39 settings snapshot exists=false cache=false pending=false contacts=-","20:25:39 settings applied (server read) contacts=0","20:25:54 notify status failed","20:25:54 HELP contact of 0","20:26:46 settings snapshot exists=true cache=false pending=false contacts=1","20:26:46 settings applied (server read) contacts=1","20:26:46 bar redrawn shown"] | as expected |
| IPAD-BAR-RESTART-1 | Restart FIDUNIO, unlock with the PIN, touch nothing (round 1 of 3) | the red HELP bar is there within 20 s, without touching anything | unlocked: true; HELP bar shown; route: messages; trace ["20:27:25 start","20:27:25 stop","20:27:26 settings snapshot exists=true cache=false pending=false contacts=1","20:27:26 settings applied (server read) contacts=1","20:27:26 bar redrawn shown","20:27:26 notice shown","20:27:27 reach saved false","20:27:27 HELP contact of 0"] | as expected |
| IPAD-BAR-RESTART-2 | Restart FIDUNIO, unlock with the PIN, touch nothing (round 2 of 3) | the red HELP bar is there within 20 s, without touching anything | unlocked: true; HELP bar shown; route: messages; trace ["20:28:16 start","20:28:16 stop","20:28:17 settings snapshot exists=true cache=false pending=false contacts=1","20:28:17 settings applied (server read) contacts=1","20:28:17 bar redrawn shown","20:28:17 notice shown","20:28:17 reach saved false","20:28:17 HELP contact of 0"] | as expected |
| IPAD-BAR-RESTART-3 | Restart FIDUNIO, unlock with the PIN, touch nothing (round 3 of 3) | the red HELP bar is there within 20 s, without touching anything | unlocked: true; HELP bar shown; route: messages; trace ["20:29:02 start","20:29:02 stop","20:29:03 settings snapshot exists=true cache=false pending=false contacts=1","20:29:03 settings applied (server read) contacts=1","20:29:03 bar redrawn shown","20:29:03 notice shown","20:29:05 reach saved false","20:29:05 HELP contact of 0"] | as expected |
| IPAD-SETTINGS-FILL | Restart FIDUNIO, unlock, open Settings at once; touch nothing else | every part of Settings filled; the page is never rebuilt while loading | filled after 4.7 s; page rebuilt while open: 0 time(s); still filled 8 s later: true | as expected |
| IPAD-HELP-RESUME | Bob sends HELP to Alice while FIDUNIO is in the background (Home screen); Alice opens FIDUNIO again and taps nothing | the red "Simulator Bob needs HELP" screen is there by itself | screen: helpAlert "‹ Simulator Bob needs HELP Sent at 8:33 PM Location is on it"; HELP trace ["20:32:42 settings applied (server read) contacts=1","20:32:42 bar redrawn shown","20:32:42 notice shown","20:32:43 reach saved false","20:32:45 HELP contact of 0","20:32:47 settings card contacts=1","20:32:47 settings card contacts=1","20:33:33 HELP contact of 1"] | as expected |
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
