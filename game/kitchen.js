const Kitchen = (() => {
  const {T,PI,tau,V,sin,cos,abs,sqrt,pow,min,max,clamp,rand,range,pick,texture,mat,material,group,mesh,ball,box,cylinder,torus,path,lathe,rounded,surface,release,batch,shadow,grain,honey,lightWood,chestnut,tableWood,china,cobalt,gold,lacquer,bowl,flourMat,skin,cooked,mound,dust}=Craft;
  const {carrot,cabbage,scallion,rollingPin,sieve}=Food;
  function makeSack(p) {
    const a=group(p);
    const cloth=mat(0xffefce,0x100b05,15,{side:T.DoubleSide, map:texture(512,512,(c,w,h)=>{
      c.fillStyle='#f0dbb2';c.fillRect(0,0,w,h);
      for(let i=0;i<w;i+=2){c.fillStyle='#8654221c';c.fillRect(i,0,1,h);c.fillStyle='#fff7d541';c.fillRect(0,i,w,1);}grain(c,w,h,18);
      c.fillStyle='#a2462e';for(let j of [37,49,421,434])c.fillRect(0,j,w,5);
    })});
    function coord(u,v,fold=0){
      let a=u*tau, s=sin(a),q=cos(a),b=sin(a*5+.3)+.5*sin(a*9+.7)+.25*sin(a*16+2);
      let r=.90+.12*sin(v*PI*1.34)-.152*v+.115*cos(v*PI*2)+(.032+.027*cos(v*tau))*b+.025*sin(a*7+v*10)+fold*.092;
      if(v<.1)r-=.11*(1-v*10);if(v>.86)r+=.12;
      return [r*s*1.23,2.36*v+.073*b*v+.106*v*sin(3*a+1.2),r*q];
    }
    mesh(a,surface(84,40,(u,v)=>coord(u,v)),cloth);
    mesh(a,surface(84,16,(u,v)=>coord(u,.942-.083*cos(v*tau),sin(v*tau))),cloth);
    const flour=a.userData.flour=group(a);
    mound(flour,0,2.245,0,.951,.382).scale.x=1.04;
    cylinder(flour,flourMat,0,2.1,0,.89,.804,.322);
    const tag=texture(384,384,(c,w,h)=>{
      c.translate(192,192);c.rotate(PI/4);c.fillStyle='#b63722';c.fillRect(-133,-133,266,266);
      c.lineWidth=5;c.strokeStyle='#fdd79d';c.strokeRect(-123,-123,246,246); c.rotate(-PI/4);
      c.fillStyle='#fff1ca';c.font='182px Brush, STXingkai, KaiTi, serif';c.textAlign='center';c.textBaseline='middle';c.fillText('面',0,4);
    });
    const label=mesh(a,surface(30,24,(u,v)=>{const t=(u-.5)*.203,co=coord((t+1)%1,.137+.601*v);co[2]+=.026;return co;}),mat(0xffffff,0x161112,8,{map:tag,alphaTest:.45}));
    label.castShadow=false;shadow(a,0,.009,0,1.5,1.28,.57);return a;
  }
  function plum(p) {
    const a=group(p);
    lathe(a,mat(0x3b7377,0x677979,68),[[.002,0],[.327,0],[.4,.08],[.56,.36],[.595,.59],[.569,.815],[.469,.99],[.344,1.096],[.248,1.22],[.216,1.52],[.23,1.6],[.26,1.65],[.18,1.65],[.172,1.54],[.16,1.37]],56);
    torus(a,gold,0,1.65,0,.232,.024);torus(a,gold,0,.097,0,.4,.02);
    let b=group(a,0,1.36,0);
    const branches=[[[0,0,0],[.28,.58,0],[.86,1.08,.01],[1.28,1.75,0],[1.83,2.14,.06]],[[0,0,0],[-.21,.92,-.1],[-.16,1.48,-.2],[-.5,2.2,-.05]],[[-.19,.93,-.06],[-.72,1.26,0],[-1.145,1.748,.13]],[[.42,.66,0],[.51,1.38,.01],[.83,1.99,.065]],[[.947,1.24,0],[1.591,1.39,.08],[2,1.755,.25]],[[-.148,1.389,-.11],[.11,2.06,-.2],[.01,2.41,-.03]]];
    for(let [i,points] of branches.entries()) {
      path(b,0x5c251e,points,i<2?.04:.024,16,7);
      for(let k=0;k<6;k++){
        const at=new T.CatmullRomCurve3(points.map(a=>V(...a))).getPoint(range(i<2?.46:.08,1));
        let f=group(b,at.x+range(-.074,.074),at.y,at.z+range(.024,.089));f.rotation.set(range(-1.3,.45),rand()*2-.9,rand()*3);
        let c=pick([0xee3f3b,0xe83638,0xff8781,0xb81c22,0xf44a41]);
        if(rand()<.36)ball(f,c,0,0,0,.066,.084,.059,true);
        else {for(let j=0;j<5;j++)ball(f,c,.079*cos(j*tau/5),.079*sin(j*tau/5),0,.073,.074,.048,true);ball(f,0xffcd4f,0,0,.047,.044,.043,.035,true);}
      }
    }
    batch(b);shadow(a,0,.008,0,.72,.64);return a;
  }
  function pot(p,shade,s) {
    let o=group(p);o.scale.setScalar(s);
    lathe(o,shade,[[0,0],[.415,.006],[.463,.048],[.572,.425],[.567,.684],[.53,.764],[.422,.873],[.414,.95],[.002,.95]],44);
    cylinder(o,chestnut,0,.978,0,.465,.47,.078);torus(o,gold,0,.95,0,.445,.024);
    ball(o,chestnut,0,1.089,0,.145,.104,.145);shadow(o,0,.01,0,.732,.71);return o;
  }
  function checkedCloth(p,x,z,angle) {
    const textile=mat(0xffffff,0x070505,20,{side:T.DoubleSide,map:texture(512,512,(c,w,h)=>{
      c.fillStyle='#fce6cd';c.fillRect(0,0,w,h);
      for(let i=0;i<512;i+=64) {
        for(let [j,d] of [[0,26],[30,2],[58,2]]){c.fillStyle='#b3281ca4';c.fillRect(i+j,0,d,h);c.fillRect(0,i+j,w,d);}
      }grain(c,w,h,24);
    })});
    const a=group(p,x,.021,z);a.rotation.y=angle;
    mesh(a,surface(32,25,(u,v)=>[(u-.5)*4.3,.02*sin(u*41)*cos(v*22)+.016,(.5-v)*4.38]),textile);
    for(let j=0;j<52;j++)box(a,0xffefc9,j*.081-2.065,.01,2.218,.03,.02,range(.038,.151));
    return batch(a);
  }
  function environment(scene) {
    const k=group(scene);
    // Warm key from the stove, blue light from the snow, and a soft fill.
    scene.add(new T.HemisphereLight(0xfff7ef,0xffd3b1,1.44));
    const sun=new T.DirectionalLight(0xfff1e0,1.94);sun.position.set(-6,10,5);sun.castShadow=true;
    sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-10,right:10,top:9,bottom:-9,near:1,far:34});
    sun.shadow.bias=-.00026;sun.shadow.normalBias=.021;sun.shadow.radius=5;sun.shadow.camera.updateProjectionMatrix();scene.add(sun);
    const rim=new T.DirectionalLight(0xc4e0ff,1.21);rim.position.set(1.5,4,-6);scene.add(rim);
    const fill=new T.DirectionalLight(0xffcb95,.47);fill.position.set(5,3,4);scene.add(fill);
    let table=box(k,tableWood,0,-.175,1.9,28,.35,14.8);table.castShadow=false;
    let ledge=box(k,chestnut,0,.076,-5.49,46,.35,.67);ledge.castShadow=false;
    box(k,honey,0,.222,-5.147,46,.056,.056);box(k,0x5f2516,0,.041,-5.13,46,.062,.058);
    let board=group(k,0,0,.912);
    rounded(board,lightWood,9.43,.215,6.66,.335,.065);
    shadow(board,.05,.008,.06,6.49,4.65,.59);
    for(let i of [-1,1])box(board,honey,i*4.302,.216,0,.023,.002,6.515);
    for(let j=0;j<9;j++) {
      let a=j*tau/9;dust(board,sin(a)*3.21,.217,cos(a)*2.34,range(.36,.94),range(.36,.74),420,1.52);
    }
    const accent=group(board,0,0,-.912);
    for(let i=0;i<38;i++) {
      let t=rand()*tau,r=range(2.71,3.73);
      ball(accent,flourMat,sin(t)*r,.235,.73+cos(t)*r*.674,range(.015,.073),range(.01,.042),range(.015,.056),true);
    } batch(accent);
    const left=group(k),right=group(k);
    checkedCloth(left,-1.07,.022,.34);checkedCloth(right,1.38,1.11,-.2);
    let sack=makeSack(left);sack.position.set(-.22,.085,-1.06);sack.rotation.y=.176;
    const twig=plum(left);twig.position.set(-1.06,0,-3.7);
    const blueJar=pot(left,china,.992);blueJar.position.set(1.323,0,-3.657);
    const redJar=pot(left,lacquer,.896);redJar.position.set(2.381,0,-3.815);
    const bamboo=group(right,.215,0,-1.806);
    const basket=sieve(bamboo,0,0,0,1.754);basket.position.y=.058;
    let veg=group(bamboo,0,.424,0);
    cabbage(veg,.473,.583,-.334,1.463).rotation.set(-.54,.12,-.43);
    for(let j=0;j<4;j++)scallion(veg,-.133+j*.165,.15,.6,1.5).rotation.set(-1.2,.218,-.24-.062*j);
    carrot(veg,.057,.25,.734,1.34).rotation.set(-.304,.3,-1.28);
    for(let i=0;i<3;i++)ball(veg,i===0?0xe5aa77:0xffe0af,-1.098+.3*i,.29,-.456+.455*i,.286,.371,.293).rotation.z=i-.66;
    batch(veg);
    // A small collection of vinegar, scallion rings, chilli oil and chopsticks.
    const sauce=group(right,.112,.076,1.176);bowl(sauce,0,0,0,.889,.427,'red');
    cylinder(sauce,mat(0x521f10,0x9b8667,53),0,.31,0,.793,.729,.051);
    let garnish=group(sauce);
    for(let i=0;i<37;i++){
      let t=rand()*tau,d=rand()*.656,x=cos(t)*d,z=sin(t)*d;
      if(i<9)torus(garnish,pick([0x6fa533,0x9fc14f,0xd72a18]),x,.348,z,range(.05,.106),.027,12);
      else ball(garnish,rand()<.5?0xffe29c:0xe13d1b,x,.352,z,.02,.01,.044,true).rotation.y=t;
    }batch(garnish);
    const sticks=group(right,-.45,.097,3.205);sticks.rotation.y=-.485;
    let rest=rounded(sticks,china,.337,.138,.77,.096,.036);rest.position.x=-.665;
    for(let i of [-1,1]){
      let b=group(sticks,0,.201,i*.13);b.rotation.z=-PI/2;
      cylinder(b,chestnut,0,0,0,.078,.043,4.152);
      cylinder(b,lacquer,0,1.533,0,.086,.075,1.092);
      for(let y of [1.029,1.121,1.903])torus(b,gold,0,y,0,.081,.012,24);
    }
    batch(sticks);
    let red=group(right,1.37,.067,.423);
    for(let j=0;j<2;j++) {
      let a=group(red,j*.36,.048,0);a.rotation.y=j===1?-.253:.53;
      let chilli=lathe(a,0xe53313,[[0,-.67],[.04,-.56],[.114,-.21],[.144,.17],[.135,.34],[.087,.4],[0,.425]],20);chilli.rotation.x=PI/2;
      path(a,0x5a7c26,[[0,0,.378],[.035,.05,.54],[-.012,.157,.663]],.046);
    }
    batch(red);
    let roller=rollingPin(left,1.51,.521,2.311);roller.rotation.y=.922;
    shadow(roller,0,-.298,.115,2.52,.36,.44);
    // Keep the pantry distinct from the player's counted dumplings.
    const tray=group(left,-1.445,.065,2.413);sieve(tray,0,0,0,1.996);
    const garlic=group(tray,0,.461,0);
    for(let j=0;j<5;j++){
      const bulb=group(garlic,[.21,1.05,.92,-.72,-.56][j],.309,[-.863,-.382,.634,-.382,.683][j]);
      bulb.rotation.set(.37*cos(j*7),j*2.76,.46*sin(j*2));
      for(let k=0;k<9;k++){
        const a=k*tau/9,clove=ball(bulb,k%2?0xfff3d1:0xefdcbc,.217*cos(a),0,.217*sin(a),.21,.316,.188);
        clove.rotation.set(-.41*sin(a),0,.41*cos(a));
      }
      lathe(bulb,0xf3e1b5,[[.28,.033],[.204,.191],[.097,.342],[.064,.539],[.016,.579]],22);
    }
    for(let j=0;j<3;j++){
      const chilli=group(garlic,.171-j*.436,.13,.481+j*.368);chilli.rotation.y=j*.53;
      path(chilli,0xbe2d16,[[0,0,-.606],[.048,.048,-.31],[0,.047,0],[-.094,.056,.42]],.128);
      path(chilli,0x5d722b,[[0,0,-.616],[0,.028,-.816],[.084,.056,-.94]],.038);
    }
    batch(garlic);
    const jar=group(right,-1.366,0,-3.981);
    lathe(jar,china,[[0,0],[.413,0],[.469,.05],[.52,1.277],[.491,1.315],[.443,1.284],[.394,.087],[.002,.087]]);
    torus(jar,cobalt,0,1.242,0,.52,.024);torus(jar,cobalt,0,.1,0,.481,.017);
    for(let i=0;i<11;i++){
      let a=i*2.39,b=group(jar,.14*cos(a),.113,.14*sin(a));b.rotation.set(.118*sin(a),0,-.119*cos(a));
      cylinder(b,i%3?honey:chestnut,0,1,0,.049,.03,range(2.35,2.99),12);
    }
    batch(jar);shadow(jar,0,.009,0,.755,.66);
    return {k,sun,board,left,right,roller,sack,place(width){
      const dx=clamp(width*.329,5.64,6.635);
      left.position.x=-dx;right.position.x=dx;
      roller.position.x=dx-4.154;roller.position.z=2.186;
      twig.position.x=2.704-dx*.49;
    }};
  }
  return {environment};
})();
