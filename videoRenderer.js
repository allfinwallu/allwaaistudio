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
/* durasi satu adegan: narasi + 0,7 dtk; tanpa narasi pakai durasi klip (maks 15 dtk) atau 4 dtk */
window.sceneDur=s=>s.buf?s.buf.duration+.7:(s.clip&&isFinite(s.clip.duration)&&s.clip.duration>=1?Math.min(s.clip.duration,15):4);
const TOON={kamar:{wall:'#5aa896',wall2:'#4f9a88',floor:'#b9855a',desk:'#9c6b43'},kantor:{wall:'#7aa2d6',wall2:'#6c93c6',floor:'#c9b79c',desk:'#8a6a4a'},jalan:{wall:'#8fd0f0',wall2:'#7bc0e4',floor:'#6b7280',desk:'#4b5563'},malam:{wall:'#1e2a4a',wall2:'#17213d',floor:'#2f3b5c',desk:'#3d4a70'},abstrak:{wall:'#ff9a5a',wall2:'#f2854a',floor:'#7c3aed',desk:'#5b21b6'}};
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
  const P=PRESENTERS[s.who]||PRESENTERS.allfin;let mo;
  if(s.buf){const e=this.env(s),k=Math.floor((el-.2)*30);mo=k>=0&&k<e.length?e[k]:0}else mo=el<3.5?(Math.sin(t*14)+1)/2*.8:0;
  const toon=this.opt&&this.opt.toon&&s.toon&&!(s.clip&&s.clip.readyState>=2);
  if(toon)this.toonScene(g,s,P,i,p,el,t,mo,side);
  else{
  const cl=s.clip&&s.clip.readyState>=2?s.clip:null,src=cl||s.img;
  if(src){const sw=cl?cl.videoWidth:src.width,sh=cl?cl.videoHeight:src.height,z=cl?1.02:1.18+.1*p,r=Math.max(w/sw,h/sh)*z,iw=sw*r,ih=sh*r,dx=cl?0:(p-.5)*w*.1*-side;g.drawImage(src,(w-iw)/2+dx,(h-ih)/2,iw,ih)}
  else{const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,['#ff7a3d','#6a5acd','#0ea5e9','#ec4899','#16a34a'][i%5]);gr.addColorStop(1,'#222');g.fillStyle=gr;g.fillRect(0,0,w,h)}
  for(let k=0;k<(s.clean?0:6);k++){const sp=.3+(k%4)*.25,x=(k*97+t*18*sp+i*41)%(w+60)-30,y=h-((k*151+t*30*sp)%(h+60))+30;g.fillStyle=`rgba(255,255,255,${.05+.04*(k%3)})`;g.beginPath();g.arc(x,y,(6+(k%4)*7)*w/540,0,7);g.fill()}
  for(let k=0;k<(s.clean?0:7);k++)this.sparkle(g,(k*131+i*57)%w,(k*89+i*113)%(h*.5)+40,(5+(k%3)*3)*w/540,.45+.45*Math.sin(t*3+k*2));
  const bg=g.createLinearGradient(0,h*.6,0,h);bg.addColorStop(0,'rgba(0,0,0,0)');bg.addColorStop(1,'rgba(0,0,0,.7)');g.fillStyle=bg;g.fillRect(0,h*.6,w,h*.4);
  if(!s.clean)this.presenter(g,P,side>0?w*.23:w*.77,h*.57,w*.105,t,mo,el,side);
  }
  if(window.SubtitleStyles&&SubtitleStyles.has(this.opt&&this.opt.caps))SubtitleStyles.draw(this,g,s,SubtitleStyles.wordIdx(s,el,p),el,p);
  else if(this.opt&&this.opt.caps==='big'){const ws=s.text.split(/\s+/).filter(Boolean),k=Math.min(Math.max(0,ws.length-1),Math.floor(Math.min(.999,p*1.05)*ws.length/2)*2),ch=ws.slice(k,k+2).join(' ').toUpperCase();
   g.font=`900 ${w*.125}px system-ui, sans-serif`;g.textAlign='center';g.lineJoin='round';g.lineWidth=w*.026;g.strokeStyle='#000';g.fillStyle='#fff';g.strokeText(ch,w/2,h*.2,w*.92);g.fillText(ch,w/2,h*.2,w*.92)}
  else if(!(this.opt&&this.opt.caps==='none')){
  g.font=`bold ${w*.056}px system-ui, sans-serif`;g.textAlign='center';
  const shown=s.text.slice(0,Math.ceil(s.text.length*Math.min(1,p*2.4))),full=this.wrap(g,s.text,w*.82).length,ls=this.wrap(g,shown,w*.82),y0=h*.8-(full-1)*w*.04;
  g.fillStyle='rgba(0,0,0,.5)';g.beginPath();g.roundRect(w*.05,y0-w*.075,w*.9,full*w*.08+w*.045,18);g.fill();
  g.lineWidth=5;g.strokeStyle='rgba(0,0,0,.8)';g.fillStyle='#fff';ls.forEach((l,k)=>{g.strokeText(l,w/2,y0+k*w*.08);g.fillText(l,w/2,y0+k*w*.08)});}
  g.fillStyle='rgba(255,255,255,.85)';g.fillRect(0,h-6,w*((i+p)/n),6);
  if(el<.35){g.fillStyle=`rgba(0,0,0,${1-el/.35})`;g.fillRect(0,0,w,h)}}
 /* ===== Mode Kartun Canvas (gratis, tanpa generator gambar): latar + tokoh flat 2D digambar langsung, bergerak, mulut ikut suara ===== */
 toonDecor(g,bg,w,h,t){
  if(bg==='kamar'){const cols=['#3b9bd9','#52b04a','#f5b82e','#e4457b'];for(let k=0;k<9;k++){const x=w*(k/8),y=h*.07+Math.sin(k*1.7)*h*.02;g.fillStyle=cols[k%4];g.beginPath();g.arc(x,y,w*.032,0,7);g.fill();g.strokeStyle='#1d3b36';g.lineWidth=w*.006;g.stroke()}}
  else if(bg==='malam'){g.fillStyle='#fff';for(let k=0;k<16;k++){g.globalAlpha=.4+.6*Math.abs(Math.sin(t*1.5+k));g.beginPath();g.arc((k*97)%w,(k*61)%(h*.45)+30,w*.004+(k%3)*1.3,0,7);g.fill()}g.globalAlpha=1;g.fillStyle='#fde68a';g.beginPath();g.arc(w*.8,h*.13,w*.07,0,7);g.fill();g.fillStyle='#1e2a4a';g.beginPath();g.arc(w*.83,h*.12,w*.06,0,7);g.fill()}
  else if(bg==='jalan'){const cs=['#64748b','#94a3b8','#475569','#7c8ba1'];for(let k=0;k<5;k++){const bw=w*.22,bx=k*w*.2-w*.05,bh=h*(.16+((k*37)%5)*.035);g.fillStyle=cs[k%4];g.fillRect(bx,h*.62-bh,bw,bh);g.fillStyle='#fde68a';for(let r=0;r<3;r++)for(let c=0;c<2;c++)g.fillRect(bx+bw*.2+c*bw*.4,h*.62-bh+bh*.12+r*bh*.28,bw*.18,bh*.14)}}
  else if(bg==='kantor'){g.fillStyle='#e8f1fb';g.fillRect(w*.08,h*.12,w*.3,h*.22);g.strokeStyle='#335c8c';g.lineWidth=w*.01;g.strokeRect(w*.08,h*.12,w*.3,h*.22);g.beginPath();g.moveTo(w*.23,h*.12);g.lineTo(w*.23,h*.34);g.moveTo(w*.08,h*.23);g.lineTo(w*.38,h*.23);g.stroke();g.fillStyle='#f59e0b';g.fillRect(w*.7,h*.14,w*.2,h*.16);g.fillStyle='#fff';g.fillRect(w*.73,h*.17,w*.14,h*.1)}
  else{g.fillStyle='rgba(255,255,255,.18)';for(let k=0;k<6;k++){g.beginPath();g.arc((k*163+t*20)%(w+120)-60,h*(.1+(k%4)*.13),w*(.05+(k%3)*.03),0,7);g.fill()}}
 }
 toonChar(g,P,cx,cy,R,t,mo,emo,ease){
  cy+=(1-ease)*R*3+Math.sin(t*2.2)*R*.03;const ol='#1b1b1b',tilt=Math.sin(t*1.3)*.04+(emo==='sedih'?.1:0)+(emo==='mikir'?-.09:0);
  g.lineJoin='round';g.lineCap='round';g.strokeStyle=ol;g.lineWidth=R*.07;
  g.fillStyle=P.col;g.beginPath();g.roundRect(cx-R*1.3,cy+R*.85,R*2.6,R*2.8,R*.6);g.fill();g.stroke();
  if(P.acc==='tie'){g.fillStyle='#e11d48';g.beginPath();g.moveTo(cx,cy+R*1.05);g.lineTo(cx+R*.2,cy+R*1.5);g.lineTo(cx,cy+R*2.2);g.lineTo(cx-R*.2,cy+R*1.5);g.closePath();g.fill();g.stroke()}
  g.fillStyle=SK;g.fillRect(cx-R*.26,cy+R*.65,R*.52,R*.4);
  g.save();g.translate(cx,cy+R*.5);g.rotate(tilt);g.translate(0,-R*.5);
  if(P.hj){g.fillStyle=P.col;g.beginPath();g.arc(0,0,R*1.17,0,7);g.fill();g.stroke();g.beginPath();g.ellipse(0,R*1.1,R*1.2,R*.5,0,0,7);g.fill();g.fillStyle=SK;g.beginPath();g.ellipse(0,R*.04,R*.84,R*.94,0,0,7);g.fill();g.stroke()}
  else{g.fillStyle=SK;g.beginPath();g.arc(0,0,R,0,7);g.fill();g.stroke();g.fillStyle=P.hair||'#222';g.beginPath();g.arc(0,-R*.1,R*1.06,Math.PI,0);g.closePath();g.fill();g.stroke();g.beginPath();g.moveTo(-R*.9,-R*.12);g.quadraticCurveTo(-R*.2,-R*.5,R*.55,-R*.1);g.quadraticCurveTo(R*.2,-R*.4,-R*.9,-R*.12);g.fill()}
  const ex=R*.4,ey=-R*.02,bl=(t%3.6)<.12?.1:1,big=emo==='kaget';
  if(big){g.fillStyle='#fff';[-1,1].forEach(d=>{g.beginPath();g.ellipse(d*ex,ey,R*.2,R*.26,0,0,7);g.fill();g.lineWidth=R*.05;g.stroke()});g.fillStyle=ol;[-1,1].forEach(d=>{g.beginPath();g.arc(d*ex,ey,R*.07,0,7);g.fill()})}
  else{g.fillStyle=ol;[-1,1].forEach(d=>{g.beginPath();g.ellipse(d*ex,ey,R*.1,R*.15*bl,0,0,7);g.fill()})}
  g.lineWidth=R*.07;const inn=emo==='sedih'?R*.13:emo==='marah'?-R*.13:0;
  [-1,1].forEach(d=>{const by=ey-R*.32-(big?R*.2:0)-(emo==='mikir'&&d>0?R*.1:0)-(mo>.4?R*.04:0);g.beginPath();g.moveTo(d*ex+d*R*.2,by);g.lineTo(d*ex-d*R*.2,by-inn);g.stroke()});
  if(emo==='senang'){g.fillStyle='rgba(255,90,90,.35)';[-1,1].forEach(d=>{g.beginPath();g.arc(d*R*.62,R*.3,R*.15,0,7);g.fill()})}
  const my=R*.5;g.lineWidth=R*.07;
  if(mo>.12){g.fillStyle='#7a1f2b';g.beginPath();g.ellipse(0,my,R*(big?.17:.24),R*(.05+.24*mo),0,0,7);g.fill();g.stroke();if(mo>.45){g.fillStyle='#f48fa0';g.beginPath();g.ellipse(0,my+R*.09*mo,R*.12,R*.07*mo,0,0,7);g.fill()}}
  else if(emo==='sedih'){g.beginPath();g.arc(0,my+R*.2,R*.2,Math.PI*1.15,Math.PI*1.85);g.stroke()}
  else if(emo==='marah'){g.beginPath();g.moveTo(-R*.2,my+R*.05);g.lineTo(R*.2,my+R*.05);g.stroke()}
  else if(big){g.beginPath();g.ellipse(0,my+R*.05,R*.1,R*.14,0,0,7);g.stroke()}
  else{g.beginPath();g.arc(0,my-R*.12,R*(emo==='senang'?.3:.2),.2,Math.PI-.2);g.stroke()}
  if(P.acc==='glasses'){g.lineWidth=R*.06;[-1,1].forEach(d=>{g.beginPath();g.arc(d*ex,ey,R*.28,0,7);g.stroke()});g.beginPath();g.moveTo(-R*.12,ey);g.lineTo(R*.12,ey);g.stroke()}
  if(P.acc==='cap'){g.fillStyle='#fff';g.beginPath();g.arc(0,-R*.3,R*1.06,Math.PI,0);g.closePath();g.fill();g.stroke();g.fillRect(0,-R*.38,R*1.3,R*.16)}
  if(P.acc==='beret'){g.fillStyle='#111';g.beginPath();g.ellipse(-R*.15,-R*.95,R*1.1,R*.38,-.15,0,7);g.fill()}
  if(emo==='sedih'){g.fillStyle='#5ab4f0';const f=(t*.9)%1;g.beginPath();g.ellipse(ex*1.1,ey+R*.2+f*R*.7,R*.07,R*.11,0,0,7);g.fill()}
  if(emo==='kaget'){g.fillStyle='#7dd3fc';g.beginPath();g.ellipse(R*.95,-R*.6+Math.sin(t*6)*R*.04,R*.09,R*.15,.3,0,7);g.fill()}
  if(emo==='marah'){g.strokeStyle='#e11d48';g.lineWidth=R*.07;const ax=R*.8,ay=-R*.8;g.beginPath();g.moveTo(ax-R*.14,ay);g.lineTo(ax+R*.14,ay);g.moveTo(ax,ay-R*.14);g.lineTo(ax,ay+R*.14);g.stroke()}
  g.restore();
  if(emo==='senang')for(let k=0;k<3;k++)this.sparkle(g,cx+Math.cos(t*2+k*2.1)*R*1.7,cy-R*.4+Math.sin(t*2+k*2.1)*R*.8,R*.16,.9);
 }
 toonScene(g,s,P,i,p,el,t,mo,side){
  const{w,h}=this,T=s.toon,C=TOON[T.bg]||TOON.kamar,e=Math.min(1,el/.45),ease=1-Math.pow(1-e,3),z=1+.06*p,R=w*.15,cx=w*(side>0?.4:.6),cy=h*.5,desk=h*.74,typing=T.bg==='kamar'||T.bg==='kantor';
  g.save();g.translate(w/2,h/2);g.scale(z,z);g.translate(-w/2+(p-.5)*-side*w*.025,-h/2);
  g.fillStyle=C.wall;g.fillRect(-w*.1,-h*.1,w*1.2,h*.72);g.fillStyle=C.wall2;g.fillRect(-w*.1,h*.5,w*1.2,h*.12);g.fillStyle=C.floor;g.fillRect(-w*.1,h*.62,w*1.2,h*.6);
  this.toonDecor(g,T.bg,w,h,t);
  this.toonChar(g,P,cx,cy,R,t,mo,T.emo,ease);
  g.fillStyle=C.desk;g.fillRect(-w*.1,desk,w*1.2,h*.5);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(-w*.1,desk,w*1.2,h*.012);g.strokeStyle='#1b1b1b';g.lineWidth=w*.006;g.beginPath();g.moveTo(-w*.1,desk);g.lineTo(w*1.1,desk);g.stroke();
  if(typing){const lx=cx+(side>0?R*1.6:-R*1.6);g.fillStyle='#d4d4d8';g.beginPath();g.roundRect(cx-R*.9,desk-h*.014,R*1.8,h*.018,6);g.fill();g.stroke();g.fillStyle='#c7c7cf';g.beginPath();g.roundRect(lx-R*.5,desk-R*.9,R,R*.9,8);g.fill();g.stroke();g.fillStyle='#d9534a';g.beginPath();g.roundRect(cx+(side>0?-R*1.9:R*1.5),desk-R*.45,R*.4,R*.45,6);g.fill();g.stroke()}
  g.strokeStyle='#1b1b1b';g.lineWidth=R*.07;g.lineCap='round';
  [-1,1].forEach(d=>{const sx=cx+d*R*1.15,sy=cy+R*1.5,wave=!typing&&d===side,hx=wave?sx+d*R*.7:cx+d*R*.5+(typing?Math.sin(t*14+d)*R*.05:0),hy=wave?sy-R*.9+Math.sin(t*5)*R*.3:desk-R*.05-(typing?Math.abs(Math.sin(t*14+d*2))*R*.1:0)-(mo>.5&&!typing?R*.1:0);
   g.strokeStyle='#1b1b1b';g.lineWidth=R*.46;g.beginPath();g.moveTo(sx,sy);g.lineTo(hx,hy);g.stroke();g.strokeStyle=P.col;g.lineWidth=R*.34;g.beginPath();g.moveTo(sx,sy);g.lineTo(hx,hy);g.stroke();g.fillStyle=SK;g.strokeStyle='#1b1b1b';g.lineWidth=R*.05;g.beginPath();g.arc(hx,hy,R*.2,0,7);g.fill();g.stroke()});
  g.restore();
  if(T.prop){const pe=Math.min(1,Math.max(0,(el-.25)/.4)),sc=(1-Math.pow(1-pe,3))*(1+.07*Math.sin(t*4));g.save();g.translate(w/2,h*.34);g.scale(sc,sc);g.font=`${w*.2}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(T.prop,0,0);g.restore();g.textBaseline='alphabetic'}
 }
 music(ctx,dst,t0,total,mood){const M=MOODS[mood];if(!M)return;const mg=ctx.createGain();mg.gain.setValueAtTime(.11,t0);mg.gain.setValueAtTime(.11,t0+Math.max(.1,total-2));mg.gain.linearRampToValueAtTime(0,t0+total);mg.connect(dst);
  const step=60/M.bpm/2;
  for(let i=0,t=0;t<total;i++,t+=step){const lead=M.root*2*Math.pow(2,M.sc[(i*3+(i>>2))%M.sc.length]/12),notes=[[lead,'triangle',.5]];if(i%4==0)notes.push([M.root/2*Math.pow(2,M.sc[(i>>2)%M.sc.length]/12),'sine',1]);
   notes.forEach(([f,ty,v])=>{if(ty=='triangle'&&i%3==2)return;const o=ctx.createOscillator(),e=ctx.createGain();o.type=ty;o.frequency.value=f;const a=t0+t;e.gain.setValueAtTime(0,a);e.gain.linearRampToValueAtTime(v,a+.02);e.gain.exponentialRampToValueAtTime(.001,a+step*(ty=='sine'?3.5:1.6));o.connect(e);e.connect(mg);o.start(a);o.stop(a+step*3.6)})}}
 async render(scenes,onP,opt={}){
  this.opt=opt;
  const{w,h}=this,cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');g.imageSmoothingQuality='high';
  // Pakai ulang AudioContext dari AIPipeline agar tidak terkunci (suspended) di Safari iOS/iPadOS
  const shared=window.AIPipeline&&typeof AIPipeline.audioCtx==='function'?AIPipeline.audioCtx():null;
  const ctx=shared||new (window.AudioContext||window.webkitAudioContext)();
  const ownCtx=!shared;
  if(ctx.state==='suspended'){try{await Promise.race([ctx.resume(),new Promise(r=>setTimeout(r,800))])}catch(e){}}
  const dst=ctx.createMediaStreamDestination();
  const durs=scenes.map(s=>window.sceneDur(s)),total=durs.reduce((a,b)=>a+b,0);
  // Frame dikirim manual tiap 33 ms (30 fps tetap) supaya jarak antar frame rata -> tidak patah di editor TikTok/CapCut
  const manual=typeof CanvasCaptureMediaStreamTrack!=='undefined'&&!!CanvasCaptureMediaStreamTrack.prototype.requestFrame;
  const st=cv.captureStream(manual?0:30),vt=st.getVideoTracks()[0];
  // Utamakan H.264 (avc1) karena satu-satunya codec yang mulus di editor TikTok; 'video/mp4' polos bisa berisi VP9/AV1 yang patah-patah
  const mt=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4;codecs=avc1.4D401E,mp4a.40.2','video/mp4;codecs=avc1.64001F,mp4a.40.2','video/mp4;codecs=avc1,mp4a.40.2','video/mp4;codecs=avc1.42E01E','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m));
  if(!mt)throw new Error('Browser tidak mendukung MediaRecorder');
  dst.stream.getAudioTracks().forEach(t=>st.addTrack(t));
  let rc;
  try{rc=new MediaRecorder(st,{mimeType:mt,videoBitsPerSecond:6e6,audioBitsPerSecond:128000,videoKeyFrameIntervalDuration:1000})}
  catch(e){try{rc=new MediaRecorder(st,{mimeType:mt,videoBitsPerSecond:6e6})}catch(e2){rc=new MediaRecorder(st,{mimeType:mt})}}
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
  let cur=-1,lastDraw=0;
  await new Promise(res=>{const f=()=>{
   const e=useAudioClock?(ctx.currentTime-t0):((performance.now()-perfT0)/1000);
   if(e>=total)return res();
   const now=performance.now();if(manual&&now-lastDraw<29){requestAnimationFrame(f);return}lastDraw=now;
   if(e>=0){let i=0,a=0;while(i<scenes.length-1&&e>=a+durs[i]){a+=durs[i];i++}
    if(i!==cur){if(cur>=0&&scenes[cur].clip)scenes[cur].clip.pause();cur=i;const c=scenes[i].clip;if(c){c.currentTime=scenes[i].clipStart||0;c.play().catch(()=>{})}}
    this.draw(g,scenes[i],i,scenes.length,(e-a)/durs[i],e-a,e)}
   if(manual&&vt&&vt.requestFrame)vt.requestFrame();
   onP&&onP(Math.min(99,Math.max(0,e/total*100|0)));
   requestAnimationFrame(f)};f()});
  await new Promise(r=>setTimeout(r,400));
  if(manual&&vt&&vt.requestFrame)vt.requestFrame();
  scenes.forEach(s=>s.clip&&s.clip.pause());
  rc.stop();await stopped;
  st.getTracks().forEach(t=>t.stop());
  if(ownCtx&&ctx.state!=='closed')ctx.close();
  const real=rc.mimeType||mt,ext=real.includes('mp4')?'mp4':'webm',blob=new Blob(ch,{type:real.split(';')[0]});try{blob.codec=real}catch(e){}return{blob,ext}}
}
window.VideoRenderer=VideoRenderer;window.PRESENTERS=PRESENTERS;
