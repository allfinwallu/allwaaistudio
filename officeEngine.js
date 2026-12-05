/* officeEngine.js - Kantor isometrik 3D kartun + animasi karyawan (canvas 2D)
   API: const off=new OfficeEngine(canvas); off.start(); off.work(id,'teks'); off.say(id,'teks'); off.rest(id) */
(()=>{
const TW=44,TH=22,OX=380,OY=60,WH=26;
const P=(x,y,z=0)=>[OX+(x-y)*TW/2,OY+(x+y)*TH/2-z];
const sh=(h,f)=>{const n=parseInt(h.slice(1),16);const k=v=>Math.min(255,v*f|0);return `rgb(${k(n>>16)},${k(n>>8&255)},${k(n&255)})`};
// [dx,dy,w,d,tinggi,warna] relatif terhadap ruangan
const ROOMS=[
{n:'Ruang Syuting',x:0,y:0,w:7,h:6,c:'#f4c6dc',f:[[1,.2,4.5,.3,3.2,'#3fbf7f'],[2,3.6,.8,.8,1.3,'#333'],[5.8,1,.4,.4,2.4,'#ffe27a'],[.4,3,.4,.4,2.4,'#ffe27a']]},
{n:'Ruang Kerja',x:8,y:0,w:7,h:6,c:'#cfe3f7',f:[[1,.8,2,1,.8,'#a87b4f'],[1.7,.8,.6,.15,1.5,'#222'],[4,.8,2,1,.8,'#a87b4f'],[4.7,.8,.6,.15,1.5,'#222'],[1,3.4,2,1,.8,'#a87b4f'],[1.7,3.4,.6,.15,1.5,'#222'],[4,3.4,2,1,.8,'#a87b4f'],[4.7,3.4,.6,.15,1.5,'#222']]},
{n:'Ruang Diskusi',x:16,y:0,w:6,h:6,c:'#ddd2f6',f:[[1.6,2,2.6,2,.8,'#b98962'],[.4,.2,4,.2,2.4,'#ffffff'],[1.2,1.6,.5,.5,.6,'#6a5acd'],[4.4,3.6,.5,.5,.6,'#6a5acd']]},
{n:'Ruang Santai',x:0,y:9,w:3,h:6,c:'#fbe3bf',f:[[.3,1,2.2,.9,.9,'#e8655a'],[.5,.1,1.6,.2,1.6,'#222'],[1,4,1,1,.5,'#c97'],[2.3,4.8,.4,.4,1.2,'#3a9b4a']]},
{n:'Ruang Game',x:4,y:9,w:3,h:6,c:'#c9d1f2',f:[[.3,.6,.8,.8,1.9,'#e33'],[1.7,.6,.8,.8,1.9,'#38d'],[.5,3.6,1,1,.5,'#f59e0b'],[1.7,4.4,1,1,.5,'#a855f7']]},
{n:'Ruang Ngopi',x:8,y:9,w:3,h:6,c:'#ead4c0',f:[[.3,.8,2.4,.8,1,'#7a4b2a'],[.6,.9,.3,.3,1.3,'#fff'],[.6,3,.5,.5,.6,'#c33'],[1.8,3,.5,.5,.6,'#c33']]},
{n:'Musala',x:12,y:9,w:4,h:6,c:'#2e8b57',f:[[.8,.1,2.4,.4,2.4,'#e9c46a'],[1.4,.2,1.2,.3,3,'#fff8dc'],[.7,2.2,1.1,.8,.06,'#f2d98a'],[2.2,2.2,1.1,.8,.06,'#f2d98a'],[.7,3.6,1.1,.8,.06,'#f2d98a'],[2.2,3.6,1.1,.8,.06,'#f2d98a']]},
{n:'Kolam Renang',x:17,y:9,w:5,h:6,c:'#e7d9bb',pool:[.5,.7,4,3.4],f:[[.5,4.8,1.6,.6,.4,'#fff'],[3,4.8,1.6,.6,.4,'#fff'],[4.4,.3,.15,.15,1.8,'#f55']]}];
const PL=(r,x,y)=>r.f.push([x,y,.4,.4,.35,'#8b5a2b'],[x-.05,y-.05,.5,.5,1.2,'#2f9e44']);
ROOMS[0].f.push([1.2,2.4,4.6,2.8,.04,'#e89ac0']);ROOMS[1].f.push([2.8,2.1,1.8,1.7,.03,'#9fc4ea']);ROOMS[2].f.push([1,1.4,3.8,3.6,.04,'#bdaef0']);ROOMS[3].f.push([.3,3.1,2.4,2.2,.04,'#f2b27a']);ROOMS[5].f.push([.4,4.6,2.2,1.2,.04,'#c9a27a']);
PL(ROOMS[0],6.2,4.8);PL(ROOMS[1],6.3,.6);PL(ROOMS[2],5.2,4.8);PL(ROOMS[5],2.2,4.6);PL(ROOMS[6],3.2,4.8);PL(ROOMS[7],4.2,5.2);
const EXTRA=[[2,7.2,.5,.5,1.3,'#2f9e44'],[10.5,7.2,.5,.5,1.3,'#2f9e44'],[19,7.2,.5,.5,1.3,'#2f9e44']];
const CAST={
allfin:{acc:'tie',n:'Allfin',col:'#2f6fed',hr:'#222',w:[11.5,4.4]},
nurma:{acc:'bag',n:'Nurma',col:'#e8559b',hr:'#3b2314',hj:1,w:[13.3,5.6]},
rida:{acc:'glasses',n:'Rida',col:'#f59e0b',hr:'#3b2314',w:[17.2,5]},
ayi:{acc:'pen',n:'Ayi',col:'#16a34a',hr:'#111',w:[10,2.9]},
sarmain:{acc:'beret',n:'Sarmain',col:'#8b5cf6',hr:'#5a3a1a',w:[2.2,4.8]},
ikhsan:{acc:'glasses',n:'Ikhsan',col:'#0ea5e9',hr:'#222',w:[13,2.9]},
syifa:{acc:'headset',n:'Syifa',col:'#ec4899',hr:'#3b2314',hj:1,w:[4.6,4.8]},
dewi:{acc:'glasses',n:'Dewi',col:'#14b8a6',hr:'#2a1a10',hj:1,w:[14.4,4.3]},
bima:{acc:'cap',n:'Bima',col:'#ef4444',hr:'#222',w:[10,5.5]}};
class OfficeEngine{
 constructor(cv){this.cv=cv;this.g=cv.getContext('2d');this.a={};
  Object.entries(CAST).forEach(([id,p],i)=>{const r=this.pick();this.a[id]={...p,id,x:r[0],y:r[1],tx:r[0],ty:r[1],busy:0,txt:'',wait:i*40}})}
 pick(){const r=ROOMS[3+Math.random()*5|0];return [r.x+.8+Math.random()*(r.w-1.6),r.y+1.2+Math.random()*(r.h-2)]}
 work(id,t){const a=this.a[id];a.busy=1;a.txt=t||'';a.tx=a.w[0];a.ty=a.w[1]}
 say(id,t){this.a[id].txt=t}
 rest(id){const a=this.a[id];a.busy=0;a.txt='';a.wait=60}
 start(){const f=t=>{this.draw(t);requestAnimationFrame(f)};requestAnimationFrame(f)}
 poly(pts,col){const g=this.g;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle=col;g.fill()}
 box(x,y,w,d,h,col){const z=h*TW/2.6;this.poly([P(x,y,z),P(x+w,y,z),P(x+w,y+d,z),P(x,y+d,z)],sh(col,1.1));
  this.poly([P(x,y+d,0),P(x+w,y+d,0),P(x+w,y+d,z),P(x,y+d,z)],sh(col,.8));this.poly([P(x+w,y,0),P(x+w,y+d,0),P(x+w,y+d,z),P(x+w,y,z)],sh(col,.62))}
 person(a,t){const g=this.g,[sx,sy0]=P(a.x,a.y),mv=Math.hypot(a.tx-a.x,a.ty-a.y)>.05,w=mv?Math.sin(t/90):0,sy=sy0-(mv?Math.abs(w)*3:0),ar=(!mv&&a.busy)?Math.sin(t/70)*3:w*5,sk='#f2c9a0';
  g.fillStyle='rgba(0,0,0,.2)';g.beginPath();g.ellipse(sx,sy0,11,5,0,0,7);g.fill();
  g.fillStyle='#333';g.fillRect(sx-6+w*3,sy-4,5,5);g.fillRect(sx+1-w*3,sy-4,5,5);g.fillStyle='#2d3a5a';g.fillRect(sx-6+w*3,sy-11,5,8);g.fillRect(sx+1-w*3,sy-11,5,8);
  g.fillStyle=a.col;g.fillRect(sx-12,sy-22+ar*.3,4,10);g.fillRect(sx+8,sy-22-ar*.3,4,10);g.fillStyle=sk;g.fillRect(sx-12,sy-13+ar*.3,4,3);g.fillRect(sx+8,sy-13-ar*.3,4,3);
  g.beginPath();g.roundRect(sx-8,sy-25,16,16,6);g.fillStyle=a.col;g.fill();
  if(a.acc=='tie'){g.fillStyle='#e11d48';g.beginPath();g.moveTo(sx,sy-24);g.lineTo(sx+3,sy-17);g.lineTo(sx,sy-11);g.lineTo(sx-3,sy-17);g.fill()}
  if(a.acc=='bag'){g.fillStyle='#7c2d12';g.fillRect(sx+6,sy-14,7,6)}
  if(a.acc=='pen'){g.fillStyle='#fde047';g.fillRect(sx-7,sy-22,2,8)}
  g.fillStyle=sk;g.beginPath();g.arc(sx,sy-33,9,0,7);g.fill();
  g.fillStyle=a.hr;g.beginPath();g.arc(sx,sy-35,9.5,Math.PI,0);g.fill();
  if(a.hj){g.fillStyle=a.col;g.beginPath();g.arc(sx,sy-33,10.5,Math.PI*.9,Math.PI*2.1);g.fill();g.fillStyle=sk;g.beginPath();g.arc(sx,sy-32,6.5,0,7);g.fill()}
  g.fillStyle='#222';g.fillRect(sx-4,sy-34,2,3);g.fillRect(sx+2,sy-34,2,3);g.strokeStyle='#a33';g.lineWidth=1;g.beginPath();g.arc(sx,sy-30,3,.2,2.9);g.stroke();
  if(a.acc=='glasses'){g.strokeStyle='#222';g.strokeRect(sx-6,sy-36,5,5);g.strokeRect(sx+1,sy-36,5,5)}
  if(a.acc=='cap'){g.fillStyle='#fff';g.beginPath();g.arc(sx,sy-36,9.5,Math.PI,0);g.fill();g.fillRect(sx,sy-37,12,3)}
  if(a.acc=='beret'){g.fillStyle='#111';g.beginPath();g.ellipse(sx-2,sy-42,10,4,-.2,0,7);g.fill()}
  if(a.acc=='headset'){g.strokeStyle='#222';g.lineWidth=2;g.beginPath();g.arc(sx,sy-34,10,Math.PI*1.05,Math.PI*1.95);g.stroke();g.fillRect(sx-11,sy-34,4,6);g.beginPath();g.moveTo(sx-9,sy-28);g.lineTo(sx-4,sy-26);g.stroke()}
  g.font='bold 10px system-ui';g.textAlign='center';g.fillStyle='#2b2540';g.fillText(a.n,sx,sy+13);
  if(a.txt){g.font='11px system-ui';const w2=g.measureText(a.txt).width+14;g.beginPath();g.roundRect(sx-w2/2,sy-70,w2,19,8);g.fillStyle='#fff';g.fill();g.fillStyle='#2b2540';g.fillText(a.txt,sx,sy-57)}
  g.textAlign='left'}
 draw(t){const g=this.g;g.clearRect(0,0,900,520);g.fillStyle='#a6dcb4';g.fillRect(0,0,900,520);
  g.fillStyle='#d8d2c4';this.poly([P(0,6),P(22,6),P(22,9),P(0,9)],'#ddd6c8'); // koridor
  ROOMS.forEach(r=>{this.poly([P(r.x,r.y),P(r.x+r.w,r.y),P(r.x+r.w,r.y+r.h),P(r.x,r.y+r.h)],r.c);
   if(r.pool){const[a,b,w,h]=r.pool;this.poly([P(r.x+a,r.y+b),P(r.x+a+w,r.y+b),P(r.x+a+w,r.y+b+h),P(r.x+a,r.y+b+h)],'#35b7e8');
    g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=2;for(let k=1;k<4;k++){g.beginPath();for(let i=0;i<=w*4;i++){const q=P(r.x+a+i/4,r.y+b+k*h/4+Math.sin(i/2+t/250+k)*.12);i?g.lineTo(...q):g.moveTo(...q)}g.stroke()}const[rx,ry]=P(r.x+a+w/2+Math.sin(t/900)*1,r.y+b+h/2+Math.cos(t/1300)*.6);g.fillStyle='#ff6b6b';g.beginPath();g.ellipse(rx,ry,13,6,0,0,7);g.fill();g.fillStyle='#35b7e8';g.beginPath();g.ellipse(rx,ry,6,2.5,0,0,7);g.fill()}});
  ROOMS.forEach(r=>{this.poly([P(r.x,r.y,0),P(r.x+r.w,r.y,0),P(r.x+r.w,r.y,WH),P(r.x,r.y,WH)],sh(r.c,.72));
   this.poly([P(r.x,r.y,0),P(r.x,r.y+r.h,0),P(r.x,r.y+r.h,WH),P(r.x,r.y,WH)],sh(r.c,.55));
   for(let k=0;k+3<=r.w;k+=3){const x0=r.x+.7+k;this.poly([P(x0,r.y,9),P(x0+1.7,r.y,9),P(x0+1.7,r.y,21),P(x0,r.y,21)],'#bfe6ff');this.poly([P(x0,r.y,15),P(x0+1.7,r.y,15),P(x0+1.7,r.y,16),P(x0,r.y,16)],'#fff')}
   const[lx,ly]=P(r.x+r.w/2,r.y,WH+9);g.font='bold 12px system-ui';g.textAlign='center';const w=g.measureText(r.n).width+14;g.beginPath();g.roundRect(lx-w/2,ly-12,w,19,9);g.fillStyle='rgba(43,37,64,.85)';g.fill();g.fillStyle='#fff';g.fillText(r.n,lx,ly+2);g.textAlign='left'});
  const items=[];ROOMS.forEach(r=>r.f.forEach(([dx,dy,w,d,h,c])=>items.push({d:r.x+dx+w/2+r.y+dy+d/2,f:()=>this.box(r.x+dx,r.y+dy,w,d,h,c)})));
  EXTRA.forEach(([x,y,w,d,h,c])=>items.push({d:x+y+.5,f:()=>this.box(x,y,w,d,h,c)}));
  Object.values(this.a).forEach(a=>{const dx=a.tx-a.x,dy=a.ty-a.y,dist=Math.hypot(dx,dy);
   if(dist>.05){a.x+=dx/dist*.035;a.y+=dy/dist*.035}else if(!a.busy&&--a.wait<0){const r=this.pick();a.tx=r[0];a.ty=r[1];a.wait=200+Math.random()*400}
   items.push({d:a.x+a.y+.5,f:()=>this.person(a,t)})});
  items.sort((p,q)=>p.d-q.d).forEach(i=>i.f())}
}
window.OfficeEngine=OfficeEngine;
})();
