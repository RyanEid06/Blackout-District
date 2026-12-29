// Art-only paths. The street collision and navigation still come from world.js.
export const crackLayout=()=>[
 [[9.2,-7.3,.028],[10.4,-6.7,.34],[11.15,-6.9,.52],[12.3,-6.12,.6],[12.77,-5.23,.81],[13.8,-4.97,1.16],[14.68,-4.21,.99],[15.17,-3.17,.74],[16.22,-2.86,.57],[17.04,-1.95,.30],[18.18,-1.65,.025]],
 [[11.15,-6.9,.29],[11.88,-7.53,.28],[13.16,-7.73,.13],[13.58,-7.97,.018]],
 [[12.77,-5.23,.42],[11.73,-4.67,.28],[11.17,-4.12,.15],[10.83,-3.19,.018]],
 [[14.68,-4.21,.52],[15.78,-4.63,.32],[16.12,-5.24,.18],[17.05,-5.37,.024]],
 [[16.22,-2.86,.26],[17.27,-3.3,.19],[18.41,-2.88,.11],[19.20,-2.93,.025]]
];
export function wreckVariant(x,z){
 if(x===18&&z===-5)return 'BurnedInterceptor';
 return (x===24||x===7||x===-8)?'AbandonedTaxi':'EvacuationVan';
}
const fract=n=>n-Math.floor(n);
export function ashPosition(i,time,x,z){
 const seed=fract(i*.6180339887+.291),other=fract(i*.754877666+.47);
 const fall=(1-fract(time*(.13+seed*.062)+fract(i*.39143+.15)))*8;
 return [x+(seed-.5)*34+1.15*Math.sin(time*.41+i),fall,z+(other-.5)*34+Math.cos(time*.38+i)];
}

