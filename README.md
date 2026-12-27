# Blackout District · Nightfall (1.2)

An original, offline first-person survival shooter set in a rain-soaked city sector. Single-player against AI. No account, backend, or paid dependencies.

## Play on Windows, macOS or Linux

1. Extract the release ZIP into a new folder.
2. Open **Play Blackout District.html** in desktop Chrome, Edge, or Firefox. This file contains the whole game and runs offline.
3. Click **Deploy** and let the game capture the mouse. **Esc** releases it and pauses the game. If mouse capture is unavailable, hold and drag the right mouse button to look around and use the left button to shoot. A keyboard and mouse are required; there are no mobile touch controls.

| Control | Action |
| --- | --- |
| W A S D | Move |
| Left Shift | Sprint while moving forward |
| Space | Jump |
| C | Hold to crouch; press while sprinting to slide |
| Mouse | Look |
| Left click | Shoot |
| Right click (hold) | Aim down sights with mouse capture |
| R | Reload or vent the beam rifle |
| E | Use a cache or open/close the Gridworks upgrade console |
| Z / X / V | At Gridworks: damage / reload speed or heat capacity / armor |
| 1–5 | Select an assigned slot |
| I | Open the inventory and rearrange weapons |
| Q / H / T | Phase Cloak / Med Surge / Ghost Scan |
| Esc | Pause |

Glowing packs dropped by destroyed enemies contain ammo or health; walk over them to collect them. Caches are marked in mint on the minimap and recharge after use. The dashboard records your best score locally when browser storage is available. If the frame rate is low, open **Settings → Rendering → Performance** or reduce visual effects.

## How the game works

**Start with the Kite pistol and four vacant slots.** Locate caches for Vanguard (AR), Solaris (heat-based beam rifle), Breacher (shotgun), Volt-9 (SMG), and Longsight (scoped sniper). Weapons fill free slots. A sixth recovered weapon goes to the backpack; use **I** to exchange it with any slot. Ammo and upgrade ranks stay with the weapon when it moves.

* **Explore:** The original buildings now have enterable lobbies, not solid façades. Relay House is the central two-story building with a jumpable balcony and two enemy-accessible ramps. Metro / 07 has a second story as well. The original North Overlook, workshop and city layout remain.
* **Endure:** The wave cap on reinforcements rises to 46 per wave, with no ending wave. Ranged troopers arrive from wave 2 and grow in number and burst pressure, mixed with hounds, heavy machines, grenade units and shield carriers. Ranged shots drain your separate shield before health; 17 shield points recover at wave clear.
* **Upgrade:** Earn credits on wave clear. Spend them at **Gridworks** on damage, reload speed (or heat capacity on Solaris) and armor. All three scale to rank 10. Weapon upgrades belong to the current weapon, not the slot. Combat stays live while using the console.
* **Power up:** At Gridworks, buy each power once for the active wave (or the next wave during intermission). Press its key to activate it. Cloak hides you from targeting for **4 seconds**, but active projectiles still hit. Med Surge instantly restores **health only**. Ghost Scan shows nearby enemies through cover for **6 seconds**. Unused charges expire across waves.
* **Customize:** Settings → Keyboard bindings. Controls are saved locally when the browser permits storage. A conflicting assignment swaps the two keys. Escape stays reserved for pause.

Gameplay is offline and single-player. Armor, weapon ranks, powers, inventory and credits reset on redeploy. Your best score is saved locally; no multiplayer or paid services are involved.

## Source and development

The release ZIP has a ready-to-run game and a cloneable Git bundle. Clone the bundle into a new working folder:

    git clone -b main Blackout-District.bundle blackout-district

Or open the included source folder. Use Node 22.12+ (built with Node 24) and npm:

    npm ci
    npm run dev
    npm test
    npm run build
    node scripts/standalone.mjs

The last two commands generate **release/Play Blackout District.html**. Run **npm run e2e** after generating that file to test in a browser. The harness uses bundled headless Chromium on Linux. On Windows, set the CHROMIUM environment variable to a local Chrome or Edge executable before running the browser tests. The test fixture exposes simulation state only in an intercepted development response, never in the shipped file.

- **src/world.js**: district geometry, collision and navigation.
- **src/sim.js** / **src/loadout.js**: physics, damage, tools, enemies, and waves.
- **src/radar.js**: heading-up minimap.
- **src/art.js**: procedural assets, animated characters, street lights and rain.
- **src/main.js**: desktop input, menus, renderer and HUD.
- **src/sfx.js**: original procedural sound effects.
- **tests/**: deterministic simulation and real browser checks.

Runtime dependency: Three.js (MIT). Original Blender models, environment, props, UI, names, visual effects and sound effects were created for this game. See THIRD-PARTY.txt.

**Art sources:** The Blender generator scripts and editable armory scene are in **blender/**. The exported GLBs are in **src/models/** and embedded in the standalone build.
