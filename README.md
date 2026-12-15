# HBM CIRCUIT RUSH (solo, 3D)
Race five bots through a chip package while learning HBM, TSVs, micro-bumps, hybrid bonding, interposers and 2.5D/3D stacking.

    cd client
    npm install
    npm run dev          # http://localhost:5173  (use `npm run dev:lan` only if you need other devices)

Controls
- Keyboard: W A S D / arrows = drive, Space or E = use item, 1-4 = answer quiz gate, Esc = pause.
- Phone / tablet (on-screen controls switch on automatically): left thumb steers (◀ ▶), right thumb has BRAKE and the item button.
  The kart accelerates by itself ("Auto-accelerate", toggle in the menu or pause screen); turn it off to get a GAS button.
  Tap an answer at a quiz gate. The ⏸ button pauses. Portrait and landscape both work; landscape gives a wider view.
- To try it on a phone: `npm run dev:lan`, then open http://<your-computer-ip>:5173 on the same Wi-Fi.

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
