# FIDUNIO input probe — ios iPad — fix

| Check | What | Expected | Observed | |
|---|---|---|---|---|
| STARTUP-ONCE | After sign-in, count how many times each start-up step started | every step exactly once, in order | order: notification upkeep → conversations → blocked users → groups → HELP → activation → publish E2EE key → features / counts: {"notification upkeep":1,"conversations":1,"blocked users":1,"groups":1,"HELP":1,"activation":1,"publish E2EE key":1,"features":1} | as expected |
| IPAD-LAYOUT | iPad simulator, chat with Bob open | two-panel layout (list on the left, chat on the right) | two-panel with chat open | as expected |
| IPAD-BAR-LIVE | With the chat open, HELP contacts arrive from the server (Bob chosen on another device); touch nothing | the red HELP bar appears in the left panel within 20 s, without touching anything | HELP bar shown; still in chat: true; trace ["16:52:08 settings snapshot exists=false cache=false pending=false contacts=-","16:52:08 settings applied (server read) contacts=0","16:52:08 reach saved false","16:52:08 HELP contact of 0","16:52:53 settings snapshot exists=true cache=false pending=false contacts=1","16:52:53 settings applied (server read) contacts=1","16:52:53 bar redrawn shown","16:52:53 notice shown"] | as expected |
| IPAD-BAR-RESTART-1 | Restart FIDUNIO, unlock with the PIN, touch nothing (round 1 of 3) | the red HELP bar is there within 20 s, without touching anything | unlocked: true; HELP bar shown; route: messages; trace ["16:53:43 start","16:53:43 stop","16:53:47 settings snapshot exists=true cache=false pending=false contacts=1","16:53:47 settings applied (server read) contacts=1","16:53:47 bar redrawn shown","16:53:47 notice shown","16:53:48 reach saved false","16:53:48 HELP contact of 0"] | as expected |
| IPAD-BAR-RESTART-2 | Restart FIDUNIO, unlock with the PIN, touch nothing (round 2 of 3) | the red HELP bar is there within 20 s, without touching anything | unlocked: true; HELP bar shown; route: messages; trace ["16:54:28 start","16:54:28 stop","16:54:29 settings snapshot exists=true cache=false pending=false contacts=1","16:54:29 settings applied (server read) contacts=1","16:54:29 bar redrawn shown","16:54:29 notice shown","16:54:29 reach saved false","16:54:29 HELP contact of 0"] | as expected |
| IPAD-BAR-RESTART-3 | Restart FIDUNIO, unlock with the PIN, touch nothing (round 3 of 3) | the red HELP bar is there within 20 s, without touching anything | unlocked: true; HELP bar shown; route: messages; trace ["16:55:02 start","16:55:02 stop","16:55:03 settings snapshot exists=true cache=false pending=false contacts=1","16:55:03 settings applied (server read) contacts=1","16:55:03 bar redrawn shown","16:55:03 notice shown","16:55:03 reach saved false","16:55:03 HELP contact of 0"] | as expected |
| IPAD-SETTINGS-FILL | Restart FIDUNIO, unlock, open Settings at once; touch nothing else | every part of Settings filled; the page is never rebuilt while loading | filled after 1.3 s; page rebuilt while open: 0 time(s); still filled 8 s later: true | as expected |
| IPAD-HELP-RESUME | Bob sends HELP to Alice while FIDUNIO is in the background (Home screen); Alice opens FIDUNIO again and taps nothing | the red "Simulator Bob needs HELP" screen is there by itself | screen: helpAlert "‹ Simulator Bob needs HELP Sent at 4:55 PM Location is on it"; HELP trace ["16:55:38 settings applied (server read) contacts=1","16:55:38 bar redrawn shown","16:55:38 notice shown","16:55:38 reach saved false","16:55:38 HELP contact of 0","16:55:42 settings card contacts=1","16:55:42 settings card contacts=1","16:56:14 HELP contact of 1"] | as expected |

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
