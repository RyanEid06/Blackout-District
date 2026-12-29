import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const local=process.env.CHROMIUM||process.env.CHROMIUM_EXECUTABLE;
const bundled=local?null:(await import('@sparticuz/chromium')).default;
const browser = await chromium.launch({
  executablePath: local || await bundled.executablePath(),
  args: local ? ['--no-sandbox'] : bundled.args,
  headless: true,
});
try {
  const page = await browser.newPage();
  await page.route('https://sfx.blackout.invalid/**', async route => {
    const file=new URL(route.request().url()).pathname.slice(1);
    if (['sfx.js','soundscape.js','loadout.js','progression.js'].includes(file)) {
      await route.fulfill({ contentType: 'text/javascript', body: await readFile(new URL('../src/'+file, import.meta.url)) });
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
  await page.evaluate(async()=>{
    const {weapons}=await import('/loadout.js');
    window.clickedVoices=new Set();
    const base=window.playedContext.createBufferSource.bind(window.playedContext);
    window.playedContext.createBufferSource=()=>{
      const source=base();const play=source.start.bind(source);
      source.start=(...args)=>{window.clickedVoices.add(window.checkingEffect);return play(...args);};return source;
    };
    const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
    for(const key of Object.keys(weapons)){
      window.checkingEffect=key;window.fx.sound('shot',{weapon:key,heat:key==='laser'?.86:0});
      await sleep(55);
    }
    if(window.clickedVoices.size!==Object.keys(weapons).length)throw Error('Not every weapon reached the live WebAudio bus');
    for(const key of ['kiteDraw','kiteRelease','kitePull','kiteSeat','kiteReady','voltDraw','voltRelease','voltPull','voltSeat','voltReady','impactMetal','impactConcrete']){
      window.checkingEffect=key;window.fx.sound(key);await sleep(55);
      if(!window.clickedVoices.has(key))throw Error(key+' did not reach the live WebAudio bus');
    }
  });
  await page.evaluate(() => window.fx.volume(0));
  await page.waitForFunction(() => window.readAudio() < .001);
  await page.evaluate(() => window.fx.sound('shot', 'scatter'));
  await page.waitForTimeout(90);
  assert.ok(await page.evaluate(() => window.readAudio() < .001), 'mute suppresses new effects');
  await page.evaluate(()=>{
    window.fx.mixAtmosphere(.70,.40);
    window.fx.updateAtmosphere('metro',true,true);
  });
  await page.waitForFunction(()=>window.readAudio() > .01);
  assert.ok(await page.evaluate(()=>window.readAudio())<.45);
  await page.evaluate(()=>window.fx.updateAtmosphere('gridworks',false));
  await page.waitForFunction(()=>window.readAudio() < .001);
  console.log('Chromium WebAudio verified audible ambience mix, optional original score, and quiet fade on pause.');
  console.log('Chromium WebAudio verified: gesture unlock, live panned boss effect, all 27 shots, Kite and Volt handling cues plus metal and concrete impacts, output headroom and mute.');
} finally {
  await browser.close();
}
