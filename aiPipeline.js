/* aiPipeline.js v3.3 (+ AIRouter: penyedia & API key per karakter, cadangan otomatis; AI gratis tetap jadi cadangan terakhir)
   Ide (Rida) -> Naskah (Ayi) -> Storyboard (Sarmain) -> Gambar (Ikhsan/Pollinations) -> Suara (Syifa/Puter.js) */
const CFG={
 textUrl:'https://text.pollinations.ai/',
 imgUrl:'https://image.pollinations.ai/prompt/',
 imgW:720,imgH:1280,imgTimeout:60000,imgTries:3,scenes:5
};
const STYLES={'Kartun 3D':'cartoon 3d illustration, vibrant colors, no text','Anime':'anime style illustration, vivid colors, no text','Realistis':'cinematic realistic photo, dramatic lighting, no text','Flat minimalis':'flat vector illustration, clean minimal shapes, no text'};
const AIPipeline={
 ctx:null,
 audioCtx(){
  if(!this.ctx)this.ctx=new (window.AudioContext||window.webkitAudioContext)();
  if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
  return this.ctx;
 },
 async chat(prompt,role='allfin'){
  if(window.AIRouter){const r=await AIRouter.text(role,prompt);if(r)return r;if(!AIRouter.freeAllowed(role,'text'))return null}
  try{if(window.puter){const r=await puter.ai.chat(prompt);const t=typeof r==='string'?r:(r?.message?.content?.[0]?.text??r?.message?.content??r?.text);if(t)return String(t)}}catch(e){console.warn('puter chat gagal',e)}
  try{const r=await fetch(CFG.textUrl+encodeURIComponent(prompt));if(r.ok)return await r.text()}catch(e){console.warn('pollinations text gagal',e)}
  return null},
 parse(t){try{const m=t.match(/\[[\s\S]*\]/);const a=JSON.parse(m[0]);return Array.isArray(a)&&a.length?a:null}catch(e){return null}},
 async ideas(topic){
  const a=this.parse(await this.chat(`Beri 5 judul ide video pendek berbahasa Indonesia tentang "${topic}". Balas HANYA array JSON berisi 5 string.`,'rida')||'');
  return (a||[`5 fakta mengejutkan tentang ${topic}`,`Kesalahan pemula soal ${topic}`,`Cara mudah mulai ${topic} dalam sehari`,`Mitos vs fakta ${topic}`,`Kisah sukses di balik ${topic}`]).map(String).slice(0,5)},
 async script(idea,topic=''){
  const a=this.parse(await this.chat(`Tulis naskah narasi video pendek ${CFG.scenes} adegan berjudul "${idea}" dalam bahasa Indonesia santai. Tiap adegan 1-2 kalimat pendek. Balas HANYA array JSON berisi ${CFG.scenes} string.`,'ayi')||'');
  return (a||[`Pernah kepikiran soal ${topic||idea}? Ini yang jarang dibahas.`,`${idea}. Kita mulai dari dasarnya.`,'Banyak orang salah di bagian awal, jadi perhatikan baik-baik.','Mulai dari langkah kecil dan lakukan konsisten setiap hari.','Kalau bermanfaat, simpan dan bagikan ke temanmu!']).map(String)},
 async revise(scenes,ins){
  const a=this.parse(await this.chat(`Revisi naskah video ini sesuai instruksi "${ins}". Naskah: ${JSON.stringify(scenes)}. Balas HANYA array JSON string, satu per adegan.`,'nurma')||'');
  return a?a.map(String):null},
 async reviseScene(text,ins){
  const t=await this.chat(`Tulis ulang narasi satu adegan video ini sesuai instruksi "${ins}". Narasi: "${text}". Balas HANYA teks narasi barunya, 1-2 kalimat.`,'nurma');
  return t?t.trim().replace(/^["'\[]+|["'\]]+$/g,''):null},
 async storyboard(texts,ctx=''){
  const q=`Kamu sutradara video pendek. Topik video: "${ctx}". Untuk TIAP adegan narasi di bawah, tulis satu prompt gambar dalam bahasa Inggris (20-35 kata) yang menggambarkan PERSIS apa yang diceritakan narasi itu: subjek utama, tempat, suasana, sudut kamera. Jaga dunia visual dan tokoh tetap konsisten antar adegan. Tanpa teks, tanpa logo, tanpa watermark. Narasi: ${JSON.stringify(texts)}. Balas HANYA array JSON berisi ${texts.length} string.`;
  let a=null;for(let k=0;k<2&&!a;k++)a=this.parse(await this.chat(q,'sarmain')||'');
  return texts.map((s,i)=>a&&a[i]?String(a[i]):`${ctx}, scene ${i+1} of ${texts.length}, cinematic composition, dramatic lighting`)},
 async image(prompt,style='Kartun 3D'){
  const full=`${prompt}, ${STYLES[style]||''}, vertical composition, highly detailed, sharp focus`;
  if(window.AIRouter){const im=await AIRouter.image('ikhsan',full);if(im)return im;if(!AIRouter.freeAllowed('ikhsan','skill'))return null}
  for(let k=0;k<(CFG.imgTries||1);k++){
   const im=await new Promise(res=>{const im=new Image();im.crossOrigin='anonymous';const t=setTimeout(()=>res(null),CFG.imgTimeout);
    im.onload=()=>{clearTimeout(t);res(im)};im.onerror=()=>{clearTimeout(t);res(null)};
    im.src=`${CFG.imgUrl}${encodeURIComponent(full)}?width=${CFG.imgW}&height=${CFG.imgH}&model=flux&nologo=true&seed=${Math.random()*99999|0}`});
   if(im)return im}
  return null},
 async veoPrompts(texts,style='Kartun 3D'){
  const a=this.parse(await this.chat(`Untuk tiap adegan narasi berikut, tulis satu prompt Inggris untuk membuat klip video vertikal 9:16 berdurasi 8 detik, gaya "${style}", gerakan kamera sinematik, tanpa teks di layar dan tanpa dialog. Narasi: ${JSON.stringify(texts)}. Balas HANYA array JSON string.`,'sarmain')||'');
  return texts.map((s,i)=>a&&a[i]?String(a[i]):`${s} - cinematic vertical 9:16 video, 8 seconds, ${style}, smooth camera movement, no on-screen text, no speech`)},
 async voiceOne(text,who){
  const ctx=this.audioCtx();
  const fem=window.PRESENTERS&&PRESENTERS[who]&&PRESENTERS[who].f;
  if(window.AIRouter){const b=await AIRouter.voice('syifa',text,!!fem);if(b)return b;if(!AIRouter.freeAllowed('syifa','skill'))return null}
  for(const o of [{provider:'openai',voice:fem?'nova':'onyx'},{language:'id-ID'},{}]){
   try{const au=await puter.ai.txt2speech(text,o);const ab=await (await fetch(au.src)).arrayBuffer();return await ctx.decodeAudioData(ab)}catch(e){console.warn('txt2speech',o,e)}}
  return null}
};
window.AIPipeline=AIPipeline;window.CFG=CFG;window.STYLES=STYLES;
