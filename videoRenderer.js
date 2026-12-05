/* videoRenderer.js v3.3 (HD 720x1280 + Safari iOS/iPadOS Fix + Dewi Presenter + Klip Veo)
   Latar gambar AI / klip Veo (pan/zoom + partikel) + pembawa narasi kartun (mulut ikut suara) + subtitle + musik -> MP4/WebM
   scene: {text,img,clip,buf,who}
   const {blob,ext}=await new VideoRenderer().render(scenes, persen=>{}, {mood:'santai'}) */
const PRESENTERS={
 allfin:{n:'Allfin',col:'#2f6fed',hair:'#222',acc:'tie'},
 nurma:{n:'Nurma',col:'#e8559b',hj:1,f:1,acc:'none'},
 rida:{n:'Rida',col:'#f59e0b',hair:'#3b2314',acc:'glasses'},
 ayi:{n:'Ayi',col:'#16a34a',hair:'#111',acc:'none'},
 sarmain:{n:'Sarmain',col:'#8b5cf6',hair:'#5a3a1a',acc:'beret'},
 ikhsan:{n:'Ikhsan',col:'#0ea5e9',hair:'#222',acc:'glasses'},
 syifa:{n:'Syifa',col:'#ec4899',hj:1,f:1,acc:'headset'},
 dewi:{n:'Dewi',col:'#14b8a6',hj:1,f:1,acc:'glasses'},
 bima:{n:'Bima',col:'#ef4444',hair:'#222',acc:'cap'}};
const MOODS={santai:{bpm:84,sc:[0,2,4,7,9],root:220},semangat:{bpm:122,sc:[0,2,4,7,9],root:261.6},tenang:{bpm:64,sc:[0,3,5,7,10],root:196},tanpa:null};
const SK='#f2c9a0';
class VideoRenderer{
 constructor(w=720,h=1280){this.w=w;this.h=h}
 wrap(g,t,mw){const ws=t.split(' ');let l='';const ls=[];ws.forEach(w=>{const n=l?l+' '+w:w;if(g.measureText(n).width>mw&&l){ls.push(l);l=w}else l=n});ls.push(l);return ls}
 env(s,fps=30){if(s.env||!s.buf)return s.env;const d=s.buf.getChannelData(0),win=s.buf.sampleRate/fps|0,n=Math.ceil(d.length/win),e=new Float32Array(n);let mx=.0001;
  for(let i=0;i<n;i++){let a=0;const st=i*win,en=Math.min(d.length,st+win);for(let k=st;k<en;k+=4)a+=d[k]*d[k];e[i]=Math.sqrt(a/((en-st)/4||1));mx=Math.max(mx,e[i])}
  for(let i=0;i<n;i++)e[i]=Math.min(1,e[i]/(mx*.6));return s.env=e}
 arm(g,sx,sy,dir,a,L,R,col){const hx=sx+dir*Math.sin(a)*L,hy=sy+Math.cos(a)*L;g.lineCap='round';g.strokeStyle=col;g.lineWidth=R*.4;g.beginPath();g.moveTo(sx,sy);g.lineTo(hx,hy);g.stroke();g.fillStyle=SK;g.beginPath();g.arc(hx,hy,R*.21,0,7);g.fill()}
 presenter(g,P,cx,cy,R,t,mo,el,side){
  const e=Math.min(1,el/.5),ease=1-Math.pow(1-e,3);cy+=(1-ease)*R*4+Math.sin(t*2.2)*R*.03;
  g.fillStyle='rgba(0,0,0,.22)';g.beginPath();g.ellipse(cx,cy+R*3.3,R*1.4,R*.25,0,0,7);g.fill();
  const wave=el<1.6?2.55+Math.sin(t*10)*.3:1.45+Math.sin(t*2.4)*.12+mo*.15;
  this.arm(g,cx-side*R*1.1,cy+R*1.4,-side,.18+Math.sin(t*2)*.03,R*1.5,R,P.col);
  g.fillStyle=P.col;g.beginPath();g.roundRect(cx-R*1.25,cy+R*.9,R*2.5,R*2.5,R*.6);g.fill();
  this.arm(g,cx+side*R*1.1,cy+R*1.4,side,wave,R*1.5,R,P.col);
  g.fillStyle=SK;g.fillRect(cx-R*.28,cy+R*.7,R*.56,R*.5);
  if(P.acc=='tie'){g.fillStyle='#e11d48';g.beginPath();g.moveTo(cx,cy+R*1.1);g.lineTo(cx+R*.2,cy+R*1.6);g.lineTo(cx,cy+R*2.3);g.lineTo(cx-R*.2,cy+R*1.6);g.fill()}
  if(P.hj){g.fillStyle=P.col;g.beginPath();g.arc(cx,cy,R*1.15,0,7);g.fill();g.beginPath();g.ellipse(cx,cy+R*1.15,R*1.2,R*.55,0,0,7);g.fill();g.fillStyle=SK;g.beginPath();g.ellipse(cx,cy+R*.05,R*.82,R*.92,0,0,7);g.fill()}
  else{g.fillStyle=SK;g.beginPath();g.arc(cx,cy,R,0,7);g.fill();g.fillStyle=P.hair;g.beginPath();g.arc(cx,cy-R*.12,R*1.05,Math.PI,0);g.fill();g.fillRect(cx-R*1.05,cy-R*.14,R*.22,R*.45);g.fillRect(cx+R*.83,cy-R*.14,R*.22,R*.45)}
  const ex=R*.38,ey=cy-R*.02,bl=(t%3.4)<.13?.1:1;
  g.fillStyle='#fff';[-1,1].forEach(d=>{g.beginPath();g.ellipse(cx+d*ex,ey,R*.2,R*.24*bl,0,0,7);g.fill()});
  g.fillStyle='#222';[-1,1].forEach(d=>{g.beginPath();g.ellipse(cx+d*ex+side*R*.05,ey,R*.1,R*.14*bl,0,0,7);g.fill()});
  g.strokeStyle=P.hair||'#222';g.lineWidth=R*.07;g.lineCap='round';[-1,1].forEach(d=>{g.beginPath();g.moveTo(cx+d*ex-R*.17,ey-R*.36-mo*R*.05);g.lineTo(cx+d*ex+R*.17,ey-R*.38-mo*R*.08);g.stroke()});
  g.fillStyle='rgba(255,120,120,.35)';[-1,1].forEach(d=>{g.beginPath();g.arc(cx+d*R*.55,cy+R*.32,R*.14,0,7);g.fill()});
  const my=cy+R*.52;if(mo<.12){g.strokeStyle='#a33';g.lineWidth=R*.07;g.beginPath();g.arc(cx,my-R*.08,R*.2,.15,Math.PI-.15);g.stroke()}
  else{g.fillStyle='#7a1f2b';g.beginPath();g.ellipse(cx,my,R*.22,R*(.04+.2*mo),0,0,7);g.fill();if(mo>.4){g.fillStyle='#f48fa0';g.beginPath();g.ellipse(cx,my+R*.07*mo,R*.12,R*.07*mo,0,0,7);g.fill()}}
  g.strokeStyle='#222';g.lineWidth=R*.06;
  if(P.acc=='glasses'){[-1,1].forEach(d=>{g.beginPath();g.arc(cx+d*ex,ey,R*.28,0,7);g.stroke()});g.beginPath();g.moveTo(cx-R*.1,ey);g.lineTo(cx+R*.1,ey);g.stroke()}
  if(P.acc=='cap'){g.fillStyle='#fff';g.beginPath();g.arc(cx,cy-R*.3,R*1.05,Math.PI,0);g.fill();g.fillRect(cx,cy-R*.36,R*1.3,R*.16)}
  if(P.acc=='beret'){g.fillStyle='#111';g.beginPath();g.ellipse(cx-R*.15,cy-R*.95,R*1.1,R*.38,-.15,0,7);g.fill();g.fillRect(cx-R*.2,cy-R*1.4,R*.12,R*.25)}
  if(P.acc=='headset'){g.lineWidth=R*.12;g.beginPath();g.arc(cx,cy-R*.1,R*1.18,Math.PI*1.08,Math.PI*1.92);g.stroke();g.fillStyle='#222';[-1,1].forEach(d=>g.fillRect(cx+d*R*1.15-R*.1,cy-R*.1,R*.2,R*.4));g.lineWidth=R*.06;g.beginPath();g.moveTo(cx-R*1.1,cy+R*.3);g.quadraticCurveTo(cx-R*.9,cy+R*.75,cx-R*.4,cy+R*.7);g.stroke()}
  g.fillStyle='rgba(43,37,64,.85)';g.beginPath();g.roundRect(cx-R*.8,cy+R*1.75,R*1.6,R*.42,R*.2);g.fill();g.fillStyle='#fff';g.font=`bold ${R*.26}px system-ui, sans-serif`;g.textAlign='center';g.fillText(P.n,cx,cy+R*2.05)}
 sparkle(g,x,y,r,a){g.fillStyle=`rgba(255,255,255,${a})`;g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r*.25,y-r*.25);g.lineTo(x+r,y);g.lineTo(x+r*.25,y+r*.25);g.lineTo(x,y+r);g.lineTo(x-r*.25,y+r*.25);g.lineTo(x-r,y);g.lineTo(x-r*.25,y-r*.25);g.fill()}
 draw(g,s,i,n,p,el,t){const{w,h}=this,side=i%2?-1:1;
  const cl=s.clip&&s.clip.readyState>=2?s.clip:null,src=cl||s.img;
  if(src){const sw=cl?cl.videoWidth:src.width,sh=cl?cl.videoHeight:src.height,z=cl?1.02:1.18+.1*p,r=Math.max(w/sw,h/sh)*z,iw=sw*r,ih=sh*r,dx=cl?0:(p-.5)*w*.1*-side;g.drawImage(src,(w-iw)/2+dx,(h-ih)/2,iw,ih)}
  else{const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,['#ff7a3d','#6a5acd','#0ea5e9','#ec4899','#16a34a'][i%5]);gr.addColorStop(1,'#222');g.fillStyle=gr;g.fillRect(0,0,w,h)}
  for(let k=0;k<6;k++){const sp=.3+(k%4)*.25,x=(k*97+t*18*sp+i*41)%(w+60)-30,y=h-((k*151+t*30*sp)%(h+60))+30;g.fillStyle=`rgba(255,255,255,${.05+.04*(k%3)})`;g.beginPath();g.arc(x,y,(6+(k%4)*7)*w/540,0,7);g.fill()}
  for(let k=0;k<7;k++)this.sparkle(g,(k*131+i*57)%w,(k*89+i*113)%(h*.5)+40,(5+(k%3)*3)*w/540,.45+.45*Math.sin(t*3+k*2));
  const bg=g.createLinearGradient(0,h*.6,0,h);bg.addColorStop(0,'rgba(0,0,0,0)');bg.addColorStop(1,'rgba(0,0,0,.7)');g.fillStyle=bg;g.fillRect(0,h*.6,w,h*.4);
  const P=PRESENTERS[s.who]||PRESENTERS.allfin;let mo;
  if(s.buf){const e=this.env(s),k=Math.floor((el-.2)*30);mo=k>=0&&k<e.length?e[k]:0}else mo=el<3.5?(Math.sin(t*14)+1)/2*.8:0;
  this.presenter(g,P,side>0?w*.23:w*.77,h*.57,w*.105,t,mo,el,side);
  g.font=`bold ${w*.056}px system-ui, sans-serif`;g.textAlign='center';
  const shown=s.text.slice(0,Math.ceil(s.text.length*Math.min(1,p*2.4))),full=this.wrap(g,s.text,w*.82).length,ls=this.wrap(g,shown,w*.82),y0=h*.8-(full-1)*w*.04;
  g.fillStyle='rgba(0,0,0,.5)';g.beginPath();g.roundRect(w*.05,y0-w*.075,w*.9,full*w*.08+w*.045,18);g.fill();
  g.lineWidth=5;g.strokeStyle='rgba(0,0,0,.8)';g.fillStyle='#fff';ls.forEach((l,k)=>{g.strokeText(l,w/2,y0+k*w*.08);g.fillText(l,w/2,y0+k*w*.08)});
  g.fillStyle='rgba(255,255,255,.85)';g.fillRect(0,h-6,w*((i+p)/n),6);
  if(el<.35){g.fillStyle=`rgba(0,0,0,${1-el/.35})`;g.fillRect(0,0,w,h)}}
 music(ctx,dst,t0,total,mood){const M=MOODS[mood];if(!M)return;const mg=ctx.createGain();mg.gain.setValueAtTime(.11,t0);mg.gain.setValueAtTime(.11,t0+Math.max(.1,total-2));mg.gain.linearRampToValueAtTime(0,t0+total);mg.connect(dst);
  const step=60/M.bpm/2;
  for(let i=0,t=0;t<total;i++,t+=step){const lead=M.root*2*Math.pow(2,M.sc[(i*3+(i>>2))%M.sc.length]/12),notes=[[lead,'triangle',.5]];if(i%4==0)notes.push([M.root/2*Math.pow(2,M.sc[(i>>2)%M.sc.length]/12),'sine',1]);
   notes.forEach(([f,ty,v])=>{if(ty=='triangle'&&i%3==2)return;const o=ctx.createOscillator(),e=ctx.createGain();o.type=ty;o.frequency.value=f;const a=t0+t;e.gain.setValueAtTime(0,a);e.gain.linearRampToValueAtTime(v,a+.02);e.gain.exponentialRampToValueAtTime(.001,a+step*(ty=='sine'?3.5:1.6));o.connect(e);e.connect(mg);o.start(a);o.stop(a+step*3.6)})}}
 async render(scenes,onP,opt={}){
  const{w,h}=this,cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');g.imageSmoothingQuality='high';
  // Pakai ulang AudioContext dari AIPipeline agar tidak terkunci (suspended) di Safari iOS/iPadOS
  const shared=window.AIPipeline&&typeof AIPipeline.audioCtx==='function'?AIPipeline.audioCtx():null;
  const ctx=shared||new (window.AudioContext||window.webkitAudioContext)();
  const ownCtx=!shared;
  if(ctx.state==='suspended'){try{await Promise.race([ctx.resume(),new Promise(r=>setTimeout(r,800))])}catch(e){}}
  const dst=ctx.createMediaStreamDestination();
  const durs=scenes.map(s=>s.buf?s.buf.duration+.7:4),total=durs.reduce((a,b)=>a+b,0);
  const st=cv.captureStream(30);
  const mt=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m));
  if(!mt)throw new Error('Browser tidak mendukung MediaRecorder');
  dst.stream.getAudioTracks().forEach(t=>st.addTrack(t));
  let rc;
  try{rc=new MediaRecorder(st,{mimeType:mt,videoBitsPerSecond:6e6})}
  catch(e){rc=new MediaRecorder(st,{mimeType:mt})}
  const ch=[];rc.ondataavailable=e=>e.data.size&&ch.push(e.data);
  const stopped=new Promise(r=>rc.onstop=r);
  rc.start(250);
  const useAudioClock=ctx.state==='running';
  const t0=ctx.currentTime+.3;
  const perfT0=performance.now()+300;
  if(useAudioClock){
   this.music(ctx,dst,t0,total,opt.mood);
   let acc=0;scenes.forEach((s,i)=>{if(s.buf){const b=ctx.createBufferSource();b.buffer=s.buf;b.connect(dst);b.start(t0+acc+.2)}acc+=durs[i]});
  }
  let cur=-1;
  await new Promise(res=>{const f=()=>{
   const e=useAudioClock?(ctx.currentTime-t0):((performance.now()-perfT0)/1000);
   if(e>=total)return res();
   if(e>=0){let i=0,a=0;while(i<scenes.length-1&&e>=a+durs[i]){a+=durs[i];i++}
    if(i!==cur){if(cur>=0&&scenes[cur].clip)scenes[cur].clip.pause();cur=i;const c=scenes[i].clip;if(c){c.currentTime=0;c.play().catch(()=>{})}}
    this.draw(g,scenes[i],i,scenes.length,(e-a)/durs[i],e-a,e)}
   onP&&onP(Math.min(99,Math.max(0,e/total*100|0)));
   requestAnimationFrame(f)};f()});
  await new Promise(r=>setTimeout(r,400));
  scenes.forEach(s=>s.clip&&s.clip.pause());
  rc.stop();await stopped;
  st.getTracks().forEach(t=>t.stop());
  if(ownCtx&&ctx.state!=='closed')ctx.close();
  const ext=mt.includes('mp4')?'mp4':'webm';return{blob:new Blob(ch,{type:mt.split(';')[0]}),ext}}
}
window.VideoRenderer=VideoRenderer;window.PRESENTERS=PRESENTERS;
