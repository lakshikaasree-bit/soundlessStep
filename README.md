# Soundless Step

A 2D stealth platformer built with **HTML**, **CSS**, and **JavaScript** (HTML5 Canvas + Web Audio API).

## How to Play

Open `index.html` directly in any modern web browser (Chrome, Edge, Firefox) or serve the folder with a local server.

### Controls
- **Move Left / Right:** `A` / `D` or `←` / `→`
- **Jump:** `W`, `Space`, or `↑`
- **Soundless Step (Sneak):** Hold `Shift`, `S`, or `↓`
- **Restart Level:** `R`
- **Pause:** `P` or `Esc`
- **Mute / Unmute Sound:** `M`

## Project Files
- `index.html` — Page structure, canvas, HUD, and menu overlays.
- `style.css` — Layout, responsive framing, glassmorphism menus, and animations.
- `js/audio.js` — `SoundEngine` using the Web Audio API to synthesize sound effects.
- `js/levels.js` — Data definitions for all 4 levels (platforms, sentries, hazards, shards).
- `js/game.js` — Core game loop, physics, sound-ripple stealth mechanics, AI, and canvas rendering.
