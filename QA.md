# Crossfire 1.3 verification

- 49 deterministic tests cover the prior loadout and building checks plus sprint key edges and actual movement, reliable two-front safe insertion, exact capped Colossus counts, escorted ranged combat, typed ammo, rare health packs, no passive healing, exact 1.5× headshots, two-target scatter penetration, contract timeouts and rewards, nine reachable contract locations and both access sides of the new decks.
- Independent WebAudio Chromium test checked gesture unlock, generated stereo effect playback, limiter headroom, and mute. Three synthesis tests compare the audio transients, tails, steps, and seeded variations. Audio has not been auditioned on the user's Windows setup.
- Independent real Chromium/WebGL parkour check verified both new decks and a W+Space jump off the Freight Deck back onto the street. Bots climbed both access sides of each new perch in the deterministic suite.
- The offline package uses the same Three.js workflow as Nightfall. It contains the original Blender models, no audio network requests, music or licensed game samples, and no test controls. Browser gameplay fixtures stage combat situations to verify UI and control wiring quickly; they are not a claim of a human clearing waves 5–25 in one session.
- Windows performance and personal device playback are not measured in this release. If the game is heavy on a machine, try rendering Performance and Reduce Visual Effects.
- Chromium gameplay smoke passed on the final build: browser double-tap Forward wires into actual sprint state, while released Forward stops the sprint; the real contract HUD paid out a staged hold; the Colossus bar and scan-rendered enemies appeared at the balcony; portable-file inventory, shooting, reloading and redeploy passed. The screenshot is an actual frame from the staged test.

## Fieldwork 1.3.1
The deterministic suite adds checks for full stacked vitals, existing binding
migration, both directions of the ladder connection and its player interaction,
pursuit onto the roof, a clear route through both doors, and rays above/below/
through the new window openings.

## Storm Protocol 1.4
Six deterministic scenarios cover 32/64/96 damage stacking, combo expiry,
295-point sniper headshots, 200-point close shotgun pumps, shield layering,
the storm cycle and shrinking safe zone, the three timed perks, and the
Colossus phase/weak-point rotation with twin projectile origins.

## Switchyard Armory 1.5
- The deterministic suite covers all 27 authored GLBs and distinct audio buffers, shop location and unlocks, credits and duplicate ownership, six-item capacity/five-slot assignment, irreversible salvage depletion, grenade/rocket collision and cover, held Legendary mods, auto-reload, heat recovery, and 30-second intermission/hold-to-skip.
- Verify the offline release HTML and a separate, instrumented offline QA build with `npm run e2e`. The QA build uses the same app routes and input handlers; its simulation fixture is absent from the shipped launcher. No live network or server is needed.
- The released game uses original fictional designs and synthesized effects. No sampled gun recordings, commercial weapon meshes, or music tracks are bundled. Windows audio and GPU performance have not been measured.

## Afterglow 1.6
- Added tests for preset sanitizing and displaced starters, rank-preserving one-time loot, bounded corpse lifetime, and actual GLB palette and silhouette variation.
- Room dressing is render-only and uses existing fixtures or surfaces; navigation and collision are unmodified.
- Offline browser fixtures stage combat rather than claiming a full human playthrough. The packaged launcher has no QA hooks.
- The cloud Chromium run uses a software renderer. Windows GPU speed, audio, and hardware settings were not measured.

## Afterglow 1.7.1

- Restored contextual E for both interaction and inventory; regression checks cover old default migration, custom remapping, and conflicts. The browser suite verifies opening and closing inventory away from interaction points and entering actual world interactions with the same key.
- Added sprint exhaustion and ramp-side collision regression coverage, plus five embedded original radio cues and matching captions. New focused CI runs exercise the offline audio and movement paths independently.
- Intel UHD 720p spot samples on the movement/radio candidate: 60.00 FPS Wave 1, 58.55 FPS Wave 20 (p95 16.8 ms); not a guarantee for other sessions.

- The six-meter ramp/catwalk snap was reproduced, fixed and retested: 395 originally valid trajectories had no large horizontal jumps. Sky dome stays centered on the camera. Added wheel remap and wrap tests, browser contextual-E checks, and guards against inactive controller drift and pointer-lock spikes. All 27 weapon previews were captured offline at hip and ADS (54 images); projected opaque geometry does not obscure their aim center, and three sniper scope views remain active.
