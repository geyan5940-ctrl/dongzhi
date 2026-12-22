// The ladles, their source hit areas and the destination share the same 3-D coordinates.
const Bench=(()=>{
  const {T,V,PI,tau,min,max,abs,sqrt,sin,cos,clamp,group,mesh,ball,cylinder,lathe,torus,path,shadow,surface,honey,chestnut,gold,skin,flourMat}=Craft;
  const ease=n=>{n=clamp(n);return n*n*(3-2*n);};
  function bucket(view,parent){
    const tub=group(parent);
    lathe(tub,honey,[[0,0],[.93,.008],[1.093,1.73],[1.09,1.79],[1.018,1.79],[.865,.134],[0,.131]],64);
    for(let i=0;i<18;i++){
      const a=i*tau/18;
      path(tub,chestnut,[[.932*cos(a),.02,.932*sin(a)],[1.095*cos(a),1.755,1.095*sin(a)]],.009,3,4);
    }
    for(const y of [.24,1.48]){
      lathe(tub,0x503830,[[.939+y*.09,y-.064],[.951+y*.09,y+.064]],64);
      torus(tub,gold,0,y+.054,0,.954+y*.09,.014);
    }
    torus(tub,chestnut,0,1.783,0,1.055,.046);
    path(tub,0x644134,[[-1.074,1.49,0],[-.91,1.94,-.49],[0,2.11,-.9],[.91,1.94,-.49],[1.074,1.49,0]],.043);
    for(const j of [-1,1])ball(tub,gold,j*1.068,1.495,0,.079);
    shadow(tub,0,.008,0,1.37,1.29,.46);
    // A pale enamel liner stays visible through clear water, including low-detail mode.
    lathe(tub,0x99cadd,[[1.014,1.69],[.872,.15],[0,.147]],64);
    const water=Well.pool(view.liquid,tub,0);
    return {tub,update(t,level){water(t,level>0?.879+.082*level:0,.2+1.33*level,.008);}};
  }
  function sources(view,root,s,cooking=false){
    const {tub,update}=bucket(view,root),sack=view.kitchen.sack;
    if(!cooking)root.add(sack);
    const tools=(cooking?['water']:['flour','water']).map(kind=>{
      const water=kind==='water',spoon=Food.ladle(root,water);
      const cup=water?group(spoon):spoon.userData.scoop;
      const fill=water?Well.spoonWater(view.liquid,cup):null;
      const stream=water?view.liquid.water(root,surface(15,24,(u,v)=>[sin(u*tau),v,cos(u*tau)],true),1):null;
      spoon.scale.setScalar(water?.67:.695);
      return {kind,water,spoon,cup,fill,stream,travel:0,lift:0};
    });
    const locate=(k,x,y,z,r,h)=>{
      const screen=(x,y,z)=>view.project(root.localToWorld(V(x,y,z)));
      const p=screen(x,y,z),q=screen(x+r,y,z),base=screen(x,0,z+h);
      view.targets[k]={...p,r:abs(p.x-q.x),bottom:base.y};
    };
    return (t,dt)=>{
      const width=view.viewWidth/view.zoom;
      const narrow=clamp((12-width)/5),spread=4.13-.33*narrow;
      if(!cooking){
        root.scale.setScalar(min(1,width/10.41));
        sack.position.set(-spread,.002,-.32);sack.scale.setScalar(.882);sack.rotation.y=.172;
      }
      const x=cooking?4.34-1.48*narrow:spread,z=cooking?-.47-2.27*narrow:-.32;
      tub.position.set(x,cooking?-.217:0,z);tub.scale.setScalar(cooking?.791:1);
      update(t,s.bucket/Recipe.bucketSize);
      locate('water',x,tub.position.y+tub.scale.y*1.42,z,1.19*tub.scale.x,.85*tub.scale.z);
      if(!cooking)locate('flour',-spread,1.78,-.32,1.26,1.02);
      locate('bowl',0,cooking?1.294:1.076,0,2.18,1.57);
      const p=s.pouring;
      for(const tool of tools){
        const {kind,water,spoon,cup,fill,stream}=tool;
        const held=s.spoon?.kind===kind,dip=s.dip?.kind===kind,active=p?.kind===kind;
        const age=active?p.age:0,flow=active?ease((age-.23)/.16)*(1-ease((age-.58)/.13)):0;
        const tip=active?ease((age-.174)/.189)*(1-ease((age-.52)/.19)):0;
        const start=water?tub.position.clone():sack.position.clone();
        start.y+=water?tub.scale.y*(.42+1.21*s.bucket/Recipe.bucketSize):sack.scale.y*(2.39-(1-s.bag/Recipe.bagSize)*.9);
        const dest=V(.49,cooking?2.46:2.584,.025);
        const to=active?ease(age/.29)*(1-ease((age-.658)/.24)):(dip||held)?s.carry||0:0;
        const smooth=1-Math.exp(-dt*18);
        tool.travel+=((active?max(to,tool.travel*(age<.32?1:0)):to)-tool.travel)*(active?1:smooth);
        tool.lift+=((held||active?1:dip?-.295:0)-tool.lift)*smooth;
        const u=tool.travel;spoon.position.copy(start).lerp(dest,u);
        spoon.position.y+=tool.lift*.54*(1-u)+sin(PI*u)*.57;
        spoon.rotation.set(0,(water?2.47:.67)*(1-u)+.156*u,.087+.1*(1-u)+tip*(water?.59:.964),'YXZ');
        const q=(active?p.level:dip?s.dip.level:held?s.spoon.level:0)*(1-ease((age-.307)/.264));
        cup.visible=q>.001;
        if(water){
          cup.position.y=-.166*(1-q);
          if(cup.visible)fill(.066+.399*tip,flow);
        }else{
          cup.scale.set(.69+.31*q,.19+.81*q,.69+.31*q);cup.position.y=-.085+.099*q;
        }
        if(stream)stream.visible=flow>.015;
        if(flow>.015){
          const lip=V(-.709,.147,0).multiplyScalar(spoon.scale.x).applyQuaternion(spoon.quaternion).add(spoon.position);
          if(water){
            stream.geometry.shape((a,b)=>{const r=.068*sqrt(flow)*(1-.46*b+.19*sin(b*17-32*t));return [lip.x+r*cos(a*tau)-.092*b,lip.y-(lip.y-(cooking?1.295:.47))*b,lip.z+r*sin(a*tau)];});
          }else if(dt)view.emit(0,lip.toArray(),max(6,Math.ceil(dt*660*flow)),[-.22,-1.78,0],.46,.63);
        }
      }
    };
  }
  // A soft, rounded cylinder along the board's X axis. Short pieces have flatter cut ends.
  function log(parent,cut=false){
    const geo=surface(32,40,(u,v)=>{
      const a=u*tau,x=v*2-1,r=sqrt(max(0,1-Math.pow(abs(x),cut?34:6)))*(1+.019*sin(a*3+x*7)+.018*cos(x*11+a));
      return [x,r*cos(a),r*sin(a)];
    });
    return mesh(parent,geo,skin);
  }
  function piece(parent,x,z,w,r){const a=log(parent,true);a.scale.set(w,r*.93,r);a.position.set(x,r*.909,z);a.rotation.y=.047*sin(x*17+z);return a;}
  function reserves(root,n,x=-1.74,z=-1.94){
    for(let j=0;j<min(n,21);j++){
      const r=.195+.014*cos(j*29),a=piece(root,x+(j%7)*.494,z+Math.floor(j/7)*.438,.211,r);a.rotation.z=.073*sin(j);
    }
  }
  function dough(view,root,s){
    const {mode,sections}=s,small=mode==='thin'||mode==='dice',cutting=mode==='divide'||mode==='dice';
    const n=small?sections[s.section]:max(1,sections.length),length=small?max(1.07,n*.578):min(5.47,3.59+.133*Recipe.yieldCount(s));
    const radius=small?.232:.46,bar=group(root,0,0,.32);
    Craft.dust(root,0,.006,0,3.05,1.5,1390,1.37);
    if(small){
      for(let j=0;j<min(5,sections.length-s.section-1);j++)piece(root,-2.122+j*1.018,-1.583,.451,.396);
      reserves(root,s.pieces-s.diced,-1.78,1.72);
    }
    if(!cutting){
      const dough=log(bar),shade=shadow(bar,0,.011,0,1,1,.46);
      return ()=>{
        const q=(small?s.thin:s.rope)/100,f=view.reaction;
        const w=(small?.56:1.284)*(1-q)+q*length*.5,r=(small?.458:1.057)*(1-q)+q*radius;
        dough.scale.set(w,r*(.893-.12*f),r*(1+.09*f));dough.position.set(.12*s.dx*f,dough.scale.y*.982,.17*s.dy*f);
        dough.rotation.x=q*9;shade.scale.set(1.18*w,1.23*r,1);
      };
    }
    const knife=Food.cleaver(bar);knife.rotation.y=-1.38;knife.scale.setScalar(small?.91:1.09);
    const visible=min(9,n),parts=Array.from({length:visible},()=>piece(bar,0,0,1,radius));
    const rest=log(bar,true),unit=length/visible;
    const setAside=Array.from({length:min(6,n-visible)},(_,j)=>piece(root,-2.32+j*.92,-1.33,.417,.372));
    return ()=>{
      const done=small?s.diced:s.divided,first=min(max(0,done-4),n-visible);
      setAside.forEach((p,i)=>p.visible=i<first);
      const shown=done-first,impact=view.reaction,complete=done===n;
      const left=-length*.5,edge=left+unit*shown;
      parts.forEach((a,i)=>{
        a.visible=i<shown;
        a.position.x=left+unit*(i+.5)-.077*(shown-i);a.position.z=.122*sin(i*13)+.104;
        a.scale.x=unit*.466;a.rotation.y=.059*sin(i*9+1);
      });
      rest.visible=!complete;rest.position.set((edge+length*.5)*.5,radius*.887,0);
      rest.scale.set(max(.001,(length*.5-edge)*.5),radius*.914,radius);
      knife.visible=!complete||impact>.1;knife.position.set(edge+unit*(complete?(n>1?-1:0):1-impact),.009+.991*(1-impact),0);
    };
  }
  return {sources,dough,reserves};
})();
