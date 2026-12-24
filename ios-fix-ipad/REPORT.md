# FIDUNIO input probe — ios iPad — fix

| Check | What | Expected | Observed | |
|---|---|---|---|---|
| STARTUP-ONCE | After sign-in, count how many times each start-up step started | every step exactly once, in order | order: notification upkeep → conversations → blocked users → groups → HELP → activation → publish E2EE key → features / counts: {"notification upkeep":1,"conversations":1,"blocked users":1,"groups":1,"HELP":1,"activation":1,"publish E2EE key":1,"features":1} | as expected |
| IPAD-LAYOUT | iPad simulator, chat with Bob open | two-panel layout (list on the left, chat on the right) | two-panel with chat open | as expected |
| IPAD-BAR-LIVE | With the chat open, HELP contacts arrive from the server (Bob chosen on another device); touch nothing | the red HELP bar appears in the left panel within 20 s, without touching anything | HELP bar shown; still in chat: true; trace ["18:49:26 settings snapshot exists=false cache=false pending=false contacts=-","18:49:26 settings applied (server read) contacts=0","18:49:26 reach saved false","18:49:26 HELP contact of 0","18:49:57 settings snapshot exists=true cache=false pending=false contacts=1","18:49:57 settings applied (server read) contacts=1","18:49:57 bar redrawn shown","18:49:57 notice shown"] | as expected |
| IPAD-BAR-RESTART-1 | Restart FIDUNIO, unlock with the PIN, touch nothing (round 1 of 3) | the red HELP bar is there within 20 s, without touching anything | unlocked: true; HELP bar shown; route: messages; trace ["18:50:30 start","18:50:30 stop","18:50:30 settings snapshot exists=true cache=false pending=false contacts=1","18:50:30 settings applied (server read) contacts=1","18:50:30 bar redrawn shown","18:50:30 notice shown","18:50:30 reach saved false","18:50:30 HELP contact of 0"] | as expected |
| IPAD-BAR-RESTART-2 | Restart FIDUNIO, unlock with the PIN, touch nothing (round 2 of 3) | the red HELP bar is there within 20 s, without touching anything | unlocked: true; HELP bar shown; route: messages; trace ["18:51:06 start","18:51:06 stop","18:51:06 settings snapshot exists=true cache=false pending=false contacts=1","18:51:06 settings applied (server read) contacts=1","18:51:06 bar redrawn shown","18:51:06 notice shown","18:51:06 reach saved false","18:51:06 HELP contact of 0"] | as expected |
| IPAD-BAR-RESTART-3 | Restart FIDUNIO, unlock with the PIN, touch nothing (round 3 of 3) | the red HELP bar is there within 20 s, without touching anything | unlocked: true; HELP bar shown; route: messages; trace ["18:51:46 start","18:51:46 stop","18:51:46 settings snapshot exists=true cache=false pending=false contacts=1","18:51:46 settings applied (server read) contacts=1","18:51:46 bar redrawn shown","18:51:46 notice shown","18:51:46 reach saved false","18:51:51 HELP contact of 0"] | as expected |
| IPAD-SETTINGS-FILL | Restart FIDUNIO, unlock, open Settings at once; touch nothing else | every part of Settings filled; the page is never rebuilt while loading | filled after 1.3 s; page rebuilt while open: 0 time(s); still filled 8 s later: true | as expected |
| IPAD-HELP-RESUME | Bob sends HELP to Alice while FIDUNIO is in the background (Home screen); Alice opens FIDUNIO again and taps nothing | the red "Simulator Bob needs HELP" screen is there by itself | screen: helpAlert "‹ Simulator Bob needs HELP Sent at 6:52 PM Location is on it"; HELP trace ["18:52:22 settings applied (server read) contacts=1","18:52:22 bar redrawn shown","18:52:22 notice shown","18:52:22 reach saved false","18:52:22 HELP contact of 0","18:52:25 settings card contacts=1","18:52:26 settings card contacts=1","18:53:07 HELP contact of 1"] | as expected |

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
