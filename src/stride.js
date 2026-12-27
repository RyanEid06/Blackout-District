// Track key edges rather than repeated keydown events. This works with remapped Forward.
export function sprintLatch(windowMs=430){
 let pressed=false,last=-Infinity,latched=false;
 return {
  down(now){if(!pressed){latched=now-last<=windowMs;last=now;pressed=true;}return latched;},
  up(){pressed=false;latched=false;},
  active(){return pressed&&latched;},
  reset(){pressed=false;last=-Infinity;latched=false;}
 };
}
