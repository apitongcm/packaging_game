# HBM CIRCUIT RUSH (solo, 3D)
Race five bots through a chip package while learning HBM, TSVs, micro-bumps, hybrid bonding, interposers and 2.5D/3D stacking.

    cd client
    npm install
    npm run dev          # http://localhost:5173  (use `npm run dev:lan` only if you need other devices)

Controls
- Keyboard: W A S D / arrows = drive, Space or E = use item, 1-4 = answer quiz gate, Esc = pause.
- Phone / tablet (touch controls switch on automatically; desktop is unchanged). Hold the device sideways:
  rotate it like a steering wheel to steer, pull the top edge toward you to brake (flip the direction in the menu or pause
  screen), and tap the item button in the bottom centre. The kart accelerates by itself ("Auto-accelerate"; turn it off to get
  a GAS button). Tap an answer at a quiz gate; the pause button is top right.
  The tilt neutral is re-centred during the countdown and every time you resume, so any comfortable grip works.
  Play is blocked in portrait: a "Rotate your phone" screen appears and the race (and any open question) is paused.
  If the motion sensor is unavailable or refused, on-screen buttons are used automatically (or pick "Buttons" in the menu).
- Tilt needs a secure page (HTTPS) on phones. `localhost` counts, a plain LAN address does not. To test from a phone:
  `npm run dev:lan:https` and open https://<your-computer-ip>:5173 (accept the self-signed certificate warning).
  `npm run dev:lan` still works for everything except tilt (buttons are used instead).
  iPhone/iPad ask for motion access when you tap Start race.
- Tuning tilt: client/src/engine/tilt.js (TILT: deadzone, full-lock angle, brake angle, smoothing).

Fair quiz gates
When a quiz question opens, the whole race freezes: karts and bots stop, the race clock stops, congestion events and item
timers/cooldowns stop, and items can't be used. Only the answer countdown (QUIZ_TIME in RaceEngine.js) runs. The race resumes
the instant you answer or the timer expires. Pausing (or switching apps) also stops the answer countdown.

Structure
- shared/    pure logic (physics, track geometry, items + effects, congestion rules, bot AI, question bank, config)
- client/src/engine/     Three.js world, karts, pickups, congestion visuals, HBM landmark, RaceEngine (game loop)
- client/src/components/ React UI (menu, HUD, quiz, toasts, pause, results, package diagram)

Tuning: shared/config/gameConfig.js (physics, scoring), shared/items/itemDefs.js (durations, cooldowns, descriptions),
shared/events/congestion.js (jam timing and penalty), shared/content/questionBank.js (questions).
