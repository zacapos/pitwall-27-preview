// The car: assembly, opening panels, folding roof, suspension geometry, selection
'use strict';
(()=>{const {clamp,mix,sst}=MX;const V3=THREE.Vector3,M4=THREE.Matrix4;
const D2R=Math.PI/180;
const ease=t=>t*t*(3-2*t);
MX.buildCar=(parts,meta)=>{
  const car=new THREE.Group(),sprung=new THREE.Group(),un=new THREE.Group();car.add(sprung,un);
  const G={},all=[];const HP=meta.HP;
  const grp=(name,parent=sprung)=>{if(!G[name]){G[name]=new THREE.Group();G[name].name=name;parent.add(G[name]);}return G[name];};
  const cab=/^(cabin|bar|harness|seat|knob|steer|ext)/;
  const matFor=e=>e.open?MX.variant(e.m,e.open):cab.test(e.g)?MX.variant(e.m,'cab'):MX.M[e.m];
  const mk=(e,parent)=>{const m=new THREE.Mesh(e.geo,matFor(e));if(!MX.M[e.m])console.warn('material',e.m);m.userData={id:e.id||e.g,g:e.g,n:e.n,m:e.m};m.castShadow=!/^(glass|decal|lens)/.test(e.m)&&!/^(towF|towR|batt|num|numTape|needles)$/.test(e.n);m.receiveShadow=true;parent.add(m);all.push(m);
    if(/^glass|^lens/.test(e.m)){m.renderOrder=e.m==='lens'?6:e.m==='glassW'?9:8;}else if(/^decal/.test(e.m))m.renderOrder=3;return m;};
  const pivot=(name,p)=>{const g=grp(name);const o=new THREE.Group();o.position.set(...p);const i=new THREE.Group();i.position.set(-p[0],-p[1],-p[2]);o.add(i);sprung.remove(g);sprung.add(o);i.add(g);return o;};
  const wheelNames=/^(rpf1|tyreA|oemw|tyreO|discF|discR|calF|calR)$/;
  // hinges
  const H={bonnet:pivot('bonnet',[.52,.80,0]),boot:pivot('boot',[-1.30,.83,0]),doorR:pivot('doorR',[.500,0,.812]),doorL:pivot('doorL',[.500,0,-.812])};
  const win={};for(const s of ['R','L']){const z=s==='R'?-.762:.762;const o=new THREE.Group();o.position.set(0,.348,z);const i=new THREE.Group();i.position.set(0,-.348,-z);o.add(i);G['door'+s].add(o);win[s]={o,i};}
  // front/rear corner carriers
  const corner={};for(const k of ['f','r'])for(const s of [1,-1]){const c=new THREE.Group();un.add(c);const hub=[HP[k].x,.288,0];const inner=new THREE.Group();c.add(inner);const wz=k==='f'?.7125:.725;const w=new THREE.Group();w.position.z=s*wz;if(s<0)w.rotation.y=Math.PI;inner.add(w);const b=new THREE.Group();b.position.z=s*wz;b.scale.set(1,1,s);inner.add(b);const cal=new THREE.Group();cal.scale.x=k==='f'?-1:1;b.add(cal);const up=new THREE.Group();up.position.set(-hub[0],-.288,0);inner.add(up);corner[k+s]={c,inner,w,b,cal,up,k,s};}
  const sets={rpf1:[],tyreA:[],oemw:[],tyreO:[]};
  const roofParts=[],stack=[],wipers=[],sideMesh={};const arms=[],damps=[];
  for(const e of parts){const g=e.g;
    if(wheelNames.test(g)){for(const q in corner){const c=corner[q];if(/F$/.test(g)&&g!=='rpf1'&&c.k!=='f'&&/^(disc|cal)/.test(g))continue;if(/R$/.test(g)&&c.k!=='r'&&/^(disc|cal)/.test(g))continue;const p=/^disc/.test(g)?c.b:/^cal/.test(g)?c.cal:c.w;const m=mk(e,p);if(sets[g])sets[g].push(m);}continue;}
    const side=/R$/.test(e.n)&&!/^(bumpR|topR|bushR)$/.test(e.n)||/^(bumpR|topR|bushR)$/.test(e.n)?1:-1;
    if(/^upr/.test(g)){mk(e,corner[g.slice(-1)+side].up);continue;}
    if(/^arm[LU]/.test(g)){arms.push({m:mk(e,grp(g)),k:g.slice(-1),t:g[3],s:side});continue;}
    if(/^(damp|spr|shaft)/.test(g)){damps.push({m:mk(e,grp(g)),k:g.slice(-1),t:g.replace(/.$/,''),s:side});continue;}
    let parent=grp(g);if(e.win)parent=win[g.slice(-1)].i;
    const m=mk(e,parent);
    if(e.keys)roofParts.push({m,keys:e.keys});if(/^stk/.test(e.n)){stack.push(m);m.userData.off=true;m.visible=false;}
    if(/^wiper/.test(e.n)){const pz=+e.n.slice(5);wipers.push({m,pz,rest:e.geo.attributes.position.array.slice(),restN:e.geo.attributes.normal.array.slice()});m.frustumCulled=false;}
    if(/^(tierod|halfshaft|cvboot)/.test(e.n)){sideMesh[g+e.n]=m;m.matrixAutoUpdate=false;}}
  for(const a of [...arms,...damps])a.m.matrixAutoUpdate=false;
  // steering wheel
  { const st=meta.STEER;sprung.remove(G.steer);const o=new THREE.Group();o.position.set(...st.c);o.rotation.z=-st.tilt;const flip=new THREE.Group();flip.rotation.y=Math.PI;o.add(flip);const spin=new THREE.Group();flip.add(spin);spin.add(G.steer);sprung.add(o);G.steerSpin=spin;}
  // bonnet stay
  { sprung.remove(G.prop);const o=new THREE.Group();o.position.set(1.575,.612,-.500);o.add(G.prop);sprung.add(o);G.propO=o;}
  // ---- state
  const S={doorR:0,doorL:0,bonnet:0,boot:0,winR:0,winL:0,roof:0,steer:0,dyF:0,dyR:0,camF:-1.5,camR:-1.2,toeF:0,toeR:0,cas:5,wipe:0};
  const K=meta.keysAt;
  const nrmTmp=new V3();
  // folding roof: positions blended between baked poses, normals rebuilt as it moves
  let roofT=-1,down=false,reFresh=null;const tmpN=[];
  const setRoof=(t,exact)=>{if(Math.abs(t-roofT)<1e-5)return;roofT=t;const dn=t>.985;if(dn!==down){down=dn;for(const r of roofParts){r.m.userData.off=dn;r.m.visible=!dn;}for(const m of stack){m.userData.off=!dn;m.visible=dn;}if(reFresh)reFresh();}if(dn)return;let j=0;while(j<K.length-2&&K[j+1]<=t)j++;const f=clamp((t-K[j])/(K[j+1]-K[j]),0,1);const u=ease(f)*.35+f*.65;
    for(const r of roofParts){const pa=r.m.geometry.attributes.position,P=pa.array,A=r.keys[j],B=r.keys[j+1];for(let i=0;i<P.length;i++)P[i]=A[i]+(B[i]-A[i])*u;pa.needsUpdate=true;if(t===0&&r.n0){r.m.geometry.attributes.normal.array.set(r.n0);r.m.geometry.attributes.normal.needsUpdate=true;continue;}
      const na=r.m.geometry.attributes.normal,N=na.array;if(!r.n0)r.n0=N.slice();const idx=r.m.geometry.index.array;const acc=r.acc||(r.acc=new Float32Array(P.length));acc.fill(0);
      for(let i=0;i<idx.length;i+=3){const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2];const ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2];const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;acc[a]+=x;acc[a+1]+=y;acc[a+2]+=z;acc[b]+=x;acc[b+1]+=y;acc[b+2]+=z;acc[c]+=x;acc[c+1]+=y;acc[c+2]+=z;}
      for(let i=0;i<N.length;i+=3){const l=32767/(Math.hypot(acc[i],acc[i+1],acc[i+2])||1);N[i]=acc[i]*l;N[i+1]=acc[i+1]*l;N[i+2]=acc[i+2]*l;}na.needsUpdate=true;}
    };
  for(const r of roofParts)r.m.frustumCulled=false;
  // wipers: rigid spin about the glass normal at the pivot, then re-seated on the curved screen
  const spl=(X,Y)=>{const n=X.length,m=new Array(n).fill(0);const d=[];for(let i=0;i<n-1;i++)d.push((Y[i+1]-Y[i])/(X[i+1]-X[i]));m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=(d[i-1]+d[i])/2;return x=>{let i=0;while(i<n-2&&x>X[i+1])i++;const h=X[i+1]-X[i],t=(x-X[i])/h,a=t*t,b=a*t;return (2*b-3*a+1)*Y[i]+(b-2*a+t)*h*m[i]+(3*a-2*b)*Y[i+1]+(b-a)*h*m[i+1];};};
  const xw=spl([.74,.80,.95,1.10,1.14,1.2],[.70,.598,.330,.040,-.045,-.17]),cw=spl([.78,.95,1.1,1.2],[.385,.34,.285,.26]);const wind=(y,z)=>{const a=z*z;return xw(y)-cw(y)*a-.10*a*a;};
  let wipeA=0;const wq=new THREE.Quaternion(),wv=new V3(),wn=new V3();
  const setWipe=ang=>{if(Math.abs(ang-wipeA)<1e-4)return;wipeA=ang;for(const w of wipers){const pv=new V3(.585-.36*w.pz*w.pz,.806,w.pz);const e=.01;const dy=(wind(pv.y+e,pv.z)-wind(pv.y-e,pv.z))/(2*e),dz=(wind(pv.y,pv.z+e)-wind(pv.y,pv.z-e))/(2*e);wn.set(1,-dy,-dz).normalize();wq.setFromAxisAngle(wn,ang);const P=w.m.geometry.attributes.position.array,N=w.m.geometry.attributes.normal.array;for(let i=0;i<P.length;i+=3){const x0=w.rest[i],y0=w.rest[i+1],z0=w.rest[i+2];const off=x0-wind(y0,z0);wv.set(x0-pv.x,y0-pv.y,z0-pv.z).applyQuaternion(wq).add(pv);const far=clamp((Math.hypot(y0-pv.y,z0-pv.z)-.03)/.05,0,1);P[i]=mix(wv.x,wind(wv.y,wv.z)+off,far);P[i+1]=wv.y;P[i+2]=wv.z;wv.set(w.restN[i],w.restN[i+1],w.restN[i+2]).applyQuaternion(wq);N[i]=wv.x;N[i+1]=wv.y;N[i+2]=wv.z;}w.m.geometry.attributes.position.needsUpdate=true;w.m.geometry.attributes.normal.needsUpdate=true;}};
  // suspension: arms swing on their inner pivots, shock and spring follow
  const armM=new M4(),T1=new M4(),T2=new M4(),q=new THREE.Quaternion();
  const swing=(k,t,s,dy)=>{const h=HP[k],pi=t==='L'?h.li:h.ui,out=t==='L'?h.lo:h.up;const py=(pi[0][1]+pi[1][1])/2,pz=pi[0][2];const ly=out[1]-py,lz=out[2]-pz,l=Math.hypot(ly,lz);const a0=Math.atan2(ly,lz),a1=Math.asin(clamp((ly-dy)/l,-1,1));const th=a1-a0;/* +th lifts the outer end on the +z side */
    return new M4().makeTranslation(0,py,s*pz).multiply(new M4().makeRotationX(-s*th)).multiply(new M4().makeTranslation(0,-py,-s*pz));};
  const place=()=>{const dy={f:S.dyF,r:S.dyR};const mid=(S.dyF+S.dyR)/2;sprung.position.y=mid;sprung.rotation.z=Math.atan((S.dyF-S.dyR)/2.265);
    const R={};for(const k of ['f','r'])for(const s of [1,-1])for(const t of ['L','U'])R[k+t+s]=swing(k,t,s,dy[k]);
    for(const a of arms){a.m.matrix.copy(R[a.k+a.t+a.s]);a.m.matrixWorldNeedsUpdate=true;}
    for(const c of ['f1','f-1','r1','r-1']){const k=c[0],s=+c.slice(1),h=HP[k];const b0=new V3(h.db[0],h.db[1],s*h.db[2]),t0=new V3(h.dt[0],h.dt[1],s*h.dt[2]);const b1=b0.clone().applyMatrix4(R[k+'L'+s]);const d0=t0.clone().sub(b0),d1=t0.clone().sub(b1);const L0=d0.length(),L1=d1.length();d0.normalize();d1.normalize();q.setFromUnitVectors(d0,d1);const Rq=new M4().makeRotationFromQuaternion(q);
      const lower=new M4().makeTranslation(b1.x,b1.y,b1.z).multiply(Rq).multiply(new M4().makeTranslation(-b0.x,-b0.y,-b0.z)),upper=new M4().makeTranslation(t0.x,t0.y,t0.z).multiply(Rq).multiply(new M4().makeTranslation(-t0.x,-t0.y,-t0.z));
      const sp=L0*.545-.034,sc=1+(L1-L0)/sp;const x=d0.x,y=d0.y,z=d0.z,e=sc-1;const st=new M4().set(1+e*x*x,e*x*y,e*x*z,0,e*x*y,1+e*y*y,e*y*z,0,e*x*z,e*y*z,1+e*z*z,0,0,0,0,1);const top=t0.clone().addScaledVector(d0,-.034);const spr=upper.clone().multiply(new M4().makeTranslation(top.x,top.y,top.z)).multiply(st).multiply(new M4().makeTranslation(-top.x,-top.y,-top.z));
      for(const d of damps)if(d.k===k&&d.s===s){d.m.matrix.copy(d.t==='damp'?lower:d.t==='shaft'?upper:spr);d.m.matrixWorldNeedsUpdate=true;}}
    for(const c in corner){const o=corner[c];const cam=(o.k==='f'?S.camF:S.camR)*D2R,point=(o.k==='f'?S.toeF:S.toeR)*D2R;const steer=o.k==='f'?S.steer:0;o.c.position.set(HP[o.k].x,.288,0);o.inner.position.set(0,0,0);
      // rotate about the hub point rather than the car centreline
      const zc=o.s*.66;o.c.position.z=zc;o.inner.position.z=-zc;o.c.rotation.order='YZX';o.c.rotation.y=-steer+o.s*point;o.c.rotation.z=o.k==='f'?S.cas*D2R*0.0:0;o.c.rotation.x=o.s*cam;}
    // links and shafts reach from the body to the hubs, so they tilt as the ride height changes
    const lean=(n,s,z0,z1,d,dz=0)=>{const m=sideMesh[n];if(!m)return;const a=-d/(z1-z0);m.matrix.set(1,0,0,0, 0,1,a*s,-a*z0, 0,0,1,dz, 0,0,0,1);m.matrixWorldNeedsUpdate=true;};
    for(const [q,s] of [['R',1],['L',-1]]){lean('subftierod'+q,s,.385,.640,dy.f,.112*Math.sin(S.steer));for(const n of ['halfshaft','cvboot'])lean('drive'+n+q,s,.150,.595,dy.r);}
    G.steerSpin.rotation.x=S.steer*15*-1;};
  // stay swings up to meet the bonnet
  const pB=new V3(1.575,.612,-.500);const stow=new V3(0,.0,1).normalize();
  const placeProp=()=>{const b=S.bonnet;const ang=45*D2R*ease(clamp(b,0,1));const dirStow=new V3(-.02,.045,1).normalize();let d=dirStow;
    const sock=x=>{const hx=.52,hy=.80;const X=x-hx,Y=.742-.0-hy+.02*(1.9-x);return new V3(hx+X*Math.cos(ang)-Y*Math.sin(ang),hy+X*Math.sin(ang)+Y*Math.cos(ang),-.46);};
    if(b>.72){let best=null,be=9;for(let x=.8;x<1.75;x+=.01){const e=Math.abs(sock(x).distanceTo(pB)-.632);if(e<be){be=e;best=sock(x);}}d=dirStow.clone().lerp(best.sub(pB).normalize(),sst(.72,1,b)).normalize();}
    G.propO.quaternion.setFromUnitVectors(new V3(0,1,0),d);};
  const apply=()=>{H.bonnet.rotation.z=45*D2R*S.bonnet;H.boot.rotation.z=-72*D2R*S.boot;H.doorR.rotation.y=60*D2R*S.doorR;H.doorL.rotation.y=-60*D2R*S.doorL;for(const [q,d] of [['R',1],['L',-1]]){const v=S['win'+q];win[q].o.rotation.x=.235*d*v;win[q].o.position.x=.128*v;} /* glass winds down into the door, sliding forward along the slanted front rail */ 
    MX.V.door.uLift.value=Math.max(S.doorR,S.doorL);MX.V.bonnet.uLift.value=S.bonnet;MX.V.boot.uLift.value=S.boot;MX.V.cab.uDim.value=mix(.42,1,Math.max(sst(.1,.6,S.roof),.35*Math.max(S.doorR,S.doorL)));
    placeProp();setRoof(S.roof);};
  // ---- parts shown for each build
  const C={wheels:1,susp:1,seat:1,bar:1,harness:1,muffler:1,knob:1,stickers:1,ext:1,pseat:1,spare:0};
  const applyConfig=()=>{for(const m of sets.rpf1.concat(sets.tyreA))m.userData.off=!C.wheels;for(const m of sets.oemw.concat(sets.tyreO))m.userData.off=!!C.wheels;
    const on=(g,v)=>{for(const m of all)if(m.userData.g===g)m.userData.off=!v;};on('seatS',C.seat);on('seatD',!C.seat);on('bar',C.bar);on('harness',C.harness&&C.bar);on('exhM',C.muffler);on('exhS',!C.muffler);on('knobS',C.knob);on('knobO',!C.knob);on('stickers',C.stickers);on('ext',C.ext);for(const m of all)if(/^num/.test(m.userData.n))m.userData.off=!C.stickers;
    for(const m of all){const u=m.userData;if(u.g==='cabin'&&/^seatP/.test(u.n))u.off=!C.pseat;else if(/^spare(Tyre|Rim)/.test(u.n))u.off=!C.spare;}
    // with the track suspension off the same springs and shocks show in plain factory black
    for(const d of damps){const o=d.m.userData.m;const f={dampBody:'springOem',dampTop:'steelD',threadBlk:'shockOem',goldZinc:'steel'};if(o in f){if(f[o]===null)d.m.userData.off=!C.susp;else d.m.material=MX.M[C.susp?o:f[o]];}d.m.userData.base=d.m.material;}
    refresh();};
  // ---- body view + isolate
  const bodyG=/^(body|bonnet|boot|doorR|doorL|roof|stickers|prop)$/;
  const SYS={susp:/^(damp|spr|shaft|arm|upr|sub)/,brakes:/^(disc|cal)/,wheels:/^(rpf1|tyreA|oemw|tyreO)$/,exhaust:/^exh/,drive:/^(eng|drive)$/,engine:/^(eng|bay)$/,interior:/^(cabin|bar|harness|seat|knob|steer|ext)/,chassis:/^(chassis|sub)/};
  const view={body:'solid',sys:null};
  const ghost=MX.ghost=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uC:{value:new THREE.Color(.28,.42,.58)},uA:{value:.5}},vertexShader:'varying vec3 vN;varying vec3 vV;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-p.xyz;gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 vN;varying vec3 vV;uniform vec3 uC;uniform float uA;void main(){float f=1.-abs(dot(normalize(vN),normalize(vV)));float a=uA*(.035+.75*f*f*f);gl_FragColor=vec4(uC*a,a);}'});ghost.blending=THREE.CustomBlending;ghost.blendSrc=THREE.OneFactor;ghost.blendDst=THREE.OneMinusSrcAlphaFactor;
  const refresh=()=>{const re=view.sys&&SYS[view.sys];for(const m of all){const g=m.userData.g;if(!m.userData.base)m.userData.base=m.material;let vis=!m.userData.off,gh=false;const isBody=bodyG.test(g)||g==='bay'&&/paint|guard|gutter/i.test(m.userData.m+m.userData.n);
      if(re){if(!re.test(g))gh=true;}else if(isBody&&view.body==='xray')gh=true;else if(isBody&&view.body==='hidden')vis=false;
      if(gh&&(view.body==='hidden'&&isBody||/^decal/.test(m.userData.m)||view.sys&&/^(cabin|bay|chassis|seat|harness|knob|steer)/.test(g)))vis=false;
      m.visible=vis;m.material=gh?ghost:m.userData.base;m.userData.gh=gh;if(m.userData.cs===undefined)m.userData.cs=m.castShadow;m.castShadow=m.userData.cs&&!gh;}MX.dirty&&MX.dirty();};reFresh=refresh;
  // ---- selection highlight
  const hiM=new THREE.MeshBasicMaterial({color:0x1f8fff,transparent:true,opacity:.34,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});MX.hiM=hiM;const hi=[];
  const select=ids=>{for(const h of hi)h.parent&&h.parent.remove(h);hi.length=0;if(!ids)return;for(const m of all)if(m.visible&&!m.userData.gh&&ids.includes(m.userData.id)){const h=new THREE.Mesh(m.geometry,hiM);h.renderOrder=12;h.matrixAutoUpdate=m.matrixAutoUpdate;if(!m.matrixAutoUpdate)h.matrix=m.matrix;else h.position.copy(m.position);h.raycast=()=>{};h.frustumCulled=m.frustumCulled;h.userData.hi=1;m.parent.add(h);hi.push(h);}};
  const ray=new THREE.Raycaster();const pick=(ndc,cam)=>{ray.setFromCamera(ndc,cam);const hit=ray.intersectObjects(all.filter(m=>m.visible&&!m.userData.gh),false)[0];return hit?{id:hit.object.userData.id,point:hit.point,mesh:hit.object}:null;};
  const boundsOf=ids=>{const b=new THREE.Box3();for(const m of all)if(m.visible&&ids.includes(m.userData.id)){if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld));}return b;};
  for(const m of all)m.userData.base=m.material;
  applyConfig();place();apply();
  return {root:car,sprung,G,all,S,C,view,apply,place,applyConfig,refresh,select,pick,setWipe,boundsOf,SYS,sets,roofParts};};
})();
