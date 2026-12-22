// Film-only rig: an original round-faced dumpling cook, table service and the two bites.
const Supper=(()=>{
  const {T,PI,tau,sin,cos,sqrt,max,min,clamp,group,mesh,ball,box,lathe,torus,path,mat,cylinder,shadow,skin,cooked,bowl,china,gold,chestnut,tableWood,lacquer,V,surface,batch}=Craft;
  const E=x=>(x=clamp(x),x*x*(3-2*x));
  const ramp=(t,a,b)=>E((t-a)/(b-a));
  const wave=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d));
  const between=(a,b,r)=>a+(b-a)*r;
  const hair=mat(0x352028,0x322021,29),lock=mat(0x46262a,0x281316,36),cheek=mat(0xffca99,0x2a1715,15),coat=mat(0xc72720,0x43110a,32),rice=mat(0xffebc9,0x34231a,23),trim=mat(0xeaa333,0x9c6a2a,52);
  function beam(p,m,a,b,r,s=r){
    const L=a.distanceTo(b),q=cylinder(p,m,0,0,0,s,r,L,24);
    q.position.copy(a).lerp(b,.5);q.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());return q;
  }
  function limb(q,a,b){q.position.copy(a).lerp(b,.5);q.scale.y=a.distanceTo(b);q.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());}
  function blossom(p,x,y,z,r){
    const g=group(p,x,y,z);g.scale.setScalar(r);
    for(let i=0;i<5;i++){const a=i*tau/5;ball(g,i%2?0xffc3b6:0xffeee1,.59*sin(a),.59*cos(a),0,.451,.56,.235).rotation.z=-a;}
    ball(g,trim,0,0,.24,.34,.34,.241);return g;
  }
  function faceRig(head){
    const canvas=Craft.canvas(1024,960,()=>{}),c=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);
    texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    const mask=surface(74,60,(u,v)=>{
      const a=(u-.5)*2.39,b=(v-.5)*2.12;
      return [1.486*sin(a)*cos(b),1.39*sin(b),1.326*cos(a)*cos(b)];
    });
    const overlay=mesh(head,mask,new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:texture,side:T.FrontSide}),0,0,0,false);overlay.renderOrder=10;
    const oval=(x,y,w,h,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fill();};
    const arc=(x,y,a,b,u,v,w,col)=>{c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(a,b,u,v);c.stroke();};
    return (blink,open,happy,chew,wow)=>{
      c.clearRect(0,0,1024,960);
      for(let side of [-1,1]){
        c.save();c.translate(512,480);c.scale(side,1);
        const blush=c.createRadialGradient(247,107,1,247,107,100);blush.addColorStop(0,'#f05947a9');blush.addColorStop(.71,'#fe775a4a');blush.addColorStop(1,'#fc835800');
        c.save();c.translate(0,25);c.scale(1,.73);oval(247,107,102,102,blush);c.restore();
        for(let i=0;i<3;i++)arc(224+i*20,105,228+i*20,98,231+i*20,95,5,'#b531286b');
        arc(115,-68-wow*16,165,-103-wow*21,202,-74-wow*6,12,'#5e332b');
        const h=1-max(blink,happy);
        if(h>.12){
          c.save();c.translate(159,21);c.scale(1,h);
          oval(0,0,51,67,'#361e24');oval(0,12,43,52,'#75412b');oval(0,-9,43,54,'#2a1820');
          oval(14*side,-32,17,19,'#fffdf6');oval(-18*side,22,8,9,'#ffdbb0');
          arc(-49,-20,-15,-83,62,-46,10,'#411e24');c.restore();
        }else arc(101,41,150,-21,212,31,14,'#462125');
        c.restore();
      }
      const x=512,y=631+chew*5;
      if(open>.055){
        c.save();c.translate(x,y);c.scale(.6+.45*open,.11+open*.95);oval(0,0,94,83,'#572123');oval(0,6,84,68,'#7e2928');oval(0,45,57,26,'#ed7964');arc(-68,-46,0,-62,68,-46,12,'#fff7db');c.restore();
      }else if(chew>.01){arc(485,y+2,511,y-10+chew*15,539,y+2,10,'#833729');}
      else arc(455,y-8,512,y+54,569,y-8,11,'#743025');
      texture.needsUpdate=true;
    };
  }
  function cook(root){
    const folk=group(root,0,0,-2.46),head=group(folk,0,2.755,0);
    ball(head,cheek,0,0,0,1.478,1.381,1.32);
    const eyes=faceRig(head);
    const cap=mesh(head,surface(90,37,(u,v)=>{
      const a=u*tau,edge=.31-1.63*clamp((.98-cos(a))*.942)+.075*cos(5*a+.12),b=edge+v*(PI/2-edge);
      return [1.572*sin(a)*cos(b),1.462*sin(b)+.12,1.414*cos(a)*cos(b)-.031];
    }),hair);
    cap.material.side=T.DoubleSide;
    ball(head,hair,0,.178,-.391,1.55,1.412,1.153);
    // Swept fringe, silk bun ties and plum flower pins.
    for(let j=-3;j<=3;j++){
      const x=.363*j,sz=1-abs(j)*.026;
      const y=.97-.032*j*j+.064*cos(j*2);
      const b=ball(head,j%2?hair:lock,x,y,.965-.043*j*j,.386,.563*sz,.24);b.rotation.set(-.295,x*.45,-.37+.088*j);
    }
    for(const side of [-1,1]){
      ball(head,cheek,side*1.411,-.211,.066,.278,.324,.239);ball(head,0xf79a72,side*1.526,-.213,.221,.118,.208,.105);
      ball(head,trim,side*1.529,-.492,.19,.072);ball(head,0x2b9392,side*1.532,-.659,.19,.098,.142,.091);
      ball(head,hair,side*1.277,.311,.514,.243,.715,.34).rotation.z=side*.09;
      const bun=group(head,side*1.026,1.235,-.145);bun.rotation.z=side*-.45;
      ball(bun,hair,0,.071,0,.537,.475,.509);
      torus(bun,coat,0,-.152,0,.482,.071);torus(bun,trim,0,-.094,0,.497,.018);
      for(let i=0;i<2;i++)ball(bun,coat,side*(.44-.175*i),-.109+.201*i,.31,.225,.113,.134).rotation.z=(i?1.12:.04)*side;
      blossom(head,side*1.299,.956,.755,.236).rotation.y=side*.314;
      ball(head,trim,side*1.528,.724,.621,.056);
    }
    ball(head,cheek,0,-.173,1.308,.072,.054,.042);
    ball(folk,coat,0,.45,0,1.212,1.34,.88);ball(folk,rice,0,.324,.554,.866,1.083,.401);
    for(let j of [-1,1]){
      path(folk,rice,[[.697*j,1.357,.369],[.728*j,1.136,.574],[.621*j,.852,.807],[.579*j,.447,.881]],.109);
      ball(folk,trim,.615*j,.856,.816,.088);
    }
    path(folk,trim,[[-.68,1.314,.481],[-.243,1.066,.796],[.312,.994,.847],[.742,1.277,.54]],.034);
    const rest=group(folk,-1.96,.161,1.405);
    const leftSleeve=cylinder(folk,coat,0,0,0,.32,.39,1,28);limb(leftSleeve,V(-.897,.76,.03),V(-1.92,.172,1.126));
    ball(rest,coat,0,-.079,-.413,.434,.412,.631);ball(rest,cheek,0,.038,0,.363,.201,.35);
    for(let i=0;i<4;i++)ball(rest,cheek,-.225+.147*i,.007,.205,.109,.158,.171);
    return {folk,head,rest,eyes};
  }
  const abs=Math.abs;
  function bitten(parent){
    const g=Food.dumpling(parent,{size:1,done:true}),back=g.children[1].geometry,front=g.children[0].geometry;
    // Retain the original pleats. Cut both shells on the same irregular bite line,
    // then cap the cross section with cooked filling and a pale dough rim.
    for(const child of g.children){
      const geo=child.geometry,pos=geo.attributes.position,original=pos.array.slice(),cols=55;
      for(let k=0;k<pos.count;k++){
        const f=(k%cols)/54,v=geo.attributes.uv.getY(k),a=(.454+.019*sin(v*20)+.014*cos(v*33))*(1-f)+f;
        const at=54*a,i=Math.floor(at),l=(k-k%cols+i)*3,w=at-i;
        for(let j=0;j<3;j++)pos.array[3*k+j]=between(original[l+j],original[i===54?l+j:l+j+3],w);
      }
      pos.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
    }
    const edge=(geo,v)=>{const p=geo.attributes.position,k=Math.round(v*14)*55;return V(p.getX(k),p.getY(k),p.getZ(k));};
    mesh(g,surface(18,14,(u,v)=>edge(front,v).lerp(edge(back,v),u).toArray()),cooked);
    const filling=Mince.filling(g,-.097,.336,-.112,.345,.124,0,126);
    filling.rotation.z=PI/2;filling.scale.set(.752,.953,1.002);
    filling.traverse(o=>{const a=o.geometry?.attributes.color;if(!a)return;for(let j=0;j<a.count;j++)if(a.getX(j)>a.getY(j)*1.44)a.setXYZ(j,a.getX(j)*.78,a.getY(j)*1.23+.066,a.getZ(j)*.878+.045);});
    return g;
  }
  function place(view){
    view.kitchen.k.visible=false;
    const p=view.stage;[...p.children].forEach(Craft.release);view.updateStation=()=>{};
    box(p,tableWood,0,-.196,3.353,29,.392,9.31);
    const desk=group(p),person=cook(p);
    // Lacquered dipping bowl and toasted sesame, spring onion and chili rings.
    const sauce=group(desk,1.954,.006,1.256);
    bowl(sauce,0,0,0,.82,.414,'red');cylinder(sauce,mat(0x572113,0x8d7a4a,78),0,.296,0,.755,.744,.04,72);
    const ripple=torus(sauce,0xb56937,0,.321,0,.44,.008);
    for(let i=0;i<46;i++){
      const a=i*2.399,d=.42+.265*sin(i*37)**2,x=sin(a)*d,z=cos(a)*d;
      if(i%6===0)torus(sauce,i%12?0xe94428:0x85b137,x,.332,z,.057,.022,17);
      else ball(sauce,i%3?0xffdf90:0xf45924,x,.326,z,.014,.009,.038,true).rotation.y=i;
    }
    const plate=group(desk,-.695,.006,.869);
    bowl(plate,0,0,0,2.083,.492);
    const side=[],spots=Food.servingPositions(9,1.212);
    for(let i=0;i<8;i++){
      const [x,z,angle]=spots[i],on=group(plate,x,Craft.wellFloor(1.346,2.083,.492)+.007,z);
      on.rotation.y=angle;Food.dumpling(on,{size:.41,done:true});shadow(on,0,.004,0,.45,.235,.39);side.push(on);
    }
    for(let i=0;i<18;i++){
      const a=i*2.4,r=1.643+.035*cos(i);torus(plate,i%4?0x63a332:0xda431c,sin(a)*r,Craft.wellFloor(r,2.083,.492)+.034,cos(a)*r,.055,.02,15);
    }
    const main=group(desk),whole=Food.dumpling(main,{done:true}),half=bitten(main);
    const contact=shadow(plate,0,Craft.wellFloor(0,2.083,.492)+.009,0,.494,.29,.44);
    // A thin glaze stays on the corner that was dipped, until the first bite.
    const glaze=group(whole);
    for(const obj of whole.children.slice(0,2)){
      const geo=obj.geometry.clone(),pos=geo.attributes.position,cols=[];
      for(let k=0;k<pos.count;k++){
        const x=pos.getX(k),y=pos.getY(k),z=pos.getZ(k),depth=clamp((.172-y-.388*x+.012*cos(29*x))*6.4);
        cols.push(1-.242*depth,1-.583*depth,1-.708*depth);
      }
      geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));
      const layer=cooked.clone();layer.vertexColors=true;layer.polygonOffset=true;layer.polygonOffsetFactor=-1;layer.polygonOffsetUnits=-1;
      mesh(glaze,geo,layer);
    }
    const sauceDrop=ball(desk,0x732714,0,0,0,.042,.098,.042);
    const chop=group(p),grip=group(p),arm=cylinder(p,coat,0,0,0,.274,.378,1,32),cuff=cylinder(p,trim,0,0,0,.311,.308,1,32);
    ball(grip,cheek,.098,0,0,.349,.271,.312);
    for(let i=0;i<3;i++)ball(grip,cheek,-.111+i*.126,.021-.012*i,.193,.113,.214,.145).rotation.z=.363;
    ball(grip,cheek,-.158,.134,.087,.21,.121,.139).rotation.z=-.44;
    for(let j of [-1,1]){
      const point=t=>V(.104+2.84*t,.167+.598*t+.136*j*t,.147*j+.275*t+.03*j*t);
      beam(chop,chestnut,point(0),point(1),.03,.069);beam(chop,lacquer,point(.736),point(1),.063,.075);
      for(const t of [.732,.758,.959,.977])beam(chop,trim,point(t),point(t+.009),.078);
    }
    // Wood lattice is in front of the snowy street; three-dimensional trim catches the warm lamp light.
    const frame=group(p,0,0,-5.18);
    for(const x of [-7.4,-4.48,4.48,7.4])box(frame,chestnut,x,2.95,0,.24,8,.33);
    for(const x of [-6.65,-5.95,-5.25,5.25,5.95,6.65])box(frame,chestnut,x,2.95,0,.083,8,.18);
    for(const y of [.375,.69,5.48,5.87])box(frame,chestnut,0,y,0,23,.145,.283);
    box(frame,chestnut,0,-.711,.14,22,2.31,.42);box(frame,trim,0,.385,.287,22,.043,.072);
    const fillLight=new T.PointLight(0xffc183,4,6);fillLight.position.set(2.49,3.86,.05);p.add(fillLight);
    const {head,eyes,rest}=person;
    return (t)=>{
      const r=(a,b)=>ramp(t,a,b),w=(a,b,c,d)=>wave(t,a,b,c,d);
      const bite1=r(49.24,50.08),back=r(50.17,50.89),bite2=r(52.72,53.39),gone=r(53.42,54.26);
      const eating1=w(49.27,49.84,50.03,50.3),eating2=w(52.76,53.19,53.39,53.58);
      const chew=w(50.225,50.31,51.13,51.28)+w(53.54,53.69,54.59,54.89);
      const yay=r(54.34,54.97),end=r(55.65,56.55),ch=chew*(.61+.39*sin(t*21));
      const blink=w(45.12,45.21,45.27,45.4)+w(50.03,50.135,50.49,50.78)+w(53.34,53.47,54.04,54.2);
      eyes(blink,eating1+eating2+.513*w(54.9,55.32,55.86,56.25)+.37*r(56.65,57.15),yay,ch,w(48.65,49.15,49.66,50.02));
      head.rotation.z=-.044+.091*back-.158*yay+.042*sin(t*4)*end;
      head.rotation.x=.178*(1-r(48.41,49.22))+.068*ch-.088*yay+.044*sin(t*6)*end;
      head.rotation.y=.106*(1-r(49.2,50.05))-.16*end;
      head.position.y=2.755+.026*sin(t*3.61)-.067*ch+.108*sin(PI*r(54.65,55.48));
      head.scale.x=1+.041*ch;rest.position.y=.162+.098*yay;
      const lift=r(45.63,46.38),cross=r(46.08,47.06),dip=w(47.02,47.424,47.596,48.15);
      const ready=r(47.624,48.98),hang=w(47.7,47.956,47.99,48.18);
      const center=V(-.695,Craft.wellFloor(0,2.083,.492)+.018,.869);
      center.y+=.988*lift+.185*sin(PI*cross)-.933*dip;
      center.x+=2.65*cross;center.z+=.388*cross;
      center.lerp(V(1.041,1.959,-.268),ready).lerp(V(.105,2.157,-1.104),bite1).lerp(V(.606,1.951,-.077),back).lerp(V(-.086,2.135,-1.199),bite2);
      center.y+=.018*sin(9*t)*back*(1-bite2);
      main.position.copy(center);main.rotation.set(.023,.19*cross+.27*ready+.654*back-.67*bite2,.046+.264*dip+.163*back);
      main.scale.setScalar(.437*(1-.17*eating1));main.visible=t<53.413;
      whole.visible=t<50.069;half.visible=!whole.visible;
      contact.visible=t<45.88;contact.material.opacity=.39*(1-lift);
      glaze.visible=t>47.396; ripple.visible=dip>.77;ripple.scale.setScalar(.75+.672*sin(PI*r(47.25,47.865)));
      sauceDrop.visible=hang>0;sauceDrop.position.copy(center).add(V(-.225,-.052-.844*r(47.98,48.18),.018));sauceDrop.scale.set(.038*hang,.094*hang,.039*hang);
      const stickLift=1-r(44.57,45.59),retreat=V(.684,-1.35,1.17).multiplyScalar(gone);
      chop.position.copy(center).add(retreat).add(V(stickLift*.41,stickLift*1.117,0));chop.rotation.y=.154*cross-.216*back;
      chop.rotation.z=.081*lift-.21*ready-.265*gone;
      const gripPos=V(1.601,.491,.169).applyQuaternion(chop.quaternion).add(chop.position);
      grip.position.copy(gripPos);grip.rotation.z=chop.rotation.z-.096;
      const start=V(1,.85,-2.29),forearm=gripPos.clone().add(V(.268,-.137,-.201));
      limb(arm,start,forearm);limb(cuff,start.clone().lerp(forearm,.846),start.clone().lerp(forearm,.938));
      arm.visible=grip.visible=cuff.visible=chop.visible=t>=44.55;
      for(let i=0;i<side.length;i++)side[i].visible=t<56.026;
      if(t>=56.026){
        // In the last shot time has passed: a clean plate, a wave, chopsticks at rest.
        chop.position.copy(V(.885,.141,2.347));chop.rotation.set(0,.137,-.205);
        grip.position.set(2.041+.229*sin(t*10),1.964+.149*sin(t*6.1),-1.716);grip.rotation.z=1.43+.49*sin(t*10);
        limb(arm,start,grip.position);limb(cuff,start.clone().lerp(grip.position,.695),start.clone().lerp(grip.position,.814));
      }
      return {center,main,plate,head};
    };
  }
  return {place};
})();
