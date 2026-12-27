# ⚓ Hormuz

A 3D river-running arcade game for the browser and Telegram: rescue the chicks, survive the river, sink the bosses.
Real-time WebGL, no build step, no image files: every model, texture, sound and note of music is generated in code.

## 🎮 Play

Serve the folder with any static server (GitHub Pages works as is) and open `index.html`.

The previous 2D version is kept, playable, in [`v1/`](v1/). It loads its pictures from the PNG files at the root of the `main` branch, so keep those files. Devices without WebGL are sent there automatically.

## 🕹️ Controls

| Action | Keyboard / mouse | Mobile |
|--------|------------------|--------|
| Steer | Arrow keys, WASD or mouse | Drag, or joystick (pause menu) |
| Turbo: dash through rocks, logs and mines | Space or left click | TURBO button, double tap or second finger |
| Cocorico: shock wave that clears the river | E, Shift or right click | COCORICO button, when full |
| Pause and settings | P or Esc | Pause button |

The boat fires by itself.

## 📋 Rules

- Chicks are worth 1 to 4 points. They follow the boat in a convoy.
- Chain rescues and hits to raise the combo: ×2, ×3, ×4, then ×5.
- Turbo uses energy, which comes back over time and faster with each rescue.
- Crates hold a shield, a multi-shot, a chick magnet or slow motion. The first crate of a run is always a shield.
- Without $FRANC: 1 life. With $FRANC: 10 lives, plus one every 250 points.

## 🗺️ Level progression

Level 2 opens at 30 points. Each following level needs 30 more points than the one before.

| Level | What is new |
|-------|-------------|
| 1 | Rocks, logs, crocodiles |
| 2 | Mines, rock barriers |
| 3 | Hippos |
| 4 | Pirate boats, currents, barrels, turtles · **Boss: the Black Galleon** |
| 5 | Whirlpools, river snakes |
| 6 | Armed hunters |
| 7 | Sharks, candy · **Boss: the Kraken** |
| 8 | Islands |
| 9 | Sharks from behind |
| 10 | Eagles, smarter hunters · **Boss: Crocozilla** |
| 11 | 💀 Sudden death: endless, faster and faster, bosses in turn |

The scenery changes every two levels, with day, night and weather.

## 🧩 Files

| File | Role |
|------|------|
| `js/core.js` | Settings, texts (FR/EN), shared 3D tools |
| `js/world.js` | River, scenery, sky, water, weather |
| `js/fx.js` | Rendering, particles, visual effects |
| `js/models.js` | Boat, animals, bosses |
| `js/game.js` | Rules, enemies, controls |
| `js/audio.js` | Sound effects and music |
| `js/franc.js` | Telegram, wallet, best scores |
| `js/ui.js` | Menus and in-game display |

Third-party components: [three.js](https://threejs.org) (MIT licence, see `lib/LICENSE-three.txt`), Lilita One and Outfit fonts (SIL Open Font License, see `fonts/`).

## LICENCE

© 2026 [$FRANC by FRANCIS LE COQ]. Tous droits réservés.

Ce jeu et son code source sont une création originale dans le cadre du projet $FRANC.
Le code est fourni à titre de consultation. Toute reproduction, redistribution,
modification ou réutilisation, totale ou partielle, sans autorisation écrite
préalable de l'auteur est interdite.

$FRANC / Le Coq Francis et leurs visuels sont des marques du projet.


© 2026 [$FRANC by FRANCIS LE COQ]. All rights reserved.

This game and its source code are proprietary works created for the $FRANC project.
The source code is made available for inspection purposes only. No part of this game, its source code, assets, or related materials may be copied, reproduced, distributed, modified, published, or otherwise reused without the prior written consent of the copyright holder.

$FRANC, Francis Le Coq, and all related names, logos, characters, and visual identities are trademarks and intellectual property of the project.
