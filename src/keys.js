export const defaultKeys={
 forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',sprint:'ShiftLeft',crouch:'KeyC',jump:'Space',
 fallbackAim:'KeyB',reload:'KeyR',use:'KeyE',inventory:'KeyI',map:'KeyM',mapFloor:'KeyF',grenade:'KeyG',cloak:'KeyQ',heal:'KeyH',scan:'KeyT',
 damage:'KeyZ',handling:'KeyX',armor:'KeyV',slot1:'Digit1',slot2:'Digit2',slot3:'Digit3',slot4:'Digit4',slot5:'Digit5'
};
export const keyLabels={
 forward:'Forward',back:'Back',left:'Strafe left',right:'Strafe right',sprint:'Sprint',crouch:'Crouch / slide',jump:'Jump',
 fallbackAim:'Aim without mouse capture',reload:'Reload / vent',use:'Interact',inventory:'Inventory',map:'District map',mapFloor:'Cycle district map floor',grenade:'Throw grenade',cloak:'Phase Cloak',heal:'Med Surge',scan:'Ghost Scan',
 damage:'Upgrade damage',handling:'Upgrade handling',armor:'Upgrade armor',slot1:'Weapon slot 1',slot2:'Weapon slot 2',slot3:'Weapon slot 3',slot4:'Weapon slot 4',slot5:'Weapon slot 5'
};
const allowed=/^(Key[A-Z]|Digit[0-9]|Numpad[0-9]|Arrow(?:Up|Down|Left|Right)|Shift(?:Left|Right)|Control(?:Left|Right)|Alt(?:Left|Right)|Space|Backquote|Bracket(?:Left|Right)|Semicolon|Quote|Comma|Period|Slash|Minus|Equal)$/;
export function normalizeBindings(saved){
 const base={...defaultKeys};
 if(!saved||typeof saved!=='object')return base;
 for(const k of Object.keys(base))if(allowed.test(saved[k]||''))base[k]=saved[k];
 for(const action of ['map','grenade','fallbackAim','mapFloor'])if(!allowed.test(saved[action]||'')&&Object.entries(base).some(([k,v])=>k!==action&&v===base[action])){
  const used=new Set(Object.entries(base).filter(([k])=>k!==action).map(([,v])=>v));
  base[action]=[defaultKeys[action],'KeyB','KeyN',...Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ',k=>'Key'+k)].find(k=>!used.has(k));
 }
 return new Set(Object.values(base)).size===Object.keys(base).length?base:{...defaultKeys};
}
export function changeBinding(current,action,code){
 if(!Object.hasOwn(defaultKeys,action)||!allowed.test(code))return null;
 const next={...current};const previous=next[action],conflict=Object.keys(next).find(k=>k!==action&&next[k]===code);
 if(conflict)next[conflict]=previous;
 next[action]=code;return next;
}
export function keyName(k){
 return ({Space:'SPACE',ShiftLeft:'L SHIFT',ShiftRight:'R SHIFT',ControlLeft:'L CTRL',ControlRight:'R CTRL',AltLeft:'L ALT',AltRight:'R ALT',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Backquote:'`',Minus:'−',Equal:'=',Comma:',',Period:'.',Slash:'/',Semicolon:';',Quote:"'",BracketLeft:'[',BracketRight:']'})[k]??k.replace(/^Key|^Digit/,'').replace(/^Numpad/,'NUM ');
}
