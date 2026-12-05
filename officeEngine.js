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
const CAST={
allfin:{n:'Allfin',col:'#2f6fed',hr:'#222',w:[11.5,4.4]},
nurma:{n:'Nurma',col:'#e8559b',hr:'#3b2314',hj:1,w:[13.3,5.6]},
rida:{n:'Rida',col:'#f59e0b',hr:'#3b2314',w:[17.2,5]},
ayi:{n:'Ayi',col:'#16a34a',hr:'#111',w:[10,2.9]},
sarmain:{n:'Sarmain',col:'#8b5cf6',hr:'#5a3a1a',w:[2.2,4.8]},
ikhsan:{n:'Ikhsan',col:'#0ea5e9',hr:'#222',w:[13,2.9]},
syifa:{n:'Syifa',col:'#ec4899',hr:'#3b2314',hj:1,w:[4.6,4.8]},
bima:{n:'Bima',col:'#ef4444',hr:'#222',w:[10,5.5]}};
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
 person(a,t){const g=this.g,[sx,sy0]=P(a.x,a.y),mv=Math.hypot(a.tx-a.x,a.ty-a.y)>.05,sy=sy0-(mv?Math.abs(Math.sin(t/110))*3:0);
  g.fillStyle='rgba(0,0,0,.2)';g.beginPath();g.ellipse(sx,sy0,11,5,0,0,7);g.fill();
  g.beginPath();g.roundRect(sx-8,sy-20,16,20,6);g.fillStyle=a.col;g.fill();
  g.fillStyle='#f2c9a0';g.beginPath();g.arc(sx,sy-28,9,0,7);g.fill();
  g.fillStyle=a.hr;g.beginPath();g.arc(sx,sy-30,9.5,Math.PI,0);g.fill();
  if(a.hj){g.fillStyle=a.col;g.beginPath();g.arc(sx,sy-28,10.5,Math.PI*.9,Math.PI*2.1);g.fill();g.fillStyle='#f2c9a0';g.beginPath();g.arc(sx,sy-27,6.5,0,7);g.fill()}
  g.fillStyle='#222';g.fillRect(sx-4,sy-29,2,3);g.fillRect(sx+2,sy-29,2,3);
  g.font='bold 10px system-ui';g.textAlign='center';g.fillStyle='#2b2540';g.fillText(a.n,sx,sy+12);
  if(a.txt){g.font='11px system-ui';const w=g.measureText(a.txt).width+14;g.beginPath();g.roundRect(sx-w/2,sy-62,w,19,8);g.fillStyle='#fff';g.fill();g.fillStyle='#2b2540';g.fillText(a.txt,sx,sy-49)}
  g.textAlign='left'}
 draw(t){const g=this.g;g.clearRect(0,0,900,520);g.fillStyle='#a6dcb4';g.fillRect(0,0,900,520);
  g.fillStyle='#d8d2c4';this.poly([P(0,6),P(22,6),P(22,9),P(0,9)],'#ddd6c8'); // koridor
  ROOMS.forEach(r=>{this.poly([P(r.x,r.y),P(r.x+r.w,r.y),P(r.x+r.w,r.y+r.h),P(r.x,r.y+r.h)],r.c);
   if(r.pool){const[a,b,w,h]=r.pool;this.poly([P(r.x+a,r.y+b),P(r.x+a+w,r.y+b),P(r.x+a+w,r.y+b+h),P(r.x+a,r.y+b+h)],'#35b7e8');
    g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=2;for(let k=1;k<4;k++){g.beginPath();for(let i=0;i<=w*4;i++){const q=P(r.x+a+i/4,r.y+b+k*h/4+Math.sin(i/2+t/250+k)*.12);i?g.lineTo(...q):g.moveTo(...q)}g.stroke()}}});
  ROOMS.forEach(r=>{this.poly([P(r.x,r.y,0),P(r.x+r.w,r.y,0),P(r.x+r.w,r.y,WH),P(r.x,r.y,WH)],sh(r.c,.72));
   this.poly([P(r.x,r.y,0),P(r.x,r.y+r.h,0),P(r.x,r.y+r.h,WH),P(r.x,r.y,WH)],sh(r.c,.55));
   const[lx,ly]=P(r.x+r.w/2,r.y,WH+9);g.font='bold 12px system-ui';g.textAlign='center';const w=g.measureText(r.n).width+14;g.beginPath();g.roundRect(lx-w/2,ly-12,w,19,9);g.fillStyle='rgba(43,37,64,.85)';g.fill();g.fillStyle='#fff';g.fillText(r.n,lx,ly+2);g.textAlign='left'});
  const items=[];ROOMS.forEach(r=>r.f.forEach(([dx,dy,w,d,h,c])=>items.push({d:r.x+dx+w/2+r.y+dy+d/2,f:()=>this.box(r.x+dx,r.y+dy,w,d,h,c)})));
  Object.values(this.a).forEach(a=>{const dx=a.tx-a.x,dy=a.ty-a.y,dist=Math.hypot(dx,dy);
   if(dist>.05){a.x+=dx/dist*.035;a.y+=dy/dist*.035}else if(!a.busy&&--a.wait<0){const r=this.pick();a.tx=r[0];a.ty=r[1];a.wait=200+Math.random()*400}
   items.push({d:a.x+a.y+.5,f:()=>this.person(a,t)})});
  items.sort((p,q)=>p.d-q.d).forEach(i=>i.f())}
}
window.OfficeEngine=OfficeEngine;
})();
