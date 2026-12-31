// The building blocks of the working pages: panels, readouts and the car seen from above with a reading at each corner.
'use strict';
(()=>{const {h,sv}=UI;
const panel=(t,body,o={})=>h('section',{class:'pn'+(o.c?' '+o.c:''),style:o.w?'grid-column:span '+o.w:null,'aria-live':o.live?'polite':null},t?h('header',{},o.icon?UI.icon(o.icon):null,h('h2',{},t),o.note?h('small',{},o.note):null,o.act?h('div',{class:'pa'},o.act):null):null,h('div',{class:'pb'},body));
const read=(t,v,o={})=>h('div',{class:'rd'+(o.c?' '+o.c:'')},h('small',{},o.dot?h('i',{style:'background:'+o.dot}):null,t),h('b',{},v,o.u?h('u',{},o.u):null),o.sub?h('span',{},o.sub):null);
const band=(...k)=>h('div',{class:'band'},k);
const strip=(...k)=>h('div',{class:'strip'},k);
const field=(t,el)=>h('div',{class:'fl'},h('small',{},t),el);
// tyre colour by temperature: below, inside or above the maker's range. The words beside it always say the same thing.
const heat=(ty,T)=>T<ty.lo-6?['#8fc0f7','cool']:T>ty.hi?['#d92c2c','hot']:['#0b5fe0','in range'];
// c: four corners of {v,u,lines:[...],col}, nose at the top
const car=c=>{const box=(x,y,k)=>sv('rect',{x,y,width:15,height:41,rx:4.5,fill:c[k].col||'var(--g5)'});
 const g=sv('svg',{viewBox:'0 0 130 266',class:'cs','aria-hidden':'true'},box(2,40,0),box(113,40,1),box(2,190,2),box(113,190,3),
  sv('path',{d:'M65 3C88 3 106 8 111 23C115 38 113 60 112 84C111 108 111 140 113 170C115 200 115 226 111 243C107 257 90 263 65 263C40 263 23 257 19 243C15 226 15 200 17 170C19 140 19 108 18 84C17 60 15 38 19 23C24 8 42 3 65 3Z',fill:'var(--h1)',stroke:'var(--g5)','stroke-width':1.6}),
  sv('path',{d:'M29 101C40 91 90 91 101 101L95 122C85 116 45 116 35 122Z',fill:'var(--h2)',stroke:'var(--g5)'}),sv('path',{d:'M35 122C45 116 85 116 95 122L97 176C90 190 40 190 33 176Z',fill:'var(--pn)',stroke:'var(--g5)'}),sv('path',{d:'M42 180C52 186 78 186 88 180L85 190C76 194 54 194 45 190Z',fill:'var(--h2)',stroke:'var(--g5)'}),
  sv('path',{d:'M33 20C36 46 35 74 31 96M97 20C94 46 95 74 99 96M27 214C45 222 85 222 103 214',fill:'none',stroke:'var(--e3)'}));
 const q=(k,a)=>h('div',{class:'co '+a},h('small',{},LAB.WN[k]),h('b',{},c[k].v,c[k].u?h('u',{},c[k].u):null),(c[k].lines||[]).map(x=>h('span',{},x)));
 return h('div',{class:'cv'},q(0,'a'),q(1,'b'),h('div',{class:'cm'},g),q(2,'c'),q(3,'d'));};
Object.assign(UI,{panel,read,band,strip,field,heat,carView:car});
})();
