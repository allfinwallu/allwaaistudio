/* aiPipeline.js - Ide (Rida) -> Naskah (Ayi) -> Storyboard (Sarmain) -> Gambar (Ikhsan/Pollinations) -> Suara (Syifa/Puter.js)
   Semua endpoint ada di CFG supaya mudah diganti kalau layanan gratis berubah. */
const CFG={
 textUrl:'https://text.pollinations.ai/',
 imgUrl:'https://image.pollinations.ai/prompt/',
 imgW:540,imgH:960,imgTimeout:40000,scenes:5,
 style:'cartoon 3d illustration, vibrant colors, vertical composition, no text'
};
const AIPipeline={
 ctx:null,
 audioCtx(){return this.ctx||(this.ctx=new (window.AudioContext||window.webkitAudioContext)())},
 async chat(prompt){
  try{if(window.puter){const r=await puter.ai.chat(prompt);const t=typeof r==='string'?r:(r?.message?.content?.[0]?.text??r?.message?.content??r?.text);if(t)return String(t)}}catch(e){console.warn('puter chat gagal',e)}
  try{const r=await fetch(CFG.textUrl+encodeURIComponent(prompt));if(r.ok)return await r.text()}catch(e){console.warn('pollinations text gagal',e)}
  return null},
 parse(t){try{const m=t.match(/\[[\s\S]*\]/);const a=JSON.parse(m[0]);return Array.isArray(a)&&a.length?a:null}catch(e){return null}},
 async ideas(topic){
  const a=this.parse(await this.chat(`Beri 5 judul ide video pendek berbahasa Indonesia tentang "${topic}". Balas HANYA array JSON berisi 5 string.`)||'');
  return (a||[`5 fakta mengejutkan tentang ${topic}`,`Kesalahan pemula soal ${topic}`,`Cara mudah mulai ${topic} dalam sehari`,`Mitos vs fakta ${topic}`,`Kisah sukses di balik ${topic}`]).map(String).slice(0,5)},
 async script(idea,topic=''){
  const a=this.parse(await this.chat(`Tulis naskah narasi video pendek ${CFG.scenes} adegan berjudul "${idea}" dalam bahasa Indonesia santai. Tiap adegan 1-2 kalimat pendek. Balas HANYA array JSON berisi ${CFG.scenes} string.`)||'');
  return (a||[`Pernah kepikiran soal ${topic||idea}? Ini yang jarang dibahas.`,`${idea}. Kita mulai dari dasarnya.`,'Banyak orang salah di bagian awal, jadi perhatikan baik-baik.','Mulai dari langkah kecil dan lakukan konsisten setiap hari.','Kalau bermanfaat, simpan dan bagikan ke temanmu!']).map(String)},
 async revise(scenes,instruction){
  const a=this.parse(await this.chat(`Revisi naskah video ini sesuai instruksi "${instruction}". Naskah: ${JSON.stringify(scenes)}. Balas HANYA array JSON string, satu per adegan.`)||'');
  return a?a.map(String):null},
 async storyboard(scenes){
  const a=this.parse(await this.chat(`Untuk tiap adegan naskah berikut, tulis prompt gambar singkat dalam bahasa Inggris (tanpa teks di gambar). Naskah: ${JSON.stringify(scenes)}. Balas HANYA array JSON string.`)||'');
  return scenes.map((s,i)=>(a&&a[i]?String(a[i]):s)+', '+CFG.style)},
 image(prompt,seed){return new Promise(res=>{const im=new Image();im.crossOrigin='anonymous';const t=setTimeout(()=>res(null),CFG.imgTimeout);
  im.onload=()=>{clearTimeout(t);res(im)};im.onerror=()=>{clearTimeout(t);res(null)};
  im.src=`${CFG.imgUrl}${encodeURIComponent(prompt)}?width=${CFG.imgW}&height=${CFG.imgH}&nologo=true&seed=${seed}`})},
 async images(sb,onP){const out=[];for(let i=0;i<sb.length;i++){onP&&onP(i+1,sb.length);out.push(await this.image(sb[i],Date.now()%9999+i))}return out},
 async voice(scenes,onP){
  const ctx=this.audioCtx(),out=[];
  for(let i=0;i<scenes.length;i++){onP&&onP(i+1,scenes.length);let buf=null;
   const tries=[{provider:'openai',voice:'nova'},{language:'id-ID'},{}];
   for(const o of tries){try{const au=await puter.ai.txt2speech(scenes[i],o);const ab=await (await fetch(au.src)).arrayBuffer();buf=await ctx.decodeAudioData(ab);break}catch(e){console.warn('txt2speech',o,e)}}
   out.push(buf)}
  return out}
};
window.AIPipeline=AIPipeline;window.CFG=CFG;
