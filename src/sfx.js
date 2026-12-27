let context,output,noise,level=.55;
export function volume(value){level=value;if(output)output.gain.value=level*.30;}
export function awake(){
 if(context){void context.resume().catch(()=>{});return;}
 try{
  const Audio=window.AudioContext||window.webkitAudioContext;context=new Audio();
  output=context.createGain();output.gain.value=level*.30;output.connect(context.destination);
  noise=context.createBuffer(1,Math.ceil(context.sampleRate*.4),context.sampleRate);const a=noise.getChannelData(0);
  for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
 }catch{context=undefined;}
}
function tone(f,high,duration,gain,type='sine',delay=0){
 if(!context||!level)return;
 const a=context.createOscillator(),g=context.createGain(),t=context.currentTime+delay;
 a.type=type;a.frequency.setValueAtTime(f,t);a.frequency.exponentialRampToValueAtTime(high,t+duration);
 g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+duration);
 a.connect(g);g.connect(output);a.start(t);a.stop(t+duration+.015);
}
function burst(duration,cutoff,gain,delay=0){
 if(!context||!level)return;
 const a=context.createBufferSource(),f=context.createBiquadFilter(),g=context.createGain(),t=context.currentTime+delay;
 a.buffer=noise;f.type='lowpass';f.frequency.value=cutoff;g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+duration);
 a.connect(f);f.connect(g);g.connect(output);a.start(t);a.stop(t+duration+.015);
}
export function sound(k,value){
 if(k==='shot'){
  const x={pistol:[.098,1960,.59],ar:[.12,1710,.77],laser:[.069,3920,.29],smg:[.075,2280,.5],scatter:[.24,1000,1.2],rail:[.14,1450,.79]}[value];
  if(value==='laser'){tone(875,226,.098,.34,'triangle');return;}
  burst(...x);tone(value==='scatter'?134:186,44,x[0],.5,'triangle');
 }else if(k==='reload'){burst(.047,2350,.25);burst(.055,520,.4,.19);}
 else if(k==='loaded')burst(.066,2600,.38);
 else if(k==='dry')burst(.058,2960,.22);
 else if(k==='hurt'){burst(.14,290,.45);tone(111,44,.21,.18);}
 else if(k==='bolt')tone(420,75,.18,.22,'triangle');
 else if(k==='charge')tone(89,395,.4,.15,'triangle');
 else if(k==='wave'){tone(value?72:145,value?52:219,.28,.18,'triangle');}
 else if(k==='blast'){burst(.34,360,1);tone(126,31,.32,.58,'triangle');}
 else if(k==='rangedShot'){burst(.071,1900,.46);tone(500,166,.12,.14,'triangle');}
 else if(k==='rangedAim')tone(310,445,.17,.075,'triangle');
 else if(k==='shieldTap'){tone(870,275,.145,.19,'triangle');}
 else if(k==='shieldBreak'){burst(.13,3380,.54);tone(970,370,.18,.2,'triangle');}
 else if(k==='throw'||k==='grenadeWind')tone(275,410,.16,.13,'triangle');
 else if(k==='slide'||k==='land')burst(k==='slide'?.28:.064,570,.28);
 else if(k==='lunge')burst(.19,640,.48);
 else if(k==='vent')burst(.30,1930,.33);
 else if(k==='hit')tone(700,540,.095,.14,'triangle');
 else if(k==='kill')tone(595,865,.14,.21,'triangle');
 else if(k==='pickup'||k==='cache'){tone(410,645,.13,.2);tone(660,840,.14,.14,'sine',.075);}
}
