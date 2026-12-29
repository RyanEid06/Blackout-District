# Blackout District Blender sources

The 33 exported GLBs are included in the repository and the standalone game packs them into HTML. They use standard glTF PBR colors and contain no external requests or images.

- **Blackout-Armory.blend**: editable Blender 4.3 source for all 27 game weapons. **build_armory.py** recreates its models and exports their GLBs. The Y-up, -Z-forward exports are under src/models/armory.
- **build_enemies.py**: procedural Blender source for the ranged enemy, heavy, hound and three street props. Its optimized GLBs are under src/models/enemies, with Y up and +Z forward. The arm, leg and head pivots are maintained in the optimized outputs.
- The two JSON manifests record the exported bounds and render complexity.

Headless regeneration examples:

    blender -b -t 2 -P blender/build_armory.py -- ./new-armory
    blender -b -t 2 -P blender/build_enemies.py -- --optimized

The armory command writes into the named output directory. The enemy command writes to an optimized folder beside its script. Copy new GLBs into the corresponding src/models directory and rebuild only if you mean to update the game assets.

**Blackout-Enemy-Workshop.blend** is an editable lineup with the six imported enemy and prop scenes. **open_enemy_workshop.py** reconstructs it from the shipped GLBs.

The Afterglow palette is in `PALETTE` in build_armory.py. Signature shapes are separate profile meshes and are kept in the same editable blend file. All weapon geometry is decorative and uses arbitrary game units.

The Afterglow Kite first-person pass retains the Blender armory asset and gives its sight an open window. To re-export just that model and its editable workshop:

    blender -b -t 2 -P blender/build_armory.py -- .blender-armory/kite --only pistol

Copy only the generated `glb/pistol.glb` if updating Kite. The original armory lineup blend remains the baseline; the generator and per-model manifest record the revised asset. The Three.js hands and presentation timings live in `src/kite-hands.js` and `src/kite-motion.js`.

Regenerate the low-poly articulated first-person gloves with:

    blender -b -t 2 -P blender/build_viewmodels.py -- .blender-armory/viewmodels

Copy the generated `first-person.glb` to `src/viewmodels/` when updating the asset. The editable `First-Person-Workshop.blend` is saved in the same export directory. Separate Kite and Volt grip, support and insert pivots are animated by gameplay in the Three.js runtime; the GLB is embedded in the offline build.
