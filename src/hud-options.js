export const mapFloor=y=>y>=1.8?'Upper':'Street';
export function showMapObject(b,floor){
 if(floor==='all')return true;
 return floor==='ground'?(b.low??0)<1.85:(b.h??0)>=3.05;
}
export const floorChoices=['all','ground','upper'];
export function cycleFloor(current){return floorChoices[(floorChoices.indexOf(current)+1)%floorChoices.length];}
export const floorName=level=>({all:'All floors',ground:'Street floor',upper:'Upper floors'})[level]??'All floors';
