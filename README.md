# Blackout District

**An offline, single-player first-person survival game.** A city-wide blackout has left the district full of hostile patrols. Start with a pistol, scavenge your way through the streets, and decide whether to spend your credits on a better weapon, armor, or a way out of a bad fight.

[Download the game](https://github.com/RyanEid06/Blackout-District/releases/latest) · [Controls](#controls) · [Build from source](#build-from-source)

![Blackout District in play: three weapons with different rarity glows outside Municipal Hall](media/gameplay.png)

## Play

1. On the [latest release](https://github.com/RyanEid06/Blackout-District/releases/latest), download the **Blackout District game ZIP** game asset, not the automatically generated source ZIP.
2. Extract it and open **Play Blackout District.html** in a current desktop browser with WebGL 2, such as Chrome or Edge.
3. Select **Deploy** for Survival or **Explore** to learn the map without enemies or waves, then allow the game to capture your mouse. If capture is unavailable, hold and drag the right mouse button to look around.

No installer, account, or server is required. The launcher runs offline with a keyboard and mouse. There's no multiplayer or mobile touch mode. Explore is separate from Survival: the Armory and Gridworks let you try all gear for free, and Explore does not create a high score.

## How it plays

- **Start with the Kite pistol.** Pick up supplies and weapons, or spend earned credits at the **Switchyard Armory**. Before deploying, **Loadout** lets you reserve any of five quick slots for a weapon or family. It doesn't grant gear. Carry up to six weapons and rearrange them in your inventory.
- **Fight across a connected city.** Use cars, concrete barriers, and windows as cover. Explore the redecorated rooms in Municipal, Kiln Systems, Metro, the hotel, and the Warehouse. Each new divider has two walk-through doors, and there are two ladders to the caravan roof. The street cover was laid out in Blender to keep entrances and alternate paths open. Service strips behind major buildings and along doorless sides are out of bounds. The west Metro ramp and both Gridworks side approaches remain open. Use **M** to find your way.
- **Make upgrades count.** **Gridworks** upgrades weapon strength, reload speed or beam heat capacity, and armor. Purchased gear carries across waves. Buy up to three Med Surges to heal on demand, or carry one Cloak and one Scan; unused charges do not expire between rounds. Ground loot glows by rarity. Some Legendary weapons offer a bonus while equipped. The 27-weapon roster covers pistols, SMGs, shotguns, assault rifles, snipers, and launchers.
- **Survive the next wave.** Hounds rush you, ranged units change how you use cover, and a Colossus wave arrives every five rounds. Watch the bosses' weak spots. Optional contracts rotate between holding a position, recovering signal cells, and surviving a storm. The remaining count appears at ten, with a second alert at five. The storm gives you a grace period before the ring closes. The next challenge is announced during the 30-second intermission; hold **Space** to start early. Enemy grenades stop where they first land. Green med kits and yellow ammo drops collect when you walk near them, provided you need health or have room in a matching weapon’s reserve.

The game saves your high score, controls, and slot preferences when browser storage is available. Credits, gear, and wave progress reset when you redeploy.

## Controls

| Key | Action |
| --- | --- |
| **W A S D**, mouse | Move and look |
| **Shift** or **double-tap and hold W** | Sprint |
| **Space**, **C** | Jump; crouch, or slide while sprinting |
| **Left mouse**, **right mouse** | Fire; aim |
| **R**, **G** | Reload or vent; throw a purchased grenade |
| **E** | Interact with a nearby weapon, station, or ladder; otherwise open the inventory |
| **1–5**, **mouse wheel** | Equip a quick slot; scroll through occupied slots |
| **M** | Expand or close the district map |
| **Q / H / T** | Activate the purchased Cloak / Heal / Scan |
| **Esc** | Open paused Settings; press again to resume |

Rebind keys and adjust sensitivity, sound, rendering quality, or visual effects in **Settings**. If the game runs slowly, try **Rendering → Performance**.

## Build from source

Requires Node.js 22.12+ and npm; the release build was verified with Node.js 24.

```sh
git clone https://github.com/RyanEid06/Blackout-District.git
cd Blackout-District
npm ci
npm run dev
```

To run the checks and build the portable launcher:

```sh
npm test
npm run build
node scripts/standalone.mjs
npm run e2e
```

Open `release/Play Blackout District.html` to play the built version offline. The browser checks use bundled Chromium on Linux; on Windows, set `CHROMIUM` to the path of a local Chrome or Edge executable. `npm run audit:audio` checks Web Audio, and `npm run audit:visuals` renders the weapon roster and map views using the fixture built by E2E.

### Project layout

| Path | Contents |
| --- | --- |
| `src/sim.js`, `src/world.js` | Combat, movement, navigation, collision, and wave state |
| `src/main.js`, `src/art.js`, `src/sfx.js` | Browser game loop, Three.js scene, and synthesized effects |
| `src/models/`, `blender/` | Game-ready GLBs, editable Blender scenes, and generators |
| `tests/`, `scripts/` | Simulation and browser tests, and the offline packager |

The city layout's editable source is `blender/Blackout-District-Layout.blend`. Its 16 placed cover objects define both the rendered meshes and their solid footprints. Non-rendered rear and side restrictions block movement and routes, not shots. Resize cover along the axes rather than rotating it so it stays aligned with its collision footprint.

```sh
blender --background blender/Blackout-District-Layout.blend --python blender/build_district.py -- --export
node --test tests/district-blender-layout.test.js
```

The export updates `src/district-layout.js`; Blender is not required to play. The optional `blender/render_district_plan.py` renders an annotated top-down view.

The shipped GLBs are bundled as part of the game; Blender is only needed to edit or regenerate models. The armory generator can be run from the repository root with `blender -b -P blender/build_armory.py -- ./armory-export`.

## License and credits

The project's original source, models, and sound effects are distributed under the [ISC license](LICENSE). Three.js and the build helper are covered by the notices in [THIRD-PARTY.txt](THIRD-PARTY.txt).
