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
- Without $FRANC: 1 life. With $FRANC: 10 lives, plus one every 250 points until sudden death.

- Entering a new world: pick one of three upgrades, kept until the end of the run (extra cannon, piercing shots, shock turbo, gunner chicks…).
- A run is saved as you play. If you quit, the menu offers to resume it.

## 🗺️ Level progression

20 levels in 10 worlds, then sudden death. Fill the bar to finish a level: 30 points for level 1, then 40 more each time. Every other level ends with a boss. A full run to level 20 takes about 20 to 30 minutes.

| Levels | World | New enemies | Special event | Boss |
|--------|-------|-------------|---------------|------|
| 1–2 | Emerald jungle | Crocodiles, mines, piranhas, rock barriers | | |
| 3–4 | Sunken ruins | Hippos, pirate boats, barrels, turtles | Chick shower | The Black Galleon |
| 5–6 | Hormuz canyon | Bats, river snakes, eagles, whirlpools | Rapids | Baron Fox |
| 7–8 | Cursed swamp | Toads, witches, ghosts | Fox raid | The Toad King |
| 9–10 | Frozen fjord | Icebergs, sharks, yetis, armed hunters | Storm | The Kraken |
| 11–12 | Valley of the pharaohs | Scarab swarms, mummies | Sacred swarm | The Nile Hydra |
| 13–14 | Coral lagoon | Pufferfish, giant crabs, electric jellyfish, islands | Chick shower | Crocozilla |
| 15–16 | Crystal caves | Spiders | Rapids | The Crystal Colossus |
| 17–18 | Neon city | Drones, laser barriers | Ambush | Mecha-Fox |
| 19–20 | Volcano's maw | Imps, lava geysers | Rain of fire | The Volcano Dragon |
| 21 | 💀 Sudden death | Everything at once | Endless, faster and faster | All nine, in turn |

Baron Fox (Baron Goupil in French) also shows up between bosses to steal chicks from the convoy: sink him to get them back.

## 🧩 Files

| File | Role |
|------|------|
| `js/core.js` | Settings, texts (FR/EN), shared 3D tools |
| `js/world.js` | River, sky, water, weather, first worlds |
| `js/decors.js` | Scenery of the later worlds |
| `js/fx.js` | Rendering, particles, visual effects |
| `js/models.js` | Boat, animals, first bosses |
| `js/monsters.js` | Models of the newer enemies and bosses |
| `js/game.js` | Rules, levels, upgrades, controls |
| `js/enemies.js` | Enemy behaviour, spawns, special events |
| `js/bosses.js` | Bosses and their attacks |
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
