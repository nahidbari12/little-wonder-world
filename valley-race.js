// A short, friendly local race. No networking, crashes, or elimination.
export const RACE_LAP=650,RACE_LENGTH=RACE_LAP*2;
export const RACERS=[{name:'Pip',color:'#ef9eb9',lane:-.65,speed:68},{name:'Sunny',color:'#f7c66e',lane:0,speed:75},{name:'Clover',color:'#89cfc0',lane:.65,speed:72}];
export function newCompetition(){return {elapsed:0,distance:0,finish:null,rivals:RACERS.map((q,i)=>({...q,distance:18+i*9,finish:null}))}}
export function advanceCompetition(s,dt,speed){if(s.finish)return s;dt=Math.min(.15,Math.max(0,dt));const old=s.elapsed;s.elapsed+=dt;const move=(q,v)=>{if(q.finish!==null)return;const start=q.distance;q.distance=Math.min(RACE_LENGTH,start+v*dt);if(q.distance>=RACE_LENGTH)q.finish=old+(RACE_LENGTH-start)/Math.max(1,v)};for(const [i,q] of s.rivals.entries())move(q,q.speed+Math.sin(s.elapsed*.8+i*2)*5);move(s,speed);return s}
export const raceRank=s=>1+s.rivals.filter(q=>s.finish!==null?q.finish!==null&&q.finish<s.finish:q.distance>s.distance).length;
