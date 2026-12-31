import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {read,dist} from './gestures.js';
import * as sign from './sign.js';
const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s);
const view=$('#view'), ctx=view.getContext('2d'), video=document.createElement('video');
video.playsInline=video.muted=true;
let ar=false, mode='motion', facing='user', tracker, hands=[], lastTime=-1, audio;
const t=(en,a)=>ar?a:en;
const say=(en,a)=>$('#status').textContent=t(en,a);
function beep(){audio??=new AudioContext();audio.resume();
  const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=660;
  g.gain.setValueAtTime(.06,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.15);
  o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.15)}

// 3D scene in screen pixels
const gl=new THREE.WebGLRenderer({alpha:true,antialias:true}), scene=new THREE.Scene();
const cam=new THREE.OrthographicCamera(0,1,0,-1,-2000,2000);
scene.environment=new THREE.PMREMGenerator(gl).fromScene(new RoomEnvironment()).texture;
const metal=c=>new THREE.MeshStandardMaterial({color:c,metalness:1,roughness:.18});
const art=new THREE.Group(), rings=[];
art.add(new THREE.Mesh(new THREE.TorusKnotGeometry(.45,.09,160,20),metal(0xc9a86a)));
for(let i=0;i<3;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(.8+i*.17,.012,12,100),metal(0xd5d8dc));rings.push(r);art.add(r)}
const dust=new THREE.BufferGeometry().setFromPoints(Array.from({length:navigator.hardwareConcurrency>4?600:250},
  ()=>new THREE.Vector3().randomDirection().multiplyScalar(.9+Math.random()*.6)));
const stars=new THREE.Points(dust,new THREE.PointsMaterial({color:0xf0d9a0,size:2}));
art.add(stars);scene.add(art);art.scale.setScalar(.001);
let shown=false, size=0;
function sculpt(time){
  const h=hands[0];
  if(h?.name==='open')shown=true;
  if(!h||h.name==='fist')shown=false;
  let goal=.001;
  if(shown){
    goal=h.size*(hands[1]?Math.max(.3,dist(h.palm,hands[1].palm)/view.width*3):Math.min(1.6,Math.max(.3,h.spread)));
    const c=hands[1]?{x:(h.palm.x+hands[1].palm.x)/2,y:(h.palm.y+hands[1].palm.y)/2}:h.palm;
    art.position.lerp(new THREE.Vector3(c.x,-(c.y-h.size*1.4),0),.35);
    art.rotation.z+=(-h.roll-art.rotation.z)*.25;art.rotation.y+=(h.yaw-art.rotation.y)*.25;
  }
  size+=(goal-size)*.2;art.scale.setScalar(Math.max(size,.001));art.visible=size>2;
  art.children[0].rotation.set(time*.0004,time*.0007,0);
  rings.forEach((r,i)=>r.rotation.set(time*.0006*(i+1),time*.0004,i));
  stars.rotation.y=time*.0002;
}

async function start(){
  try{
    say('Loading','جارٍ التحميل');
    video.srcObject?.getTracks().forEach(x=>x.stop());
    video.srcObject=await navigator.mediaDevices.getUserMedia({video:{facingMode:facing,width:{ideal:1280},height:{ideal:720}}});
    await video.play();$('#start').hidden=true;
  }catch(e){return say(e.name==='NotAllowedError'?'Camera blocked. Allow it in browser settings.':'No camera. Use HTTPS and close other camera apps.',
    e.name==='NotAllowedError'?'الكاميرا محظورة. اسمح بها من إعدادات المتصفح.':'تعذر فتح الكاميرا. استخدم HTTPS وأغلق التطبيقات الأخرى.')}
  try{
    if(!tracker){
      const v=await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
      const files=await v.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
      const make=delegate=>v.HandLandmarker.createFromOptions(files,{numHands:2,runningMode:'VIDEO',baseOptions:{delegate,
        modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'}});
      tracker=await make('GPU').catch(()=>make('CPU'));
    }
    say('Camera on','الكاميرا تعمل');
  }catch{say('Tracking failed to load. Check the connection and reload.','تعذر تحميل التتبع. تحقق من الاتصال وأعد التحميل.')}
}

const BONES='0-1-2-3-4 0-5-6-7-8 9-10-11-12 13-14-15-16 0-17-18-19-20 5-9-13-17'.split(' ').map(s=>s.split('-'));
function detect(now){
  if(!tracker||video.currentTime===lastTime)return;
  lastTime=video.currentTime;
  const W=view.width,H=view.height,vw=video.videoWidth,vh=video.videoHeight,s=Math.max(W/vw,H/vh);
  hands=tracker.detectForVideo(video,now).landmarks.map(l=>read(l.map(q=>({
    x:(facing==='user'?1-q.x:q.x)*vw*s+(W-vw*s)/2, y:q.y*vh*s+(H-vh*s)/2,z:q.z})),+$('#sens').value));
  control();record();
}
let pinched=false, lastY=null, zoomFrom=null, zoom=1, cx=0, cy=0;
function control(){
  const h=hands[0], cur=$('#cursor');
  cur.hidden=mode!=='control'||!h;
  if(cur.hidden){pinched=false;lastY=zoomFrom=null;return}
  const d=devicePixelRatio, tip=h.p[8];
  cx+=(tip.x/d-cx)*.45;cy+=(tip.y/d-cy)*.45;
  cur.style.left=cx+'px';cur.style.top=cy+'px';cur.style.background=h.name==='pinch'?'#c9a86a':'';
  const both=hands[1]&&h.name==='pinch'&&hands[1].name==='pinch';
  if(both){const gap=dist(h.palm,hands[1].palm);zoomFrom??=gap/zoom;
    zoom=Math.min(2,Math.max(.6,gap/zoomFrom));$('#card').style.zoom=zoom}
  else zoomFrom=null;
  if(h.name==='pinch'&&!pinched&&!both){document.elementFromPoint(cx,cy)?.closest('button')?.click();beep()}
  pinched=h.name==='pinch';
  if(h.name==='two'){if(lastY!==null)$('#list').scrollTop+=(lastY-cy)*2;lastY=cy}else lastY=null;
}

let take=null;
function record(){
  if(take&&hands[0]){const o=[...hands].sort((a,b)=>a.p[0].x-b.p[0].x)[0];
    take.push({v:sign.frame(hands),x:o.p[0].x,y:o.p[0].y,size:o.size})}
}
function capture(done){
  if(!tracker)return say('Start the camera first','شغّل الكاميرا أولاً');
  if(take)return;
  take=[];$('#result').textContent=t('Move now (2 seconds)','تحرّك الآن (ثانيتان)');
  setTimeout(()=>{const s=take;take=null;
    if(s.length<10)return $('#result').textContent=t('Hands not seen clearly. Try again.','لم تظهر اليدان بوضوح. أعد المحاولة.');
    done(sign.sequence(s))},2000);
}
$('#rec').onclick=()=>{
  const [meaning,region,source]=['#meaning','#region','#source'].map(i=>$(i).value.trim());
  if(!meaning||!source)return $('#result').textContent=t('Enter a meaning and a source first.','أدخل المعنى والمصدر أولاً.');
  capture(seq=>{const all=sign.load();all.push({meaning,region,source,seq,date:new Date().toISOString()});
    try{sign.store(all);$('#result').textContent=t('Saved: ','حُفظ: ')+meaning}
    catch{$('#result').textContent=t('Storage is full. Export, then delete.','الذاكرة ممتلئة. صدّر ثم احذف.')}});
};
let answer='';
$('#match').onclick=()=>{answer='';capture(seq=>{
  const best=sign.load().map(e=>({...e,d:sign.dtw(seq,e.seq)})).sort((a,b)=>a.d-b.d)[0];
  if(!best)return $('#result').textContent=t('No examples yet.','لا توجد أمثلة بعد.');
  const score=Math.round(100*Math.exp(-best.d));
  answer=score>=70?best.meaning:'';
  $('#result').textContent=answer?`${answer} (${t('similarity','التشابه')} ${score}%)`:t('Not sure. No close example.','غير متأكد. لا يوجد مثال قريب.');
})};
$('#speak').onclick=()=>{if(!answer)return $('#result').textContent=t('Match a movement first.','طابِق حركة أولاً.');
  const u=new SpeechSynthesisUtterance(answer);u.lang='ar';speechSynthesis.speak(u)};
$('#listen').onclick=()=>{
  const R=window.SpeechRecognition||window.webkitSpeechRecognition, out=$('#heard');
  if(!R)return out.textContent=t('This browser has no speech recognition.','المتصفح لا يدعم التعرف على الكلام.');
  if(!confirm(t('Your browser may send this audio to its speech service. Continue?','قد يرسل المتصفح الصوت إلى خدمة التعرف التابعة له. متابعة؟')))return;
  const r=new R();r.lang='ar';r.onresult=e=>out.textContent=e.results[0][0].transcript;
  r.onerror=()=>out.textContent=t('Could not hear. Try again.','تعذر السماع. أعد المحاولة.');r.start();out.textContent='…';
};
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click()}
$('#export').onclick=()=>download(new Blob([JSON.stringify(sign.load())],{type:'application/json'}),'nexor-signs.json');
$('#clear').onclick=()=>{if(confirm(t('Delete all examples?','حذف كل الأمثلة؟'))){sign.store([]);$('#result').textContent=t('Deleted','تم الحذف')}};

function offer(blob,name){
  const url=URL.createObjectURL(blob), a=$('#save'), img=$('#preview');
  a.href=url;a.download=name;a.hidden=false;
  img.hidden=!blob.type.startsWith('image');if(!img.hidden)img.src=url;
}
$('#shot').onclick=()=>{if(!video.videoWidth)return say('Start the camera first','شغّل الكاميرا أولاً');
  view.toBlob(b=>offer(b,'nexor-air.png'));beep()};
let rec;
$('#video').onclick=()=>{
  if(rec?.state==='recording')return rec.stop();
  if(!video.videoWidth||!window.MediaRecorder)return say('Recording unavailable','التسجيل غير متاح');
  const chunks=[];rec=new MediaRecorder(view.captureStream(30));
  rec.ondataavailable=e=>chunks.push(e.data);
  rec.onstop=()=>{offer(new Blob(chunks,{type:rec.mimeType}),'nexor-air.'+(rec.mimeType.includes('mp4')?'mp4':'webm'));$('#video').textContent=t('Record video','تسجيل فيديو')};
  rec.start();$('#video').textContent=t('Stop recording','إيقاف التسجيل');
};
$('#start').onclick=start;
$('#flip').onclick=()=>{facing=facing==='user'?'environment':'user';start()};
$('#plus').onclick=()=>$('#count').textContent=+$('#count').textContent+1;
for(let i=1;i<=20;i++)$('#list').append(Object.assign(document.createElement('li'),{textContent:'NEXOR '+i}));
$$('nav button').forEach(b=>b.onclick=()=>{mode=b.dataset.go;
  $$('nav button').forEach(x=>x.classList.toggle('on',x===b));
  $$('section').forEach(s=>s.hidden=s.dataset.mode!==mode)});
$('#lang').onclick=()=>{ar=!ar;document.documentElement.dir=ar?'rtl':'ltr';document.documentElement.lang=ar?'ar':'en';
  $$('[data-en]').forEach(e=>e.textContent=ar?e.dataset.ar:e.dataset.en);$('#lang').textContent=ar?'English':'العربية'};

const NAMES={open:'كف مفتوح',fist:'قبضة',pinch:'قرص',point:'إشارة',two:'إصبعان',hand:'يد'};
function loop(now){
  const W=Math.round(innerWidth*devicePixelRatio),H=Math.round(innerHeight*devicePixelRatio);
  if(view.width!==W||view.height!==H){view.width=W;view.height=H;gl.setSize(W,H,false);
    cam.right=W;cam.bottom=-H;cam.updateProjectionMatrix()}
  if(video.videoWidth){
    detect(now);
    const s=Math.max(W/video.videoWidth,H/video.videoHeight),w=video.videoWidth*s,h=video.videoHeight*s;
    ctx.save();if(facing==='user'){ctx.translate(W,0);ctx.scale(-1,1)}
    ctx.drawImage(video,(W-w)/2,(H-h)/2,w,h);ctx.restore();
    if(mode==='motion'||mode==='studio'){sculpt(now);gl.render(scene,cam);ctx.drawImage(gl.domElement,0,0)}
    if($('#bones').checked)for(const {p} of hands){
      ctx.strokeStyle='#d5d8dccc';ctx.fillStyle='#c9a86a';ctx.lineWidth=1.5*devicePixelRatio;
      for(const c of BONES){ctx.beginPath();c.forEach(i=>ctx.lineTo(p[i].x,p[i].y));ctx.stroke()}
      for(const q of p){ctx.beginPath();ctx.arc(q.x,q.y,3*devicePixelRatio,0,7);ctx.fill()}
    }
    $('#gesture').textContent=hands.length?hands.map(h=>t(h.name,NAMES[h.name])).join(' + '):t('No hands','لا توجد يد');
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
