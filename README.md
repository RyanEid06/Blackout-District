# Blackout District

An original, offline first-person survival shooter set in a rain-soaked city sector. Single-player against AI. No account, backend, or paid dependencies.

## Play on Windows, macOS or Linux

1. Extract the release ZIP into a new folder.
2. Open **Play Blackout District.html** in desktop Chrome, Edge, or Firefox. This file contains the whole game and runs offline.
3. Click **Deploy** and let the game capture the mouse. **Esc** releases it and pauses the game. If mouse capture is unavailable, hold and drag the right mouse button to look around and use the left button to shoot. A keyboard and mouse are required; there are no mobile touch controls.

| Control | Action |
| --- | --- |
| W A S D | Move |
| Left Shift | Sprint while moving forward |
| Mouse | Look |
| Left click | Shoot |
| Right click (hold) | Aim down sights with mouse capture |
| R | Reload from your reserves |
| E | Take or resupply a weapon at a nearby cache |
| 1–4 | Swap between weapons you’ve acquired |
| Esc | Pause |

Glowing packs dropped by destroyed enemies contain ammo or health; walk over them to collect them. Caches are marked in mint on the minimap and recharge after use. The dashboard records your best score locally when browser storage is available. If the frame rate is low, open **Settings → Rendering → Performance** or reduce visual effects.

## How the game works

Every wave alternates with a short resupply window. Enemy count, durability, and movement pace scale up. Stalkers start appearing on wave 3, begin flanking from wave 4, and lead the player's movement more aggressively from wave 7. Every fifth wave includes heavy machines with armored bodies and telegraphed energy projectiles. Roads, storefronts, cars and barricades form sight lines and cover. Sprint and reload timing matter in open intersections.

Four original weapons: Vector sidearm, Volt-9 SMG, Breacher scattergun, and Longsight pulse rifle. Recoil and impacts are stylized. There is no multiplayer, campaign or network code.

## Source and development

The release ZIP has a ready-to-run game and a cloneable Git bundle. Clone the bundle into a new working folder:

    git clone Blackout-District.bundle blackout-district

Or open the included source folder. Use Node 22.12+ (built with Node 24) and npm:

    npm ci
    npm run dev
    npm test
    npm run build
    node scripts/standalone.mjs

The last two commands generate **release/Play Blackout District.html**. Run **npm run e2e** after generating that file to test in a browser. The harness uses bundled headless Chromium on Linux. On Windows, set the CHROMIUM environment variable to a local Chrome or Edge executable before running the browser tests. The test fixture exposes simulation state only in an intercepted development response, never in the shipped file.

- **src/world.js**: district geometry, collision and navigation.
- **src/sim.js**: deterministic simulation and wave rules.
- **src/art.js**: procedural assets, animated characters, street lights and rain.
- **src/main.js**: desktop input, menus, renderer and HUD.
- **src/sfx.js**: original procedural sound effects.
- **tests/**: deterministic simulation and real browser checks.

Runtime dependency: Three.js (MIT). Environment, props, UI, names, visual effects and sound effects were created for this game. See THIRD-PARTY.txt.
