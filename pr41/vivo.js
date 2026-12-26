// procesador limitado: cada tarea de la app (temporizadores, cuadros, oído) dura K veces lo que tardó, estilo y acomodo incluidos
(()=>{const K=+(new URLSearchParams(location.search).get('carga')||1),P=performance,ra=requestAnimationFrame.bind(window),st=setTimeout.bind(window),si=setInterval.bind(window);
const M=window.medida={lat:[],tareas:0,peorTarea:0};window.raReal=ra;window.siReal=si;
const idx=()=>{const s=window.notasMagicas?.estado?.sesion;return s&&(s.fase==='tocar'?'t'+s.leccion.pasoIndice+'-'+s.leccion.notaIndice:s.fase==='ritmo'&&s.ritmo?'r'+s.ritmo.aciertos.size:null)};
const lenta=f=>function(...a){const a0=idx(),t0=P.now();const r=f.apply(this,a);const a1=idx(),cambio=a0&&a1&&a0!==a1&&a0[0]===a1[0];if(cambio)document.body.offsetHeight;const d=P.now()-t0;
if(K>1){const fin=t0+d*K;while(P.now()<fin);}const tot=P.now()-t0;M.tareas++;M.peorTarea=Math.max(M.peorTarea,tot);
if(cambio)ra(()=>{const c=new MessageChannel();c.port1.onmessage=()=>M.lat.push(P.now()-t0);c.port2.postMessage(0)});return r};
window.requestAnimationFrame=f=>ra(lenta(f));window.setTimeout=(f,ms,...a)=>st(lenta(f),ms,...a);window.setInterval=(f,ms,...a)=>si(lenta(f),ms,...a)})();
// solo vista previa: micrófono simulado (un piano sintético) que pasa por el oído de verdad, y un robot que toca lo que se pide
(()=>{const q=new URLSearchParams(location.search);let ac,dst;const hz=m=>440*2**((m-69)/12);window.bitacora=[];
navigator.mediaDevices.getUserMedia=async()=>{ac=new AudioContext();await ac.resume();dst=ac.createMediaStreamDestination();return dst.stream.clone()};
const golpe=m=>{if(!ac)return;const t=ac.currentTime+.01;for(let h=1;h<=8;h++){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=hz(m)*h;const a=.3/h**1.1;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+.005);g.gain.exponentialRampToValueAtTime(.0002,t+.75/(1+h*.15));o.connect(g).connect(dst);o.start(t);o.stop(t+.8)}};
window.golpe=golpe;let espera=0,hechos=new Set(),R0=null;
setInterval(async()=>{const a=window.notasMagicas;if(!a||q.get('robot')==='0')return;const E=a.estado,s=E.sesion,t=performance.now();const {pAMidi}=await N;
 if(t<espera)return;
 if(E.vista==='castillo'&&!window.ya){const b=document.querySelector('[data-accion=aprender]');if(b){window.ya=1;b.click();espera=t+800}}
 const c=document.querySelector('[data-accion=empezar-sinc]');if(E.vista==='sincronizar'&&c&&!window.yb){window.yb=1;c.click()}
 if(E.vista==='sincronizar'&&E.mic==='escuchando'&&E.sinc.hechos<E.sinc.objetivos.length){golpe(pAMidi(E.sinc.objetivos[E.sinc.hechos]));espera=t+1300}
 if(E.vista!=='leccion'||!s||s.capa)return;
 if(s.fase==='tocar'&&s.leccion.notaEsperada){const k=s.leccion.pasoIndice+'-'+s.leccion.notaIndice;if(s.leccion.notaIndice===1&&!window['e'+k]){window['e'+k]=1;golpe(s.leccion.notaEsperada.p==='F4'?64:65);espera=t+1100}else{golpe(pAMidi(s.leccion.notaEsperada.p));espera=t+800}}
 if(s.fase==='ritmo'&&s.ritmo){if(R0!==s.ritmo){R0=s.ritmo;hechos=new Set()}s.ritmo.inicios.forEach((ti,i)=>{if(!hechos.has(i)&&t>=ti+150&&t<ti+400){hechos.add(i);golpe(pAMidi(s.ritmo.notas[i].p))}})}
},20);const N=import('./js/notas.js');
// vigila cada cuadro: una sola tecla encendida, la pedida, con su color, y la manito y el dedo en la misma nota
const V=window.vigila={cuadros:0,malos:0,ej:[],peor:0,fps:0};let ant=performance.now(),peorCuadro=0,lentos=0,ult='',tg=0;
const cada=(t)=>{const dt=t-ant;ant=t;if(dt>60)lentos++;peorCuadro=Math.max(peorCuadro,dt);const E=window.notasMagicas?.estado,s=E?.sesion;
if(s&&E.vista==='leccion'&&(s.fase==='tocar'||s.fase==='ritmo')&&!s.capa){V.cuadros++;const i=s.fase==='tocar'?s.leccion.notaIndice:s.ritmo.objetivo(performance.now()-20);const n=s.leccion.paso.notas[i];
const on=[...document.querySelectorAll('.t-bl.on,.t-ng.on')],g=document.querySelector('.globo'),c=on[0]&&getComputedStyle(on[0]).backgroundColor;
const bien=!n||(on.length===1&&on[0].dataset.tecla===n.p&&c==='rgb(15, 205, 189)'&&g&&+g.dataset.dedo===n.dedo);
if(!bien){V.malos++;if(V.ej.length<4)V.ej.push([s.leccion.pasoIndice+1,s.fase,i,n&&n.p,on.map(x=>x.dataset.tecla).join(),g&&g.dataset.dedo].join(' '))}}
const f=s&&s.fase;if(f==='tocar'||f==='ritmo'){const k=V[f]||(V[f]={n:0,t:0});k.n++;k.t+=dt}raReal(cada)};raReal(cada);
siReal(()=>{const e=parent.document.getElementById('vig'+(frameElement.dataset.k||''));if(e)e.textContent=`cuadros ${V.cuadros} · malos ${V.malos} ${V.ej.join(' / ')} · cuadros de más de 60 ms: ${lentos} · ${['tocar','ritmo'].map(f=>V[f]?f+' '+(1000*V[f].n/V[f].t).toFixed(0)+' cuadros/s':'').join(' · ')} · acierto a tecla pintada: mediana ${(l=>l.length?l[l.length>>1].toFixed(0)+' ms, peor '+l.at(-1).toFixed(0)+' ms ('+l.length+')':'-')([...medida.lat].sort((a,b)=>a-b))} · tarea más larga ${medida.peorTarea.toFixed(0)} ms`},500);
// textos cortados: cualquier texto visible que no cabe en su caja o se sale de la pantalla o queda debajo de otro
const cortes=window.cortes=new Set();siReal(()=>{for(const e of document.querySelectorAll('.consigna,#oida-lec,.subt,.titulo,.prog span,.veloc b,.pill,.nombre-tecla,.tarjeta-capa p,.btn,.globo-hola,.arranca,.ayuda-sinc,.consigna-sinc,.oida')){const t=e.textContent.trim(),r=e.getBoundingClientRect();if(!t||!r.width||+getComputedStyle(e).opacity<.5)continue;const g=document.createRange();g.selectNodeContents(e);const c=g.getBoundingClientRect(),cs=getComputedStyle(e);if((cs.overflowX!=='visible'&&(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+2))||c.left<-1||c.right>innerWidth+1||c.top<-1||c.bottom>innerHeight+1)cortes.add(e.className+': '+t);if(e.matches('.consigna,#oida-lec'))for(const o of document.querySelectorAll('.barra-sup button,.barra-sup .prog,.veloc,#oida-lec,.consigna,#zona-penta')){if(o===e||e.contains(o)||o.contains(e))continue;const b=o.getBoundingClientRect();if(b.width&&(o.id==='zona-penta'?c.bottom>b.top+12:c.left<b.right-1&&c.right>b.left+1&&c.top<b.bottom-1&&c.bottom>b.top+1))cortes.add('choca '+(o.id||o.className||o.dataset.accion)+': '+t)}}const p=parent.document.getElementById('cortes'+(frameElement.dataset.k||''));if(p)p.textContent=(p.dataset.n||'')+' cortados: '+(cortes.size?[...cortes].join(' ¦ '):'ninguno')},150);
let u='';setInterval(()=>{const E=window.notasMagicas?.estado;if(!E)return;const s=E.sesion,x=E.vista+(s?' L'+(s.cual+1)+' paso '+(s.leccion.pasoIndice+1)+' '+s.fase:'');if(x!==u){u=x;window.bitacora.push((performance.now()/1000).toFixed(1)+' '+x);parent.document.getElementById('log'+(frameElement.dataset.k||''))&&(parent.document.getElementById('log'+(frameElement.dataset.k||'')).textContent=window.bitacora.slice(-60).join(' | '))}},50);})();
