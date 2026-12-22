// A small modelling kit for the kitchen. Coordinates are in tabletop units, Y up.
const Craft = (() => {
  const T = THREE, PI = Math.PI, tau = PI * 2, { sin, cos, abs, sqrt, pow, max, min } = Math;
  const clamp = (x, a = 0, b = 1) => max(a, min(b, x));
  const V = (x, y, z) => new T.Vector3(x, y, z);
  let seed = 18676;
  function rand() { seed = Math.imul(1664525, seed) + 1013904223 | 0; return (seed >>> 0) / 4294967296; }
  const range = (a, b) => a + rand() * (b - a);
  const pick = a => a[Math.floor(rand() * a.length)];
  function canvas(w, h, draw) {
    const el = document.createElement('canvas'); el.width = w; el.height = h;
    draw(el.getContext('2d'), w, h); return el;
  }
  function texture(w, h, draw) {
    const map = new T.CanvasTexture(canvas(w,h,draw));
    map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
    map.wrapS = map.wrapT = T.RepeatWrapping; return map;
  }
  const materials = new Map();
  function mat(color, spec = 0x14100b, shine = 24, opts = {}) {
    return new T.MeshPhongMaterial({ color, specular:spec, shininess:shine, ...opts });
  }
  function material(m) {
    if (m.isMaterial || Array.isArray(m)) return m;
    if (!materials.has(m)) materials.set(m, mat(m));
    return materials.get(m);
  }
  function put(p, obj, x=0, y=0, z=0) { p.add(obj); obj.position.set(x,y,z); return obj; }
  const group = (p,x,y,z) => put(p, new T.Group(),x,y,z);
  function mesh(p, geo, m, x,y,z, shadow=true) {
    const o = put(p, new T.Mesh(geo,material(m)),x,y,z);
    o.castShadow = shadow; o.receiveShadow = true; return o;
  }
  const sphere = new T.SphereGeometry(1,32,20), pebble = new T.SphereGeometry(1,10,7), cube = new T.BoxGeometry(1,1,1);
  const shared = new Set([sphere,pebble,cube]);
  function ball(p,m,x,y,z,a,b=a,c=a,low=false) {
    const o=mesh(p,low?pebble:sphere,m,x,y,z); o.scale.set(a,b,c); return o;
  }
  function box(p,m,x,y,z,w,h,d) { const o=mesh(p,cube,m,x,y,z); o.scale.set(w,h,d); return o; }
  function cylinder(p,m,x,y,z,rt,rb,h,n=40) {
    return mesh(p,new T.CylinderGeometry(rt,rb,h,n),m,x,y,z);
  }
  function torus(p,m,x,y,z,r,b,n=72) {
    const o=mesh(p,new T.TorusGeometry(r,b,10,n),m,x,y,z); o.rotation.x=-PI/2; return o;
  }
  function path(p,m,points,r,n=20,sides=8) {
    const curve=new T.CatmullRomCurve3(points.map(a=>V(...a)));
    return mesh(p,new T.TubeGeometry(curve,n,r,sides,false),m);
  }
  function lathe(p,m,points,n=80) {
    return mesh(p,new T.LatheGeometry(points.map(a=>new T.Vector2(...a)),n),m);
  }
  function rounded(p,m,w,h,d,r,b=.045) {
    const s=new T.Shape(),x=w/2-b, y=d/2-b;
    s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);
    s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);
    s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);
    const g=new T.ExtrudeGeometry(s,{depth:h-2*b,bevelThickness:b,bevelSize:b,bevelSegments:4,curveSegments:10});
    g.rotateX(-PI/2);g.translate(0,b,0);
    const pos=g.attributes.position,uv=g.attributes.uv;
    for(let i=0;i<pos.count;i++) uv.setXY(i,pos.getX(i)/w+.5,.5-pos.getZ(i)/d);
    return mesh(p,g,m);
  }
  // Rectangular parametric surfaces. Normals can be re-evaluated while kneading/pinching.
  function surface(nx,ny,fn,reverse=false) {
    const g=new T.BufferGeometry(), pos=new T.BufferAttribute(new Float32Array((nx+1)*(ny+1)*3),3);
    const uv=new T.BufferAttribute(new Float32Array(pos.count*2),2), idx=[];
    for(let j=0;j<=ny;j++) for(let i=0;i<=nx;i++) {
      let k=j*(nx+1)+i, a=k+nx+1;uv.setXY(k,i/nx,j/ny);
      if(j<ny && i<nx) idx.push(k,k+1,a,k+1,a+1,a);
    }
    if(reverse) idx.reverse();g.setIndex(idx);g.setAttribute('position',pos);g.setAttribute('uv',uv);
    g.shape = function(fn) {
      for(let j=0;j<=ny;j++) for(let i=0;i<=nx;i++) pos.setXYZ(j*(nx+1)+i,...fn(i/nx,j/ny));
      pos.needsUpdate=true;g.computeVertexNormals();g.boundingSphere=null;return g;
    };
    return g.shape(fn);
  }
  function release(obj) {
    obj.traverse(o=>{ if(o.isInstancedMesh)o.dispose(); if(o.geometry && !shared.has(o.geometry)) o.geometry.dispose(); });
    obj.removeFromParent();
  }
  // Batch stationary details (grains, basket reeds, vegetable pieces) without a build tool.
  const vertexMat = mat(0xffffff,0x191510,24,{vertexColors:true,side:T.DoubleSide});
  function batch(p) {
    p.updateWorldMatrix(true,true);
    const inv=p.matrixWorld.clone().invert(), list=new Map(), old=[];
    p.traverse(o=>{
      if(!o.isMesh || o.material.transparent || Array.isArray(o.material) || o.material.vertexColors || o.isInstancedMesh) return;
      let key=materials.get(o.material.color.getHex())===o.material?vertexMat:o.material;
      if(!list.has(key))list.set(key,[]);list.get(key).push(o);
    });
    for(const [m,parts] of list) {
      if(parts.length<2)continue;
      let np=0,ni=0;for(const o of parts) {let g=o.geometry;np+=g.attributes.position.count;ni+=g.index?.count || g.attributes.position.count;}
      const g=new T.BufferGeometry(), point=V(), matrix=new T.Matrix4(), normals=new T.Matrix3();
      const attr=(name,size)=>{let a=new T.BufferAttribute(new Float32Array(np*size),size);g.setAttribute(name,a);return a;};
      const pos=attr('position',3), nrm=attr('normal',3),col=m===vertexMat?attr('color',3):null,uv=attr('uv',2);
      const idx=new (np>65535?Uint32Array:Uint16Array)(ni);let k=0,l=0;
      for(const o of parts) {
        const a=o.geometry.attributes, ids=o.geometry.index?.array;
        matrix.multiplyMatrices(inv,o.matrixWorld);normals.getNormalMatrix(matrix);
        for(let i=0;i<(ids?.length || a.position.count);i++)idx[l++]=k+(ids?ids[i]:i);
        for(let i=0;i<a.position.count;i++,k++) {
          point.fromBufferAttribute(a.position,i).applyMatrix4(matrix);pos.setXYZ(k,point.x,point.y,point.z);
          point.fromBufferAttribute(a.normal,i).applyNormalMatrix(normals);nrm.setXYZ(k,point.x,point.y,point.z);
          if(col)col.setXYZ(k,o.material.color.r,o.material.color.g,o.material.color.b);
          if(a.uv)uv.setXY(k,a.uv.getX(i),a.uv.getY(i));
        }
        old.push(o);
      }
      g.setIndex(new T.BufferAttribute(idx,1)); mesh(p,g,m);
    }
    old.forEach(o=>release(o)); return p;
  }
  const softShadow=texture(128,128,c=>{
    let gr=c.createRadialGradient(64,64,0,64,64,64);
    gr.addColorStop(0,'#fff'); gr.addColorStop(.48,'#ffffffcf'); gr.addColorStop(.8,'#ffffff45');gr.addColorStop(1,'#ffffff00');
    c.fillStyle=gr;c.fillRect(0,0,128,128);
  });
  const shadowMats={};
  function shadow(p,x,y,z,a,b=a,opacity=.38) {
    let m=shadowMats[opacity] ||= new T.MeshBasicMaterial({map:softShadow,color:0x592108,transparent:true,depthWrite:false,opacity});
    let o=mesh(p,new T.PlaneGeometry(a*2,b*2),m,x,y,z,false);o.rotation.x=-PI/2; o.receiveShadow=false; return o;
  }
  function grain(c,w,h,amt=8) {
    const im=c.getImageData(0,0,w,h),d=im.data;
    for(let i=0;i<d.length;i+=4){const q=(rand()+rand()-1)*amt;d[i]+=q;d[i+1]+=q;d[i+2]+=q;}
    c.putImageData(im,0,0);
  }
  function wood(base,planks,edge=0) {
    const map=texture(1536,1024,(c,w,h)=>{
      const step=h/planks;
      for(let n=0;n<planks;n++) {
        let off=n*step; c.save();c.beginPath();c.rect(0,off,w,step+.5);c.clip();c.fillStyle=base;c.fillRect(0,off,w,step+1);
        c.fillStyle=`rgba(80,24,4,${rand()*.14})`;c.fillRect(0,off,w,step);
        let a=range(0,tau),b=range(0,tau),cx=range(-100,w+100),cy=off+range(.1,.9)*step;
        function f(x,y){let d=(x-cx)/106,e=(y-cy)/21; return y+5*sin(x/230+a+y/60)+3*sin(x/90+b+y/63)+13*e*Math.exp(-.65*(d*d+e*e));}
        for(let j=0;j<step*1.36;j++) {
          let y=off+range(-10,step+10),x=range(-w*.65,w),end=x+range(40,w),s=rand();
          c.beginPath();for(;x<end;x+=13)c.lineTo(x,f(x,y)+range(-.32,.32));
          c.lineWidth=s<.84?range(.45,2):range(3,10);c.strokeStyle=rand()<.43?`rgba(255,227,151,${range(.04,.16)})`:`rgba(87,27,6,${range(.025,.13)})`;c.stroke();
        }
        if(n%2===1) for(let r=2;r<19;r+=2.7) {
          c.beginPath(); c.ellipse(cx,cy,r*3.9,r*.65,-.04,0,tau);c.strokeStyle='#45130130';c.lineWidth=1;c.stroke();
        }
        if(edge){ c.fillStyle='#4a1d0d';c.fillRect(0,off,w,edge);c.fillStyle='#f7b37699';c.fillRect(0,off+edge,w,2);c.fillStyle='#2b0b083b';c.fillRect(0,off+step-4,w,4); }
        c.restore();
      }
      grain(c,w,h,13);
    });
    return mat(0xffffff,0x201306,28,{map,bumpMap:map,bumpScale:.025});
  }
  const honey=wood('#d08545',1), lightWood=wood('#edb977',1), chestnut=wood('#974121',1), tableWood=wood('#af6239',8,3);
  function porcelainPattern() {
    return texture(1536,384,(c,w,h)=>{
      const bg=c.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#fffef4');bg.addColorStop(.5,'#fff8e8');bg.addColorStop(1,'#bfc3ba');c.fillStyle=bg;c.fillRect(0,0,w,h);
      const blue='#204c83';c.lineCap='round';c.strokeStyle=blue;
      for(const [y,b] of [[7,14],[27,3],[43,5],[335,4],[353,11],[379,4]]){c.fillStyle=blue;c.fillRect(0,y,w,b);}
      function petal(x,y,a,s,color){c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-16,-22,-26,-47,-5,-61);c.bezierCurveTo(0,-66,22,-53,15,-31);c.quadraticCurveTo(12,-15,0,0);c.fillStyle=color;c.fill();c.restore();}
      for(let i=0;i<8;i++) {
        c.save(); c.translate(i*192+96,182);
        for(let j=0;j<6;j++)petal(0,0,j*tau/6,.74,j%2?'#30588a':'#476b98');
        for(let j=0;j<6;j++)petal(0,0,(j+.5)*tau/6,.42,'#113b76');
        c.beginPath();c.arc(0,0,7,0,tau);c.fillStyle='#fffbdf';c.fill();
        for(let j of [-1,1]) {
          c.save();c.scale(j,j);c.lineWidth=4;c.beginPath();c.moveTo(31,-48);c.bezierCurveTo(11,-120,-88,-126,-77,-19);c.quadraticCurveTo(-66,26,-44,43);c.stroke();
          petal(-65,-72,1.87,.65,blue);petal(-58,-81,.35,.67,'#4d739b');petal(-9,-89,.6,.65,blue);petal(-73,1,.66,.5,'#4e76a3');
          c.beginPath();c.arc(68,52,6,0,tau);c.fillStyle='#305487';c.fill();c.restore();
        } c.restore();
      }grain(c,w,h,11);
    });
  }
  const china=mat(0xfffcf1,0x858488,72), cobalt=mat(0x244c86,0x9097a2,70), gold=mat(0xe9ae57,0xf2d7a2,36), lacquer=mat(0xac2820,0x675133,50);
  const pattern=mat(0xffffff,0x807980,72,{map:porcelainPattern()});
  const glaze=mat(0xffffff,0x454d59,76,{map:texture(2048,384,(c,w,h)=>{
    const gr=c.createLinearGradient(0,0,0,h);gr.addColorStop(1,'#fcfffa');gr.addColorStop(.77,'#eaf3f5');gr.addColorStop(.45,'#bacad7');gr.addColorStop(.22,'#b6c7d5');gr.addColorStop(0,'#d0d8dd');
    c.fillStyle=gr;c.fillRect(0,0,w,h);
    c.fillStyle='#1c5086'; c.fillRect(0,294,w,6);c.fillRect(0,282,w,2.2);c.fillRect(0,208,w,2.5);
    c.strokeStyle='#2a5484';c.lineWidth=3.5;c.lineCap='round';
    for(let i=0;i<16;i++){
      c.save();c.translate(i*128,245);
      for(let j=0;j<5;j++){
        c.rotate(tau/5);c.fillStyle=j%2?'#557e9e':'#275e90';c.beginPath();c.ellipse(0,-13,7.6,12,.18,0,tau);c.fill();
      }
      c.fillStyle='#effaff';c.beginPath();c.arc(0,0,4.3,0,tau);c.fill();
      c.beginPath();c.moveTo(24,6);c.bezierCurveTo(50,27,68,-29,102,-4);c.stroke();
      for(const [x,y,a] of [[44,-5,-.99],[68,10,-.71],[82,-20,.6]]){c.beginPath();c.ellipse(x,y,12,4,a,0,tau);c.fillStyle='#3f6b9a';c.fill();}
      c.restore();
    }grain(c,w,h,6);
  })});
  // The ceramic and the contact solver share these exact vertices.
  const wellProfile=[[.997,.99],[.989,1.008],[.973,1.008],[.961,.99],[.943,.872],[.916,.739],[.875,.609],[.822,.484],[.759,.38],[.68,.295],[.584,.23],[.47,.193],[.311,.178],[0,.176]];
  function wellFloor(radius,r=2.49,h=1.58){
    const x=radius/r;
    for(let i=wellProfile.length-1;i>0;i--){
      const [a,y]=wellProfile[i],[b,z]=wellProfile[i-1];
      if(x<=b)return h*(y+(z-y)*(x-a)/(b-a));
    }
    return h*1.008;
  }
  // The profile is split at the lip to give the porcelain a painted outside and a shaded well.
  function bowl(p,x,y,z,r=2,h=1.18,style='blue') {
    let b=group(p,x,y,z);b.scale.set(r,h,r);
    const red=style==='red', plain=style==='plain', trim=red?gold:cobalt;
    lathe(b,plain?china:(red?lacquer:pattern),[[0,.04],[.51,.04],[.565,.066],[.62,.114],[.705,.21],[.81,.374],[.885,.53],[.939,.69],[.976,.837],[.999,.964],[.997,.99]],96);
    lathe(b,plain?china:glaze,wellProfile,96);
    torus(b,trim,0,.997,0,.985,.021,96);
    torus(b,china,0,.025,0,.52,.027);torus(b,trim,0,.048,0,.54,.012);
    shadow(p,x,y+.003,z,r*.91,r*.87,.55);return b;
  }
  const flourMap=texture(256,256,(c,w,h)=>{c.fillStyle='#fffdfa';c.fillRect(0,0,w,h);grain(c,w,h,24);});
  const flourMat=mat(0xfff7e4,0x0d0904,8,{map:flourMap,bumpMap:flourMap,bumpScale:.024});
  const skin=mat(0xffe5b5,0x32230f,30,{side:T.DoubleSide,bumpMap:flourMap,bumpScale:.009});
  const cooked=mat(0xffeaca,0x8e7847,38,{side:T.DoubleSide});
  function mound(p,x,y,z,r,h,m=flourMat,noise=.025) {
    const a=range(0,tau);
    let g=surface(84,32,(u,v)=>{
      let t=u*tau,b=v*(1+.045*sin(6*t)+.026*sin(9*t+2)+.018*sin(13*t)),xx=cos(t)*b,zz=sin(t)*b;
      let grain=noise*(.6*sin(14*xx+a)*sin(18*zz+a)+.42*cos(34*zz+13*xx)+.30*sin(37*xx+32*zz+a)+.17*sin(74*xx-60*zz)+range(-.21,.21));
      return [xx, (1-v**1.38)**1.42 + grain*min(v*13,1) - .036*v, zz];
    });
    const o=mesh(p,g,m,x,y,z);o.scale.set(r,h,r);return o;
  }
  function dust(p,x,y,z,w,d,count,size=1) {
    const g=new T.CircleGeometry(1,6);g.rotateX(-PI/2);const o=new T.InstancedMesh(g,flourMat,count);
    const tmp=new T.Object3D();
    for(let i=0;i<count;i++) {
      let a=rand()*tau,r=sqrt(rand()),s=range(.004,.026)*size*(1.12-.64*r);
      tmp.position.set(x+cos(a)*r*w,y+rand()*.004,z+sin(a)*r*d);tmp.scale.set(s,1,s*range(.5,1.3));tmp.rotation.y=a;tmp.updateMatrix();o.setMatrixAt(i,tmp.matrix);
    }
    p.add(o);o.receiveShadow=true;return o;
  }
  return {T,PI,tau,V,sin,cos,abs,sqrt,pow,min,max,clamp,rand,range,pick,canvas,texture,mat,material,put,group,mesh,ball,box,cylinder,torus,path,lathe,rounded,surface,release,batch,shadow,grain,honey,lightWood,chestnut,tableWood,china,cobalt,gold,lacquer,pattern,glaze,wellFloor,bowl,flourMat,skin,cooked,mound,dust};
})();
