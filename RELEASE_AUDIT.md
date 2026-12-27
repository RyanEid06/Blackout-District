# Afterglow 1.6.1 release audit

## Fixed in this pass

- Prevented upward jumps from passing through balcony slabs and room ceilings.
- Ground weapons can no longer be picked up through solid walls. Rank and reserved-slot assignment remain unchanged.
- Kept both Relay House side entries and the east Metro entrance clear of their upper ramps. Opened the north Metro approach through the transit shelter wall.
- Preserved the organic hit event name so flesh-hit particles actually reach the renderer. Shields still get their separate shield-feedback effects.
- Kept close-range damage numbers inside the viewport when their target is near the top of view.
- Kept landmark names tied to footprints/entrances instead of only center-point distance. Removed warning circles on friendly grenades.
- Soft-capped enemy durability and economy after wave 26. Gave launchers and precision weapons smaller, deliberate refill counts instead of magazine-sized explosive drops.
- Retired old cache cooldown state and obsolete controls, removed an unused audio cue, and replaced stale dev-route visual probes with a current offline audit.
- Repaired the Chromium Web Audio test runner's dependency loading, now separately checking all 27 firearm sounds through the live playback graph.

## Difficulty evidence

“Defense” is the total roster HP plus directional and energy shields, not a measured kill-time. Hounds and overlapping specials change the roster, so individual waves intentionally spike and dip.

| Wave | Hostiles | Colossi | Combined defense |
| ---: | ---: | ---: | ---: |
| 1 | 6 | 0 | 352 |
| 5 | 14 | 1 | 1,856 |
| 10 | 24 | 2 | 5,450 |
| 15 | 34 | 3 | 10,205 |
| 20 | 44 | 4 | 13,451 |
| 25 | 46 | 5 | 20,673 |
| 50 | 46 | 5 | 26,767 |
| 100 | 46 | 5 | 23,210 |
| 150 | 46 | 5 | 27,981 |

Across waves 1–150, the largest roster defense was 27,981, compared to 84,173 before the cap. A separate simulation cycled 36 consecutive live-map rosters and checked safe insertion, boss counts, completion and exact payout. That simulation intentionally applied kill damage in the harness to isolate progression logic; it was not a human 36-wave playthrough. Three seeded input runs stress-tested 7,500 movement steps across jumps, sprint, slides, aiming and collisions.

## Reproducible validation

Run `npm ci`, `npm test`, `npm run build`, `node scripts/standalone.mjs`, `npm run e2e`, `npm run audit:audio`, and `npm run audit:visuals` in that order. The visual audit uses the local QA build created by E2E. The shipped single-file launcher has no test hook. The Chromium fixtures stage combat to verify the controls and visible outcome, and they require no active internet connection after dependencies are present.

The bundled screenshots render actual game meshes and locations. Browser audio validates real samples/playback, not personal taste or laptop speakers. No Windows GPU benchmark, extended human balance session, or guarantee of bug-free play is claimed.

Release evidence: 87 automated tests passed. The sound audit tested 65 effect definitions at three sample rates and exercised all 27 weapon voices on Chromium's real Web Audio graph. The offline visual audit records all 27 gun finishes and 16 district views; every ground-floor door and all eight insertion sectors were also checked against the navigation/collision data. The offline launcher and both contact sheets are included in the playable archive.
