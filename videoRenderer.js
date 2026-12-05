/* videoRenderer.js v2 - gambar + narasi + subtitle + musik latar -> MP4 (atau WebM kalau browser belum bisa MP4)
   const {blob,ext}=await new VideoRenderer().render([{text,img,buf}], persen=>{}, {mood:'santai'}) */
const MOODS={santai:{bpm:84,sc:[0,2,4,7,9],root:220},semangat:{bpm:122,sc:[0,2,4,7,9],root:261.6},tenang:{bpm:64,sc:[0,3,5,7,10],root:196},tanpa:null};
class VideoRenderer{
 constructor(w=540,h=960){this.w=w;this.h=h}
 wrap(g,t,mw){const ws=t.split(' ');let l='';const ls=[];ws.forEach(w=>{const n=l?l+' '+w:w;if(g.measureText(n).width>mw&&l){ls.push(l);l=w}else l=n});ls.push(l);return ls}
 draw(g,s,i,n,p,el){const{w,h}=this;
  if(s.img){const z=1+.1*p,r=Math.max(w/s.img.width,h/s.img.height)*z,iw=s.img.width*r,ih=s.img.height*r;g.drawImage(s.img,(w-iw)/2,(h-ih)/2,iw,ih)}
  else{const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,['#ff7a3d','#6a5acd','#0ea5e9','#ec4899','#16a34a'][i%5]);gr.addColorStop(1,'#222');g.fillStyle=gr;g.fillRect(0,0,w,h)}
  const bg=g.createLinearGradient(0,h*.55,0,h);bg.addColorStop(0,'rgba(0,0,0,0)');bg.addColorStop(1,'rgba(0,0,0,.75)');g.fillStyle=bg;g.fillRect(0,h*.55,w,h*.45);
  g.font=`bold ${w*.058}px system-ui, sans-serif`;g.textAlign='center';g.lineWidth=6;g.strokeStyle='rgba(0,0,0,.8)';g.fillStyle='#fff';
  const shown=s.text.slice(0,Math.ceil(s.text.length*Math.min(1,p*2.4))),full=this.wrap(g,s.text,w*.84).length,ls=this.wrap(g,shown,w*.84),y0=h*.78-(full-1)*w*.04;
  ls.forEach((l,k)=>{g.strokeText(l,w/2,y0+k*w*.08);g.fillText(l,w/2,y0+k*w*.08)});
  g.fillStyle='rgba(255,255,255,.85)';g.fillRect(0,h-6,w*((i+p)/n),6);
  if(el<.35){g.fillStyle=`rgba(0,0,0,${1-el/.35})`;g.fillRect(0,0,w,h)}}
 music(ctx,dst,t0,total,mood){const M=MOODS[mood];if(!M)return;const mg=ctx.createGain();mg.gain.setValueAtTime(.11,t0);mg.gain.setValueAtTime(.11,t0+total-2);mg.gain.linearRampToValueAtTime(0,t0+total);mg.connect(dst);
  const step=60/M.bpm/2;
  for(let i=0,t=0;t<total;i++,t+=step){const lead=M.root*2*Math.pow(2,M.sc[(i*3+(i>>2))%M.sc.length]/12),notes=[[lead,'triangle',.5]];if(i%4==0)notes.push([M.root/2*Math.pow(2,M.sc[(i>>2)%M.sc.length]/12),'sine',1]);
   notes.forEach(([f,ty,v])=>{if(ty=='triangle'&&i%3==2)return;const o=ctx.createOscillator(),e=ctx.createGain();o.type=ty;o.frequency.value=f;const a=t0+t;e.gain.setValueAtTime(0,a);e.gain.linearRampToValueAtTime(v,a+.02);e.gain.exponentialRampToValueAtTime(.001,a+step*(ty=='sine'?3.5:1.6));o.connect(e);e.connect(mg);o.start(a);o.stop(a+step*3.6)})}}
 async render(scenes,onP,opt={}){
  const{w,h}=this,cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');
  const ctx=new (window.AudioContext||window.webkitAudioContext)(),dst=ctx.createMediaStreamDestination();
  const durs=scenes.map(s=>s.buf?s.buf.duration+.7:4),total=durs.reduce((a,b)=>a+b,0);
  const st=cv.captureStream(30);
  const mt=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m));
  if(!mt)throw new Error('Browser tidak mendukung MediaRecorder');
  dst.stream.getAudioTracks().forEach(t=>st.addTrack(t));
  const rc=new MediaRecorder(st,{mimeType:mt,videoBitsPerSecond:4e6}),ch=[];rc.ondataavailable=e=>e.data.size&&ch.push(e.data);
  const stopped=new Promise(r=>rc.onstop=r);await ctx.resume();rc.start(250);
  const t0=ctx.currentTime+.3;this.music(ctx,dst,t0,total,opt.mood);
  let acc=0;scenes.forEach((s,i)=>{if(s.buf){const b=ctx.createBufferSource();b.buffer=s.buf;b.connect(dst);b.start(t0+acc+.2)}acc+=durs[i]});
  await new Promise(res=>{const f=()=>{const e=ctx.currentTime-t0;if(e>=total)return res();if(e>=0){let i=0,a=0;while(i<scenes.length-1&&e>=a+durs[i]){a+=durs[i];i++}this.draw(g,scenes[i],i,scenes.length,(e-a)/durs[i],e-a)}onP&&onP(Math.min(99,e/total*100|0));requestAnimationFrame(f)};f()});
  await new Promise(r=>setTimeout(r,400));rc.stop();await stopped;ctx.close();
  const ext=mt.includes('mp4')?'mp4':'webm';return{blob:new Blob(ch,{type:mt.split(';')[0]}),ext}}
}
window.VideoRenderer=VideoRenderer;
