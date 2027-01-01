// Orthographic solid pancake: separate textured faces and a cylindrical porous edge.
// Rotation is in 3D around the horizontal pan axis, not a vertical sprite squash.
const TAU=Math.PI*2,N=48,E=.62;
const C=Math.cos(E),S=Math.sin(E);
export function pancakeProjection(theta,r=102,half=10){
 const a=Math.cos(theta),b=Math.sin(theta),project=(x,y,z)=>{
  const wy=y*a-z*b,wz=y*b+z*a;
  return {x,y:wy*S-wz*C,d:wy*C+wz*S};
 };
 const top=Array.from({length:N},(_,i)=>project(r*Math.cos(i/N*TAU),r*Math.sin(i/N*TAU),half));
 const bottom=Array.from({length:N},(_,i)=>project(r*Math.cos(i/N*TAU),r*Math.sin(i/N*TAU),-half));
 const faceScale=a*S-b*C;
 return {top,bottom,faceScale,topCenter:project(0,0,half),bottomCenter:project(0,0,-half)};
}
function polygon(c,pts){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath()}
function texture(c,img,slot,center,sy,r,light){
 c.save();c.translate(center.x,center.y);c.scale(1,sy);
 c.beginPath();c.arc(0,0,r,0,TAU);c.clip();
 if(img?.naturalWidth){const w=img.naturalWidth/2,h=img.naturalHeight/2,margin=.057; c.drawImage(img,(slot%2)*w+w*margin,Math.floor(slot/2)*h+h*margin,w*(1-margin*2),h*(1-margin*2),-r,-r,r*2,r*2)}
 else{const g=c.createRadialGradient(-r*.2,-r*.2,4,0,0,r);g.addColorStop(0,'#f9da91');g.addColorStop(.8,'#d89438');g.addColorStop(1,'#b8752a');c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2)}
 c.fillStyle='rgba(100,54,22,'+light+')';c.fillRect(-r,-r,r*2,r*2);c.restore()
}
export function drawPancake3D(c,img,theta,r=101,half=10){
 const p=pancakeProjection(theta,r,half),faces=[];
 // Back-facing side segments are culled. The visible rim uses the side texture.
 for(let i=0;i<N;i++){const j=(i+1)%N,pts=[p.top[i],p.top[j],p.bottom[j],p.bottom[i]];
 const d=pts.reduce((v,a)=>v+a.d,0)/4;
 const mid=(i+.5)/N*TAU,visibility=Math.sin(mid)*Math.cos(theta)*C+Math.sin(mid)*Math.sin(theta)*S;
 if(visibility>-.02)faces.push({pts,d,mid,idx:i});
 }
 faces.sort((a,b)=>a.d-b.d);
 // Draw the far half of the rim, visible upward/downward face, then near rim.
 const side=face=>{polygon(c,face.pts);const shade=.78+.22*Math.cos(face.mid-.7),v=face.pts;
 c.fillStyle='rgb('+Math.round(246*shade)+','+Math.round(192*shade)+','+Math.round(105*shade)+')';c.fill();
 if(img?.naturalWidth){c.save();polygon(c,v);c.clip();const a=v[0],b=v[1],d=v[3],sw=img.naturalWidth/2,sh=img.naturalHeight/2;
 c.transform(b.x-a.x,b.y-a.y,d.x-a.x,d.y-a.y,a.x,a.y);
 // Real edge texture strip mapped onto each face; every strip has its own perspective.
 c.drawImage(img,sw*.12+(face.idx%24)*sw*.028,sh*1.52,sw*.028,sh*.075,0,0,1,1);c.restore()}
 };
 for(const f of faces)if(f.d<0)side(f);
 if(Math.abs(p.faceScale)>.012)texture(c,img,p.faceScale>0?0:1,p.faceScale>0?p.topCenter:p.bottomCenter,p.faceScale,r,.025+.09*(1-Math.abs(p.faceScale)));
 for(const f of faces)if(f.d>=0)side(f);
}
