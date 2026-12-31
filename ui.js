// Shell: the bar along the top, the status line along the bottom, pages, click sounds, and the small building blocks every page shares.
'use strict';
(()=>{const h=(t,a={},...k)=>{const e=document.createElement(t);for(const q in a){const v=a[q];if(q==='class')e.className=v;else if(q==='style')e.style.cssText=v;else if(q.startsWith('on'))e.addEventListener(q.slice(2),v);else if(v===true)e.setAttribute(q,'');else if(v!==false&&v!=null)e.setAttribute(q,v);}e.append(...k.flat(4).filter(x=>x!=null&&x!==false));return e;};
const NS='http://www.w3.org/2000/svg';const sv=(t,a={},...k)=>{const e=document.createElementNS(NS,t);for(const q in a){if(q.startsWith('on'))e.addEventListener(q.slice(2),a[q]);else if(a[q]!=null&&a[q]!==false)e.setAttribute(q,a[q]);}e.append(...k.flat(4).filter(x=>x!=null&&x!==false));return e;};
const $=s=>document.querySelector(s);
const store={get(k,d){try{return JSON.parse(localStorage.getItem('pw27.'+k))??d;}catch{return d;}},set(k,v){let ok=true;try{localStorage.setItem('pw27.'+k,JSON.stringify(v));}catch{ok=false;}return ok;}};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;const wait=ms=>new Promise(r=>setTimeout(r,ms));
const time=(s,d=1)=>{const k=10**d,q=Math.round(s*k)/k,m=Math.floor(q/60);return m+':'+(q-m*60).toFixed(d).padStart(d?d+3:2,'0');};const gap=(s,d=2)=>{const x=Math.abs(s).toFixed(d);return +x===0?x:(s<0?'−':'+')+x;};
// ================= sound: short clicks only, no music. Built once from the ringing notes of a small solid switch, so nothing is downloaded
const S=(()=>{let ac=null,want=store.get('clicks',true),lastT=0,B=null;const A=window.AudioContext||window.webkitAudioContext;
 // each click is a sharp contact, a few short notes from the housing and a soft low knock: [pitch Hz, loudness, seconds to fade]
 const KIT={down:{len:.13,snap:.55,sf:.0011,m:[[118,.95,.030],[236,.42,.022],[517,.36,.013],[1240,.24,.0065],[2710,.16,.0034],[4380,.07,.002]]},
  up:{len:.08,snap:.42,sf:.0008,m:[[205,.20,.016],[690,.26,.0085],[1730,.24,.0048],[3420,.17,.0028],[5200,.08,.0016]]},
  deep:{len:.17,snap:.50,sf:.0013,m:[[84,1.05,.042],[171,.55,.030],[402,.36,.016],[980,.20,.0075],[2240,.13,.0038]]},
  tick:{len:.03,snap:.34,sf:.0005,m:[[1480,.20,.0036],[3150,.17,.0022],[5600,.07,.0012]]}};
 const bake=()=>{const sr=ac.sampleRate,o={};for(const k in KIT){const {len,snap,sf,m}=KIT[k],n=Math.ceil(sr*len),b=ac.createBuffer(1,n,sr),d=b.getChannelData(0);let hp=0,pv=0;
   for(let i=0;i<n;i++){const t=i/sr,w=Math.random()*2-1;hp=.62*(hp+w-pv);pv=w;let v=hp*snap*Math.exp(-t/sf);for(const [f,a,q] of m)v+=a*Math.sin(2*Math.PI*f*t*(1+.18*Math.exp(-t/.006)*(f<260)))*Math.exp(-t/q)*Math.min(1,t/.0004);d[i]=v;}
   // two faint early echoes, so it sounds like it sits in something solid
   for(const [dt,g] of [[.0071,.13],[.0127,.07]]){const q=Math.round(dt*sr);for(let i=n-1;i>=q;i--)d[i]+=d[i-q]*g;}
   let mx=0;for(let i=0;i<n;i++){d[i]=Math.tanh(d[i]*1.15);d[i]*=Math.min(1,(n-i)/(sr*.006));mx=Math.max(mx,Math.abs(d[i]));}for(let i=0;i<n;i++)d[i]/=mx;o[k]=b;}return o;};
 const make=()=>{if(!ac&&A){ac=new A({latencyHint:'interactive'});B=bake();}if(ac&&ac.state==='suspended')ac.resume();};
 const play=(k,lv,rate=1,late=0)=>{if(!want||!ac)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=B[k];s.playbackRate.value=rate*(1+(Math.random()-.5)*.05);g.gain.value=lv*(.94+Math.random()*.12);s.connect(g);g.connect(ac.destination);s.start(ac.currentTime+late);};
 // browsers only allow sound after a click or a key press
 for(const e of ['pointerdown','keydown'])addEventListener(e,()=>{if(want)make();},{capture:true,passive:true});
 return {get on(){return want;},get ctx(){return ac;},get kit(){return B;},down(big,small){big?play('deep',.42):play('down',small?.26:.34,small?1.16:1);},up(big){play('up',big?.20:.17,big?.9:1);},press(){play('down',.34);play('up',.17,1,.075);},
  open(){play('tick',.13,1.1,.03);play('tick',.16,1.35,.075);},close(){play('tick',.16,1.2,.03);play('tick',.13,.95,.075);},tick(p=.5){const n=performance.now();if(n-lastT<32)return;lastT=n;play('tick',.10,.86+p*.42);},
  good(){play('up',.20,1,.02);play('up',.22,1.26,.11);},warn(){play('deep',.34,.9);play('deep',.34,.9,.13);},
  set(v){want=v;store.set('clicks',v);if(v)make();for(const b of document.querySelectorAll('.snd')){b.setAttribute('aria-pressed',String(v));b.querySelector('span').textContent=v?'Clicks on':'Clicks off';}}};})();
const sndBtn=()=>h('button',{class:'snd',type:'button','aria-pressed':String(S.on),onclick:()=>{S.set(!S.on);if(S.on)S.press();}},h('i',{'aria-hidden':'true'},h('b'),h('b'),h('b')),h('span',{},S.on?'Clicks on':'Clicks off'));
// pressing goes down, letting go comes back up, like a real switch; from the keyboard you get both
const hit=e=>{const b=e.target.closest&&e.target.closest('button,a,[role=button]');return b&&!b.disabled?b:null;},isBig=b=>b.matches('.rowlink,.huge,.solid'),isSmall=b=>!!b.closest('.sg');let held=null;
document.addEventListener('pointerdown',e=>{if(e.button)return;held=hit(e);if(held)S.down(isBig(held),isSmall(held));});
// new numbers can arrive and redraw a button while it is held down. The browser then forgets the press, so it is given to the button that took its place
addEventListener('pointerup',e=>{const b=held;held=null;if(!b)return;S.up(isBig(b));if(!b.isConnected){const n=hit({target:document.elementFromPoint(e.clientX,e.clientY)||document.body});if(n&&n.textContent===b.textContent)n.click();}});addEventListener('pointercancel',()=>{held=null;});
document.addEventListener('click',e=>{if(e.detail===0&&hit(e))S.press();});
// ================= building blocks
const P=(d,k={})=>sv('path',{d,...k}),O=(cx,cy,r,k={})=>sv('circle',{cx,cy,r,...k}),F={fill:'currentColor',stroke:'none'};
// one small still drawing for each page and each group of parts, shown beside its name
const ICON={menu:()=>[P('M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z')],day:()=>[P('M5 21V3.5h14.5v10H5'),P('M5 3.5h4.83v3.33H5zM14.66 3.5h4.84v3.33h-4.84zM9.83 6.83h4.83v3.34H9.83zM5 10.17h4.83v3.33H5zM14.66 10.17h4.84v3.33h-4.84z',F)],
 pit:()=>[P('M4.2 9.2A8.3 8.3 0 0 1 19.4 8M19.8 14.8A8.3 8.3 0 0 1 4.6 16'),P('M19.9 3.6V8.4H15.1M4.1 20.4v-4.8h4.8')],
 lab:()=>[P('M3 6.5h9.5M17.5 6.5H21M3 12h2.5M10.5 12H21M3 17.5h11.5M19.5 17.5H21'),O(15,6.5,2.4),O(8,12,2.4),O(17,17.5,2.4)],tests:()=>[P('M3.5 6l1.6 1.6L8.2 4.5M3.5 12.2l1.6 1.6 3.1-3.1M3.5 18.4l1.6 1.6 3.1-3.1M11.5 6.3H21M11.5 12.5H21M11.5 18.7H21')],
 onboard:()=>[P('M2.5 5h19v14h-19z'),P('M10 8.8v6.4l5.4-3.2z',F)],car:()=>[P('M4.3 16.5H2.5v-3.6l4-1.1L10 8.5h4.5l3.7 3.3 3.3.9v3.8h-1.8M8.7 16.5h6.6'),O(6.5,16.5,2.2),O(17.5,16.5,2.2)],
 times:()=>[O(12,13.5,7.5),P('M12 13.5V9.5M9.5 2.8h5M12 2.8V6M18 6.5l1.5 1.5')],spec:()=>[P('M5.5 3h9.5l4 4v14H5.5zM8.5 11h7.5M8.5 14.5h7.5M8.5 18h5')],
 susp:()=>[P('M12 1.8v3M12 19.2v3M7.5 4.8h9M7.5 19.2h9M7.5 7.6l9 2.7M7.5 10.8l9 2.7M7.5 14l9 2.7')],brakes:()=>[O(11,12,8.2),O(11,12,3),P('M17.2 5.2c2.7 1.7 4 4 4 6.8s-1.3 5.1-4 6.8')],wheels:()=>[O(12,12,9.2),O(12,12,6.4),O(12,12,1.6),P('M12 10.4V5.6M12 13.6v4.8M10.6 11.2L6.5 8.8M13.4 12.8l4.1 2.4M13.4 11.2l4.1-2.4M10.6 12.8l-4.1 2.4')],
 exhaust:()=>[P('M2 12h4.5M6.5 8h11v8h-11zM17.5 10.5h4.5v3h-4.5')],drive:()=>[O(12,12,3),P('M12 2.8v3.4M12 17.8v3.4M2.8 12h3.4M17.8 12h3.4M5.5 5.5l2.4 2.4M16.1 16.1l2.4 2.4M18.5 5.5l-2.4 2.4M7.9 16.1l-2.4 2.4'),O(12,12,6)],
 engine:()=>[P('M7 9.5V7h9v2.5h2.5l2 2v5h-2.8V19H9.5L7 16.5H4v-7zM9.5 7V4.5M13.5 7V4.5M8 4.5h7')],interior:()=>[P('M7.8 3h3l1.4 10.5H18v4.5H9.2L7 16zM10 18v3M17 18v3')],chassis:()=>[P('M7.5 2.5h9v19h-9zM7.5 7h9M7.5 17h9M7.5 7l9 10M16.5 7l-9 10')],align:()=>[P('M9.2 3.5l5.6 1-3.2 17-5.6-1zM17.5 3v18.5')]};
const icon=(k,c)=>sv('svg',{viewBox:'0 0 24 24',class:'ic'+(c?' '+c:''),'aria-hidden':'true',fill:'none',stroke:'currentColor','stroke-width':1.7,'stroke-linejoin':'round','stroke-linecap':'round'},(ICON[k]||ICON.car)());
const arrow=()=>sv('svg',{viewBox:'0 0 10 16',class:'arw','aria-hidden':'true'},sv('path',{d:'M2 2l6 6-6 6',fill:'none',stroke:'currentColor','stroke-width':1.8}));const pill=(t,f,o={})=>h(o.href?'a':'button',{class:'pil'+(o.solid?' solid':'')+(o.small?' small':''),href:o.href,type:o.href?null:o.submit?'submit':'button',onclick:f,disabled:o.disabled,'aria-pressed':o.on===undefined?null:String(!!o.on),title:o.title},h('span',{},t),o.arrow===false?null:arrow());
// after the press has been drawn, so it shows at once even when the sums behind it take a moment
const soon=f=>{let n=0;const go=()=>{if(!n++)setTimeout(f);};requestAnimationFrame(go);setTimeout(go,60);};
const seg=(o,cur,f,label)=>h('div',{class:'sg',role:'group','aria-label':label},o.map(([k,t])=>h('button',{type:'button','aria-pressed':String(k===cur),onclick:e=>{for(const b of e.currentTarget.parentNode.children)b.setAttribute('aria-pressed',String(b===e.currentTarget));soon(()=>f(k));}},t)));
const slide=(t,v,a,b,s,fmt,f,o={})=>{const u=h('output',{},fmt(v));const i=h('input',{type:'range',min:a,max:b,step:s,value:v,'aria-label':o.label||t,oninput:()=>{u.textContent=fmt(+i.value);paint();S.tick((i.value-a)/(b-a));f(+i.value);}});const paint=()=>i.style.setProperty('--p',((i.value-a)/(b-a)*100)+'%');paint();return h('label',{class:'sld'+(o.mark!=null?' mk':''),style:o.mark!=null?'--m:'+((o.mark-a)/(b-a)).toFixed(4):null},h('span',{},t,u),i);};
const fold=(t,body,open=false,note)=>{const b=h('button',{type:'button',class:'fold','aria-expanded':String(open),onclick:()=>{const n=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',String(n));w.classList.toggle('open',n);n?S.open():S.close();if(api.onfold)api.onfold(t,n);}},h('span',{},t),note?h('small',{},note):null,h('i',{class:'pm','aria-hidden':'true'}));const w=h('div',{class:'fbody'+(open?' open':'')},h('div',{},body));return h('div',{class:'fd'},b,w);};
// the circuit is picked once and every page follows it
const trackSeg=()=>{const w=h('div',{class:'trk'});const draw=()=>{const f=w.contains(document.activeElement);w.replaceChildren(seg(LAB.TK,LAB.t,k=>LAB.setTrack(k),'Circuit'));if(f)w.querySelector('[aria-pressed=true]').focus();};draw();addEventListener('track',draw);return w;};
const head=(title,o={})=>o.back?h('header',{class:'crumb'},h('a',{class:'back',href:o.back},arrow(),h('span',{},o.backText)),h('h1',{},title),o.note?h('small',{},o.note):null,o.act?h('div',{class:'pa'},o.act):null):h('h1',{class:'sr'},title);
const tip=(()=>{let e;return {show(x,y,...k){if(!e){e=h('div',{class:'tip',role:'status'});document.body.append(e);}e.replaceChildren(...k);e.hidden=false;const w=e.offsetWidth,H=e.offsetHeight;e.style.left=Math.min(innerWidth-w-10,Math.max(10,x+16))+'px';e.style.top=(y-H-14<8?y+18:y-H-14)+'px';},hide(){if(e)e.hidden=true;}};})();
// ================= pages
const pages={};let cur=null;const go=()=>{const k=location.hash.replace(/^#/,'').split('/')[0];const id=pages[k]?k:'';if(id===cur)return;tip.hide();const old=cur;cur=id;for(const p in pages){const e=pages[p].el();const show=p===id;if(e.hidden===show||e.hidden===undefined)e.hidden=!show;if(!show&&pages[p].hide&&p===old)pages[p].hide();}document.body.dataset.page=id||'home';const p=pages[id];document.title=(p.title?p.title+' – ':'')+'Pitwall 27';mark();if(p.show)p.show();const f=p.el().querySelector('h1');if(old!==null&&f){f.tabIndex=-1;f.focus({preventScroll:true});}};
addEventListener('hashchange',go);addEventListener('keydown',e=>{if(e.key==='Escape'&&cur&&!e.defaultPrevented&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)&&cur!=='car')location.hash='';});
const page=(k,o)=>{pages[k]=o;};
// ================= the bar: the name, the menu and its four choices, and the circuit. Under it, the views inside a choice
const TABS=[['','Menu','menu'],['day','Track day','day'],['lab','Simulator','lab'],['onboard','Review a lap','onboard'],['car','The car','car']],UNDER={pit:'day'},VIEWS={day:[['day','Plan'],['pit','At the track']]};
const tabs=h('nav',{class:'tabs','aria-label':'Pages'},TABS.map(([k,t,i])=>h('a',{href:'#'+k,'data-k':k},icon(i),h('span',{},t)))),sub=h('nav',{id:'sub','aria-label':'Views',hidden:true}),bar=h('header',{id:'bar'},h('a',{class:'num',href:'#','aria-label':'Pitwall 27, menu'},h('span',{},'PITWALL'),h('b',{},'27')),tabs,h('div',{class:'end'}));
const mark=()=>{const on=UNDER[cur]||cur;for(const a of tabs.children)a.dataset.k===on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');const V=VIEWS[on],show=!!V&&V.some(v=>v[0]===cur);sub.hidden=!show;document.body.classList.toggle('views',show);if(show)sub.replaceChildren(...V.map(([k,t])=>h('a',{href:'#'+k,'aria-current':k===cur?'page':null},t)));};document.body.prepend(bar,sub);
// ================= the status line
const status=h('footer',{id:'status'});document.body.append(status);
document.documentElement.removeAttribute('data-look');status.append(h('div',{class:'cells'}),sndBtn());
const api={soon,h,sv,$,store,calm,wait,time,gap,sound:S,sndBtn,trackSeg,pill,seg,slide,fold,head,tip,page,go,arrow,icon,bar,status,get cur(){return cur;}};window.UI=api;
})();
