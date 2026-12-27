# Blackout District
Single-player original first-person wave survival, designed for a desktop mouse and keyboard. Neon rain, wet roads, a four-way district, salvage stations and readable enemy silhouettes. No online services, paid dependencies, or assets imported from other games.

- World and simulation: shared cover volumes for bullets, humans and AI; grid pathfinding; finite ammo, reload, pickups, damage and waves; deterministic headless tests.
- Presentation: Three.js procedural city and animated models; impact/bolt/tracer effects, first-person view models, gameplay sound effects and readable HUD.
- Delivery: tested Vite build plus an offline desktop launcher and a separate source ZIP; browser automation exercises real menus and combat.

## 1.1: Gridbreak
Five guns available from deployment; the beam rifle uses heat instead of reserve rounds. Expand the original map with a three-entry workshop and north catwalk connected by two ramps. The same height rules are used by movement, visibility, projectiles and pathfinding. Sprint, jump, crouch and slide; keyboard-driven live upgrades use earned salvage credits. Add wave-four hounds and recurring heavy waves, grenadiers and breakable directional shields. Replace the combat brand banner with score, credits and a heading-up radar.

## 1.2: Nightfall
The player starts with one pistol and collects weapons to five customizable
slots; all further weapons stay in the pack. Tier-ten upgrades and temporary
limited-per-wave abilities extend the reason to explore. Range bursts drain a
distinct shield. Four seconds of cloak drops enemy tracking at the last known
position but not existing projectiles. Floor layers no longer treat a balcony
as a teleport: slab physics and the navigation graph model both levels.

## 1.3: Crossfire
Combat-first update under Three.js. Original layered sound pack, positional
enemy cues and distance-driven footsteps. The director stages groups on two
fronts from safe insertion zones. Exact Colossus count is tier-capped; escorts
and later beam units fill out waves. Ammo is typed, healing is earned, and
timed relay contracts or clean kill streaks reward moving through the district.

## 1.3.1: Fieldwork
A live enlarged radar uses a north-up view of the same map data. Vitals stack
shield above health, and powers live with the weapon slots. The south caravan
has continuous ground access through both end doors and a shared player/AI
ladder between explicitly linked navigation nodes. Window screens use separate
sill, lintel and post collision volumes, so sight and shots share the actual
openings. Crossfire audio is unchanged.

## 1.4: Storm Protocol
The simulation owns damage totals, per-target combo windows, overshields,
execution thresholds, boss phase transitions, and perk timers. The map,
in-world overlays and HUD consume that same state. Storm rounds use a live
shrinking circle for range checks and both map scales. Boss weak spots use
small geometry bands rather than universal bonus damage across the model.
