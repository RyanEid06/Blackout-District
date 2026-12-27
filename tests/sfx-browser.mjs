import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import bundled from '@sparticuz/chromium';

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE || await bundled.executablePath(),
  args: process.env.CHROMIUM_EXECUTABLE ? ['--no-sandbox'] : bundled.args,
  headless: true,
});
try {
  const page = await browser.newPage();
  await page.route('https://sfx.blackout.invalid/**', async route => {
    if (route.request().url().endsWith('sfx.js')) {
      await route.fulfill({ contentType: 'text/javascript', body: await readFile(new URL('../src/sfx.js', import.meta.url)) });
    } else {
      await route.fulfill({ contentType: 'text/html', body: '<button>Unlock</button>' });
    }
  });
  await page.goto('https://sfx.blackout.invalid/');
  await page.evaluate(async () => {
    const Native = window.AudioContext;
    window.AudioContext = class extends Native {
      constructor() { super(); window.playedContext = this; window.bus = this.createAnalyser(); }
      createDynamicsCompressor() {
        const node = super.createDynamicsCompressor();
        node.connect(window.bus);
        return node;
      }
    };
    const fx = await import('/sfx.js');
    window.fx = fx;
    window.readAudio = () => {
      const data = new Float32Array(window.bus.fftSize);
      window.bus.getFloatTimeDomainData(data);
      return data.reduce((max, x) => Math.max(max, Math.abs(x)), 0);
    };
    document.querySelector('button').onclick = () => fx.awake();
  });
  await page.getByRole('button').click();
  await page.waitForFunction(() => window.playedContext?.state === 'running');
  await page.evaluate(() => window.fx.sound('bossCharge', {pan:-0.65, gain:.8}));
  await page.waitForFunction(() => window.readAudio() > .015);
  const peak = await page.evaluate(() => window.readAudio());
  assert.ok(peak < .94, 'live audio remains below full scale');
  await page.evaluate(() => window.fx.volume(0));
  await page.waitForFunction(() => window.readAudio() < .001);
  await page.evaluate(() => window.fx.sound('shot', 'scatter'));
  await page.waitForTimeout(90);
  assert.ok(await page.evaluate(() => window.readAudio() < .001), 'mute suppresses new effects');
  console.log('Chromium WebAudio verified: gesture unlock, live panned boss effect, limiter headroom, mute.');
} finally {
  await browser.close();
}
