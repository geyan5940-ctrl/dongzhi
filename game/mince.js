// Each cut has a curved spine and a varying cross section. A batch is one
// indexed mesh, so hundreds of shreds don't become hundreds of draw calls.
const Mince=(()=>{
  const {T,V,tau,PI,sin,cos,sqrt,min,max,abs,pow,clamp,mesh,mat,group,surface,wellFloor}=Craft;
  const relish=mat(0xffffff,0x302016,39,{side:T.DoubleSide,vertexColors:true,bumpMap:Craft.flourMat.map,bumpScale:.018});
  const pulp=mat(0xffffff,0x281810,26,{side:T.DoubleSide,vertexColors:true});
  const palettes={
    pork:[0xb34e40,0xd27161,0xc15b50,0xdf816b,0xac4936,0xdd8779,0xd46657],
    fat:[0xffdbaf,0xf3c5a6,0xfedac4],
    leaf:[0x88a039,0x709337,0xb5bd54,0xc8ce71,0x86aa44,0x598431],
    rib:[0xf2dfac,0xd8d289,0xdef09b,0xe6e2ad],
    chive:[0x235421,0x36762b,0x619331,0x1f6327,0x53802b,0x2c6929],
    egg:[0xe99723,0xffc338,0xf5ae24,0xffd761,0xffc74a,0xffde79],
    shrimp:[0xfa977d,0xef8865,0xfdba9a,0xfbc5a0,0xffae8d],
    cap:[0x854529,0x532e24,0x78402a,0x9f5530]
  };
  const mix=[['pork','pork','pork','pork','pork','fat','pork','pork','leaf','rib','rib','leaf','rib','leaf','chive','chive'],
    ['egg','egg','egg','egg','egg','egg','egg','egg','chive','chive','chive','chive','chive','chive','chive','chive'],
    ['shrimp','shrimp','shrimp','shrimp','shrimp','shrimp','shrimp','shrimp','egg','egg','cap','cap','chive','chive','leaf','rib']];
  const baseColors=[0xa54c37,0x797619,0xb86d48];
  const seedFor=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const tint=(c,f)=>new T.Color(c).multiplyScalar(f);
  const signed=(v,n)=>Math.sign(v)*pow(abs(v),n);
  function cuts(random){
    const positions=[],colors=[],uv=[],index=[],turn=[];
    function add(kind,x,y,z,size,angle,lean=0,stretch=1,base=0,twist=0){
      const flat=['leaf','chive','rib'].includes(kind),curl=kind==='shrimp',meat=kind==='pork',egg=kind==='egg';
      const shade=tint(palettes[kind][Math.floor(random()*palettes[kind].length)],.73+random()*.36);
      const fat=tint(kind==='cap'?0xecd2a1:0xffe8c7,.85);
      const len=size*stretch*(flat?1.53:curl?1.51:meat?1.23:1.02),width=size*(kind==='chive'?.41:flat?.74:curl?.63:.82);
      const height=size*(kind==='chive'?.174:flat?.32:curl?.62:.72),curve=(random()-.5)*(flat?.84:.67),a=random()*tau;
      const ca=cos(angle),sa=sin(angle),cl=cos(lean),sl=sin(lean);
      const start=positions.length/3,steps=flat?5:curl?9:7,sides=flat?8:7;
      for(let i=0;i<=steps;i++){
        const u=i/steps,d=u*2-1;
        const end=i===0||i===steps,round=flat?(end?.025:1):pow(max(.0002,1-d*d),egg?.26:.42);
        const t=flat?(end?d:d*1.49):d;
        const bulge=round*(curl?.94+.085*sin(25*u)+.15*d:.93+.16*cos(13*u+a));
        const bend=size*(curl?d*d*.82:curve*(d*d-.2)+.12*sin(u*6+a));
        for(let j=0;j<sides;j++){
          const v=j/sides,ang=v*tau+(flat?PI/8:.17*sin(i+a));
          const rough=flat?1:.76+random()*(egg?.52:.4);
          const dx=len*t+size*(random()-.5)*(flat?.058:.19);
          const dy=height*bulge*signed(sin(ang),flat?.42:1)*rough+size*(flat?.16:.105)*sin(u*6+a+cos(ang)*1.4);
          const dz=width*bulge*signed(cos(ang),flat?.4:1)*rough+bend;
          const xx=dx*cl-dy*sl,yy=dy*cl+dx*sl;
          positions.push(x+xx*ca-dz*sa,max(base,y+yy),z+xx*sa+dz*ca);
          const marble=meat&&sin(ang*2.03+u*6+a)>.77?.35:curl?.52*max(0,cos(25*u+sin(ang))):kind==='cap'&&dy<0?.72:flat&&j===2?.19:egg&&random()<.13?.32:0;
          const k=(.82+.16*sin(ang)+.17*random())*(flat&&end?1.23:1);
          colors.push((shade.r+(fat.r-shade.r)*marble)*k,(shade.g+(fat.g-shade.g)*marble)*k,(shade.b+(fat.b-shade.b)*marble)*k);
          uv.push(u*.16,v*.13);turn.push(twist);
          if(i<steps){const h=start+i*sides+j,l=start+i*sides+(j+1)%sides;index.push(h,h+sides,l,l,h+sides,l+sides);}
        }
      }
    }
    function build(parent,bowlY=null){
      const g=new T.BufferGeometry();
      for(const [key,data,dim] of [['position',positions,3],['color',colors,3],['uv',uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(data,dim));
      // Stirring rotates about the centre without changing the radial
      // distance, so the same floor bound is valid for the whole motion.
      if(bowlY!==null){
        const pos=g.attributes.position;
        for(let i=0;i<pos.count;i++){
          const floor=wellFloor(Math.hypot(pos.getX(i),pos.getZ(i)))+.007;
          pos.setY(i,max(pos.getY(i),floor-bowlY));
        }
      }
      g.setIndex(index);g.computeVertexNormals();const obj=mesh(parent,g,relish);
      if(turn.some(x=>x)){
        const p=g.attributes.position,n=g.attributes.normal,ref=p.array.slice(),ns=n.array.slice();
        let last=-1;
        obj.userData.stir=q=>{
          if(q===last)return;last=q;
          let prev=NaN,c,s;
          for(let i=0;i<p.count;i++){
            if(prev!==turn[i]){prev=turn[i];c=cos(q*prev);s=sin(q*prev);}
            const j=i*3;
            p.setXYZ(i,ref[j]*c-ref[j+2]*s,ref[j+1],ref[j]*s+ref[j+2]*c);
            n.setXYZ(i,ns[j]*c-ns[j+2]*s,ns[j+1],ns[j]*s+ns[j+2]*c);
          }
          p.needsUpdate=n.needsUpdate=true;
        };
      }
      return obj;
    }
    return {add,build};
  }
  // Small dark crevices between the chopped ingredients, rather than a
  // smooth coloured sphere poking through the individual pieces.
  function body(parent,recipe,r,h,random,small=false){
    const n=small?19:56,m=small?8:21,phase=random()*tau;
    function profile(v,a){
      return h*pow(1-v*v,.67)*(.82+.07*sin(6*a+v*8)*v+.062*cos(9*a+phase)*v+.05*sin(21*v+phase));
    }
    const geo=surface(n,m,(u,v)=>{
      const a=u*tau,d=r*v*(small?.84+.066*cos(7*a+phase):.967+.03*cos(7*a));
      return [cos(a)*d,max(.001,profile(v,a)-(small?.14:.066)*h),sin(a)*d];
    });
    const rgb=[],c=tint(baseColors[recipe],.74);
    for(let i=0;i<geo.attributes.position.count;i++){const k=.67+random()*.53;rgb.push(c.r*k,c.g*k,c.b*k);}
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));mesh(parent,geo,pulp);return profile;
  }
  function filling(p,x,y,z,r,h,recipe=0,cnt=330,loose=false){
    const a=group(p,x,y,z),random=seedFor(1710+recipe*63+cnt),chop=cuts(random),palette=mix[recipe];
    const profile=body(a,recipe,r,h,random),w=r*1.93/sqrt(cnt);
    for(let i=0;i<cnt;i++){
      const theta=tau*random(),v=sqrt(random())*.97,d=v*r;
      const k=Math.floor(random()*(loose?8:16))+(loose&&cos(theta)>.12*random()?8:0),kind=palette[k];
      const size=w*(.57+random()*.79)*(kind==='chive'?1.06:1);
      const Y=profile(v,theta)+size*(.13+.37*random());
      chop.add(kind,d*cos(theta),Y,d*sin(theta),size,tau*random(),random()*.96-.48,.84+random()*.48,.002,loose?(random()-.5)*tau*1.67:0);
    }
    const top=chop.build(a,loose?y:null);
    a.userData.stir=top.userData.stir;return a;
  }
  // A peeled prawn curls into a C. The thinner translucent bands follow
  // its segments instead of a chain of spheres.
  const shell=mat(0xffffff,0x684638,46,{vertexColors:true,side:T.DoubleSide});
  function prawns(parent){
    const random=seedFor(857),n=32,m=11;
    for(let i=0;i<8;i++){
      const angle=i*2.4,d=i<6?.708:.302;
      const p=group(parent,cos(angle)*d,i<6?.235:.431,sin(angle)*d);
      p.rotation.set(.18*(random()-.5),angle*1.35,.27*(random()-.5));
      const colors=[];
      const geo=surface(m,n,(u,v)=>{
        const a=4.26*v-.91,t=tau*u,g=.12*sin(v*tau*6+sin(t)*.41);
        const r=.14*(1+g)*(.14+.86*sin(PI*v)**.38)*(1.38-.64*v);
        const core=.266-.043*v+r*cos(t),stripe=.5+.5*cos(v*tau*6+sin(t)*.5);
        const mix=clamp(.48+.4*cos(t)+.22*stripe-.25*v);
        colors.push(.92,.675-.487*mix,.532-.432*mix);
        return [cos(a)*core,sin(t)*r+.036*cos(a*1.53),sin(a)*core];
      });
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));mesh(p,geo,shell);
    }
    const herbs=cuts(random);
    for(let j=0;j<19;j++){
      const t=random()*tau,d=.25+random()*.43;
      herbs.add('chive',sin(t)*d,.684-.36*d,cos(t)*d,.066,t+random(),random()*.44);
    }
    herbs.build(parent);
  }
  function chopping(parent,recipe,i,depth=0){
    const random=seedFor(641+recipe*87+i*19+depth*109),pile=cuts(random);
    const what=Recipe.ingredients[recipe][i];
    const kind=({'白菜':i%2?'rib':'leaf','猪肉':'pork','虾仁':'shrimp','香菇':'cap','鸡蛋':'egg','韭菜':'chive'})[what];
    const stalk=kind==='chive',leaf=kind==='leaf'||kind==='rib';
    if(!depth){
      // Each lane is a section of the actual ingredient, not a generic pile of cubes.
      if(leaf){
        const shift=.14*sin(i*4);
        for(let j=0;j<3;j++){
          const ribs=[],phase=2*i+j*1.4;
          const g=surface(20,36,(u,v)=>{
            const d=2*u-1,ruffle=.067*sin(17*v+phase)+.03*sin(47*v-d*3);
            const x=d*(.157+.112*sqrt(v))*(1+.14*sin(21*v+j))+.048*sin(6*v+i+j);
            const y=.041+j*.083+.05*cos(7*v+phase)+.055*Math.exp(-d*d*17)+d*d*(.058+ruffle)*v;
            const z=1.055+shift-.053*j-2.12*v+.181*d*d*v+.062*sin(12*d+phase)*v*v;
            const c=new T.Color(0xfff4cd).lerp(new T.Color([0x80a23c,0x4a8c3c,0x9fbe45][j]),clamp(1.37*v-.26+.376*abs(d)+ruffle));
            ribs.push(c.r,c.g,c.b);return [x,max(.009,y),z];
          });
          g.setAttribute('color',new T.Float32BufferAttribute(ribs,3));mesh(parent,g,relish);
        }
        return parent;
      }
      if(kind==='pork'){
        const h=.342+random()*.103;
        const slab=Craft.rounded(parent,[0xcf6258,0xd9766a,0xd56657][i%3],.471,h,1.985+random()*.183,.117,.057);
        slab.position.z=(random()-.5)*.186;slab.rotation.y=.013*sin(i);
        const point=(u,v)=>[(u-.5)*.391,h+.006,slab.position.z+v+.055*sin(5*u+i)+.017*cos(14*u)];
        for(let j=-2;j<=2;j++){
          const z=j*.373+random()*.166-.08;
          Craft.path(parent,j===-2?0xffd3ba:0xf3ab91,Array.from({length:7},(_,k)=>point(k/6,z)),j===-2?.053:.012+random()*.014,12,6);
        }
        Craft.ball(parent,0xfcc5b3,0,h*.66,slab.position.z+1.011,.188,.046,.039,true);
        return parent;
      }
      if(kind==='cap'){
        for(let j=-1;j<=1;j++){
          const z=j*.69;Craft.ball(parent,0xdebb84,0,.088,z,.219,.092,.286);
          Craft.ball(parent,0x865029,0,.181,z,.226,.142,.307);
          for(const a of [-1,1])Craft.path(parent,0xeace92,[[-.123,.303,z-.109*a],[0,.322,z],[.123,.303,z+.109*a]],.012,8,5);
        }
        return parent;
      }
      const shrimp=kind==='shrimp',n=stalk?11:shrimp?3:17;
      for(let j=0;j<n;j++){
        const sz=stalk?.09:shrimp?.231:.106+random()*.087;
        const x=(random()-.5)*(stalk?.36:shrimp?.14:.354),y=stalk?.064+.024*j:.095+.153*random();
        const z=stalk?random()*.21-.1:shrimp?(j-1)*.713:(random()-.5)*1.936;
        pile.add(kind,x,y,z,sz,PI/2+(stalk?.123:shrimp?.72:4)*(random()-.5),0,stalk?7.5:1.24,.006);
      }
    }else{
      // More passes reduce the dimensions of individual cuts, not the footprint of the whole pile.
      const size=.148/Math.pow(1+.89*depth,.61),count=min(210,Math.ceil(18+18*depth));
      for(let j=0;j<count;j++){
        const x=(random()-.5)*.471,z=(random()-.5)*2.09,w=size*(.66+random()*.74);
        const cut=kind==='pork'&&j%6===0?'fat':kind;
        pile.add(cut,x,.022+w*.52+random()*.168*(1-z*z*.65),z,w,random()*tau,(random()-.5)*.62,.82+random()*.64,.005);
      }
      if(depth>5)Craft.ball(parent, palettes[kind][1],0,.062,0,.246,.073,1.03,true);
    }
    pile.build(parent);return parent;
  }
  // Fixed landing sites, bottom course first. No change to earlier portions
  // when a new spoonful is released or the last one is taken back.
  const sites=[[0,0,0],[-.48,0,-.03],[.46,0,.035],[-.218,0,.36],[.207,0,-.37],[-.245,0,-.365],[.243,0,.365],
    [-.21,.28,.01],[.245,.287,-.047],[-.61,.187,.09],[.613,.19,-.108],[.024,.258,.298],[-.044,.265,-.31],[.012,.508,-.033]];
  function portion(parent,recipe,i,fine=.5){
    const a=group(parent),random=seedFor(729+recipe*323+i*248),chop=cuts(random),palette=mix[recipe];
    const profile=body(a,recipe,.343,.33,random,true);
    const density=Math.round(26+fine*54);
    for(let j=0;j<density;j++){
      const t=random()*tau,v=sqrt(random())*.965,d=v*.335,kind=palette[Math.floor(random()*16)];
      const size=(.053+random()*.067)*sqrt(46/density)*(kind==='chive'?.88:1);
      chop.add(kind,d*cos(t),profile(v,t)+size*.21,d*sin(t),size,tau*random(),random()*.84-.42,.88+.35*random(),.003);
    }
    for(let j=0;j<14;j++){
      const t=(j+random())*tau/14,d=.272+random()*.047;
      const kind=palette[Math.floor(random()*16)];
      chop.add(kind,d*cos(t),.048,d*sin(t),.048+random()*.043,t+1.3,.26-random()*.5,.9,.003);
    }
    chop.build(a);a.rotation.y=i*2.31;a.scale.z=.88;return a;
  }
  const radius=roll=>.717+roll*.01648;
  // Same segments as the lathed wrapper surface. Use this for rolling and for
  // the contact height of every spoonful, including the opening frame of seal.
  const top=[[0,.163],[.641,.145],[.872,.134],[.939,.13],[.983,.107],[1,.069]];
  function doughTop(r,x,z){
    const d=clamp(Math.hypot(x,z/.971)/r);
    for(let i=1;i<top.length;i++){
      const [a,h]=top[i-1],[b,y]=top[i];
      if(d<=b)return (h+(y-h)*(d-a)/(b-a))*3.49/(r*r);
    }
  }
  const wrapperMat=mat(0xffedca,0x201709,22,{side:T.DoubleSide,vertexColors:true,bumpMap:Craft.flourMat.map,bumpScale:.013});
  function wrapper(parent){
    const colors=[],rand=seedFor(503);
    const geo=surface(112,28,(u,v)=>{
      const t=u*tau,k=28*v,d=min(1,k/25);
      const w=1+d*d*(.014*sin(t*3+.5)+.008*sin(t*8+1)+.004*cos(t*13+2)+.003*cos(t*21));
      const rough=.0015*rand(),b=.92+.041*rand()+.025*sin(5*t)*d;
      colors.push(b,b-.014,b-.037);
      const r=d*w*(k<=25?1:k<=26?.995:k<=27?.961:0);
      const h=k<=25?doughTop(1,d,0)/3.49-rough:k<=26?.036:k<=27?.009:.005;
      return [cos(t)*r,h,sin(t)*r];
    });
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    return mesh(parent,geo,wrapperMat);
  }
  function landing(i,r){
    const [x,y,z]=sites[i];return V(x,y+doughTop(r,x,z)+.003,z);
  }
  function placed(p,recipe,grams,roll,fine){
    const a=group(p);
    for(let i=0;i<grams/Recipe.fillingScoop;i++)portion(a,recipe,i,fine).position.copy(landing(i,radius(roll)));
    return a;
  }
  function dispenser(view,parent,s,sideBowl){
    const r=radius(s.roll),stack=[],scoop=group(parent);
    const base=group(scoop);base.scale.set(.51,.4,.435);
    Craft.lathe(base,Craft.honey,[[0,-.29],[.38,-.236],[.697,-.055],[.84,.156],[.812,.205],[.756,.182],[.618,.015],[.312,-.126],[0,-.15]],44);
    const stem=group(scoop,.32,.026,0);stem.rotation.z=-1.286;
    Craft.lathe(stem,Craft.honey,[[.069,0],[.085,.16],[.067,.61],[.102,1.52],[.111,1.65],[.079,1.74],[.001,1.76]],24);
    for(const h of [1.3,1.36])Craft.torus(stem,Craft.chestnut,0,h,0,.103,.012,28);
    const from=V(0,0,0);
    view.placePortion=count=>{
      const i=count-1,food=portion(parent,s.recipe,i,Recipe.fineness(s)),start=max(view.clock,(stack.at(-1)?.start??-1)+.138);
      food.visible=false;stack.push({food,start,spot:landing(i,r)});view.dropping=true;
    };
    view.removePortion=()=>{
      const slot=stack.pop();if(slot)Craft.release(slot.food);
      view.dropping=!!stack.length&&view.clock<stack.at(-1).start+.307;
    };
    for(let i=0;i<s.fill/Recipe.fillingScoop;i++){
      const food=portion(parent,s.recipe,i,Recipe.fineness(s)),spot=landing(i,r);stack.push({food,spot,start:-1});food.position.copy(spot);
    }
    const tween=q=>{q=clamp(q);return q*q*(3-2*q);};
    return t=>{
      from.set(0,.54+.43*Math.cbrt(s.filling/s.prepared),0);parent.worldToLocal(sideBowl.localToWorld(from));
      scoop.position.copy(from);scoop.rotation.set(0,.39,.04,'YXZ');
      view.dropping=false;
      for(const {food,start,spot} of stack){
        const age=t-start;
        if(age<.307)view.dropping=true;
        food.visible=age>=0;if(!food.visible)continue;
        if(age>=.433){food.position.copy(spot);continue;}
        const travel=tween(age/.159),back=tween((age-.245)/.18),slide=tween((age-.115)/.092),u=clamp((age-.167)/.14);
        const above=V(spot.x+.33,spot.y+.91,spot.z-.073);
        scoop.position.copy(from).lerp(above,travel*(1-back));
        scoop.position.y+=1.27*(sin(travel*PI)+sin(back*PI));
        scoop.rotation.z=.04+.97*slide*(1-back);
        if(age<.167){
          food.position.copy(scoop.position);food.position.x-=slide*.39;
          food.position.y+=.048-slide*.14;food.position.z+=slide*.067;
        }else{
          food.position.copy(spot);food.position.y+=.81*(1-u*u);
        }
      }
    };
  }
  return {filling,prawns,chopping,placed,radius,doughTop,wrapper,dispenser};
})();
