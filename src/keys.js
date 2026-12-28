export const defaultKeys={
 forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',sprint:'ShiftLeft',crouch:'KeyC',jump:'Space',
 reload:'KeyR',use:'KeyE',inventory:'KeyE',map:'KeyM',grenade:'KeyG',cloak:'KeyQ',heal:'KeyH',scan:'KeyT',
 damage:'KeyZ',handling:'KeyX',armor:'KeyV',nextWeapon:'WheelDown',previousWeapon:'WheelUp',slot1:'Digit1',slot2:'Digit2',slot3:'Digit3',slot4:'Digit4',slot5:'Digit5'
};
export const keyLabels={
 forward:'Forward',back:'Back',left:'Strafe left',right:'Strafe right',sprint:'Sprint',crouch:'Crouch / slide',jump:'Jump',
 reload:'Reload / vent',use:'Interact',inventory:'Inventory',map:'District map',grenade:'Throw grenade',cloak:'Phase Cloak',heal:'Med Surge',scan:'Ghost Scan',
 damage:'Upgrade damage',handling:'Upgrade handling',armor:'Upgrade armor',nextWeapon:'Next weapon',previousWeapon:'Previous weapon',slot1:'Weapon slot 1',slot2:'Weapon slot 2',slot3:'Weapon slot 3',slot4:'Weapon slot 4',slot5:'Weapon slot 5'
};
const allowed=/^(Key[A-Z]|Digit[0-9]|Numpad[0-9]|Arrow(?:Up|Down|Left|Right)|Shift(?:Left|Right)|Control(?:Left|Right)|Alt(?:Left|Right)|Space|Backquote|Bracket(?:Left|Right)|Semicolon|Quote|Comma|Period|Slash|Minus|Equal)$/;
export const wheelBinding=(deltaY,deltaX=0)=>Math.abs(deltaY)>Math.abs(deltaX)?deltaY>0?'WheelDown':'WheelUp':null;
export const cycleBinding=(action)=>action==='nextWeapon'||action==='previousWeapon';
const valid=(action,code)=>typeof code==='string'&&(allowed.test(code)||cycleBinding(action)&&(code==='WheelDown'||code==='WheelUp'));
export const sharedBinding=(a,b)=>a!==b&&['use','inventory'].includes(a)&&['use','inventory'].includes(b);
const spare=(preferred,used)=>[preferred,'KeyI','KeyB','KeyN',...Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ',k=>'Key'+k)].find(k=>!used.has(k));
export function normalizeBindings(saved){
 const base={...defaultKeys};
 if(!saved||typeof saved!=='object')return base;
 for(const k of Object.keys(base))if(valid(k,saved[k]))base[k]=saved[k];
 for(const action of ['map','grenade'])if(!valid(action,saved[action])&&Object.entries(base).some(([k,v])=>k!==action&&v===base[action])){
  const used=new Set(Object.entries(base).filter(([k])=>k!==action).map(([,v])=>v));
  base[action]=spare(defaultKeys[action],used);
 }
 const entries=Object.entries(base);
 return entries.some(([a,code],i)=>entries.slice(i+1).some(([b,other])=>other===code&&!sharedBinding(a,b)))?{...defaultKeys}:base;
}
export function changeBinding(current,action,code){
 if(!Object.hasOwn(defaultKeys,action)||!valid(action,code))return null;
 const next={...current,[action]:code},previous=current[action];
 const conflicts=Object.keys(next).filter(k=>k!==action&&current[k]===code&&!sharedBinding(k,action));
 for(const k of conflicts){
  const used=new Set(Object.entries(next).filter(([other])=>other!==k&&!sharedBinding(k,other)).map(([,v])=>v));
  next[k]=!valid(k,previous)||used.has(previous)?spare(defaultKeys[k],used):previous;
 }
 return next;
}
export function keyName(k){
 return ({WheelDown:'WHEEL ↓',WheelUp:'WHEEL ↑',Escape:'ESC',Space:'SPACE',ShiftLeft:'L SHIFT',ShiftRight:'R SHIFT',ControlLeft:'L CTRL',ControlRight:'R CTRL',AltLeft:'L ALT',AltRight:'R ALT',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Backquote:'`',Minus:'−',Equal:'=',Comma:',',Period:'.',Slash:'/',Semicolon:';',Quote:"'",BracketLeft:'[',BracketRight:']'})[k]??k.replace(/^Key|^Digit/,'').replace(/^Numpad/,'NUM ');
}
