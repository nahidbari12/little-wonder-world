// Optional, profile-scoped main story. Existing side quests are never reset or gated.
import {part} from './valley-engine.js?v=89';
import {circle} from './valley-physics.js?v=89';
export const RAINBOW_KEY='wonder-rainbow-story-v1';
export const RACE_STORY_KEY='wonder-rainbow-race-finished-v1';
export const RAINBOW_TREE={x:-9,z:-6,tx:-9,tz:-3.7};
export const CRYSTAL_COLORS=['#f8a8ba','#ffbc73','#f8df73','#8bdfaa','#83d6ec','#a9b5fa','#c7a4ef','#f5b7e7'];
const chapters=[
 ['village','Wonder Village','The fading colors','🌸','Rose Crystal','Poppy noticed the Rainbow Tree has lost its colors. Visit her and inspect the tree. Every color holds a little piece of Wonder World.'],
 ['farm','Sunnybrook Farm','The golden harvest','🌾','Amber Crystal','Sam needs wheat, and a golden light was seen deep inside the corn maze. Help him and discover all six maze treasures.'],
 ['woods','Magic Woods','The woodland whisper','🌳','Sunshine Crystal','The animals know the forest’s secret. Meet a woodland friend, then build your own treehouse from the three special wood bundles.'],
 ['beach','Seashell Beach','Beneath the waves','🐚','Mint Crystal','Lily needs three shells. A crystal is hiding under the sea — explore Ocean Adventure and uncover a treasure.'],
 ['race','Rainbow Speedway','The rainbow race','🏁','Sky Crystal','The next crystal is a prize at the speedway. Finish the friendly two-lap race. Every racer who finishes earns it, no matter their place.'],
 ['zoo','Royal Wonder Zoo','A dragon’s wish','🐉','Sapphire Crystal','Meet all ten zoo animals and the little dragon. Feed the dragon by solving a ribbon puzzle; use the hint if you need it.'],
 ['island','Whisper Shell Island','The island secret','🏝️','Violet Crystal','A message in a shell points to the secret island. Take the ferry from Sparkle pond and open the island treasure chest.'],
 ['cloud','Cloud Garden','Above the clouds','☁️','Starlight Crystal','Two furniture missions and a completed treehouse open the Cloud Garden. Find the glowing treasure high above the valley.'],
 ['finale','Wonder Village','The grand celebration','🌈',null,'All eight crystals are shining. Bring them back to the Rainbow Tree, restore its colors, and celebrate with your pet and friends!']
];
export const CHAPTERS=chapters.map(([id,place,title,icon,crystal,dialogue],i)=>({id,place,title,icon,crystal,dialogue,index:i,color:CRYSTAL_COLORS[i]||'#f5d78a'}));
export function normalizeCampaign(raw={}){const r=raw&&typeof raw==='object'?raw:{};const stage=Math.max(0,Math.min(CHAPTERS.length,Math.floor(Number.isFinite(Number(r.stage))?Number(r.stage):0)));return {started:!!r.started||stage>0,stage,guide:r.guide!==false,metPoppy:!!r.metPoppy,inspected:!!r.inspected}}
export function recordCampaign(c,event){if(!['metPoppy','inspected'].includes(event)||c[event])return false;c[event]=true;return true}
export const currentChapter=c=>CHAPTERS[c.stage]||null;
export const crystalCount=c=>Math.min(8,c.stage);
const count=(value,max)=>Math.max(0,Math.min(max,Number(value)||0));
const task=(id,label,value,target=1)=>({id,label,value:count(value,target),target});
export function chapterTasks(c,f={}){const woodland=(f.animals||[]).some(id=>['deer','rabbit','squirrel'].includes(id));switch(currentChapter(c)?.id){
 case 'village':return [task('poppy','Speak with Poppy',c.metPoppy||f.poppy),task('tree','Inspect the Rainbow Tree',c.inspected)];
 case 'farm':return [task('sam','Help Sam deliver two wheat',f.sam),task('maze','Find all six maze treasures',f.maze,6)];
 case 'woods':return [task('woodland','Meet a woodland animal',woodland),task('wood','Collect special wood bundles',f.wood,3),task('build','Build the treehouse',f.built,3)];
 case 'beach':return [task('lily','Help Lily collect three shells',f.lily),task('ocean','Find an underwater treasure',f.ocean,1)];
 case 'race':return [task('race','Finish a two-lap race',f.race)];
 case 'zoo':return [task('habitats','Visit all eleven exhibits',f.zoo,11),task('dragon','Feed the dragon (solve one level)',f.dragon)];
 case 'island':return [task('island','Open the island treasure chest',f.island)];
 case 'cloud':return [task('furniture','Claim two furniture rewards',f.furniture,2),task('cloud','Discover the Cloud Garden treasure',f.cloud)];
 case 'finale':return [task('restore','Return to the Rainbow Tree',f.atTree)];
 default:return [];
}}
export function chapterReady(c,f){const tasks=chapterTasks(c,f);return c.started&&tasks.length>0&&tasks.every(t=>t.value>=t.target)}
export function claimChapter(c,f){if(!chapterReady(c,f))return null;const chapter=currentChapter(c);c.stage++;return {chapter,stars:chapter.id==='finale'?10:2,complete:c.stage===CHAPTERS.length}}
export const rainbowTreeCollision=()=>circle(RAINBOW_TREE.x,RAINBOW_TREE.z,1.05,5,'Rainbow Tree');
// Smooth sculpted canopy, luminous jewel fruit and a final soft firework show.
export function drawRainbowTree(b,t,c,celebrating=false){
 const {x,z}=RAINBOW_TREE,n=crystalCount(c),restored=c.stage===CHAPTERS.length,put=(mesh,col,dx,y,dz,a,h,d,rot=0)=>part(b,mesh,col,x+dx,y,z+dz,a,h,d,rot);
 put('disc','#dfd8be',0,.045,0,2.5,.012,2.5);
 put('disc','#d1e0bc',0,.061,0,2.12,.012,2.12);
 put('cylinder','#b58269',0,1.30,0,.49,1.30,.49);
 put('sphere','#d8b093',0,.49,0,.69,.52,.6);
 for(let i=0;i<8;i++){const a=i*Math.PI/4,dx=Math.sin(a)*1.03,dz=Math.cos(a)*1.03,color=i<n?CRYSTAL_COLORS[i]:['#b9b9ad','#c5c2b9'][i%2];
  put('sphere',color,dx,3.03+.25*(i%2),dz,1.07,.97,1.04);
  put('star',i<n?'#fff1b1':'#d9d5cd',Math.sin(a)*1.64,2.82+Math.sin(t*1.5+i)*.08,Math.cos(a)*1.64,.18,.22,.10,a+t*.4);
 }
 put('sphere',restored?'#fbe9af':n?'#d1c7cf':'#c3c1b8',0,4.24,0,1.20,.85,1.06);
 put('star',restored?'#ffdc72':'#d8d3c6',0,5.16+Math.sin(t*1.5)*.09,0,.42,.42,.19,t*.55);
 for(let i=0;i<n;i++){const a=i*Math.PI/4+t*.09;put('star',CRYSTAL_COLORS[i],Math.sin(a)*2.0,3.72+Math.sin(t+i)*.31,Math.cos(a)*2.0,.10,.10,.07,t)}
 if(celebrating)for(let i=0;i<36;i++){const a=i*2.39996,phase=(t*.5+i*.073)%1,r=phase*3.25;put('star',CRYSTAL_COLORS[i%8],Math.cos(a)*r,4.8+Math.sin(a)*r*.7,Math.sin(a)*r+.2,.07+.11*(1-phase),.07+.11*(1-phase),.07,t+i)}
}
