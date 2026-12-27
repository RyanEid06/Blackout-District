import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { synthesize, effectName, awake, sound, volume } from '../src/sfx.js';

const checksum = clip => createHash('sha256').update(new Uint8Array(clip.buffer)).digest('hex');
const clips = (...names) => names.map(name => synthesize(name, 44100));

test('six in-game weapons and enemy laser have distinct transients and believable decay differences', () => {
  const names = ['pistol', 'ar', 'smg', 'scatter', 'rail', 'laser', 'enemyLaser', 'rangedShot'];
  const fx = clips(...names);
  assert.equal(new Set(fx.map(checksum)).size, names.length);
  const [pistol, , smg, shotgun, sniper] = fx;
  assert.ok(smg.length < pistol.length);
  assert.ok(shotgun.length > pistol.length);
  assert.ok(sniper.length > smg.length * 3);
  assert.equal(effectName('shot', 'sniper'), 'rail');
  assert.equal(effectName('shot', 'unknown'), 'pistol');
});

test('sprint, walking, surfaces and boss steps differ and all maintain headroom', () => {
  const names = [
    ...['street', 'metal', 'interior'].flatMap(surface => [false, true].map(sprint => effectName('step', { sprint, surface }))),
    ...['bossStep', 'bossCharge', 'land', 'slide', 'hurt', 'heartbeat', 'shieldBroken', 'headshot',
      'contractStart', 'contractHold', 'contractCollect', 'contractSuccess', 'contractFail'].map(kind => effectName(kind)),
  ];
  const fx = clips(...names);
  assert.equal(new Set(fx.map(checksum)).size, names.length);
  for (const clip of fx) {
    let peak = 0;
    for (const sample of clip) {
      assert.ok(Number.isFinite(sample));
      peak = Math.max(peak, Math.abs(sample));
    }
    assert.ok(peak >= .10 && peak < .94);
    assert.equal(clip[0], 0);
    assert.equal(clip[clip.length - 1], 0);
  }
});

test('procedural samples repeat only when reusing the same seed, with other rates supported', () => {
  assert.equal(checksum(synthesize('pistol', 48000, 2)), checksum(synthesize('pistol', 48000, 2)));
  assert.notEqual(checksum(synthesize('pistol', 48000, 1)), checksum(synthesize('pistol', 48000, 2)));
  assert.ok(synthesize('pistol', 48000).length > synthesize('pistol', 44100).length);
  assert.equal(synthesize('toString', 44100), null);
  assert.doesNotThrow(() => { awake(); volume(0); sound('shot', 'pistol'); volume(.55); });
});
