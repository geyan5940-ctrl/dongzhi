class Worktop {
  constructor(canvas) {
    const {T,V,group}=Craft;
    this.canvas=canvas;
    const r=this.renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
    r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
    this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(35,1,.15,72);
    this.kitchen=Kitchen.environment(this.scene);
    this.world=group(this.scene,0,.222,.972);
    this.aim=V(0,.78,.45);this.clock=0;this.tilt=39;this.zoom=1;this.high=true;
    this.cursor={x:0,y:0};this.offset={x:0,y:0};this.anchors=[];
    this.liquid=Well.liquids();this.createParticles();this.resize();
  }
  resize() {
    const {clamp,max,min}=Craft;
    this.width=innerWidth;this.height=innerHeight;this.aspect=this.width/this.height;
    this.resolution=min(devicePixelRatio,this.high?1.75:1.14,Math.sqrt((this.high?3100000:1150000)/this.width/this.height));
    this.renderer.setPixelRatio(this.resolution);this.renderer.setSize(this.width,this.height,false);
    this.camera.aspect=this.aspect;
    this.viewHeight=max(9.97,7.21/this.aspect);this.viewWidth=this.viewHeight*this.aspect;
    this.kitchen.place(this.viewWidth);this.orient();
  }
  orient(){
    const {PI,sin,cos,clamp,max,min}=Craft;
    const a=this.tilt*PI/180, c=this.camera, dist=this.viewHeight*1.64;
    c.position.set(this.offset.x,dist*sin(a)+this.offset.y,dist*cos(a)).add(this.aim);
    c.lookAt(this.aim);c.fov=2*Math.atan(this.viewHeight/(2*dist*this.zoom))*180/PI;
    c.setViewOffset(this.width,this.height,0,(this.height<480?.059:0)*this.height,this.width,this.height);
    c.updateProjectionMatrix();c.updateMatrixWorld();
  }
  project(pos) {
    const p=pos.clone().project(this.camera);
    return {x:(1+p.x)*this.width*.5,y:(1-p.y)*this.height*.5};
  }
  createParticles() {
    const {T,texture}=Craft;
    this.particles=[];
    const dot=texture(48,48,(c,w,h)=>{
      const gr=c.createRadialGradient(24,24,0,24,24,24);gr.addColorStop(0,'white');gr.addColorStop(.46,'#ffffffef');gr.addColorStop(1,'#ffffff00');c.fillStyle=gr;c.fillRect(0,0,w,h);
    });
    for(let i=0;i<3;i++){
      const max=500,geo=new T.BufferGeometry(),position=new T.BufferAttribute(new Float32Array(max*3),3);
      geo.setAttribute('position',position);geo.setDrawRange(0,0);
      const points=new T.Points(geo,new T.PointsMaterial({color:i===2?0xe3fcff:0xfff7df,map:dot,transparent:true,depthWrite:false,opacity:i===1?.173:.96,size:[.097,.568,.155][i]}));
      this.particles.push({items:[],position,points});this.world.add(points);points.frustumCulled=false;
    }
  }
  emit(kind,point,number,dir=[0,.9,0],spread=1,life=.7) {
    let a=this.particles[kind].items;
    for(let i=0;i<number&&a.length<490;i++) {
      const v=dir.map((d,i)=>d+Craft.range(-1,1)*spread);
      a.push({x:point[0],y:point[1],z:point[2],v,life:life*Craft.range(.69,1.2)});
    }
  }
  moveParticles(dt) {
    for(const [n,obj] of this.particles.entries()){
      let k=0;
      for(const pt of obj.items) {
        pt.life-=dt;if(pt.life<0 || pt.y<.04)continue;
        const v=pt.v;v[1]-=(n===1?-.38:8.4)*dt;
        pt.x+=v[0]*dt;pt.y+=v[1]*dt;pt.z+=v[2]*dt;
        if(n===2 && (pt.y<1.282||Math.hypot(pt.x,pt.z)>2.305))continue;
        obj.position.setXYZ(k,pt.x,pt.y,pt.z);obj.items[k++]=pt;
      }
      obj.items.length=k;obj.points.geometry.setDrawRange(0,k);obj.position.needsUpdate=true;
    }
  }
  station(state) {
    const {T,PI,tau,V,sin,cos,abs,sqrt,pow,min,max,clamp,rand,range,pick,texture,mat,material,group,mesh,ball,box,cylinder,torus,path,lathe,rounded,surface,release,batch,shadow,honey,lightWood,chestnut,china,cobalt,gold,lacquer,bowl,flourMat,skin,cooked,mound,dust}=Craft;
    const {dumpling,blends,recipes,filling,carrot,scallion,cabbage,rollingPin,sieve,ladle,cleaver,servingPositions}=Food;
    this.state=state;this.liquid.clear();this.dropping=false;this.placePortion=this.removePortion=null;
    // The kitchen sack moves onto the work surface for measuring, then returns to the table.
    const {sack,left}=this.kitchen;
    left.add(sack);sack.scale.setScalar(1);sack.position.set(-.22,.085,-1.06);
    if(this.stage)release(this.stage);
    this.targets={};this.tipping=false;this.cutTargets=[];
    const root=this.stage=group(this.world);this.anchors=[];this.spoon=null;
    this.particles.forEach(o=>{o.items.length=0;});
    this.kitchen.roller.visible=['mix','blend'].includes(state.mode);
    this.kitchen.board.visible=!['cook','ready'].includes(state.mode);
    const s=state,mode=s.mode;
    this.tiltTarget=({gather:45,blend:45,knead:44,rope:48,divide:49,thin:49,dice:50,chop:48,roll:50,fill:51,seal:41,ready:47,cook:47,end:44})[mode]||39;
    this.zoomTarget=({roll:1.04,fill:1.04,seal:1.04,chop:1.103,knead:1.076,end:.99})[mode]||1;
    this.updateStation=()=>{};this.pop=0;this.reaction=0;this.folding=false;this.turn=0;
    const bigBowl=()=>bowl(root,0,0,0,2.49,1.58);
    if(mode==='gather'||mode==='blend') {
      bigBowl();const mix=Well.mixture(this,root,s),get=mode==='gather'?Bench.sources(this,root,s):null;
      this.updateStation=(t,dt)=>{mix(t,dt);get?.(t,dt);};
    } else if(mode==='knead') {
      this.updateStation=Well.knead(this,root,s);
    } else if(['rope','divide','thin','dice'].includes(mode)){
      this.updateStation=Bench.dough(this,root,s);
    } else if(mode==='recipe') {
      const trays=[];
      for(let i=0;i<3;i++) {
        const a=group(root,(i-1)*2.677,0,0);trays.push(a);
        bowl(a,0,0,0,1.326,.672,i===1?'red':'blue');
        const veg=group(a,0,.155,0);
        if(i===0){
          cabbage(veg,.354,.721,-.221,1.065).rotation.z=-.391;
          filling(veg,-.381,.138,.312,.601,.674,0,249);
        }
        if(i===1){
          for(let j=0;j<12;j++)scallion(veg,-.775+.099*j,.177,range(-.12,.146),range(.762,.917)).rotation.set(-.676,0,-.412);
          for(let j=-1;j<=1;j++)ball(veg,j===1?0xffe2b0:0xedbf8b,j*.568,.422,.459,.306,.429,.304).rotation.z=j*.69;
        }
        if(i===2)Mince.prawns(veg);
        batch(veg);
      }
      this.updateStation=(t,dt)=>{
        const scale=min(1,this.aspect/.836);
        root.scale.setScalar(max(.845,scale));
        trays.forEach((tray,i)=>{
          const focus=i===s.recipe;
          tray.scale.setScalar(tray.scale.x+((focus?1.039:.903)-tray.scale.x)*(1-Math.exp(-dt*10)));
          tray.position.z+=((focus?.196:0)-tray.position.z)*(1-Math.exp(-dt*10));
        });
      };
    } else if(mode==='chop') {
      const chunks=s.cuts.map((_,i)=>({base:group(root,(i-4.5)*.474,.007,0),depth:-1}));
      const knife=cleaver(root);knife.rotation.y=-1.113;
      this.updateStation=()=>{
        chunks.forEach((item,i)=>{
          if(item.depth!==s.cuts[i]){
            if(item.pile)release(item.pile);
            item.depth=s.cuts[i];item.pile=Mince.chopping(group(item.base),s.recipe,i,item.depth);
          }
          this.cutTargets[i]=this.project(item.base.localToWorld(V(0,.18,0)));
        });
        const impact=this.reaction;
        knife.position.set(chunks[max(0,s.lastCut)].base.position.x,.013+.94*(1-impact),.005);
        knife.rotation.z=-.044*(1-impact);
      };
    } else if(mode==='mix') {
      bigBowl();
      const scale=min(1,.788+.128*Math.log2(s.bowls)),r=1.825*scale,y=Craft.wellFloor(r)+.025;
      const a=filling(root,0,y,0,r,1.05*scale,s.recipe,Math.ceil((466+788*Recipe.fineness(s))*scale*scale),true);
      const sticks=group(root);sticks.rotation.z=-.318;
      for(let j of [-1,1]){cylinder(sticks,chestnut,0,1.29,j*.147,.091,.054,2.78);torus(sticks,gold,0,2.257,j*.147,.086,.016);}
      let n=0;
      this.updateStation=(t,dt)=>{
        n+=(s.mix/100-n)*(1-Math.exp(-dt*8));
        const phase=n*tau*2.4;
        a.rotation.y=phase*.72;a.userData.stir(n);
        sticks.position.set(.52*r*cos(phase),y+.26*scale+.052*sin(t*2),-.54*r*sin(phase));
      };
    } else if(['roll','fill','seal','stock'].includes(mode)) {
      dust(root,0,.006,.22,1.977,1.67,1148,1.27);
      // Model the wrapper, spoonfuls and the folded dumpling in one local frame.
      // The finished dumpling is 1.36 tabletop units across on a 9.43-unit board.
      const focus=group(root,0,0,.374);focus.scale.setScalar(.386);
      const size=1.76,fine=Recipe.fineness(s),stock=mode==='stock';
      let tray=null;
      if(s.wrapped.length){
        tray=group(root,stock?-.551:-2.871,.006,stock?.42:-.136);sieve(tray,0,0,0,stock?2.041:1.455);
        const visible=stock?Recipe.plate(s).items:s.wrapped.slice(-6),spots=servingPositions(visible.length,stock?1.312:.909);
        visible.forEach((item,i)=>{
          const d=dumpling(tray,{...item,size:stock?(visible.length>10?.428:.514):.479});
          d.position.set(spots[i][0],stock?.472:.339,spots[i][1]);d.rotation.y=spots[i][2];
        });
      }
      const sideBowl=group(root,2.926,.007,-.314);bowl(sideBowl,0,0,0,1.188,.714);
      const side=filling(sideBowl,0,.246,0,.954,.631,s.recipe,Math.ceil(158+249*fine));
      const reserved=max(0,s.pieces-(stock?0:1));
      if(reserved)Bench.reserves(root,min(reserved,14),-min(6,reserved-1)*.247,-2.409);
      if(stock&&s.flour%Recipe.portion){
        const r=.211*Math.cbrt(s.flour%Recipe.portion/Recipe.portion);
        ball(root,skin,-2.162,.58*r,-2.239,r*1.218,r*.7,r*.82);
        ball(root,skin,-2.162+r,.43*r,-2.239+r*.296,.68*r,.493*r,.54*r);
      }
      const arrange=()=>{
        const narrow=clamp((1.079-this.aspect)*2.39);
        sideBowl.position.set(2.926-.633*narrow,.007,-.314-narrow*1.097);sideBowl.scale.setScalar(1-.207*narrow);
        const q=Math.cbrt(s.filling/s.prepared);side.visible=q>0;side.scale.setScalar(q);
        side.position.y=Craft.wellFloor(.954*q,1.188,.714)+.028;
        if(tray&&!stock){tray.position.set(-2.871+.576*narrow,.006,-.136-narrow*1.085);tray.scale.setScalar(1-.258*narrow);}
      };
      if(stock)this.updateStation=arrange;
      else if(mode==='seal') {
        const build=contents=>dumpling(focus,{contents,size,mask:s.mask,fill:s.fill,roll:s.roll,recipe:s.recipe,detail:true,fine});
        let piece=build(),fold=0,prevMask=s.mask;this.folding=true;
        shadow(focus,0,.014,.074,2.072,1.024,.449);
        this.updateStation=(t,dt)=>{
          arrange();
          if(s.mask!==prevMask){
            const contents=piece.userData.inside;
            contents.removeFromParent();release(piece);piece=build(contents);prevMask=s.mask;
            piece.userData.fold(1,Mince.radius(s.roll)/size);
          }
          if(fold<1){
            fold=min(1,fold+dt*1.72);this.folding=fold<1;
            piece.userData.fold(fold*fold*(3-2*fold),Mince.radius(s.roll)/size);
          }
          piece.scale.y=size*(1-.067*this.reaction);piece.position.y=.004;
          this.anchors=piece.userData.hotspots.map(p=>this.project(piece.localToWorld(p.clone())));
        };
      } else {
        const disc=Mince.wrapper(focus),shade=shadow(focus,0,.009,.017,1,1,.554);
        const pin=mode==='roll'?rollingPin(focus,0,.394,0):null;
        if(pin)pin.scale.set(1.314,1.29,1.29);
        const drop=mode==='fill'?Mince.dispenser(this,focus,s,sideBowl):null;
        this.updateStation=t=>{
          arrange();const r=Mince.radius(s.roll);
          disc.scale.set(r,3.49/(r*r),r*.971);shade.scale.set(r*1.159,r*1.096,1);
          if(pin){
            pin.position.z=(s.held?s.dy:sin(s.roll/6)*.63)*r*.813;
            const radius=.263*pin.scale.y;
            let support=0;
            for(let j=-12;j<=12;j++){
              const d=radius*j/12;
              support=max(support,Mince.doughTop(r,0,pin.position.z+d)+sqrt(max(0,radius*radius-d*d)));
            }
            pin.position.y=support+.002;pin.rotation.x=pin.position.z/radius;
          }
          drop?.(t);
        };
      }
    } else if(mode==='ready'||mode==='cook') {
      const iron=mat(0x293642,0x8796a2,45),stove=group(root,0,-.219,0);
      cylinder(stove,iron,0,.182,0,2.325,2.466,.34,72);
      torus(stove,gold,0,.287,0,2.38,.043);
      const flames=torus(stove,new T.MeshBasicMaterial({color:0xff9637}),0,.366,0,2.027,.153);
      lathe(stove,lacquer,[[0,.423],[1.727,.427],[1.945,.499],[2.224,.704],[2.423,.996],[2.52,1.45],[2.522,1.728],[2.464,1.771],[2.365,1.695],[2.303,1.116],[2.135,.886],[0,.822]],96);
      torus(stove,iron,0,1.742,0,2.464,.108);torus(stove,gold,0,1.672,0,2.506,.036);
      for(let i of [-1,1])path(stove,iron,[[i*2.363,1.421,-.64],[i*3.08,1.583,-.681],[i*3.285,1.62,0],[i*3.08,1.583,.681],[i*2.363,1.421,.64]],.157);
      shadow(stove,0,.008,0,3.23,2.852,.628);
      lathe(stove,mat(0x43555b,0x4a6b74,38),[[2.362,1.687],[2.295,1.12],[2.13,.897],[0,.831]],96);
      const water=Well.pool(this.liquid,stove,3);
      const batchItems=Recipe.inPot(s),count=batchItems.length;
      const places=servingPositions(count,count>=5?1.586:count===1?0:1.018);
      const tools=mode==='cook'?Bench.sources(this,root,s,true):null;
      const stirrer=group(stove);stirrer.visible=false;
      const spoon=ladle(stirrer,true);spoon.scale.setScalar(.595);spoon.rotation.z=1.071;
      let items=[],swirl=0;
      if(mode==='cook')items=batchItems.map((it,i)=>{
        const size=count>=13?.379:count>=9?.48:count>=6?.543:.611;
        const a=group(stove);let normal=dumpling(a,{...it,size,done:true,recipe:s.recipe});
        const broken=()=>dumpling(a,{...it,size,done:true,burst:true,recipe:s.recipe});
        return {a,normal,broken,split:false};
      });
      const bubbleMat=mat(0xc9edef,0xffffff,66,{transparent:true,depthWrite:false,opacity:.44});
      let bubbles=[];for(let i=0;i<88;i++){
        let ang=rand()*tau,r=range(.2,2.238);
        const b=ball(stove,bubbleMat,sin(ang)*r,1.508,cos(ang)*r,1,1,1,true);
        b.castShadow=false;b.renderOrder=2;bubbles.push(b);
      }
      this.updateStation=(t,dt)=>{
        tools?.(t,dt);
        const heat=s.heat,bubbling=clamp((heat-.644)/.356)**1.65;
        this.liquid.boil(bubbling);water(t,2.341,1.513,.002+.019*bubbling+.009*s.stir);
        swirl+=dt*(.071+s.stir*.681);
        flames.visible=s.fire>0;flames.scale.setScalar(.935+.04*s.fire+.023*sin(t*14));
        stirrer.visible=s.stir>0;
        if(stirrer.visible){
          const turn=(1.75-s.stir)*4.74;stirrer.position.set(1.484*cos(turn),1.216+.226*cos(turn),1.491*sin(turn));stirrer.rotation.y=-turn;
        }
        bubbles.forEach((b,i)=>{
          const u=(t*(.74+heat*.91)+(i*.731))%1,rad=(.029+.011*(i%6))*sin(u*PI)*(.46+.58*bubbling);
          b.scale.set(rad,rad*.68,rad);b.visible=i/88<bubbling&&u>.08;
        });
        items.forEach((it,i)=>{
          const [x,z,rot]=places[i],a=it.a,phase=t*2.324+i*2.79,d=batchItems[i],step=clamp((s.cookTime-d.arrival)*2);
          a.visible=s.cookTime>=d.arrival;
          if(d.torn&&!it.split){it.split=true;it.normal.visible=false;it.broken();this.emit(2,[a.position.x,1.491,a.position.z],15,[0,2,0],1.48,.45);}
          const angle=d.loose?swirl:0,bob=d.loose?.047:0;
          a.position.set(x*cos(angle)+z*sin(angle)+bob*sin(phase),.854+.533*d.rise+bob*cos(phase)+1.891*(1-step*step),z*cos(angle)-x*sin(angle)+bob*cos(phase));
          a.rotation.set(bob*3*sin(phase),rot+angle+bob*sin(phase),bob*1.52*cos(phase));
        });
        if(rand()<dt*25*clamp((heat-.54)/.46))this.emit(1,[range(-1.629,1.583),1.494,range(-1.445,.754)],2,[.153,1.075,-.21],.485,1.245);
      };
    } else if(mode==='end') {
      const platter=group(root);bowl(platter,0,0,0,2.963,.715);
      const garnish=group(platter);
      for(let i=0;i<21;i++){
        let a=i*tau/21+rand()*.13,r=range(2.04,2.334);
        if(i%4)torus(garnish,pick([0x8aae3b,0x72a433,0x53772d]),sin(a)*r,.276+(r-2)*.28,cos(a)*r,.074,.029,12);
        else ball(garnish,0xd54f28,sin(a)*r,.297+(r-2)*.28,cos(a)*r,.044,.033,.089,true).rotation.y=a;
      }batch(garnish);
      const plate=Recipe.plate(s).items,n=plate.length;
      const places=servingPositions(n,n>4?1.779:n===1?0:1.314);
      plate.forEach((item,i)=>{
        const [x,z,rot]=places[i],a=dumpling(platter,{...item,size:n>=13?.442:n>=9?.541:.648,done:true,burst:item.torn,recipe:s.recipe});
        const y=Craft.wellFloor(Math.hypot(x,z)+.145,2.963,.715)+.009;
        a.position.set(x,y,z);a.rotation.y=rot;
        shadow(platter,x,y+.003,z,.972*a.scale.x,.573*a.scale.x,.351);
      });
      this.updateStation=(t,dt)=>{
        platter.rotation.y=this.turn+.132*sin(t*.644);if(rand()<dt*15)this.emit(1,[range(-1.64,1.64),.95,range(-.94,.39)],1,[.128,1,-.083],.248,1.55);
      };
    }
    this.updateStation(this.clock,0);
  }
  tick(dt) {
    this.clock+=dt;const ease=1-Math.exp(-dt*5.61);
    this.tilt+=(this.tiltTarget-this.tilt)*ease;this.zoom+=(this.zoomTarget-this.zoom)*ease;
    this.offset.x+=(this.cursor.x*.582-this.offset.x)*ease;this.offset.y+=(this.cursor.y*.241-this.offset.y)*ease;
    this.orient();this.reaction=Math.max(0,this.reaction-dt*3.742);
    const {flour}=this.kitchen.sack.userData;
    const remaining=this.state.bag/Recipe.bagSize;
    flour.visible=remaining>0;flour.position.y=-(1-remaining)*.9;
    this.updateStation(this.clock,dt);this.moveParticles(dt);
    this.liquid.render(this);
  }
  pulse(){this.reaction=1;}
  still() {
    this.liquid.render(this);
    const image=document.createElement('canvas');image.width=this.canvas.width;image.height=this.canvas.height;
    image.getContext('2d').drawImage(this.canvas,0,0);return image;
  }
}
