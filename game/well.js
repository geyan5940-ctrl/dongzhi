// Water is drawn over the opaque scene, using the already lit food as its bed.
// The low-resolution mode uses alpha blending instead of a second render pass.
const Well=(()=>{
  const {T,V,PI,tau,min,max,abs,sqrt,sin,cos,pow,clamp,group,mesh,mat,surface,range,rand,wellFloor,flourMat,skin}=Craft;
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
  const flat=(u,v)=>[v*cos(u*tau),0,v*sin(u*tau)];
  function liquids(){
    const target=new T.WebGLRenderTarget(1,1,{depthBuffer:true});
    const vars={bed:{value:target.texture},hasBed:{value:0},time:{value:0},heat:{value:0}};
    const materials=new Map();
    const sheets=[];
    function water(parent,geo,kind=0){
      // kind: well, falling stream, ladle, kettle, bead
      if(!materials.has(kind))materials.set(kind,new T.ShaderMaterial({
        transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
        uniforms:{...vars,kind:{value:kind}},
        vertexShader:`varying vec3 P,N; varying vec4 projected; varying vec2 coord;
          void main(){
            P=(modelMatrix*vec4(position,1.)).xyz;
            N=normalize((normalMatrix*normal)*mat3(viewMatrix)); coord=uv;
            projected=projectionMatrix*viewMatrix*vec4(P,1.);gl_Position=projected;
          }`,
        fragmentShader:`#include <common>
          uniform sampler2D bed; uniform float time,heat,hasBed,kind;
          varying vec3 P,N; varying vec4 projected; varying vec2 coord;
          float shine(vec3 r,vec3 l,float s){return pow(max(0.,dot(r,normalize(l))),s);}
          void main(){
            vec3 eye=normalize(cameraPosition-P); vec3 n=normalize(N);
            if(dot(n,eye)<0.) n=-n;
            bool jet=kind==1. || kind==4.; bool pot=kind==3.;
            vec2 q=P.xz*10.; float t=time*(pot?2.2:1.3);
            float ripple=sin(q.x*.81+q.y+t)*cos(q.y*.91-t*.71);
            float edge=smoothstep(.88,1.,coord.y);
            if(!jet){
              n.xz+=(.014+(pot?.035*heat:.009))*vec2(ripple,cos(q.x+q.y*.62-t));
              n.xz+=edge*.145*vec2(cos(coord.x*PI2),sin(coord.x*PI2));
            }
            n=normalize(n);vec3 r=reflect(-eye,n);
            float f=pow(1.-max(dot(n,eye),0.),3.);
            vec3 env=mix(vec3(.34,.18,.09),vec3(.52,.74,.9),smoothstep(-.07,.21,r.y));
            vec2 pane=r.xy/max(.05,-r.z);
            float windowLight=(1.-smoothstep(.53,.60,abs(pane.x+.26)))*(1.-smoothstep(.26,.32,abs(pane.y-.94)));
            windowLight*=smoothstep(.012,.032,abs(fract((pane.x+.2)*3.)-.5));
            windowLight*=smoothstep(.014,.035,abs(pane.y-.95));
            float glint=shine(r,vec3(-.5,1.,-.67),92.)+.86*shine(r,vec3(.39,.94,-.91),260.);
            vec2 uv=projected.xy/projected.w*.5+.5;
            vec2 bend=jet?n.xy*.014:n.xz*(pot?.045:.024);
            vec3 base=texture2D(bed,clamp(uv+bend,.001,.999)).rgb;
            vec3 tint=pot?vec3(.36,.57,.58):vec3(.48,.73,.8);
            vec3 through=mix(base*vec3(.69,.86,.94),tint,pot?.37:.24);
            if(hasBed<.5)through=tint;
            vec3 color=mix(through,env,(jet?.26:.11)+.55*f);
            color+=vec3(.76,.9,1.)*(windowLight*(jet?.63:pot?.045:.105)+glint*(pot?.38:.63)+f*.32);
            if(jet){color+=vec3(.74,.9,1.)*(.6*pow(abs(n.x),14.)+.74*pow(max(0.,dot(n,normalize(vec3(-.55,.13,.8)))),35.));}
            gl_FragColor=vec4(color,hasBed>.5?(jet?.88:.97):clamp(.31+glint*.46+f+.13*windowLight,.31,.84));
            #include <colorspace_fragment>
          }`
      }));
      const o=mesh(parent,geo,materials.get(kind),0,0,0,false);
      o.renderOrder=kind===0||kind===3?1:2;o.frustumCulled=false;sheets.push(o);return o;
    }
    function render(view){
      const {renderer:r,scene,camera}=view;
      const active=sheets.filter(o=>o.visible);vars.time.value=view.clock;
      const refract=view.high&&active.length>0;
      vars.hasBed.value=+refract;
      if(refract){
        const scale=min(1,1280/r.domElement.width);
        target.setSize(Math.round(r.domElement.width*scale),Math.round(r.domElement.height*scale));
        active.forEach(o=>o.visible=false);
        r.setRenderTarget(target);r.render(scene,camera);r.setRenderTarget(null);
        active.forEach(o=>o.visible=true);r.shadowMap.autoUpdate=false;
      }
      r.render(scene,camera);r.shadowMap.autoUpdate=true;
    }
    return {water,render,clear(){sheets.length=0;},boil(h){vars.heat.value=h;}};
  }
  // Radial integration uses tabletop volume units. Powder is loose, whereas
  // water fills gaps and compacts it; a little free water remains in the well.
  const ml=.017, bulk=.56, segments=96, rows=42;
  const powderMat=mat(0xffffff,0x070605,8,{map:flourMat.map,bumpMap:flourMat.map,bumpScale:.038,vertexColors:true});
  const crumbMat=mat(0xf4dbb4,0x15100a,18,{bumpMap:flourMat.map,bumpScale:.032,side:T.DoubleSide});
  function bed(parent){
    const g=surface(segments,rows,flat),a=g.attributes;
    const colors=new T.BufferAttribute(new Float32Array(a.position.count*3),3);g.setAttribute('color',colors);
    const powder=mesh(parent,g,powderMat);
    const n=560,flakes=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),flourMat,n);
    flakes.frustumCulled=false;flakes.receiveShadow=true;parent.add(flakes);
    const grain=Array.from({length:n},()=>[rand()*tau,sqrt(rand()),.005+.059*rand()**4,rand()]);
    const tmp=new T.Object3D(),tint=new T.Color();
    let radius=0,height=0,wet=0,ratio=0,crest=0,level=0,poolR=0,outerR=0,outerLevel=0;
    function section(v){return pow(max(0,1-v**1.78),1.41)*(1-.88*wet*Math.exp(-v*v/(.097+.12*wet)));}
    function irregular(x,z){return sin(x*10+z*7+sin(18*z))*cos(z*13+cos(x*14))+.51*sin(x*25-z*19+cos(z*29))+.32*cos(z*40+x*38)+.21*sin(x*72-z*49);}
    function width(t,v){return radius*v*(1+.029*sin(t*5+.32)+.023*cos(t*3+1.8)+.018*sin(9*t+.53)+.009*sin(17*t));}
    function top(v,x,z){
      const d=sqrt(x*x+z*z),floor=wellFloor(d)+.004;
      const h=height*section(v);
      const rough=(.018+.048*wet*Math.exp(-((v-.54)**2)/.047))*irregular(x,z);
      return floor+max(.001,h+height*rough*min(1,v*7,(1-v)*8));
    }
    function shape(grams,water){
      powder.visible=flakes.visible=grams>.01;
      if(!powder.visible){radius=height=poolR=outerR=0;level=.28;return;}
      ratio=water/grams;wet=smooth(ratio/.42)**.20;
      radius=1.968*Math.cbrt(grams/200)*(1+.045*wet);
      let integral=0,peak=-1;
      for(let i=0;i<96;i++){
        const v=(i+.5)/96,q=section(v);integral+=2*v*q/96;
        if(q>peak){peak=q;crest=v;}
      }
      const volume=grams*ml/bulk*(1-.23*wet);
      height=volume/(PI*radius*radius*integral);
      for(let j=0;j<=rows;j++)for(let i=0;i<=segments;i++){
        const u=i/segments,t=u*tau,v=j/rows,r=width(t,v),x=cos(t)*r,z=sin(t)*r,k=j*(segments+1)+i;
        const wetness=wet*(1-smooth((v-.36-.19*wet+.043*irregular(x,z))/.26));
        const tone=.96+.022*irregular(x,z)-.05*v-.19*wetness;
        colors.setXYZ(k,tone,tone*(.975-.123*wetness),tone*(.924-.204*wetness));
        a.position.setXYZ(k,x,top(v,x,z),z);a.uv.setXY(k,x*.59,z*.59);
      }
      colors.needsUpdate=a.position.needsUpdate=a.uv.needsUpdate=true;g.computeVertexNormals();g.boundingSphere=null;
      flakes.count=Math.ceil(n*(grams/200)**.67);
      for(let i=0;i<flakes.count;i++){
        const [t,v,b,spin]=grain[i],r=width(t,v),x=r*cos(t),z=r*sin(t);
        const wetness=wet*(1-smooth((v-.49)/.32)),s=b*(.68+wetness*1.5)*min(1,radius)*min(1,(1-v)*13);
        tmp.position.set(x,top(v,x,z)+s*.19,z);tmp.rotation.set(spin*4,t,t*3);
        tmp.scale.set(s,s*.79,s*.9);tmp.updateMatrix();flakes.setMatrixAt(i,tmp.matrix);
        flakes.setColorAt(i,tint.setRGB(.96-.15*wetness,.96-.28*wetness,.96-.39*wetness));
      }
      flakes.instanceMatrix.needsUpdate=flakes.instanceColor.needsUpdate=true;
      // Fill the centre first. At excessive hydration spread the surplus
      // over the actual slope, not a fixed disc the diameter of the bowl.
      outerR=poolR=0;level=top(0,0,0);
      if(water>.01){
        const reach=max(.049,crest*min(.964,sqrt(ratio/Recipe.hydration.high)));
        poolR=radius*(reach+.064)*1.015;
        level=wellFloor(radius*reach)+height*section(reach)+.009;
        const surplus=(water-grams*Recipe.hydration.high)*ml;
        if(surplus>0){
          // Surplus runs down to the foot of the mound. Integrate annuli
          // from the wet ridge to the wall, then find their common level.
          const start=radius*crest,dr=(2.39-start)/96;
          const rings=Array.from({length:96},(_,i)=>{
            const x=start+dr*(i+.5);
            return [wellFloor(x)+height*section(x/radius),tau*x*dr];
          });
          let lo=wellFloor(0),hi=1.53;
          for(let k=0;k<15;k++){
            const mid=(lo+hi)*.5;
            let vol=0;for(const [ground,area] of rings)vol+=area*max(0,mid-ground);
            if(vol>surplus)hi=mid;else lo=mid;
          }
          outerLevel=lo;outerR=2.39;
          while(outerR>0&&wellFloor(outerR)>outerLevel)outerR-=.003;
          if(outerLevel>=level){level=outerLevel;poolR=outerR;outerR=0;}
        }
      }
    }
    return {shape,get outerR(){return outerR;},get outerLevel(){return outerLevel;},get level(){return level;},get radius(){return poolR;},
      at(x,z){let t=Math.atan2(z,x),v=Math.hypot(x,z)/max(width(t,1),.001);return max(top(clamp(v),x,z),v*radius<poolR?level:0);}};
  }
  function pool(liquid,parent,kind){
    const sheet=liquid.water(parent,surface(76,26,flat),kind);
    let last=-1;
    return (t,r,h,wave,impactX=0)=>{
      sheet.visible=r>.008;if(!sheet.visible)return;
      sheet.position.y=h;
      if(last===r && !wave)return;
      last=wave?-1:r;
      sheet.geometry.shape((u,v)=>{
        const x=r*v*cos(u*tau),z=r*v*sin(u*tau),d=Math.hypot(x-impactX,z),edge=1-v**6;
        let ripple=kind===3 ? sin(x*6+t*5)*cos(z*7-t*3.2)+.54*sin(9*d-t*7) :
          sin(25*d-16*t)*Math.exp(-d*1.72)-1.1*Math.exp(-d*d*45);
        return [x,wave*ripple*edge+min(.013,r*.04)*v**18,z];
      });
    };
  }
  // Intersect a horizontal free surface with the tipped spoon's curved well.
  function spoonWater(liquid,spoon){
    const sheet=liquid.water(spoon,surface(56,10,flat),2);
    const profile=[[0,-.166],[.143,-.164],[.308,-.148],[.49,-.078],[.613,.025],[.668,.148],[.699,.18]];
    return (a,flow)=>{
      const slope=Math.tan(a),lip=.164-.694*slope;
      const level=lip-.019*(1-flow)+.015*flow;
      // At a steep angle the remaining volume is a cap near the low rim.
      const cx=-min(.66,slope*.98),radii=[];
      for(let i=0;i<=56;i++){
        const t=i*tau/56;let l=0,h=1.4;
        for(let j=0;j<10;j++){
          const mid=(l+h)*.5,x=cx+mid*cos(t),d=Math.hypot(x,mid*sin(t));
          let k=1;while(k<6&&profile[k][0]<d)k++;
          const [d0,b]=profile[k-1],[d1,e]=profile[k];
          const floor=.93*(b+(e-b)*(d-d0)/(d1-d0));
          if(d>.699||floor>level-x*slope)h=mid;else l=mid;
        }
        radii.push(l);
      }
      sheet.geometry.shape((u,v)=>{
        const r=radii[Math.round(u*56)]*v,x=cx+r*cos(u*tau);
        return [x,level-x*slope+.004*v**9,r*.82*sin(u*tau)];
      });
    };
  }
  // Bounded display volume keeps the mound inside the bowl even for a full bag.
  // Both components use the same scale so hydration remains unchanged.
  function mixture(view,root,s){
    const flour=bed(root),centre=pool(view.liquid,root,0),outside=pool(view.liquid,root,0);
    const blob=Craft.ball(root,crumbMat,0,.27,0,1),stirring=s.mode==='blend';
    const sticks=group(root);
    for(const i of [-1,1]){
      Craft.cylinder(sticks,Craft.chestnut,i*.126,1.47,0,.073,.04,2.95);
      Craft.torus(sticks,Craft.gold,i*.126,2.6,0,.071,.012);
    }
    sticks.visible=stirring;sticks.rotation.z=-.39;
    const crumbs=group(root);
    for(let i=0;i<114;i++){
      const t=rand()*tau,r=sqrt(rand()),w=range(.067,.212);
      const flake=Craft.ball(crumbs,crumbMat,r*cos(t),.21+sqrt(1-r*r)*.526,r*sin(t),w,w*.8,w*.89,true);
      flake.rotation.z=t;
    }
    Craft.batch(crumbs);
    let previous='';
    return (t,dt)=>{
      const amount=200*(1-Math.exp(-s.flour/162)),ratio=s.water/max(1,s.flour);
      const gather=s.blend*.01*clamp(1-max(0,ratio-.63)*2.54);
      const key=[s.flour,s.water,gather].join('/');
      if(previous!==key){flour.shape(amount*(1-gather*.94),amount*min(5,ratio)*(1-gather));previous=key;}
      const phase=s.blend*.143,f=view.reaction;
      centre(t,s.flour?flour.radius:s.water?min(2.1,.74+sqrt(s.water)*.089):0,s.flour?flour.level:wellFloor(min(2.1,.74+sqrt(s.water)*.089))+.022,.009*f);
      outside(t,flour.outerR,flour.outerLevel,.006*f);
      sticks.position.set(.737*cos(phase),.406+.104*f,-.74*sin(phase));
      blob.visible=crumbs.visible=gather>.01;
      const k=Math.cbrt(amount*gather/200);
      blob.scale.set(1.24*k,.64*k,1.21*k);blob.position.y=.287+.45*k;
      crumbs.scale.set(1.32*k,k*1.22,1.32*k);crumbs.position.y=.28+.19*k;crumbs.rotation.y=phase*.61;
    };
  }
  function knead(view,root,s){
    const scale=.59+.57*(1-Math.exp(-s.flour/167)),blob=group(root);
    const dough=Craft.ball(blob,crumbMat,0,0,0,1);
    dough.geometry=new T.SphereGeometry(1,56,32);
    const pos=dough.geometry.attributes.position,ref=pos.array.slice();
    const shade=Craft.shadow(root,0,.009,0,1.653*scale,1.39*scale,.5);
    const basin=group(root);Craft.bowl(basin,0,0,0,2.49,1.58);
    Craft.dust(root,0,.006,0,2.14,1.86,960,1.26);
    const crumbs=group(blob);
    for(let i=0;i<65;i++){
      const t=i*2.4,r=range(.8,1.18),w=range(.07,.196);
      Craft.ball(crumbs,crumbMat,r*cos(t),.54+.44*sqrt(max(0,1-r*r)),r*sin(t),w,w*.86,w*1.07,true);
    }
    Craft.batch(crumbs);let elapsed=0;
    view.tipping=true;
    return (t,dt)=>{
      elapsed+=dt;view.tipping=elapsed<1.08;
      const turn=smooth(elapsed/.73),fall=smooth((elapsed-.31)/.48),out=smooth((elapsed-.72)/.48);
      basin.visible=out<1;basin.rotation.z=-1.97*turn;
      basin.position.set(-2.376*turn-3*out,2.82*turn+out*3.6,-.71*turn-out*2);
      const k=1-s.knead/100,press=view.reaction,dx=s.dx*.41*press,dz=s.dy*.39*press;
      shade.visible=fall>.78;shade.position.set(dx,.009,dz);
      blob.position.set(-.51*turn*(1-fall)+dx,.34*(1-turn)+1.97*turn*(1-fall),dz-.46*turn*(1-fall));
      blob.scale.setScalar(scale);crumbs.scale.setScalar(.83+k*.24);crumbs.visible=k>.34;
      dough.material=k>.4?crumbMat:skin;
      for(let i=0;i<pos.count;i++){
        const x=ref[i*3],y=ref[i*3+1],z=ref[i*3+2],d=(x-s.dx*.68)**2+(z-s.dy*.68)**2;
        const ripple=1+k*(.092*cos(z*9+2)*cos(y*9+x*8)+.067*sin(x*14+z*5+y*10)+.05*sin(y*7-x*6))+.04*k*k*cos(x*29+sin(y*14))*cos(z*24-y*11);
        pos.setXYZ(i,x*(1.29+.106*press)*ripple,max(.004,.79*(.79+y*ripple-.54*press*max(0,y)*Math.exp(-d*3))),z*(1.17+.156*press)*ripple);
      }
      pos.needsUpdate=true;dough.geometry.computeVertexNormals();dough.geometry.boundingSphere=null;
    };
  }
  return {liquids,pool,mixture,knead,spoonWater};
})();
