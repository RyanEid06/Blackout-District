import {weapons} from './loadout.js';
import {sectorLabel} from './encounters.js';

export function voltGuidance(game,mapPrompt){
 const kit=game.player.kit,volt=weapons.smg;
 if(game.run.id!=='survival'||game.phase!=='break'||game.wave<volt.unlock||game.credits<volt.price||!kit.pistol||Object.keys(kit).length!==1)return null;
 return 'Volt-9 is affordable. Press '+mapPrompt+' for the map and follow ARMORY.';
}
export function colossusEntryCue(event,clock){
 return {text:'COLOSSUS ENTRY',sector:sectorLabel(event.sector),seconds:Math.max(0,(event.enemy?.entranceUntil??clock)-clock)};
}
export const colossusSound=kind=>kind==='bossCharge'?'bossCharge':null;
