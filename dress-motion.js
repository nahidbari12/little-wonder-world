// A small, texture-preserving articulated 2D mesh for the boutique.
// Pure timing/vertex helpers are also used by the motion regression tests.
const PI=Math.PI,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const range=(p,a,b)=>smooth((p-a)/(b-a));
const envelope=(p,a,b,c,d)=>range(p,a,b)*(1-range(p,c,d));
export const GESTURE_DURATION={wave:3100,kiss:3200,dance:4900};
export function gestureMotion(kind,elapsed){
 const duration=GESTURE_DURATION[kind]||1,p=clamp(elapsed/duration),active=p>0&&p<1;
 const m={active,p,mix:0,face:0,x:0,y:0,torso:0,head:0,headX:0,headY:0,hair:0,hand:0,other:0,foot:0,cloth:0,mirror:false,blow:0,heart:0};
 if(!active)return m;
 if(kind==='wave'){
  const lift=envelope(p,.025,.22,.76,.99),swing=envelope(p,.19,.30,.72,.87);
  m.mix=lift;m.hand=swing*(.26*Math.sin((p-.22)*PI*11)+.06*Math.sin((p-.22)*PI*22));m.other=.035*Math.sin(p*PI*4)*lift;
  m.torso=.024*Math.sin(p*PI*2)*lift;m.x=4*lift;m.y=-2*lift+3*envelope(p,0,.05,.09,.18);
  m.head=-.075*lift+.025*Math.sin(p*PI*5)*swing;m.headX=-2*lift;m.headY=-1.5*lift;m.hair=1.6*Math.sin(p*PI*9)*swing;m.cloth=.017*Math.sin(p*PI*8)*swing;
 }else if(kind==='kiss'){
  const lift=envelope(p,.04,.24,.72,.98),breath=envelope(p,.12,.30,.38,.48),release=envelope(p,.36,.54,.65,.86);
  m.mix=lift;m.face=envelope(p,.15,.30,.68,.89);m.blow=release;m.heart=range(p,.38,.81);
  m.hand=-.12*breath+.24*release;m.other=.035*lift;m.x=-3*lift+4*release;m.y=-3*breath-2*release;
  m.torso=-.027*breath+.022*release;m.head=-.067*breath+.095*release;m.headX=-3*breath+3*release;m.headY=2*breath-4*release;m.hair=2*Math.sin(p*PI*6)*lift;m.cloth=.014*release;
 }else{
  // Two alternating dance steps, separated by a planted, neutral beat. No
  // flip can occur while the lifted-leg pose is visible.
  const phase=p<.5?p*2:(p-.5)*2,side=p<.5?1:-1,step=envelope(phase,.06,.27,.76,.98);
  const beat=Math.sin(phase*PI*2),bounce=Math.sin(phase*PI*3),settle=envelope(p,0,.045,.94,1);
  m.mix=step;m.mirror=side<0;m.x=side*13*step+side*4*beat*step;m.y=-step*(7+10*Math.max(0,bounce))+3*settle*Math.sin(p*PI*8);
  m.torso=side*(.045+.034*beat)*step;m.head=-side*.075*step+.046*Math.sin(p*PI*12-.55)*settle;m.headX=-side*3*step;m.headY=-3*Math.max(0,bounce)*step;
  m.hand=(.12+.14*beat)*step;m.other=(-.11+.14*Math.sin(phase*PI*2-.8))*step;m.foot=(.075+.075*bounce)*step;m.cloth=.036*Math.sin(phase*PI*4-.6)*step;m.hair=3.0*Math.sin(p*PI*12-.85)*settle;
 }
 return m;
}
const gauss=(x,y,cx,cy,rx,ry)=>Math.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2));
function rotatePoint(x,y,cx,cy,a){const dx=x-cx,dy=y-cy,cs=Math.cos(a),sn=Math.sin(a);return [cx+dx*cs-dy*sn-x,cy+dx*sn+dy*cs-y]}
export function bodyVertex(x,y,m,kind,extra,pose=true){
 let dx=0,dy=0;
 const turn=(cx,cy,angle,weight)=>{const [a,b]=rotatePoint(x,y,cx,cy,angle);dx+=a*weight;dy+=b*weight};
 // The wrist/elbow has a local weight; the neck and waist stay stable.
 if(pose&&kind==='wave'){
  const hx=extra?.70:.34,side=extra?1:-1,w=gauss(x,y,hx,.12,.15,.20)*(1-range(y,.24,.39));
  turn(hx,.29,m.hand*side,w);
  turn(extra?.36:.64,.24,m.other,gauss(x,y,extra?.19:.81,.36,.19,.19));
 }else if(pose&&kind==='kiss'){
  const w=gauss(x,y,.39,.14,.125,.19)*(1-range(y,.24,.39));
  turn(.34,.31,m.hand,w);dx-=.067*m.blow*w;dy-=.035*m.blow*w;
 }else if(pose&&kind==='dance'){
  turn(.36,.21,m.hand,gauss(x,y,.20,.10,.20,.20)*(1-range(y,.25,.43)));
  turn(.64,.24,m.other,gauss(x,y,.82,.35,.20,.19)*(1-range(y,.44,.53)));
  const lx=extra?.27:.73,w=gauss(x,y,lx,.69,.19,.19)*range(y,.51,.62);
  turn(extra?.42:.58,.57,(extra?-1:1)*m.foot*2.8,w);dy-=m.foot*w;dx+=(extra?-1:1)*m.foot*.38*w;
 }
 // Fabric and wing edges lag the torso. Leave neck and straight planted foot
 // untouched; motion is largest at the skirt's hem, never at the waist.
 // As one drawing yields to the next, move each wrist towards the
 // matching intermediate position. This avoids two detached hands in a dissolve.
 const travel=(pose?1-m.mix:m.mix)*.55;
 if(travel>0&&kind==='wave'){
  const side=extra?1:-1,cx=pose?(extra?.70:.34):(extra?.85:.15),cy=pose?.13:.39;
  const w=gauss(x,y,cx,cy,pose?.14:.16,pose?.17:.15);
  dx+=(pose?side:-side)*.105*travel*w;dy+=(pose?1:-1)*.16*travel*w;
 }else if(travel>0&&kind==='kiss'){
  const w=gauss(x,y,pose?.37:.17,pose?.13:.39,.14,.15);
  dx+=(pose?-1:1)*.13*travel*w;dy+=(pose?1:-1)*.17*travel*w;
 }else if(travel>0&&kind==='dance'){
  const w=gauss(x,y,pose?.20:.15,pose?.11:.39,.17,.19);
  dy+=(pose?1:-1)*.13*travel*w;
  const leg=gauss(x,y,extra?.28:.72,pose?.69:.86,.17,.17)*range(y,.55,.65);
  dy+=(pose?1:-1)*.10*travel*leg;
 }
 const hem=range(y,.29,.53)*(1-range(y,.67,.83)),edge=clamp(Math.abs(x-.5)*2);
 dx+=m.cloth*hem*(.35+.65*edge);dy+=m.cloth*hem*(x-.5)*1.2;
 return [x+dx,y+dy];
}
// A shared low-resolution mesh: source is never stretched as a flat picture.
// WebGL uses one draw call; the 2D affine triangle fallback supports older iPads.
export function createBodyMesh(){
 const size=420,cols=10,rows=12,canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const sourceUV=[],indices=[];
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++)sourceUV.push(i/cols,j/rows);
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+1,d=a+cols+1,e=d+1;indices.push(a,b,e,a,e,d)}
 const uv=new Float32Array(sourceUV),vertices=new Float32Array(uv.length);
 let gl=null,program,position,texture,positionLocation,texSource=null,ctx=null;
 try{
  gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true,antialias:true});
  if(gl){
   const shader=(type,code)=>{const sh=gl.createShader(type);gl.shaderSource(sh,code);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error('mesh shader');return sh};
   program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec2 aPosition;attribute vec2 aUV;varying vec2 vUV;void main(){vUV=aUV;gl_Position=vec4(aPosition.x*2.0-1.0,1.0-aPosition.y*2.0,0.0,1.0);}'));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec2 vUV;uniform sampler2D image;void main(){gl_FragColor=texture2D(image,vUV);}'));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('mesh link');gl.useProgram(program);
   position=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,position);gl.bufferData(gl.ARRAY_BUFFER,vertices.byteLength,gl.DYNAMIC_DRAW);positionLocation=gl.getAttribLocation(program,'aPosition');gl.enableVertexAttribArray(positionLocation);gl.vertexAttribPointer(positionLocation,2,gl.FLOAT,false,0,0);
   const texCoords=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,texCoords);gl.bufferData(gl.ARRAY_BUFFER,uv,gl.STATIC_DRAW);const loc=gl.getAttribLocation(program,'aUV');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
   const index=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
   texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.uniform1i(gl.getUniformLocation(program,'image'),0);gl.viewport(0,0,size,size);gl.clearColor(0,0,0,0);
  }
 }catch{gl=null}
 const fallback=document.createElement('canvas');fallback.width=fallback.height=size;
 function paint2D(img){
  ctx??=fallback.getContext('2d');ctx.clearRect(0,0,size,size);
  // Clip each triangle in destination space, then map its matching source
  // triangle by affine transform. A sub-pixel overlap prevents seams.
  for(let n=0;n<indices.length;n+=3){
   const v=indices.slice(n,n+3),s=v.map(i=>[uv[i*2]*size,uv[i*2+1]*size]),d=v.map(i=>[vertices[i*2]*size,vertices[i*2+1]*size]);
   const [u0,v0]=s[0],[u1,v1]=s[1],[u2,v2]=s[2],[x0,y0]=d[0],[x1,y1]=d[1],[x2,y2]=d[2];
   const a=u1-u0,b=v1-v0,c=u2-u0,e=v2-v0,det=a*e-b*c;if(!det)continue;
   const A=((x1-x0)*e-(x2-x0)*b)/det,C=((x2-x0)*a-(x1-x0)*c)/det,B=((y1-y0)*e-(y2-y0)*b)/det,D=((y2-y0)*a-(y1-y0)*c)/det;
   ctx.save();ctx.beginPath();const cx=(x0+x1+x2)/3,cy=(y0+y1+y2)/3;d.forEach(([x,y],i)=>{const xx=cx+(x-cx)*1.012,yy=cy+(y-cy)*1.012;i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy)});ctx.closePath();ctx.clip();ctx.transform(A,B,C,D,x0-A*u0-C*v0,y0-B*u0-D*v0);ctx.drawImage(img,0,0,size,size);ctx.restore();
  }
  return fallback;
 }
 return {draw(img,m,kind,extra,posed=true){
  for(let i=0;i<uv.length;i+=2){const [x,y]=bodyVertex(uv[i],uv[i+1],m,kind,extra,posed);vertices[i]=x;vertices[i+1]=y}
  if(!gl||gl.isContextLost())return paint2D(img);
  try{gl.bindTexture(gl.TEXTURE_2D,texture);if(texSource!==img){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);texSource=img}
   gl.bindBuffer(gl.ARRAY_BUFFER,position);gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);return canvas;
  }catch{return paint2D(img)}
 },dispose(){if(gl){try{gl.getExtension('WEBGL_lose_context')?.loseContext()}catch{}}}};
}
