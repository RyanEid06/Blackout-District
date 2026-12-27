# Blackout District · Afterglow (1.6.1)

An original, offline first-person survival shooter set in a rain-soaked city sector. Single-player against AI. No account, backend, or paid dependencies.

## Play on Windows, macOS or Linux

1. Extract the release ZIP into a new folder.
2. Open **Play Blackout District.html** in desktop Chrome, Edge, or Firefox. This file contains the whole game and runs offline.
3. Optional: choose **Loadout** on the title screen and reserve each quick slot for a weapon or a family. This never grants equipment in advance.
4. Click **Deploy** and let the game capture the mouse. **Esc** releases it and pauses the game. If mouse capture is unavailable, hold and drag the right mouse button to look around and use the left button to shoot. A keyboard and mouse are required; there are no mobile touch controls.

| Control | Action |
| --- | --- |
| W A S D | Move |
| Double-tap and hold Forward (W by default), or hold Shift | Sprint. Releasing Forward stops the tap sprint. |
| Space | Jump; hold during the intermission to advance to the next wave |
| C | Hold to crouch; press while sprinting to slide |
| Mouse | Look |
| Left click | Shoot |
| Right click (hold) | Aim down sights with mouse capture |
| R | Reload or vent the beam rifle |
| E | Open the Armory or Gridworks, collect unlocked salvage, operate the caravan ladder |
| G | Throw a purchased grenade |
| Z / X / V | At Gridworks: damage / reload speed or heat capacity / armor |
| 1–5 | Select an assigned slot |
| I | Open the inventory and rearrange weapons |
| M | Toggle the district map |
| Q / H / T | Phase Cloak / Med Surge / Ghost Scan |
| Esc | Pause |

Glowing packs dropped by destroyed enemies contain ammo or health; walk over them to collect them. After the early waves, unlocked one-time salvage is marked on the map. Collected or previously purchased weapons do not respawn from their caches. The dashboard records your best score locally when browser storage is available. If the frame rate is low, open **Settings → Rendering → Performance** or reduce visual effects.

## How the game works

**Start with the Kite pistol and four vacant slots.** The gold **Armory** mark on **M** leads to Switchyard. Buy the Volt-9 SMG first or save credits for other weapons; additional stock unlocks as you reach new waves. Gear and weapons use the same credits as Gridworks, so you can invest in one gun or diversify. There are **27 weapons**: five pistols, five SMGs, five shotguns, five ARs (including the Solaris beam rifle and 70-base-damage Iron SCAR), three snipers, two grenade launchers, and two RPGs.

**Afterglow salvage:** Starting in later waves, fallen enemies can leave a one-time weapon drop on the ground. The loot ring and beam show Common (gray), Uncommon (green), Rare (blue), Epic (purple), or Legendary (gold). Use **E** near it to take the weapon with its existing strength rank. Uncollected drops expire. A full backpack leaves the item on the ground. Both drops and purchases fill your pre-match preferred slots; the **Flex** slots take unreserved weapons.

**Visual pass:** All 27 guns have new Blender palettes. Signature models include the open-prong Solaris, red Iron SCAR, twin-jacket Double Echo, finned Tailwind, and long violet Monolith. Interiors have room-specific signage and props, including the Night Desk reception. The bodies are cosmetic and fade after a few seconds. Reduce Visual Effects disables blood flecks, impact dust, and airborne embers, and keeps the fire and loot animation subdued.

**Quick slots and backpack:** Five model-backed slots, six owned weapons. Assign the sixth with **I**. Sell an unwanted gun at the Armory for 40% of the purchase price; its upgrades are lost. The starter pistol cannot be sold. The Armory pauses the simulation while open; Gridworks is still live. Press **G** to throw a separately purchased grenade; area damage respects cover.

**Legendary mods:** Strength ranks 2/4/7/10 change the weapon’s rarity to green/blue/purple/gold. At rank 10, Tailwind gains held movement speed, Watchtower gains a held 4× scope, and Vitalsign gains held health regeneration after five seconds without damage. Buy Auto Reload under Gear to top up equipped and holstered weapons from their actual reserves.

**Combat HUD:** The weapon name fades after switching, and only the Solaris displays a heat bar. Reload or overheat recovery uses a compact ring. The Solaris pitch and volume rise with heat, then it vents and shakes (shake disabled by reduced-effects mode). A short banner announces each wave; the ongoing count is under the radar. Between waves, take a 30-second break or hold Space for roughly one second to start early.

* **Explore:** All named city buildings remain enterable. Relay House and Metro have second stories, plus the North Overlook, new Freight Deck and Cooling Walk, four more ramps and a line of jumpable blocks. AI can climb the major routes and reach stationary defenders.
* **Endure:** Two insertion groups can attack from eight different sectors. An authored gate is never used within 14 map units of the player. On waves 5, 10, 15, 20 and 25 expect one, two, three, four and five Colossi respectively; five is the cap. Each has a visible health bar. Supporting bots shelter around their tanks, and later beam units keep their distance.
* **Ammo and damage:** Sidearm, rifle, compact, shells and precision packs only refill their corresponding weapon's reserve. Solaris takes heat instead of rounds. Headshots do 1.5× body damage. A Breacher pellet can punch through to a second lined-up target for reduced damage, but does not pass through solid cover or a shield that takes the hit. Ranged damage goes through the player's shield first. Health packs are intentionally rarer, and health does not automatically refill unless you equip a Legendary Vitalsign. Low health pulses the screen edge and plays a subdued heartbeat; Reduce Visual Effects keeps the edge warning steady.
* **Get moving:** Optional five-second hold zones and timed signal-cell hunts appear every other wave. Read the name, distance and remaining time on the HUD. The gold minimap marker and route point to the nearest remaining objective. Contracts give credits and two completions improve field systems with an increased temporary duration and reduced cost. Get ten kills without taking health damage to earn a free available charge (at most one streak reward per wave).
* **Upgrade:** Earn credits on wave clear. Spend them at Gridworks on damage, reload speed (or heat capacity on Solaris) and armor. All three scale to rank 10. Combat stays live while using the console.
* **Power up:** At Gridworks, buy each power once for the active wave (or the next wave during intermission). Each can be used once per wave. Base cloak hides you from targeting for **4 seconds** but active projectiles still hit; Med Surge restores **health only**; Ghost Scan outlines nearby enemies through cover for **6 seconds**. Unused charges expire across waves.
* **Customize:** Settings → Keyboard bindings. Controls are saved locally when the browser permits storage. A conflicting assignment swaps the two keys. Escape stays reserved for pause.

Gameplay is offline and single-player. Armor, weapon ranks, powers, inventory and credits reset on redeploy. Your best score is saved locally; no multiplayer or paid services are involved.

## Difficulty and final audit

The ordinary curve ramps through the first 26 waves, then gradually approaches an effective wave of 38 for enemy durability and economy. Roster caps remain 46 total, 15 active at once and five Colossi; hound, Colossus and contract rounds create deliberate peaks and breathers. Boss health, shields and special ammo drops are bounded so a very long run doesn't become an infinite health grind.

See [RELEASE_AUDIT.md](RELEASE_AUDIT.md) for tested flows and the limits of the audit.

## Source and development

The release ZIP has a ready-to-run game and a cloneable Git bundle. Clone the bundle into a new working folder:

    git clone -b main Blackout-District.bundle blackout-district

Or open the included source folder. Use Node 22.12+ (built with Node 24) and npm:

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

Runtime dependency: Three.js (MIT). Original Blender models, environment, props, UI, names, visual effects and sound effects were created for this game. See THIRD-PARTY.txt.

**Art sources:** The Blender generator scripts and editable armory scene are in **blender/**. The exported GLBs are in **src/models/** and embedded in the standalone build.

To generate the short audible feature reel using the same in-game synthesis, run **node scripts/sfx-reel.mjs**. See **QA evidence/SFX-order.txt** in the ZIP for timing.

### Fieldwork 1.3.1

- Shield starts at 100 and sits above 100 health. The field-sensor label is a radar status label, not another bar or power. Stamina remains the thin gold bar. Cloak, Heal and Scan sit immediately above the weapon slots.
- **M** toggles the live, north-up district map. The map key can be rebound in Settings. The wave continues while the map is open.
- Look for the **Rolling Rest** caravan in the south. Both ends open onto a clear interior aisle past the seating, table and kitchenette. Use **E** next to either end of the marked west-roof ladder to climb or descend. Enemy routes can use the same ladder.
- Two concrete screens have pass-through windows; their frames and sills still provide cover.


### Storm Protocol 1.4

- The upper-left readout tracks armor and the equipped weapon’s strength and reload rank (heat kit for beam weapons). **M** expands a labeled district map with Town Square, the Gridworks Upgrade Station, named buildings and the caravan.
- The six original weapons had class names on their HUD and inventory cards: Kite Pistol, Vanguard AR, Solaris Beam AR, Breacher Shotgun, Volt-9 SMG and Longsight Sniper.
- Repeated hits inside 1.05 seconds accumulate per enemy. Numbers are blue until the third successive shot (or a Colossus weak-spot hit), when they turn gold. The Vanguard starts at 32 damage. The Longsight deals 295 base head damage and finishes normal troops on a headshot; concentrated 200-damage Breacher pumps also finish normal troops. Colossi keep their separate health and weak-point system.
- Regular units start without shields; energy overshields appear from wave six. Later shield carriers can block frontal fire with breakable physical shields.
- Contract waves rotate **Hold**, **Recover**, and **Storm Protocol**, with open rounds between them. On storm rounds the violet safe zone shrinks toward Town Square and drains shield then health outside its radius. A challenge reward or periodic enemy drop can grant High Jump (8 seconds), Overdrive (8 seconds), or Resistance (10 seconds). One perk at a time, no stacking. High Jump reaches existing low routes such as the caravan, whose ladder remains available to enemies.
- Colossi use twin arm cannons. Their highlighted optic, core, or leg joint is vulnerable depending on the unit, and shifts when they enrage. Enraged Colossi chase faster and wind up a close-range smash, but keep ranged fire for distant players.
