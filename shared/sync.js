// Sincronización por internet (Firebase Firestore). Si no está configurado, las apps funcionan solo en el teléfono.
const B='https://www.gstatic.com/firebasejs/10.12.2/';
const S={configured:false,ready:false,online:navigator.onLine,error:''};
const noop=()=>()=>{};
const api={status:S,pushEstado(){},addEvento(){},saveCierre(){},onEstados:noop,onEventos:noop,onCierres:noop};
window.Sync=api;
const fire=()=>window.dispatchEvent(new CustomEvent('sync-status',{detail:S}));
addEventListener('online',()=>{S.online=true;fire()});
addEventListener('offline',()=>{S.online=false;fire()});
const clean=o=>JSON.parse(JSON.stringify(o));
function err(e){S.error=(e&&(e.code||e.message))||String(e);console.warn('Sync',e);fire()}
(async()=>{
  const cfg=window.FIREBASE_CONFIG||{},T=window.TIENDA;
  if(!cfg.apiKey||/PEGA/.test(cfg.apiKey)){fire();window.dispatchEvent(new Event('sync-ready'));return}
  S.configured=true;fire();
  try{
    const [A,U,F]=await Promise.all([import(B+'firebase-app.js'),import(B+'firebase-auth.js'),import(B+'firebase-firestore.js')]);
    const app=A.initializeApp(cfg);
    let db;try{db=F.initializeFirestore(app,{localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})})}catch(e){db=F.getFirestore(app)}
    const auth=U.getAuth(app);
    await new Promise(ok=>{U.onAuthStateChanged(auth,u=>{if(u)ok()});U.signInAnonymously(auth).catch(err)});
    const P=['tiendas',T];
    api.pushEstado=o=>F.setDoc(F.doc(db,...P,'estados',(o.dev&&o.dev.id)||'caja'),{...clean(o),_c:Date.now(),_t:F.serverTimestamp()}).catch(err);
    api.addEvento=o=>F.addDoc(F.collection(db,...P,'eventos'),{...clean(o),_c:Date.now(),_t:F.serverTimestamp()}).catch(err);
    api.saveCierre=(id,o)=>F.setDoc(F.doc(db,...P,'cierres',id),{...clean(o),_c:Date.now(),_t:F.serverTimestamp()}).catch(err);
    api.onEstados=cb=>F.onSnapshot(F.collection(db,...P,'estados'),q=>cb(q.docs.map(d=>({id:d.id,...d.data()})),q.metadata),err);
    api.onEventos=(cb,n=150)=>F.onSnapshot(F.query(F.collection(db,...P,'eventos'),F.orderBy('_c','desc'),F.limit(n)),q=>cb(q.docs.map(d=>({id:d.id,...d.data()})),q.metadata),err);
    api.onCierres=cb=>F.onSnapshot(F.query(F.collection(db,...P,'cierres'),F.orderBy('_c','desc'),F.limit(200)),q=>cb(q.docs.map(d=>d.data())),err);
    S.ready=true;S.error='';fire();window.dispatchEvent(new Event('sync-ready'));
  }catch(e){err(e)}
})();
