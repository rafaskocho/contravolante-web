/* Musica y voz del copiloto. Todo lo hace el navegador en su hilo de audio: el juego solo dice que toca.
   Los ficheros se bajan cuando hacen falta y se quedan guardados: su ?v= sale de su contenido, no de la version del juego. */
window.__banda=(()=>{
const F={"menu":["38d68b9e",76.8],"carrera1":["9a0e5887",74.80519],"carrera2":["9cbf28c5",75],"alex":["7012d613",0],"dora":["fa7e310b",0]},PRE=.25,HZ={menu:24000},baja=(n,ext)=>fetch(n+ext+'?v='+F[n][0]).then(r=>{if(!r.ok)throw Error(n+' '+r.status);return r.arrayBuffer()});
/* a menos calidad de la que da el movil no se nota y ocupa la mitad */
const abre=(b,canales,hz)=>new Promise((f,g)=>{const O=window.OfflineAudioContext||window.webkitOfflineAudioContext,p=new O(canales,1,hz).decodeAudioData(b,f,g);p&&p.catch&&p.catch(g)});
/* --- musica: un solo tema descomprimido a la vez */
let quiere='',vol=1,act=null,ped=0,agacha=1;const mp3={};
const va=(g,x,seg)=>{const t=window.__ac.currentTime;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(x,t+seg)};
const calla=seg=>{if(!act)return;const a=act;act=null;va(a.g,0,seg);try{a.s.stop(window.__ac.currentTime+seg+.05)}catch(e){}a.s.onended=()=>{a.s.disconnect();a.g.disconnect();a.s.buffer=null}};
const pon=async(n,v)=>{vol=v;const a=window.__ac;if(!a)return;if(n===quiere){if(act)va(act.g,vol*agacha,.25);return}
 quiere=n;const id=++ped;calla(n?.9:1.2);if(!n)return;
 try{mp3[n]=mp3[n]||await baja(n,'.mp3');if(id!==ped)return;const b=await abre(mp3[n].slice(0),2,HZ[n]||32000);if(id!==ped)return;
  const s=a.createBufferSource(),g=a.createGain();s.buffer=b;s.loop=true;s.loopStart=PRE;s.loopEnd=PRE+F[n][1];g.gain.value=0;s.connect(g);g.connect(a.destination);s.start(0,PRE);act={s,g};va(g,vol*agacha,.5)}
 catch(e){if(id===ped)quiere='';console.warn('musica',e)}};
const baja_a=(x,seg)=>{if(x===agacha)return;agacha=x;if(act)va(act.g,vol*agacha,seg)};
/* --- voz */
const voces={};let habla=null,hasta=0,pv=0;
const trae=v=>voces[v]=voces[v]||baja(v,'.bin').then(b=>{const n=new DataView(b).getUint32(0,true);return{ix:JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),b,o:4+n}}).catch(e=>{delete voces[v];console.warn('voz',e)});
const di=async(v,k)=>{const id=++pv,q=await trae(v),a=window.__ac;if(!q||!a||id!==pv||!q.ix[k])return;const[o,n]=q.ix[k],b=await abre(q.b.slice(q.o+o,q.o+o+n),1,24000);if(id!==pv)return;
 if(habla){va(habla.g,0,.04);habla.s.stop(a.currentTime+.05)}const s=a.createBufferSource(),g=a.createGain();g.gain.value=1.5;s.buffer=b;s.connect(g);g.connect(a.destination);s.start();habla={s,g};hasta=performance.now()+b.duration*1000;baja_a(.45,.12);
 s.onended=()=>{s.disconnect();g.disconnect();if(habla&&habla.s===s){habla=null;baja_a(1,.5)}}};
return{pon,trae(v){trae(v)},di,calla(){pv++;if(habla){va(habla.g,0,.08);habla.s.stop(window.__ac.currentTime+.1)}},
 motor:()=>performance.now()<hasta?.5:1, /* mientras habla, el motor baja */
 que:()=>({quiere,suena:!!act,vol:act?act.g.gain.value:0,habla:!!habla})}})();
