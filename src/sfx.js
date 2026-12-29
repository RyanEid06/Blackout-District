// Original, synthesized game Foley. No samples, network requests or music.
import {ambientBuffer,acoustics} from './soundscape.js';
import {weapons} from './loadout.js';
const TAU = Math.PI * 2;
const hiss = (duration, gain, low, high, at = 0, shape = 3) =>
  ({ duration, gain, low, high, at, shape });
const pulse = (duration, gain, from, to, color = 0, at = 0, shape = 3) =>
  ({ duration, gain, from, to, color, at, shape });

const effects = {
  pistol: [hiss(.061,.75,620,5500), pulse(.068,.46,167,55,.3), hiss(.16,.12,260,2200,.018), hiss(.026,.14,1750,6200,.035)],
  ar: [hiss(.079,.78,460,4600), pulse(.092,.55,135,47,.35), hiss(.18,.13,160,1100,.018), hiss(.039,.14,880,3100,.047)],
  smg: [hiss(.049,.68,740,5900), pulse(.043,.38,211,79,.45), hiss(.062,.15,460,2400,.02), hiss(.024,.13,1800,7200,.032)],
  scatter: [hiss(.128,.84,180,3300), pulse(.16,.74,110,34,.38), hiss(.23,.27,95,1360,.027), hiss(.065,.13,850,3800,.083)],
  rail: [hiss(.047,.86,1250,7800), pulse(.12,.7,125,38,.4), hiss(.29,.31,200,2600,.025), pulse(.19,.11,1370,515,.45,.03), hiss(.035,.1,1800,5700,.144)],
  laser: [pulse(.111,.55,1070,270,.74,0,2.3), pulse(.068,.24,1730,650,.6,.005), hiss(.091,.31,870,6500), pulse(.096,.15,235,65,.3)],
  rangedShot: [pulse(.123,.34,447,115,.58), hiss(.084,.53,610,3800), hiss(.16,.11,250,1650,.016)],
  enemyLaser: [pulse(.22,.43,240,790,.76,0,2), pulse(.16,.2,685,315,.6,.054), hiss(.13,.25,1120,6000,.013)],
  bolt: [pulse(.18,.38,430,73,.58), hiss(.11,.13,470,3450)],
  rangedAim: [pulse(.15,.22,303,465,.52), pulse(.08,.12,712,690,.24,.066)],
  bossCharge: [pulse(.71,.49,42,134,.64,0,1.1), pulse(.47,.35,189,738,.75,.24,1.35), hiss(.45,.28,320,5500,.26,1.45), pulse(.18,.26,1180,510,.52,.53)],
  bossStep: [pulse(.23,.73,77,34,.37), hiss(.16,.63,120,1600), hiss(.081,.53,840,5400,.028), pulse(.32,.23,587,443,.41,.035), hiss(.059,.28,670,3100,.109)],
  walkStreet: [hiss(.093,.43,140,1850), pulse(.085,.29,134,54,.12), hiss(.054,.18,1100,4200,.028)],
  sprintStreet: [hiss(.107,.57,170,2250), pulse(.102,.49,115,43,.15), hiss(.071,.24,800,5200,.023)],
  walkMetal: [hiss(.074,.39,720,4700), pulse(.109,.37,458,330,.49), pulse(.086,.20,727,510,.22,.012), pulse(.07,.16,135,52)],
  sprintMetal: [hiss(.106,.53,570,6100), pulse(.13,.48,350,190,.43), pulse(.139,.22,842,415,.32,.019), pulse(.102,.28,131,47)],
  walkInterior: [hiss(.086,.41,90,840), pulse(.084,.38,119,55,.16), hiss(.049,.14,380,1600,.027)],
  sprintInterior: [hiss(.106,.53,85,1230), pulse(.103,.50,102,44,.18), hiss(.054,.22,490,2050,.029)],
  slide: [hiss(.31,.45,120,1700,0,1.55), hiss(.29,.36,600,4200,.035,1.7), pulse(.105,.23,99,48)],
  land: [hiss(.11,.52,140,1750), pulse(.146,.58,107,42,.22), hiss(.063,.17,830,4000,.022)],
  hurt: [hiss(.145,.58,75,520), pulse(.24,.51,114,38,.34), pulse(.095,.16,218,91,.36,.017)],
  heartbeat: [pulse(.103,.61,76,45,.14), pulse(.096,.46,69,38,.12,.157), hiss(.08,.15,35,215), hiss(.082,.11,35,175,.157)],
  shieldTap: [pulse(.18,.40,1264,298,.58), hiss(.099,.23,970,6400), pulse(.14,.15,540,195,.36,.02)],
  shieldBreak: [hiss(.19,.66,560,8300), pulse(.31,.47,1150,97,.59), hiss(.23,.27,220,3050,.056), pulse(.11,.26,260,85,.37,.095)],
  hit: [pulse(.068,.29,654,410,.37), hiss(.044,.22,950,4900)],
  headshot: [hiss(.067,.46,920,6500), pulse(.104,.41,1615,785,.53), pulse(.144,.18,2270,1040,.27,.019)],
  kill: [pulse(.1,.32,630,870,.34), pulse(.126,.19,900,1050,.38,.05)],
  voltDraw: [hiss(.092,.23,530,3220),pulse(.042,.18,265,134,.28,.034)],
  voltRelease: [hiss(.048,.27,1120,5820),pulse(.032,.23,448,228,.34)],
  voltPull: [hiss(.114,.33,355,2890),pulse(.053,.21,190,102,.29,.047)],
  voltSeat: [pulse(.079,.46,237,92,.31),hiss(.072,.37,810,4510)],
  voltReady: [hiss(.039,.28,2150,6300),pulse(.052,.28,710,280,.55)],
  radio: [hiss(.045,.20,930,4150),pulse(.083,.21,650,834,.41,.018),pulse(.071,.16,1050,898,.35,.102)],
  radioAlert: [hiss(.061,.24,1050,4200),pulse(.14,.29,410,590,.41,.022),pulse(.105,.23,782,490,.41,.15)],
  houndApproach: [hiss(.13,.16,240,3000),pulse(.12,.28,163,79,.35),hiss(.11,.14,610,4650,.055)],
  impactMetal: [pulse(.071,.15,1430,909,.48),hiss(.048,.17,2700,6600)],
  impactConcrete: [hiss(.077,.24,430,2420),pulse(.04,.11,183,63,.15)],
  kiteDraw: [hiss(.073,.22,420,2700), pulse(.035,.15,320,180,.32,.024)],
  kiteRelease: [hiss(.049,.26,900,4400), pulse(.040,.17,430,220,.38)],
  kitePull: [hiss(.109,.32,400,3400), pulse(.044,.22,240,120,.42,.036)],
  kiteSeat: [pulse(.059,.41,287,118,.38), hiss(.055,.36,720,4000)],
  kiteReady: [hiss(.033,.27,1750,5600), pulse(.042,.22,570,220,.5)],
  loaded: [hiss(.051,.51,550,5300), pulse(.053,.34,190,81,.41)],
  reload: [hiss(.052,.40,510,4650), hiss(.043,.27,1550,6150,.071), hiss(.074,.46,390,2850,.152), pulse(.052,.20,430,108,.37,.163)],
  dry: [hiss(.047,.35,950,5700), pulse(.036,.23,565,245,.4)],
  blast: [hiss(.265,.77,70,1750), pulse(.37,.68,124,29,.39), hiss(.24,.22,145,1780,.087)],
  wave: [pulse(.31,.40,114,151,.47), pulse(.26,.24,286,172,.43,.09)],
  bossWave: [pulse(.53,.49,75,42,.61), pulse(.46,.25,179,101,.47,.1), hiss(.23,.17,180,1300,.05)],
  throw: [hiss(.156,.37,330,3450,0,1.65), pulse(.048,.15,430,260,.36)],
  grenadeWind: [pulse(.16,.28,430,760,.58), hiss(.05,.26,650,3100,.034)],
  lunge: [hiss(.179,.52,190,2300,0,1.5), pulse(.12,.24,123,60,.5)],
  vent: [hiss(.36,.47,400,4800,0,1.35), pulse(.135,.21,1180,335,.45)],
  pickup: [pulse(.107,.32,590,750,.36), pulse(.14,.26,790,1040,.42,.057)],
  cache: [hiss(.09,.30,450,3400), pulse(.15,.29,425,595,.37,.034), pulse(.13,.25,870,1110,.34,.098)],
  contractStart: [pulse(.18,.37,473,650,.44), pulse(.23,.29,718,825,.43,.105)],
  contractHold: [pulse(.11,.27,413,651,.36), pulse(.13,.20,828,909,.33,.045)],
  contractCollect: [pulse(.10,.36,742,970,.35), pulse(.13,.25,1085,1490,.33,.05), hiss(.044,.15,1600,4800)],
  contractSuccess: [pulse(.16,.38,600,850,.41), pulse(.24,.33,1060,1410,.44,.105), pulse(.28,.20,1500,1190,.25,.171)],
  contractFail: [pulse(.25,.38,475,225,.53), pulse(.22,.22,209,129,.52,.094)],
};
effects.gl=[pulse(.16,.63,94,36,.48),hiss(.113,.55,360,2600),hiss(.06,.21,1050,6100,.11)];
effects.rpg=[hiss(.31,.68,130,4900,0,2.4),pulse(.192,.63,83,28,.48),pulse(.21,.28,360,850,.31,.04)];
for(const [id,w] of Object.entries(weapons)){
 if(effects[id])continue;
 const n=w.voice,shift=1+n*.09;
 const sharpen=w.group==='SMG'||w.group==='Pistol';
 effects[id]=effects[w.base].map((layer,i)=>({...layer,duration:layer.duration*(sharpen?1-n*.085:1+n*.055),
  ...(layer.low?{low:layer.low*shift,high:layer.high*(sharpen?shift:1-n*.065)}:{from:layer.from/shift,to:layer.to/shift}),
  gain:layer.gain*(i===0?.91:1+n*.07)})).concat(n%2?hiss(.034+n*.009,.18,950+n*200,5700,.047):pulse(.088,.22,270+n*135,92+n*37,.38,.031));
}
export const audioEffectNames=Object.freeze(Object.keys(effects));
const aliases = { shotgun: 'scatter', sniper: 'rail', beam: 'laser', lowHealth: 'heartbeat', shieldBroken: 'shieldBreak', stair: 'walkMetal' };
const arsenal = new Set(Object.keys(weapons));
const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));

export function effectName(kind, value) {
  if (kind === 'shot') {
    const key = typeof value === 'string' ? value : value?.weapon;
    const name = aliases[key] || key;
    return arsenal.has(name) ? name : 'pistol';
  }
  if (kind === 'step') {
    const suffix = value?.surface === 'metal' ? 'Metal' : value?.surface === 'interior' ? 'Interior' : 'Street';
    return (value?.sprint ? 'sprint' : 'walk') + suffix;
  }
  if (kind === 'wave' && value) return 'bossWave';
  return Object.hasOwn(aliases, kind) ? aliases[kind] : kind;
}

function randomFrom(seed) {
  let state = (seed ^ 0x6d2b79f5) >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

// Tiny offline synth: independent band-shaped noise transients, curved pitch layers,
// and a few delayed material resonances. Exposed for deterministic regression tests.
export function synthesize(name, sampleRate, seed = 0) {
  if (!Object.hasOwn(effects, name)) return null;
  const layers = effects[name];
  const output = new Float32Array(Math.ceil((Math.max(...layers.map(l => l.at + l.duration)) + .008) * sampleRate));
  const random = randomFrom(seed);
  const pitch = .95 + random() * .1;
  for (const { duration, gain, low, high, at, shape, from, to, color } of layers) {
    const start = Math.round(at * sampleRate);
    const length = Math.round(duration * sampleRate);
    const lowMix = 1 - Math.exp(-TAU * (low || 0) / sampleRate);
    const highMix = 1 - Math.exp(-TAU * (high || 0) / sampleRate);
    const drift = .96 + random() * .08;
    const attack = Math.max(2, Math.round((low ? .0014 : .003) * sampleRate));
    let filtered = 0, baseline = 0, phase = 0;
    let hz = (from || 0) * pitch, glide = from ? Math.pow(to / from, 1 / length) : 1;
    for (let i = 0; i < length; i++) {
      let source;
      if (low) {
        filtered += ((random() * 2 - 1) - filtered) * highMix;
        baseline += (filtered - baseline) * lowMix;
        source = (filtered - baseline) * 1.6;
      } else {
        phase += TAU * hz / sampleRate;
        hz *= glide;
        source = Math.sin(phase) + color * (.56 * Math.sin(phase * 2) + .29 * Math.sin(phase * 3.009));
      }
      const envelope = Math.min(1, i / attack) * Math.pow(1 - i / length, shape);
      output[start + i] += source * envelope * gain * drift;
    }
  }
  // Soft knee retains differences between effects without digital overload.
  for (let i = 0; i < output.length; i++) output[i] = Math.tanh(output[i] * 1.12) * .94;
  return output;
}

let context, output, limiter, wet, delay, feedback, level = .55, voiceCount = 0, resumePending = false;
let environment='street',ambientLevel=.40,scoreLevel=0;
const beds=new Map();
const critical=new Set(['rangedAim','bossCharge','bossStep','houndApproach','lunge','shieldBreak','shieldBroken','hurt','heartbeat','step','grenadeWind','radioAlert']);
function createBeds(){
 if(!context||!limiter||beds.size||context.state!=='running')return;
 for(const name of ['rain','roof','grid','score']){
  const rate=22050,clip=ambientBuffer(name,rate),buffer=context.createBuffer(1,clip.length,rate);
  buffer.copyToChannel(clip,0);
  const source=context.createBufferSource(),gain=context.createGain();
  source.loop=true;source.buffer=buffer;gain.gain.value=0;
  source.connect(gain);gain.connect(limiter);source.start();beds.set(name,gain);
 }
}
export function mixAtmosphere(ambience,score){
 if(Number.isFinite(ambience))ambientLevel=clamp(ambience,0,1);
 if(Number.isFinite(score))scoreLevel=clamp(score,0,1);
}
export function updateAtmosphere(zone,playing,danger=false){
 if(!context||!wet||context.state!=='running')return;
 createBeds();
 const target=acoustics[zone]??acoustics.street,t=context.currentTime;
 if(environment!==zone){
  environment=zone;delay.delayTime.setTargetAtTime(target.delay,t,.14);
  wet.gain.setTargetAtTime(target.send,t,.14);
  feedback.gain.setTargetAtTime(target.feedback,t,.14);
 }
 for(const [key,layer] of beds){
  const intensity=key==='score'?(danger?.61:.22)*scoreLevel:target[key]*ambientLevel*(danger?.16:.30);
  layer.gain.setTargetAtTime(playing ? intensity : 0,t,.13);
 }
}
const library = new Map();
const lastPlayed = new Map();
const quiet = {
  step: .49, bossStep: .74, rangedAim: .45, headshot: .74, hit: .61,
  hurt: .82, heartbeat: .57, contractHold: .60,
};
const rateLimit = { houndApproach: .42, radio: .22, radioAlert: .44, step: .055, bossStep: .11, rangedAim: .13, rangedShot: .026, enemyLaser: .045, hit: .035 };
const VARIATIONS = 4;

export function volume(value) {
  if (!Number.isFinite(value)) return;
  level = clamp(value, 0, 1);
  if (output) output.gain.setTargetAtTime(level * .68 * (radioActive?1-.48*radioLevel:1), context.currentTime, .02);
}

export function awake() {
  try {
    if (!context) {
      const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Audio) return;
      context = new Audio();
      limiter = context.createDynamicsCompressor();
      limiter.threshold.value = -15;
      limiter.knee.value = 11;
      limiter.ratio.value = 5;
      limiter.attack.value = .003;
      limiter.release.value = .14;
      output = context.createGain();
      output.gain.value = level * .68;
      output.connect(limiter);
      delay=context.createDelay(.3);delay.delayTime.value=acoustics.street.delay;
      feedback=context.createGain();feedback.gain.value=acoustics.street.feedback;
      wet=context.createGain();wet.gain.value=acoustics.street.send;
      const tone=context.createBiquadFilter();tone.type='lowpass';tone.frequency.value=2650;
      delay.connect(tone);tone.connect(feedback);feedback.connect(delay);
      tone.connect(output);
      wet.connect(delay);
      limiter.connect(context.destination);
    }
    if (context.state !== 'running' && !resumePending) {
      resumePending = true;
      void context.resume().catch(() => {}).finally(() => { resumePending = false; });
    }
  } catch {
    context = output = undefined;
  }
}

// Offline prerecorded speech shares the mixer limiter but has its own volume.
const radioBuffers=new Map();
let radioActive=null,radioEpoch=0,radioLevel=.4,radioPlayed=0;
function decodeRadio(id,data){
 if(!context||typeof data!=='string'||!data.startsWith('data:'))return Promise.resolve(null);
 if(!radioBuffers.has(id)){
  const bytes=Uint8Array.from(atob(data.slice(data.indexOf(',')+1)),c=>c.charCodeAt(0));
  radioBuffers.set(id,context.decodeAudioData(bytes.buffer).catch(()=>null));
 }
 return radioBuffers.get(id);
}
export function warmRadio(clips){
 for(const [id,data] of Object.entries(clips))void decodeRadio(id,data);
}
export function radioVolume(value){
 radioLevel=clamp(Number(value)||0,0,1);
 if(radioActive){radioActive.gain.gain.setTargetAtTime(radioLevel*1.65,context.currentTime,.018);volume(level);}
 if(!radioLevel)stopRadioVoice();
}
export function stopRadioVoice(){
 radioEpoch++;
 if(radioActive){
  const active=radioActive;radioActive=null;try{active.source.stop();}catch{}
  active.source.disconnect();active.gain.disconnect();volume(level);
 }
}
export async function playRadioVoice(id,data){
 stopRadioVoice();const epoch=radioEpoch;
 if(!context||!limiter||!radioLevel)return false;
 const buffer=await decodeRadio(id,data);
 if(epoch!==radioEpoch||!buffer||!radioLevel||context.state!=='running')return false;
 const source=context.createBufferSource(),gain=context.createGain();
 source.buffer=buffer;gain.gain.value=radioLevel*1.65;source.connect(gain);gain.connect(limiter);
 radioActive={id,source,gain,duration:buffer.duration};radioPlayed++;volume(level);
 source.onended=()=>{if(radioActive?.source===source){radioActive=null;volume(level);}source.disconnect();gain.disconnect();};
 source.start();return true;
}
export function radioVoiceState(){return {active:radioActive?.id??null,duration:radioActive?.duration??0,played:radioPlayed,cached:radioBuffers.size};}

export function sound(kind, value) {
  if (!context || !output || context.state !== 'running' || !level || voiceCount >= (critical.has(kind)?36:26)) return;
  const now = context.currentTime;
  if (rateLimit[kind] && now - (lastPlayed.get(kind) ?? -Infinity) < rateLimit[kind]) return;
  const distanceGain = Number.isFinite(value?.gain) ? clamp(value.gain, 0, 1) : value?.weapon==='laser'?.49+clamp(value.heat??0,0,1)*.51:1;
  if (!distanceGain) return;
  const name = effectName(kind, value);
  const seed = Math.floor(Math.random() * VARIATIONS);
  const key = name + ':' + seed;
  let buffer = library.get(key);
  if (!buffer) {
    const clip = synthesize(name, context.sampleRate, seed);
    if (!clip) return;
    buffer = context.createBuffer(1, clip.length, context.sampleRate);
    buffer.getChannelData(0).set(clip);
    library.set(key, buffer);
  }
  const player = context.createBufferSource();
  const gain = context.createGain();
  const pan = typeof context.createStereoPanner === 'function' ? context.createStereoPanner() : null;
  player.buffer = buffer;
  if(name==='laser'&&Number.isFinite(value?.heat))player.playbackRate.value=1+clamp(value.heat,0,1)*.52;
  gain.gain.value = (quiet[kind] ?? .9) * distanceGain;
  const muffled=value?.cutoff&&value.cutoff<12000;
  let filter;
  if(muffled){
   filter=context.createBiquadFilter();filter.type='lowpass';filter.frequency.value=value.cutoff;
   player.connect(filter);filter.connect(gain);
  }else player.connect(gain);
  if(kind==='shot'||kind==='step'||kind==='enemyLaser'||kind==='rangedShot')gain.connect(wet);
  if (pan) {
    pan.pan.value = Number.isFinite(value?.pan) ? clamp(value.pan, -.9, .9) : 0;
    gain.connect(pan);
    pan.connect(output);
  } else {
    gain.connect(output);
  }
  voiceCount++;
  if (rateLimit[kind]) lastPlayed.set(kind, now);
  player.onended = () => {
    voiceCount--;
    player.disconnect();
    filter?.disconnect();
    gain.disconnect();
    pan?.disconnect();
  };
  player.start();
}
