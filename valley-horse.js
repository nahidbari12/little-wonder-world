// A shared horse/rider rig in world units. +Z is the direction of travel.
export const RIDING_SCALE=1.38;
export const SADDLE_Y=1.25;
export const HORSE_RADIUS=1.18;
export const HORSE_SPEED=3.35;
export const RIDER_OFFSET_Z=-.16;
export const riderBob=(phase,weight)=>Math.sin(phase*Math.PI*4)*.026*weight;
export const riderBase=(phase,weight)=>SADDLE_Y*RIDING_SCALE-.66+.055+riderBob(phase,weight);
export function riderLeg(side){return {hip:[side*.17,.66,0],knee:[side*.49,.40,.15],ankle:[side*.55,.065,.04],foot:[side*.55,-.022,.10]}}
export function riderArm(side){return {shoulder:[side*.27,1.10,0],elbow:[side*.31,.91,.21],hand:[side*.27,1.00,.43]}}
export function horseLocal(x,z,face,point){const c=Math.cos(face),s=Math.sin(face);return [x+point[0]*c+point[2]*s,point[1],z-point[0]*s+point[2]*c]}
export function horseGrip(x,z,face,phase,weight,side){const h=riderArm(side).hand;return horseLocal(x,z,face,[h[0],h[1]+riderBase(phase,weight),h[2]+RIDER_OFFSET_Z])}
export function stirrupPoint(side){const l=riderLeg(side).foot;return [l[0]/RIDING_SCALE,(l[1]+riderBase(0,0)-.09)/RIDING_SCALE,(l[2]+RIDER_OFFSET_Z)/RIDING_SCALE]}
export function ponyCamera(x,z,yaw,portrait,distance=10.2){
 const d=Math.max(6.5,Math.min(12,distance*.77+(portrait?.6:0)));
 return {eye:[x+Math.sin(yaw)*d,portrait?4.9:4.4,z+Math.cos(yaw)*d],target:[x,1.55,z]};
}
