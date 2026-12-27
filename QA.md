# Nightfall 1.2 release verification

- 32 deterministic tests passed. The suite verifies the handgun-only start, pickup and empty slot behavior, inventory reordering, shield damage and overflow, all three one-use powers, ten-rank upgrades, remapping, wave growth, ranged fire, collision, map entry, attack routes, and the balcony landing.
- Real Chromium loaded the release file with networking disabled and reported **12/12 authored Blender models**. It started with only the Kite, remapped the inventory key, reassigned the weapon through the inventory UI, resumed from pause, and fired and reloaded normally.
- Chromium exercised a real pickup, the active upgrade terminal, cloak, shield-preserving med, scanner presentation, beam overheating/cooling, and pistol-only redeploy. The browser fixture places the player at test locations and stages selected waves. It is not included in the release.
- Separate Chromium map smoke used actual keyboard forward + jump to leave Relay House's upper balcony and land on the street. Enemy tests traverse both ramps rather than teleporting.
- Blender 4.3.2 exported the original editable models and verified their glTF geometry/orientation. The same generated meshes appear in the game and in the Blender armory contact sheet.
- No performance claim for the user's graphics hardware; the test browser uses software GL. The two supported physical play controls are desktop keyboard and mouse.
