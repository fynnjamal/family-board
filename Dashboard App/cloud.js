/* Login dan sync. Data hanya ada dalam Firestore keluarga dan cache peranti yang sudah login; tiada data dalam fail ini. */
(function(){
'use strict';
const SDK='https://www.gstatic.com/firebasejs/13.5.1/';
const COLLS=['settings','sessions','hobbies','hobbyLog','presets','ledger','exams','goals','countdowns','important','nilam','hafazan','hafazanRec'];
let cfg=null;try{cfg=firebaseConfig;}catch(e){}
let F,U,auth,store,childName='';
const el=(t,a,...c)=>{const e=document.createElement(t);for(const k in a||{}){if(k==='text')e.textContent=a[k];else if(k==='on')e.addEventListener(a[k][0],a[k][1]);else e.setAttribute(k,a[k]);}e.append(...c);return e;};
const style=el('style',{text:`#cl{position:fixed;inset:0;z-index:50;background:#FFF7EC;color:#24264D;display:grid;place-items:center;padding:24px;overflow:auto;font:700 16px/1.4 Nunito,system-ui,sans-serif}
#cl form{background:#fff;border-radius:30px;padding:26px;width:min(400px,100%);display:flex;flex-direction:column;gap:14px;box-shadow:0 4px 0 rgba(36,38,77,.06),0 12px 28px rgba(36,38,77,.08)}
#cl h2{font:800 28px/1.1 "Baloo 2",sans-serif;margin:0;text-align:center}#cl p{margin:0;color:#55587A;text-align:center}#cl label{display:flex;flex-direction:column;gap:6px;color:#55587A;font-size:14px;font-weight:800}
#cl input{font:inherit;font-size:16px;color:#24264D;border:2px solid #EDE2D0;background:#FFF7EC;border-radius:14px;padding:12px;min-height:48px;width:100%;box-sizing:border-box}
#cl .k{flex-direction:row;align-items:center;justify-content:center;gap:10px;min-height:44px;font-size:16px;color:#24264D;cursor:pointer}#cl .k input{width:24px;height:24px;min-height:0;margin:0;padding:0;flex:none;accent-color:#7A5AD6;cursor:pointer}
#cl button{font:inherit;font-weight:800;min-height:50px;border-radius:16px;border:2px solid #9C82E8;background:#D5C5FF;color:#3D2494;cursor:pointer}#cl button:disabled{opacity:.6}#cl .e{color:#AA4019;text-align:center}#cl .e:empty{display:none}
#clbar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(20px + env(safe-area-inset-bottom,0px));z-index:60;background:#AA4019;color:#fff;font:800 15px/1.35 Nunito,system-ui,sans-serif;border-radius:16px;padding:12px 18px;max-width:calc(100vw - 32px);box-sizing:border-box}`});
document.head.append(style);
let bt=0;function bar(t){let b=document.getElementById('clbar');if(!b){b=el('div',{id:'clbar',role:'status'});document.body.append(b);}b.textContent=t;b.hidden=false;clearTimeout(bt);bt=setTimeout(()=>{b.hidden=true;},7000);}
function cover(...nodes){let c=document.getElementById('cl');if(!c){c=el('div',{id:'cl'});document.body.append(c);}c.replaceChildren(...nodes);}
function uncover(){const c=document.getElementById('cl');if(c)c.remove();}
function notice(t,s){cover(el('form',{on:['submit',e=>e.preventDefault()]},el('h2',{text:t}),el('p',{text:s})));}
const ERR={'auth/invalid-credential':'Wrong email or password.','auth/wrong-password':'Wrong email or password.','auth/user-not-found':'Wrong email or password.','auth/invalid-email':'Check the email address.','auth/too-many-requests':'Too many tries. Wait a few minutes.','auth/network-request-failed':'No internet. Connect once to log in.'};
function loginForm(){
  const em=el('input',{type:'email',autocomplete:'username',required:'',autocapitalize:'none'}),pw=el('input',{type:'password',autocomplete:'current-password',required:''});
  const keep=el('input',{type:'checkbox',checked:''});
  const err=el('div',{class:'e',role:'alert'}),go=el('button',{type:'submit',text:'Log In'});
  cover(el('form',{on:['submit',async e=>{e.preventDefault();err.textContent='';go.disabled=true;
    try{await U.setPersistence(auth,keep.checked?U.indexedDBLocalPersistence:U.browserSessionPersistence);
      await U.signInWithEmailAndPassword(auth,em.value.trim(),pw.value);
      /* minta browser jangan buang simpanan app ini bila ruang sempit */
      if(keep.checked&&navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});}catch(x){err.textContent=ERR[x&&x.code]||"Couldn't log in. Check config.js and the Firebase setup.";}
    pw.value='';go.disabled=false;}]},el('h2',{text:'Parent Log In'}),el('label',{},'Email',em),el('label',{},'Password',pw),el('label',{class:'k'},keep,'Always Logged In'),err,go));
}
/* ---------- bentuk sama macam db asal page ---------- */
/* Tulisan terus masuk cache peranti, jadi jangan tunggu server bila luar talian. Penolakan lewat tetap diberitahu. */
function settle(p){return new Promise((res,rej)=>{let done=false;const t=setTimeout(()=>{done=true;res();},navigator.onLine?2500:0);
  p.then(()=>{clearTimeout(t);res();},e=>{clearTimeout(t);if(done)bar("A change wasn't saved. Check the login and try again.");rej(e);});});}
const wrapDoc=s=>({id:s.id,exists:s.exists(),data:()=>s.data()});
const fail=cb=>e=>{if(e&&e.code==='permission-denied')bar('This account has no access to the family data.');if(cb)cb(e);};
function docApi(ref){return {id:ref.id,get:async()=>wrapDoc(await F.getDoc(ref)),set:d=>settle(F.setDoc(ref,d)),update:d=>settle(F.updateDoc(ref,d)),delete:()=>settle(F.deleteDoc(ref)),
  onSnapshot:(ok,no)=>F.onSnapshot(ref,s=>ok(wrapDoc(s)),fail(no))};}
function queryApi(q){return {orderBy:(f,d)=>queryApi(F.query(q,F.orderBy(f,d||'asc'))),limit:n=>queryApi(F.query(q,F.limit(n))),
  get:async()=>({docs:(await F.getDocs(q)).docs.map(wrapDoc)}),onSnapshot:(ok,no)=>F.onSnapshot(q,s=>ok({docs:s.docs.map(wrapDoc)}),fail(no))};}
const db={doc:p=>docApi(F.doc(store,p)),
  collection:p=>{const c=F.collection(store,p);return Object.assign(queryApi(c),{doc:id=>docApi(id?F.doc(c,id):F.doc(c)),add:async d=>{const r=F.doc(c);await settle(F.setDoc(r,d));return {id:r.id};}});}};
/* Gambar goal dikecilkan dan disimpan dalam rekod goal sendiri (dikunci sama macam data lain). */
const assets={upload:async file=>{const url=URL.createObjectURL(file);try{const im=new Image();im.src=url;await im.decode();
  const k=Math.min(1,900/Math.max(im.naturalWidth,im.naturalHeight));const c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);
  let q=.8,out=c.toDataURL('image/jpeg',q);while(out.length>400000&&q>.3){q-=.15;out=c.toDataURL('image/jpeg',q);}
  if(out.length>700000)throw new Error('too big');return {id:'inline',url:out};}finally{URL.revokeObjectURL(url);}}};
const downloads={save:async({filename,data})=>{const file=new File([data],filename,{type:data.type||'application/octet-stream'});
  if(navigator.maxTouchPoints>0&&navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file]});return;}catch(e){if(e&&e.name==='AbortError')throw {code:'declined'};}}
  const u=URL.createObjectURL(file);const a=el('a',{href:u,download:filename});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);}};
/* ---------- nama anak datang dari database, bukan dari kod ---------- */
function paintName(){document.querySelectorAll('[data-kid]').forEach(e=>{if(childName)e.textContent=e.dataset.kid.replace('{n}',childName);});}
window.kid=()=>childName;
/* ---------- backup, import, log keluar ---------- */
const account={
  email:()=>auth&&auth.currentUser?auth.currentUser.email||'':'',
  backup:async()=>{const out={app:'family-dashboard',v:1,at:Date.now(),data:{}};
    for(const c of COLLS){out.data[c]={};(await F.getDocs(F.collection(store,c))).docs.forEach(d=>{out.data[c][d.id]=d.data();});}
    const d=new Date();await downloads.save({filename:'dashboard-backup-'+d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')+'.json',data:new Blob([JSON.stringify(out)],{type:'application/json'})});},
  /* Tambah rekod yang belum ada sahaja; rekod sedia ada tak disentuh. */
  restore:async text=>{const j=JSON.parse(text);if(!j||j.app!=='family-dashboard'||!j.data)throw new Error('format');
    if(!navigator.onLine)throw new Error('offline');let add=0,skip=0,b=F.writeBatch(store),n=0;
    for(const c of COLLS){const src=j.data[c];if(!src||typeof src!=='object')continue;const have=new Set((await F.getDocsFromServer(F.collection(store,c))).docs.map(d=>d.id));
      for(const id of Object.keys(src)){if(!/^[A-Za-z0-9_-]{1,100}$/.test(id)||!src[id]||typeof src[id]!=='object')continue;if(have.has(id)){skip++;continue;}
        b.set(F.doc(store,c,id),src[id]);add++;if(++n===400){await b.commit();b=F.writeBatch(store);n=0;}}}
    if(n)await b.commit();return {add,skip};},
  /* Buang juga salinan data dalam peranti ini. */
  logout:async()=>{const sent=await Promise.race([F.waitForPendingWrites(store).then(()=>true),new Promise(r=>setTimeout(()=>r(false),5000))]);
    if(!sent)throw new Error('pending');
    await U.signOut(auth);await F.terminate(store);
    try{await F.clearIndexedDbPersistence(store);}catch(e){alert('Close other tabs of this app, then log in and log out again to clear the data on this device.');}
    try{Object.keys(localStorage).filter(k=>k.startsWith('dash.')).forEach(k=>localStorage.removeItem(k));}catch(e){}
    location.replace('index.html');}
};
const ready=(async()=>{
  if(!cfg||!cfg.apiKey||/PASTE/.test(cfg.apiKey)){notice('Almost Ready','Fill in config.js with the Firebase settings first.');return null;}
  let A;try{[A,U,F]=await Promise.all(['app','auth','firestore'].map(m=>import(SDK+'firebase-'+m+'.js')));}catch(e){notice('No Internet','Connect to the internet and open this page again.');return null;}
  const app=A.initializeApp(cfg);
  auth=U.initializeAuth(app,{persistence:[U.indexedDBLocalPersistence,U.browserLocalPersistence,U.browserSessionPersistence]});
  store=F.initializeFirestore(app,{ignoreUndefinedProperties:true,localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})});
  await new Promise(res=>{const off=U.onAuthStateChanged(auth,u=>{if(u){off();uncover();res();}else loginForm();});});
  F.onSnapshot(F.doc(store,'settings/nilam'),s=>{const n=s.exists()?String(s.data().name||'').trim():'';childName=n.split(/\s+/)[0]||'';paintName();},()=>{});
  return true;
})().catch(()=>{notice("Couldn't Start",'Check config.js, then open this page again.');return null;});
window.claude={account,use:n=>ready.then(ok=>!ok?null:n==='db'?db:n==='assets'?assets:n==='downloads'?downloads:null)};
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
