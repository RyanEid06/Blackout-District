# Blackout District | Afterglow 1.7.1

An original, offline first-person survival shooter set in a rain-soaked city sector. Single-player against AI. No account, backend, or paid dependencies.

## What’s new in 1.7.1

- Restored double-tap W sprint without exhaustion flicker.
- Improved ramp-side collision and camera clearance, removed a reproduced landing teleport, and prevented the far plane from clipping the sky.
- Restored contextual E for interaction and inventory, including legacy default bindings. Scroll wheel cycles occupied slots with wrap-around and can be remapped.
- Corrected hip and aim framing for the entire 27-weapon catalog; preserved the three scoped sniper views.
- Guarded against pointer-lock recenter events and inactive controller drift.
- Original offline radio voice clips with synchronized captions, separate volume and audio ducking.

## Play

1. Download **[disktrick.html from the latest release](https://github.com/RyanEid06/Blackout-District/releases/latest)** or double-click the file at the project root. This is the official local build; there is nothing to unzip or start.
2. The game runs offline in desktop Chrome, Edge, or Firefox. Keep using the same browser profile and launcher path for local settings and saves.
3. Optional: choose **Loadout** on the title screen and reserve each quick slot for a weapon or a family. This never grants equipment in advance.
4. Click **Deploy** and let the game capture the mouse. **Esc** releases it and pauses the game. Select **Restart Run** to restart the current operation without deleting a saved break or permanent records. If mouse capture is unavailable, hold and drag the right mouse button to look around. Use a keyboard and mouse or an Xbox-standard controller. There are no mobile touch controls.

The district now has burning Blender-authored wrecks, a walkable molten fracture at Cooling Walk, falling ash, and distinct evacuation dressing inside Metro, Relay, Night Desk and Municipal. The fracture is visual only and never deals damage. See [Disaster district](docs/disaster-district.md) for asset and QA notes.


| Control | Action |
| --- | --- |
| W A S D | Move |
| Double-tap and hold Forward (W by default) | Sprint. Releasing Forward stops the tap sprint. |
| Space | Jump; hold during the intermission to advance to the next wave |
| C | Hold to crouch; press while sprinting to slide |
| Mouse | Look |
| Left click | Shoot |
| Right click (hold) | Aim down sights with mouse capture |
| R | Reload or vent the beam rifle |
| E | Interact with nearby stations, salvage, ladders or objectives; otherwise open or close inventory |
| G | Throw a purchased grenade |
| Z / X / V | At Gridworks: damage / reload speed or heat capacity / armor |
| 1–5 | Select an assigned slot |
| Scroll wheel | Cycle occupied weapon slots |
| M | Toggle the district map |
| F with the map open | Cycle All Floors, Street and Upper Level |
| F4 | Show or hide armor, strength and reload stats |
| Q / H / T | Phase Cloak / Med Surge / Ghost Scan |
| Esc | Pause |

Glowing packs dropped by destroyed enemies contain ammo or health; walk over them to collect them. After the early waves, unlocked one-time salvage is marked on the map. Collected or previously purchased weapons do not respawn from their caches. The dashboard records your best score locally when browser storage is available. If the frame rate is low, open **Settings → Rendering → Performance** or reduce visual effects.

## Operations and accessibility

- **Survival** is the default endless mode. **Extraction** ends after five waves, power restoration and evacuation. **Seeded Challenge** repeats the starting randomness for the same seed and difficulty. **Practice** gives you free catalog weapons and stationary targets. Three short operations visit Metro, Signal Lab and Gridworks.
- You can save during a quiet intermission from Pause and restore from the title. The save, records, weapon mastery and settings live in the current browser profile. Practice does not count towards mastery.
- Settings can change the HUD and subtitle scale, crosshair, contrast, movement effects and controller response separately. The **Controller** panel shows and remaps the available buttons. Radio listening is optional. Five original prerecorded Kokoro radio calls and matching captions work fully offline, without installed voices.

## How the game works

**Start with the Kite pistol and four vacant slots.** The gold **Armory** mark on **M** leads to Switchyard. Buy the Volt-9 SMG first or save credits for other weapons; additional stock unlocks as you reach new waves. Gear and weapons use the same credits as Gridworks, so you can invest in one gun or diversify. There are **27 weapons**: five pistols, five SMGs, five shotguns, five ARs (including the Solaris beam rifle and 70-base-damage Iron SCAR), three snipers, two grenade launchers, and two RPGs.

**Afterglow salvage:** Starting in later waves, fallen enemies can leave a one-time weapon drop on the ground. The loot ring and beam show Common (gray), Uncommon (green), Rare (blue), Epic (purple), or Legendary (gold). Use **E** near it to take the weapon with its existing strength rank. Uncollected drops expire. A full backpack leaves the item on the ground. Both drops and purchases fill your pre-match preferred slots; the **Flex** slots take unreserved weapons.

**Visual pass:** All 27 guns have new Blender palettes. Signature models include the open-prong Solaris, red Iron SCAR, twin-jacket Double Echo, finned Tailwind, and long violet Monolith. Interiors have room-specific signage and props, including the Night Desk reception. The bodies are cosmetic and fade after a few seconds. Reduce Visual Effects disables blood flecks, impact dust, and airborne embers, and keeps the fire and loot animation subdued.

**Quick slots and backpack:** Five model-backed slots, six owned weapons. Assign the sixth in inventory with **E** when away from an interaction. Sell an unwanted gun at the Armory for 40% of the purchase price; its upgrades are lost. The starter pistol cannot be sold. The Armory pauses the simulation while open; Gridworks is still live. Press **G** to throw a separately purchased grenade; area damage respects cover.

**Legendary mods:** Strength ranks 2/4/7/10 change the weapon’s rarity to green/blue/purple/gold. At rank 10, Tailwind gains held movement speed, Watchtower gains a held 4× scope, and Vitalsign gains held health regeneration after five seconds without damage. Buy Auto Reload under Gear to top up equipped and holstered weapons from their actual reserves.

**Combat HUD:** The weapon name fades after switching, and only the Solaris displays a heat bar. Reload or overheat recovery uses a compact ring. The Solaris pitch and volume rise with heat, then it vents and shakes (shake disabled by reduced-effects mode). A short banner announces each wave; the ongoing count is under the radar. Between waves, take a 30-second break or hold Space for roughly one second to start early.

* **Explore:** All named city buildings remain enterable. Relay House and Metro have second stories, plus the North Overlook, new Freight Deck and Cooling Walk, four more ramps and a line of jumpable blocks. AI can climb the major routes and reach stationary defenders.
* **Endure:** Two insertion groups can attack from eight different sectors. An authored gate is never used within 14 map units of the player. On waves 5, 10, 15, 20 and 25 expect one, two, three, four and five Colossi respectively; five is the cap. Each has a visible health bar. Supporting bots shelter around their tanks, and later beam units keep their distance.
* **Ammo and damage:** Sidearm, rifle, compact, shells and precision packs only refill their corresponding weapon's reserve. Solaris takes heat instead of rounds. Headshots do 1.5× body damage. A Breacher pellet can punch through to a second lined-up target for reduced damage, but does not pass through solid cover or a shield that takes the hit. Ranged damage goes through the player's shield first. Health packs are intentionally rarer, and health does not automatically refill unless you equip a Legendary Vitalsign. Low health pulses the screen edge and plays a subdued heartbeat; Reduce Visual Effects keeps the edge warning steady.
* **Get moving:** Optional five-second hold zones and timed signal-cell hunts appear every other wave. Read the name, distance and remaining time on the HUD. The gold minimap marker and route point to the nearest remaining objective. Contracts give credits and two completions improve field systems with an increased temporary duration and reduced cost. Get ten kills without taking health damage to earn a free available charge (at most one streak reward per wave).
* **Upgrade:** Earn credits on wave clear. Spend them at Gridworks on damage, reload speed (or heat capacity on Solaris) and armor. All three scale to rank 10. Combat stays live while using the console.
* **Power up:** At Gridworks, buy each power once for the active wave (or the next wave during intermission). Each can be used once per wave. Base cloak hides you from targeting for **4 seconds** but active projectiles still hit; Med Surge restores **health only**; Ghost Scan outlines nearby enemies through cover for **6 seconds**. Unused charges expire across waves.
* **Customize:** Settings → Keyboard bindings. Controls are saved locally when the browser permits storage. Interact and inventory may share a key; other conflicting assignments swap keys. Escape stays reserved for pause.

Gameplay is offline and single-player. Armor, weapon ranks, powers, inventory and credits reset on redeploy. Your best score is saved locally; no multiplayer or paid services are involved.

## Difficulty and final audit

The ordinary curve ramps through the first 26 waves, then gradually approaches an effective wave of 38 for enemy durability and economy. Roster caps remain 46 total, 15 active at once and five Colossi; hound, Colossus and contract rounds create deliberate peaks and breathers. Boss health, shields and special ammo drops are bounded so a very long run doesn't become an infinite health grind.

See [the release audit](RELEASE_AUDIT.md) for the earlier baseline and [QA history](QA.md) for test coverage.

## Source and development

Use the source already in this checkout. Development needs Node 22.12+ (built with Node 24) and npm:

    npm ci
    npm run dev
    npm test
    npm run build
    node scripts/standalone.mjs
    npm run e2e
    npm run audit:audio
    npm run audit:visuals

`npm run build` followed by `node scripts/standalone.mjs` generates **release/Play Blackout District.html**. Run **npm run e2e** after generating that file to test in a browser. The harness uses bundled headless Chromium on Linux. On Windows, set the CHROMIUM environment variable to a local Chrome or Edge executable before running the browser tests. The test fixture exposes simulation state only in a separate local QA build, never in the shipped file. Run the visual audit after E2E has built that fixture.

- **src/world.js**: district geometry, collision and navigation.
- **src/sim.js** / **src/loadout.js**: physics, damage, tools, enemies, and waves.
- **src/radar.js**: heading-up minimap.
- **src/art.js**: procedural assets, animated characters, street lights and rain.
- **src/main.js**: desktop input, menus, renderer and HUD.
- **src/afterglow.js** / **src/afterglow-art.js**: pre-match slot rules, tiered salvage, ground loot rendering, and visual-only combat/world effects.
- **src/sfx.js**: original multi-layer weapon and spatial Foley, footsteps by surface, robotic cues, damage and objective tones.
- **src/director.js**, **src/contracts.js**, **src/stride.js**: fair wave insertion, timed side objectives, and double-tap sprint.
- **tests/**: deterministic simulation and real browser checks.

Runtime dependency: Three.js (MIT). Original Blender models, environment, props, UI, names, visual effects and sound effects were created for this game. Radio dialogue uses original writing and free offline Kokoro speech; see src/radio/README.md. See THIRD-PARTY.txt.

**Art sources:** The Blender generator scripts and editable armory scene are in **blender/**. The exported GLBs are in **src/models/** and embedded in the standalone build.

## Tested hardware

The 1.7.1 movement and radio candidate measured 60.00 FPS in Wave 1 and 58.55 FPS in Wave 20 on Intel UHD at 720p (95th-percentile frame time 16.8 ms). The current release includes deterministic movement/input regressions, offline browser checks and an all-weapon hip/ADS audit. Actual performance varies with hardware and browser.
