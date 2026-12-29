# Disaster district pass

1. Export three optimized wrecks from Blender, swap car presentation using the existing hitboxes, and mark the exposed hood as the flame origin.
2. Add layered volumetric-looking flames, falling ash and a split street with a flowing, traversable thermal channel. Keep reduced-motion stable and preserve effect caps.
3. Give Relay, Metro and Night Desk distinct damage and evacuation details without blocking routes.
4. Capture the upgraded scenes, verify offline play and performance, then promote the tested bytes to the root launcher after preserving the previous launcher.

## Asset provenance and behavior

- The interceptor, evacuation van, and abandoned taxi are original low-poly Blender meshes. The build script is `blender/build_disaster_wrecks.py`; the embedded payload is `src/district-kit/disaster-wrecks.glb`. The meshes replace all seven street cars visually while keeping their existing collision footprints.
- Flames use layered world-space planes with a procedural moving mask. Smoke and ash are capped by the selected profile. Reduced Motion freezes the flame and lava and hides falling ash.
- The Cooling Walk fracture is art-only. Its triangle geometry does not enter the navigation, physics or hazard system. No asset requires a network request while playing.
- Metro, Night Desk, Municipal and Relay received original evacuation directory panels and room-specific set dressing. Their entries, exit routes and objectives were retained. This is the original Blackout District map, not a recreation of an existing commercial level.
