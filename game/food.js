const Food = (() => {
  const { T,PI,tau,V,sin,cos,abs,sqrt,pow,min,max,clamp,rand,range,pick,texture,mat,material,group,mesh,ball,box,cylinder,torus,path,lathe,rounded,surface,release,batch,shadow,grain,honey,lightWood,chestnut,tableWood,china,cobalt,gold,lacquer,bowl,flourMat,skin,cooked,mound,dust }=Craft;
  const blends = [
    [0xe88670,0xf1a48c,0xfdcab4,0xffe7ab,0xd3e596,0x78a342,0x568631],
    [0xffae28,0xffdb55,0xfee797,0x4f902e,0x76ae34,0x225d29,0x357d38],
    [0xff9275,0xffb38b,0xffe4bf,0xf0c785,0x955633,0x548631,0x7bb241]
  ];
  const recipes=['白菜猪肉','韭菜鸡蛋','三鲜虾仁'];
  // Each half has a bulb, a flange, then a gathered lip. The same pinches
  // that close the 3D seam are stored on this particular dumpling for boiling.
  function dumpling(p,opts={}) {
    const {size=1,mask=31,burst=false,done=false,fill=14,filled=clamp(.8+fill/70,.84,1.14),recipe=0,detail=false,roll=70}=opts;
    const obj=group(p);obj.scale.setScalar(size);
    const dough=done?cooked:skin;
    function at(x,v,side) {
      let edge=clamp(1-x*x), r=pow(edge,.57), hip=.427*x*x-.126;
      const a=(x+1)*PI*5.5+.5+v*1.55+.55*cos(x*6.5+v*2.2), groove=sin(a)*.69+sin(2*a+.6)*.24;
      const fold=clamp((v-.285)*2.46)*r;
      let bulge=pow(max(0,sin(PI*pow(min(1,v/.796),.78))),.65)*.43*filled;
      const fluted=(side>0?.108:.032)*groove*fold;
      let gap=0;
      for(let i=0;i<5;i++) if(!(mask & (1<<i)))gap=max(gap,.18*Math.exp(-((x+.72-i*.36)**2)/.036));
      if(burst) gap+=.39*Math.exp(-((x+.04)**2)/.143);
      let z=hip + side*r*(.036*clamp(v*9)+bulge+gap*clamp((v-.32)*2)) + fluted + .052*r*sin(a)*v**3;
      let y=.121*x*x + v*(.148+.721*r) + fold*(.018*cos(a*2)+.038*sin(a)) + .006;
      if(burst && side>0) y-=gap*v*.91;
      return [x*(1.009-.121*v+.032*sin(PI*v))+.039*fold*cos(a),y,z];
    }
    const n=detail?112:54;
    const halves=[];
    for(const side of [1,-1]) {
      const geo=surface(n,detail?26:14,(u,v)=>at(u*2-1,v,side),side<0);
      mesh(obj,geo,dough);halves.push({geo,side});
    }
    const lip=surface(n,5,(u,v)=>{
      const f=at(u*2-1,1,1),b=at(u*2-1,1,-1);
      return [f[0],f[1]*(1-v)+b[1]*v+.02*sin(v*PI),f[2]*(1-v)+b[2]*v];
    });
    if(burst||mask!==31){
      const index=lip.index.array,closed=[];
      for(let k=0;k<index.length;k+=6){
        const x=2*(index[k]%(n+1)+.5)/n-1;
        const gap=burst&&abs(x)<.44 || Math.abs(x)<.88 && !(mask&(1<<Math.round((x+.72)/.36)));
        if(!gap)closed.push(...index.subarray(k,k+6));
      }
      lip.setIndex(closed);
    }
    const edgeMesh=mesh(obj,lip,dough);
    if(!detail && (burst || mask!==31)){
      const inside=Mince.filling(obj,0,burst?.327:.403,-.073,.604,.224,recipe,62);
      inside.scale.z=.46;
      if(burst){
        const spill=Mince.filling(obj,0,.02,.465,.398,.198,recipe,43);
        spill.scale.z=.69;
      }
    }
    if(detail) {
      // The deposited portions persist through the fold, in wrapper units.
      const inside=opts.contents||Mince.placed(obj,recipe,fill,roll,opts.fine);
      if(opts.contents)obj.add(inside);
      obj.userData.inside=inside;
      // Fold the disk into two pleated halves with the filling held in the centre.
      for(const h of halves)h.closed=h.geo.attributes.position.array.slice();
      obj.userData.fold=(f,r)=>{
        edgeMesh.visible=f>.975;
        inside.visible=f<.99||mask!==31;
        inside.position.set(0,.225*f,-.09*f);
        inside.scale.set((1+.22*f)/size,(1-.12*f)/size,(1-.25*f)/size);
        for(const {geo,side,closed} of halves){
          const {position,uv}=geo.attributes;
          for(let i=0;i<position.count;i++){
            const x=uv.getX(i)*2-1,v=uv.getY(i),reach=sqrt(max(0,1-x*x))*v;
            position.setXYZ(i,x*r*(1-f)+closed[3*i]*f,
              (Mince.doughTop(r*size,x*r*size,reach*r*size*.971)/size+.12*reach*sin(PI*f))*(1-f)+closed[3*i+1]*f,
              side*r*reach*.971*(1-f)+closed[3*i+2]*f);
          }
          position.needsUpdate=true;geo.computeVertexNormals();geo.boundingSphere=null;
        }
      };
    }
    obj.userData.hotspots=Array.from({length:5},(_,i)=>V(...at(-.72+.36*i,1,1)));
    return obj;
  }
  const filling=Mince.filling;
  const stemColor=mat(0xf5f1bb,0x39381e),jade=mat(0x67982e),emerald=mat(0x326932);
  function scallion(p,x,y,z,s) {
    let a=group(p,x,y,z);a.scale.setScalar(s);
    path(a,stemColor,[[0,0,0],[.04,.28,0],[-.02,.82,0]],.074,10);
    for(let j=-1;j<2;j++) {
      let x=range(-.21,.13),h=range(1.8,2.3);
      path(a,j?jade:emerald,[[0,.73,.0],[j*.065,1,.04],[j*.16+x*.3,1.35,.04],[j*.21+x,h,.17]],.053,10);
    }
    return a;
  }
  function carrot(p,x,y,z,s) {
    let a=group(p,x,y,z);a.scale.setScalar(s);
    lathe(a,0xf17221,[[0,-.76],[.06,-.65],[.164,-.26],[.24,.19],[.264,.42],[.248,.55],[.225,.607],[.14,.64],[0,.641]],36);
    for(let j=0;j<6;j++) {
      let r=.07+rand()*.14;
      ball(a,pick([0x649b2d,0x8dac36,0x326625]),cos(j)*r,.758+rand()*.09,sin(j)*r,.061,.241,.077,true).rotation.z=cos(j)*.4;
    }
    for(let j=0;j<6;j++) {
      let t=range(-.5,.51);ball(a,0xe0591c,0,t,.262-.175*(.42-t),range(.067,.123),.012,.02,true);
    }
    return a;
  }
  const leafMats=[0x468439,0x719f36,0x9ebc48,0xb4ce5c,0xd8da72,0xf3e58a].map(c=>mat(c,0x241f12,28,{side:T.DoubleSide}));
  function cabbage(p,x,y,z,s) {
    let a=group(p,x,y,z);a.scale.setScalar(s);
    ball(a,0xd0db7b,0,.05,0,.48,.678,.48);
    for(let i=0;i<16;i++) {
      let b=group(a); b.rotation.y=i*2.4; let k=i/16;
      function point(u,v) {
        const t=(u-.5)*(1.92-.53*k)*(.43+.62*sin(v*2.58)),j=sin(17*t+i)*sin(v*16)*.044;
        const d=(.71-.35*k)*(.37+.62*sin(v*2.46))*(1-.73*v**5)+j*v*.66;
        return [sin(t)*d,v*(1.29+.14*k)-.7-.14*t*t+.044*sin(t*15+k*3)*v*v,cos(t)*d];
      }
      mesh(b,surface(18,14,point),leafMats[Math.floor(k*5.85)]);
      mesh(b,surface(8,10,(u,v)=>{
        const q=point(.5+(u-.5)*(.31-.29*v),v*.85); q[2]+=.011+.024*sin(u*PI);q[1]-=.008;return q;
      }),stemColor);
      if(i<8)for(const sign of [-1,1])for(let j=0;j<3;j++) {
        const D=[0,.08,.21,.31].map((u,l)=>{let f=point(.5+sign*u,.13+j*.18+l*.067);f[2]+=.014;return f;});
        path(b,0xd6de89,D,.009,7,4);
      }
    }
    return a;
  }
  function rollingPin(p,x,y,z) {
    const a=group(p,x,y,z),b=group(a);b.rotation.z=-PI/2;
    const pts=[[.001,-2.12],[.105,-2.12],[.136,-2.09],[.14,-2.04],[.118,-1.78],[.108,-1.61],[.14,-1.55],[.21,-1.54],[.242,-1.5],[.253,-1.44],[.253,0]];
    lathe(b,lightWood,pts.concat(pts.slice(0,-1).reverse().map(([r,h])=>[r,-h])),40);
    for(let i of [-1,1]) {
      torus(b,chestnut,0,i*1.412,0,.25,.013);torus(b,chestnut,0,i*1.35,0,.25,.008);
      torus(b,lacquer,0,i*1.976,0,.131,.015);torus(b,gold,0,i*1.923,0,.124,.008);
    }
    return a;
  }
  function sieve(p,x,y,z,r) {
    let a=group(p,x,y,z);a.scale.setScalar(r);
    cylinder(a,honey,0,.048,0,.99,.925,.095,64);
    const ropes=group(a);
    for(let k=0;k<2;k++){
      let b=group(ropes); b.rotation.y=k*PI/2;
      for(let i=-14;i<=14;i++){
        let X=i/15,len=sqrt(1-X*X);
        box(b,pick([0xdaa25b,0xe6b773,0xe3b775,0xe2ac61]),X,.096+k*.009,0,.057,.018,len*2);
      }
    }
    cylinder(a,honey,0,.164,0,.995,.962,.118,64);
    ropes.position.y=.124;
    for(let j=0;j<5;j++)torus(a,j%2?lightWood:honey,0,.064+j*.05,0,.962+j*.008,.037);
    for(let j=0;j<48;j++) {
      let t=j/48*tau; const stick=ball(ropes,j%6<2?0x9c5128:0xe8b973,sin(t)*.987,.182,cos(t)*.987,.02,.112,.05,true);
      stick.rotation.y=t;
    }
    batch(ropes);shadow(p,x,y+.004,z,1.2*r,r*1.12,.58);
    return a;
  }
  function ladle(p,water=false) {
    const a=group(p),base=group(a);base.scale.set(1,.93,.82);
    lathe(base,water?china:honey,[[0,-.291],[.24,-.282],[.47,-.226],[.65,-.112],[.742,.032],[.761,.107],[.75,.163],[.699,.18],[.668,.148],[.613,.025],[.49,-.078],[.308,-.148],[.143,-.164],[0,-.166]],60);
    torus(base,water?cobalt:lightWood,0,.155,0,.719,.026);
    const handle=group(a,.61,.05,0);handle.rotation.z=-1.315;
    lathe(handle,water?china:honey,[[.114,0],[.16,.21],[.138,.56],[.121,.99],[.154,1.87],[.178,2.16],[.177,2.24],[.12,2.335],[.001,2.364]],32);
    for(const [d,r] of [[.31,.153],[.375,.146],[2.01,.167],[2.08,.173]])torus(handle,water?cobalt:chestnut,0,d,0,r,.012,36);
    torus(handle,gold,0,2.125,0,.177,.014,36);
    cylinder(handle,lacquer,0,1.802,0,.18,.151,.38,38);
    if(!water){
      const scoop=a.userData.scoop=group(base,0,.013,0);
      cylinder(scoop,flourMat,0,.071,0,.652,.558,.146,52);
      mound(scoop,0,.143,0,.66,.33,flourMat,.045);
      for(let i=0;i<22;i++){
        let t=range(0,tau),b=range(.28,.62),d=range(.018,.048);
        ball(scoop,flourMat,sin(t)*b,.152+.3*(1-b/.66)**1.25,cos(t)*b,d,d*.77,d,true);
      }
      batch(scoop);
    }
    return a;
  }
  function cleaver(p) {
    let a=group(p),steel=mat(0xe1e7e5,0xffffff,52);
    const blade=rounded(a,steel,1.74,.091,.98,.079,.02);blade.rotation.x=PI/2;blade.position.y=.497;
    box(a,0xfffff2,0,.048,.099,1.66,.072,.017);
    cylinder(a,0x5b4438,0,.837,0,.127,.138,1.35).rotation.z=PI*.5;
    const handle=group(a,1.42,.812,.048);handle.rotation.z=-PI*.5;
    cylinder(handle,chestnut,0,0,0,.148,.134,1.35);torus(handle,gold,0,-.506,0,.136,.029);
    for(let i=0;i<3;i++)ball(handle,gold,0,-.27+i*.33,.134,.036,.037,.019,true);
    torus(a,0x717574,-.689,.823,.104,.054,.019,18).rotation.x=0;
    return a;
  }
  // Build up a heaped plate in concentric courses so even the largest batch is visible.
  function servingPositions(n,r) {
    if(n===1)return [[0,0,0]];
    const inner=n>10?Math.ceil(n*.34):n>8?n-8:n>=7?1:0,outer=n-inner, D=[];
    for(let i=0;i<outer;i++) {
      let a=(i+.5*(outer%2))*tau/outer;
      D.push([sin(a)*r,cos(a)*r,a]);
    }
    if(inner)D.push(...servingPositions(inner,inner===1?0:r*.456));
    return D;
  }
  return {dumpling,blends,recipes,filling,carrot,scallion,cabbage,rollingPin,sieve,ladle,cleaver,servingPositions};
})();
