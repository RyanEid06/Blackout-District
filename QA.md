# Verified in the cloud

- 13 deterministic tests passed: map navigation, line-of-sight, pickups, multiple magazine styles, definite hit/kill state, cover versus shots, timed reloading, sprint and aim trade-offs, damage, death, wave completion, heavy wave cadence, and enemy pathfinding.
- Chromium loaded the distributable directly as a file with the browser offline and did not request any network resources. Deploy, firing, timed reload and pause passed.
- Development browser fixture verified keyboard movement, a cache pickup through the shipped E control, weapon swapping, an aimed hit/kill, rendered wave-five enemies, game over, and redeploy. The fixture staged the heavy wave through the normal wave director; no claim is made that a person played naturally from wave one through five.
- Screenshots are actual Chromium renders. There were no uncaught browser errors in the acceptance run. Windows-specific performance and a physical gaming session have not been measured.
