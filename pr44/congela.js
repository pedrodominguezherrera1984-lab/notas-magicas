// solo vista previa: congela la clase en un momento. l=lección p=paso e=escena n=notas tocadas b=brilla r=pulso mal=1 fin=1 v=vista
(()=>{const q=new URLSearchParams(location.search),m=new Map();const n=(k)=>q.has(k)?+q.get(k):null;
Object.defineProperty(window,'localStorage',{value:{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}});
Object.defineProperty(window,'sessionStorage',{value:window.localStorage});
m.set('nm:progreso',JSON.stringify({avatar:'p1',estrellas:{},objetivos:{}}));m.set('nm:sinc','{"ok":true}');
Object.defineProperty(window,'speechSynthesis',{value:undefined});
let T=1000,Q=[],id=0;performance.now=()=>T;const st=window.setTimeout.bind(window),ra=window.requestAnimationFrame.bind(window);let cuadro=null;
window.requestAnimationFrame=f=>{cuadro=f;return 1};
window.setTimeout=(f,ms)=>{Q.push({id:++id,f,at:T+(ms||0)});return id};window.clearTimeout=i=>{Q=Q.filter(x=>x.id!==i)};
const corre=(hasta)=>{for(let k=0;k<3000;k++){if(hasta())return;Q.sort((a,b)=>a.at-b.at);const x=Q.shift();if(!x)return;T=Math.max(T,x.at);x.f()}};
const hazlo=async()=>{const {TODOS_LOS_PASOS,LECCIONES}=await import('./js/leccion.js');const l=n('l')||0,p=n('p')||0,est={};LECCIONES.forEach((L,i)=>L.pasos.forEach((x,j)=>{if(i<l||(i===l&&j<p))est[x.id]=3}));
const a=window.notasMagicas,E=a.estado;E.progreso.estrellas=est;
if(q.get('v')){if(q.get('v')==='sinc'){E.sinc.ok=false;a.accion('aprender');E.mic='escuchando';E.sinc.oida=q.get('o')||'';if(q.get('o'))E.sinc.ayuda='otra';a.render()}else a.render();return}
E.sinc.sesion=true;E.mic='escuchando';E.micPermitido=true;a.accion('aprender');const s=()=>E.sesion;
if(n('e')!=null){corre(()=>s().demo&&s().demo.i===n('e'));return}
if(q.get('rep')){s().repite={aciertos:3,total:8};a.render();return}if(q.get('listo'))return;
corre(()=>s().fase!=='intro'&&s().fase!=='listo');
if(s().fase==='tocar'){for(let i=0;i<(n('n')||0);i++)a.entrada(s().leccion.notaEsperada.p);if(q.get('mal')){const o=window.pAM;a.oir?a.oir(q.get('mal')):a.entrada(q.get('mal'))}}
if(s().fase==='ritmo'&&n('r')!=null){const R=s().ritmo;for(let i=0;i<R.inicios.length;i++){const t=R.inicios[i];if(t<=R.t0+n('r')*R.pulsoMs){T=t+270;a.tick();a.entrada(R.notas[i].p)}}T=R.t0+n('r')*R.pulsoMs;a.tick()}
const css=document.createElement('style');css.textContent='.t-bl.on::after,.t-bl.otra::after{animation:none!important;opacity:.75!important}.nombre-tecla{display:none}';if(q.get('luz')){document.head.append(css);}
if(q.get('apaga'))document.querySelectorAll('.t-bl.on,.t-bl.mal').forEach(e=>e.classList.remove('on','otra','mal'));
};
window.addEventListener('load',()=>st(hazlo,300));})();
