// A frame-locked camera and choreography for the game's existing 3-D workshop.
// All times are seconds. No real-time timers, input events or gameplay file edits.
(() => {
const {V,T,PI,tau,sin,cos,min,max,clamp,group,ball,cylinder,mat}=Craft;
const mix=(a,b,p)=>a+(b-a)*p, ease=x=>(x=clamp(x),x*x*(3-2*x));
const ramp=(t,a,b)=>ease((t-a)/(b-a)),pulse=(t,a,w)=>1-ease(Math.abs(t-a)/w);
const canvas=document.getElementById('master');canvas.width=innerWidth;canvas.height=innerHeight;
const g=canvas.getContext('2d',{alpha:false}),W=1920,H=1080,scale=innerWidth/W;
g.scale(scale,scale);g.imageSmoothingQuality='high';
let view,s,prev='',supper,kneaders,village,light,blur,grain;
const stamps=[5.46,5.68,5.90,6.12,6.34,6.58,6.8,7.02,7.24,7.46],pinches=[29.21,29.53,29.85,30.17,30.49],sips=[36.66,38.18,39.70];
const timeLine=[[3.5,'recipe'],[5.25,'chop'],[7.75,'mix'],[9.5,'gather'],[13,'blend'],[14.75,'knead'],[17.75,'rope'],[19.5,'divide'],[20.75,'thin'],[22,'dice'],[23.75,'roll'],[26,'fill'],[28.5,'seal'],[31,'stock'],[32.5,'ready'],[34.5,'cook'],[42,'end'],[44.55,'eat']];
function image(src){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src;});}
window.setup=async ([pic,lamp])=>{
 [village,light]=await Promise.all([image(pic),image(lamp),document.fonts.load('126px Brush','冬至饺子铺')]);
 blur=Craft.canvas(village.width,village.height,(c,w,h)=>{c.filter='blur(5px)';c.drawImage(village,-10,-8,w+20,h+16);});
 grain=Craft.canvas(320,320,(c,w,h)=>{const d=c.createImageData(w,h);for(let i=0;i<d.data.length;i+=4){d.data[i]=d.data[i+1]=d.data[i+2]=Math.floor(Math.random()*256);d.data[i+3]=9;}c.putImageData(d,0,0);});
 view=new Worktop(document.createElement('canvas'));s=Recipe.fresh();view.camera.clearViewOffset();
 return [view.width,view.height,document.fonts.check('126px Brush')];
};
function shoot(x,y,z,h,pitch,yaw,lens=1.83){
 const a=pitch*PI/180,b=yaw*PI/180,dist=h*lens,cam=view.camera,aim=V(x,y,z).add(view.world.position);
 cam.fov=360/PI*Math.atan(.5/lens);cam.position.copy(aim).add(V(sin(b)*cos(a),sin(a),cos(b)*cos(a)).multiplyScalar(dist));
 cam.lookAt(aim);cam.updateProjectionMatrix();cam.updateMatrixWorld();
}
// Little red sleeves, matching the cook at the dinner table.
function hands(root){
 const peach=mat(0xffc598),red=mat(0xc92520),ochre=mat(0xe4a23c);
 const pair=[-1,1].map(sign=>{
  const q=group(root);ball(q,peach,0,.034,.062,.48,.236,.52);
  for(let j=0;j<4;j++)ball(q,peach,(j-1.5)*.199,.02,-.305,.136,.155,.31-.024*Math.abs(j-1)).rotation.x=-.14;
  ball(q,peach,-sign*.367,.006,.063,.194,.166,.324).rotation.y=sign*.358;
  for(const [z,r,b,h,col] of [[3.38,.588,.37,6.01,red],[.456,.381,.396,.135,ochre],[.594,.404,.394,.037,ochre]])cylinder(q,col,0,.142,z,r,b,h,28).rotation.x=PI/2;
  q.rotation.order='YXZ';return q;
 });
 return (mode,u,k,press,swipe)=>{
  pair.forEach((hand,i)=>{const side=2*i-1,big=mode==='knead',little=mode==='thin',scale=little?.679:.952;
   const entry=big?ramp(u,.92,1.32):ramp(u,-.12,.24),finish=big?1-ramp(u,2.69,3):1-ramp(u,little?.94:1.41,little?1.25:1.75),out=1-entry*finish;
   const height=big?1.286-.198*press:little?.822-.411*k:1.708-.948*k;
   hand.visible=entry>0;hand.scale.setScalar(scale);hand.position.set((big?.502:little?.305+.369*k:.605+.77*k)*side+side*.38*out,height+.16*scale+.325*out+.078*swipe,(big?.307:little?.565:.682)+swipe*(big?.194:.293)+out*3.39);
   hand.rotation.set(-.218+.05*swipe,side*(big?.246:.092),-side*(big?.214:.08));
  });
 };
}
// A wire skimmer carries the same centre dumpling through the cut to the platter.
let skimmer,centre,flames;
function strainer(parent){
 const base=group(parent),steel=mat(0xa5b1bc,0xe3f5ff,71),wire=mat(0x736b62,0xb8b7ac,50);
 for(let i=0;i<8;i++){
  const r=.108+i*.085;Craft.torus(base,i===7?steel:wire,0,.367*r*r,0,r,i===7?.031:.012,56);
 }
 for(let j=0;j<8;j++){
  const a=PI*j/8;Craft.path(base,steel,Array.from({length:13},(_,k)=>{const r=(k-6)*.118;return [r*cos(a),.367*r*r-.007,r*sin(a)];}),.012,16,5);
 }
 for(const side of [-1,1])Craft.path(base,steel,[[.667,.175,side*.235],[.87,.216,side*.061],[1.625,.444,side*.049]],.029);
 const stick=group(base,1.49,.399,0);stick.rotation.z=-1.282;
 cylinder(stick,Craft.chestnut,0,1.216,0,.126,.097,2.571);for(const h of [.052,.123,2.301])Craft.torus(stick,Craft.gold,0,h,0,.104,.015,30);
 return base;
}
function burner(stove){
 const ring=group(stove,0,.319,0),orange=new T.MeshBasicMaterial({color:0xff7921}),lemon=new T.MeshBasicMaterial({color:0xffda69});
 const pieces=[];
 for(let i=0;i<49;i++){
  const a=tau*i/49,tip=group(ring,2.192*cos(a),0,2.192*sin(a));tip.rotation.z=.228*cos(a);tip.rotation.x=-.228*sin(a);
  const shape=new T.ConeGeometry(.136,.338,12);Craft.mesh(tip,shape,orange,0,.16,0,false);ball(tip,lemon,.027*cos(a),.093,.027*sin(a),.098,.117,.098,true);pieces.push(tip);
 }
 return (t,fire)=>{ring.visible=!!fire;pieces.forEach((piece,i)=>piece.scale.y=.948+.22*sin(t*17+i*19)+.091*sin(t*29+i*4));};
}
function enter(mode){
 s.mode=mode;
 if(mode==='mix'){s.cuts.fill(5);s.chops=50;}
 if(mode==='gather'){s.mix=100;Recipe.prepare(s);}
 if(mode==='blend'){s.flour=108;s.water=54;s.bag-=108;s.bucket-=54;s.spoon=s.pouring=s.dip=null;}
 if(mode==='rope'){s.knead=100;Recipe.planCuts(s);}
 if(mode==='divide')s.rope=100;
 if(mode==='thin')s.divided=2;
 if(mode==='dice')s.thin=100;
 if(mode==='roll'){s.pieces=9;s.held=true;}
 if(mode==='fill'){s.roll=70;s.fill=0;}
 if(mode==='seal'){s.fill=12;s.mask=0;}
 if(mode==='stock'){s.mask=31;Recipe.seal(s);Recipe.repeatWrap(s);}
 if(mode==='cook'){s.mode='ready';s.heat=1;Recipe.drop(s);s.mode='cook';}
 if(mode==='end'){s.pouring=s.spoon=s.dip=null;s.fire=0;s.served=s.wrapped.length;}
 if(mode==='eat')s.mode='end';
 view.station(s);prev=mode;
 kneaders=['knead','rope','thin'].includes(mode)?hands(view.stage):null;
 if(['ready','cook'].includes(mode))flames=burner(view.stage.children[0]);
 if(mode==='cook'){
  const stove=view.stage.children[0];skimmer=strainer(stove);centre=stove.children.filter(q=>q.children[0]?.userData.hotspots).at(-1);
 }
 if(mode==='end'){
  const plate=view.stage.children[0];skimmer=strainer(plate);centre=plate.children.filter(q=>q.userData.hotspots).at(-1);centre.userData.floor=centre.position.y;
 }
 if(mode==='eat')supper=Supper.place(view);
}
function pour(t,start,kind,level){
 const a=t-start;
 s.dip=a>=-.48&&a<-.24?{kind,level:level*ramp(a,-.43,-.24)}:null;
 s.spoon=a>=-.24&&a<0?{kind,level}:null;
 s.pouring=a>=0&&a<.9?{kind,level,age:a}:null;
}
function block(t,dt){
 const [start,mode]=timeLine.findLast(([a])=>t>=a),u=t-start,r=(a,b)=>ramp(u,a,b);
 view.clock=t;if(mode!==prev)enter(mode);view.reaction=0;
 let blade,split;
 switch(mode){
 case 'recipe':{
   let f=r(.25,1.96);shoot(-1.97*f,.494,.127,6.38-2.65*f,35+11*f,9-21*f);break;}
 case 'chop':{
   const i=stamps.filter(a=>a<t-.018).length;
   for(let j=0;j<10;j++)s.cuts[j]=j<i?3:0;
   s.lastCut=min(i,9);view.reaction=max(...stamps.map(a=>pulse(t,a,.124)));
   blade=-2.133+.474*stamps.slice(0,-1).reduce((v,a)=>v+ramp(t,a+.046,a+.163),0);
   shoot(-.485+.97*r(0,2.5),.452,0,3.624-.36*r(0,2.5),44+7*r(0,2.5),-13+22*r(0,2.5));break;}
 case 'mix':s.mix=100*r(.05,1.52);shoot(0,1.01,0,4.73-.637*r(0,1.75),67-14*r(0,1.75),16-23*r(0,1.75));break;
 case 'gather':{
   if(u<1.76)pour(u,.61,'flour',.855);else pour(u,2.33,'water',.78);
   s.flour=108*r(.91,1.227);s.water=54*r(2.63,2.923);
   const x=-2.6+2.31*r(.41,1.155)+2.52*r(1.33,2.1)-2.17*r(2.29,2.938);
   shoot(x,1.278,0,4.969+.887*r(1,1.869)-1.42*r(2.4,3.5),35+18*r(.59,1.3)-11*r(1.64,2.3)+15*r(2.45,3.26),-7+14*r(.63,2.26));break;}
 case 'blend':s.blend=100*r(0,1.68);shoot(0,.81,0,4.39-.67*r(0,1.75),61+13*r(0,1.75),10-18*r(0,1.75));break;
 case 'knead':{
   const p=r(1.03,2.85),q=r(.79,1.43);s.knead=100*p;s.dx=.27*sin(u*8);s.dy=cos((u-1.418)*13)*-.37;
   view.reaction=(.5-.5*cos((u-1.178)*13))*r(1.1,1.32)*(1-r(2.65,2.94));
   kneaders(mode,u,p,view.reaction,s.dy*2.31);
   shoot(-.695*(1-q),1.07-.418*q,0,5.597-2.439*q,34+21*q,-15+25*r(0,3));break;}
 case 'rope':case 'thin':{
   const small=mode==='thin',p=r(.02,small?1.098:1.526),wave=sin(13*u);
   s[small?'thin':'rope']=100*p;s.dx=.077*wave;s.dy=wave;view.reaction=.48+.45*cos(13*u);kneaders(mode,u,p,view.reaction,wave);
   shoot(0,small?.335:.627,.354,small?2.91-.245*p:3.837+.37*p,small?53:49,small?8-14*p:13-17*p);break;}
 case 'divide':split=0;s.divided=u>=.598?2:0;view.reaction=pulse(u,.598,.304);shoot(0,.528,.294,3.85-.39*r(0,1.25),34+16*r(0,1.26),-15+7*r(0,1.26));break;
 case 'dice':{
   const cuts=[.237,.599,.961,1.323];s.diced=[0,1,2,3,5][cuts.filter(a=>u>=a).length];s.pieces=s.diced;split=-.867+.578*cuts.slice(0,-1).reduce((v,a)=>v+ramp(u,a+.048,a+.275),0);
   view.reaction=max(...cuts.map(a=>pulse(u,a,.182)));shoot(-.205+.41*r(0,1.74),.277,.379,2.73-.332*r(0,1.75),39+13*r(0,1.75),-13);break;}
 case 'roll':s.roll=70*r(.02,2.14);s.dy=.974*sin(u*10.244);shoot(0,.219,.41,3.19-.879*r(0,2.25),41+26*r(0,2.25),16-19*r(0,2.25));break;
 case 'fill':{
   const count=min(6,max(0,Math.floor((u-.055)/.387)+1));while(s.fill<count*2){s.fill+=2;s.filling-=2;view.placePortion(s.fill/2);}
   const q=r(.101,1.92);shoot(1.359-1.318*q,.308,.307,3.538-1.621*q,53-12*q,11-22*q);break;}
 case 'seal':{
   const n=pinches.filter(a=>a<=t).length;s.mask=(1<<n)-1;view.reaction=max(...pinches.map(a=>pulse(t,a,.133)));
   shoot(0,.213,.399,1.987-.657*r(.01,1.263)+.21*r(1.991,2.55),49-28*r(0,1.726),-11+27*r(0,2.5),2.137);break;}
 case 'stock':shoot(-.374,.53,.357,3.589+1.78*r(0,1.51),52+13*r(0,1.6),13-21*r(0,1.56));break;
 case 'ready':s.fire=u<.383?0:3;s.heat=r(.384,1.65);shoot(0,.937,.03,5.452-.928*r(0,1.979),24+25*r(0,2),-12+13*r(0,2));break;
 case 'cook':{
   s.cookTime=u;s.stir=u<.684?0:1.75*(1-r(.68,1.98));
   const i=t<37.42?0:t<38.94?1:2,a=sips[i];pour(t,a-.327,'water',.674);
   s.heat=.566+.434*r(.21,1.847);for(const v of sips){s.heat+=.414*(ramp(t,v+.197,v+1.189)-ramp(t,v,v+.187));}
   s.wrapped.forEach((d,j)=>{d.loose=u>=.764+j*.055;d.rise=r(2.005+(j*5%9)*.439,3.24+(j*5%9)*.439);});
   if(u<1.453)shoot(.118,1.458,0,4.713-.849*r(0,2.068),42+19*r(0,2.056),10-24*r(0,2));
   else if(u<5.994)shoot(.889-.379*r(1.453,6),1.349,0,5.397-.639*r(1.453,6),45+9*r(1.453,6),-14+23*r(1.453,6));
   else shoot(0,1.338+.46*ramp(t,41.21,41.996),.037,3.955-.76*r(5.97,7.51),41-12*r(5.97,7.51),8+14*r(5.98,7.52));
   for(let j=0;j<9;j++)if(u>=s.wrapped[j].arrival+.415&&u-dt<s.wrapped[j].arrival+.415){const [x,z]=Food.servingPositions(9,1.586)[j];view.emit(2,[x,1.532,z],13,[0,2.257,0],.847,.467);}
   break;}
 case 'end':view.turn=.235*(1-r(0,2.55));shoot(0,.495,.163,5.53-1.723*r(.15,2.679),61-33*r(0,2.55),-17+25*r(0,2.55));break;
 case 'eat':{
   const {center}=supper(t);const R=(a,b)=>ramp(t,a,b);
   if(t<46.637)shoot(-.376+.679*R(45.46,46.51),.335+.639*R(45.56,46.56),.907,3.813-.815*R(44.55,46.48),47-13*R(44.56,46.48),-9+9*R(44.55,46.52));
   else if(t<48.285)shoot(1.011+.88*R(46.5,47.05),.703+.442*(1-R(46.816,47.396))+.586*R(47.65,48.27),1.223,2.123-.581*R(46.5,47.48)+.558*R(47.66,48.28),32-11*R(46.51,48.27),-12+10*R(46.5,48.29));
   else if(t<51.025)shoot(.29-.183*R(48.3,50.31),2.227+.264*R(48.3,50.39),-1.693,5.458-1.642*R(48.3,50.469),8,-8+9*R(48.28,51.035),2.39);
   else if(t<52.71)shoot(center.x+.015,center.y+.14,center.z,.952-.19*R(51,52.74),9-7*R(51,52.74),-5+27*R(51,52.74),2.341);
   else if(t<56.026)shoot(.13,2.524-.377*R(53.45,55.82),-1.61,3.954+1.649*R(53.499,55.91),7.34,-5+13*R(52.71,55.71),2.32);
   else shoot(-1.936+.147*R(56,60),1.857,-1.367,6.343-.228*R(56,60),10,0,2.22);
   break;}
 }
 view.updateStation(t,dt);
 if(blade!==undefined)view.stage.children.at(-1).position.x=blade;
 if(split!==undefined){const knife=view.stage.children[0].children.find(q=>q.children.length>=5);knife.position.x=split;knife.rotation.y=-1.469;}
 if(['ready','cook'].includes(mode))flames(t,s.fire);
 if(mode==='cook'){
  const close=ramp(t,40.796,41.346),lift=ramp(t,41.306,42.06);
  skimmer.visible=t>40.796;skimmer.position.set(3.82*(1-close)+.322*lift,1.281+.903*lift+1.4*(1-close)**2,-.086-.728*(1-close));skimmer.rotation.y=.321;
  centre.position.lerp(V(skimmer.position.x,skimmer.position.y+.073,-.08),ramp(t,41.077,41.421));centre.rotation.y*=1-close;
  if(t>41.674&&t<41.987)view.emit(2,[skimmer.position.x-.24,skimmer.position.y-.324,0],1,[0,-.57,0],.2,.3);
 }
 if(mode==='end'){
  const bring=r(.024,.53),tilt=r(.475,.996),slide=r(.579,1.079),out=r(.872,1.493);
  skimmer.position.set(.973-.808*bring+.532*tilt+4.124*out,1.578-.824*bring+.098*tilt+.628*out,-.068-.24*out);
  skimmer.rotation.set(0,.347,.987*tilt,'YXZ');skimmer.visible=out<1;
  centre.position.copy(skimmer.position);centre.position.y+=.079;centre.position.lerp(V(0,centre.userData.floor,0),slide*slide);
  centre.rotation.z=.383*tilt*(1-slide);centre.rotation.y=.228*(1-slide);
  view.stage.children[0].children.at(-2).visible=slide>.947;
 }
 view.moveParticles(dt);
}
function blockColor(color,opacity){if(opacity<=0)return;g.save();g.globalAlpha*=clamp(opacity);g.fillStyle=color;g.fillRect(0,0,W,H);g.restore();}
function glow(x,y,r,from,to,aa=1){const grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,from);grad.addColorStop(1,to);blockColor(grad,aa);}
function snow(t,indoors){
 const q=indoors?.763:ramp(t,-.4,3.83),w=indoors?923:923-84*q;
 g.drawImage(indoors?blur:village,1257-w/2+51*q,0,w,w*9/16,0,0,W,H);
 if(indoors)blockColor('#243756',.192);
 for(let j=0;j<186;j++){
  const depth=1+sin(j*341.624),x=((j*756.31-29*t-depth*38*t+59*cos(.76*t+j))%2133+2133)%2133-82,y=(2222+j*213.63+t*(68+74*depth))%1207-60,r=.73+1.55*depth**2;
  g.fillStyle=`rgba(255,254,246,${.51+.31*sin(t+j)})`;g.beginPath();g.arc(x,y,r,0,tau);g.fill();
 }
 for(const [x,y,r] of indoors?[[220,-93,195],[1709,-59,148]]:[[193,-48,232],[1726,-93,201]]){
  g.save();g.translate(x,y);g.rotate(.078*sin(t*1.78+x));g.drawImage(light,-r/2,0,r,r*1.906);g.restore();
 }
}
function glyph(text,x,y,font,col='#fff4cf'){
 g.fillStyle=col;g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillText(text,x,y);
}
function seal(label,x,y,size){
 g.save();g.translate(x,y);g.rotate(-.052);const h=size*label.length;
 g.fillStyle='#ac2417';g.beginPath();g.roundRect(-size/2,-h/2,size,h,size*.12);g.fill();g.strokeStyle='#ffda9c';g.lineWidth=1.7;g.beginPath();g.roundRect(4-size/2,4-h/2,size-8,h-8,size*.073);g.stroke();
 [...label].forEach((a,j)=>glyph(a,0,size*(j+.56)-h/2,`${.84*size}px Brush,KaiTi`,'#ffe7bc'));
 g.restore();
}
function line(x1,y1,x2,y2,color,width){g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();}
function title(t,last=false){
 const u=t-(last?56:0),x=last?538:960,y=last?496:481,r=last?158:232;
 const visible=ramp(u,.075,.587)*(last?1:1-ramp(u,3.149,3.623));
 if(visible<=0)return;
 g.save();g.globalAlpha=visible;
 g.save();g.translate(x,y);g.scale(1,.597);g.translate(-x,-y);
 const wash=g.createRadialGradient(x,y,21,x,y,4.243*r);wash.addColorStop(0,'#fff3d9ff');wash.addColorStop(.49,'#fff5deec');wash.addColorStop(.83,'#fff1d15b');wash.addColorStop(1,'#fff3e000');g.fillStyle=wash;g.fillRect(x-5*r,y-5*r,r*10,r*10);g.restore();
 g.translate(x,y);g.scale(.952+.057*ramp(u,.05,3.89),.952+.057*ramp(u,.05,3.89));
 const col='#452017';
 [...'冬至饺子铺'].forEach((txt,i)=>{
  g.save();const v=ramp(u,.16+i*.124,.576+i*.124);g.globalAlpha*=v;
  g.translate((i-2)*r*.985-r*.037,r*(.172*(1-v)+[.051,-.038,-.026,.086,.019][i]));g.rotate([-.088,.018,-.043,.019,.067][i]);
  g.shadowColor='#fff8df';g.shadowBlur=14*scale;glyph(txt,0,0,`${r*[1.12,1.081,1.227,1.085,1.121][i]}px Brush,STXingkai,KaiTi`,i<2?'#9b2718':col);g.restore();
 });
 g.globalAlpha*=ramp(u,.898,1.342);seal('手作',r*2.553,-.139*r,r*.231);
 const slogan=last?'亲手包一盘，趁热吃！':'窗外落雪，灶上生香';
 const b=.831*r,z=r*.201;
 glyph(slogan,0,b,`bold ${z}px KaiTi,serif`,col);
 for(const side of [-1,1]){line(r*1.226*side,b,r*1.858*side,b,'#a55528',2.5);g.fillStyle='#ae331e';g.save();g.translate(r*1.191*side,b);g.rotate(PI/4);g.fillRect(-.025*r,-.025*r,.05*r,.05*r);g.restore();}
 g.restore();
}
const chapters=[
 [3.612,9.4,'壹','白菜猪肉'],[9.63,14.64,'贰','舀粉添水'],[15.1,19.42,'叁','揉面搓条'],[19.59,23.659,'肆','切面剂'],
 [23.89,28.419,'伍','擀皮放馅'],[28.62,32.411,'陆','捏出五褶'],[32.66,36.096,'柒','水开下锅'],[36.184,41.754,'捌','点三回水'],[42.246,44.49,'玖','出锅喽'],[44.746,48.244,'拾','蘸点醋']
];
function caption(t){
 const chapter=chapters.find(([a,b])=>a<t&&b>t);if(!chapter)return;
 const [a,b,num,text]=chapter,fade=ramp(t,a,a+.309)*(1-ramp(t,b-.247,b));
 g.save();g.globalAlpha=fade;g.translate(139,127+24*(1-fade));
 const h=139+text.length*77;
 g.fillStyle='#fff3d8f2';g.shadowColor='#471b0c74';g.shadowBlur=19*scale;g.shadowOffsetY=6*scale;
 g.beginPath();g.moveTo(-53,-36);g.lineTo(53,-36);g.lineTo(53,h-15);g.lineTo(0,h+4);g.lineTo(-53,h-15);g.closePath();g.fill();
 g.shadowColor='transparent';g.beginPath();g.moveTo(-45,-28);g.lineTo(45,-28);g.lineTo(45,h-21);g.lineTo(0,h-5);g.lineTo(-45,h-21);g.closePath();g.strokeStyle='#c78941';g.lineWidth=2;g.stroke();
 seal(num,0,15,60);[...text].forEach((ch,i)=>glyph(ch,0,104+i*77,'76px Brush,KaiTi','#502415'));
 g.translate(0,h-44);g.fillStyle='#b53821';for(let j=0;j<5;j++){g.rotate(tau/5);g.beginPath();g.ellipse(0,-9,5,8,0,0,tau);g.fill();}g.restore();
 if(num==='捌'){
  g.save();g.globalAlpha=fade;g.translate(139,h+174);
  for(const [i,time] of sips.entries()){
   const done=t>time; g.save();g.translate(0,71*i);g.scale(1+.174*pulse(t,time+.056,.216),1+.174*pulse(t,time+.056,.216));
   g.fillStyle=done?'#ab301b':'#4d291d9c';g.strokeStyle='#ffe1ac';g.lineWidth=2.5;g.beginPath();g.arc(0,0,28,0,tau);g.fill();g.stroke();glyph('一二三'[i],0,5,'43px Brush,KaiTi');g.restore();
  }g.restore();
 }
}
function flourishes(t){
 if(t>29.053&&t<30.847){
  view.anchors.forEach((p,i)=>{
   const age=t-pinches[i]; if(age>.314)return;
   const f=clamp(age/.314);g.save();g.translate(p.x/scale,p.y/scale);g.globalAlpha=(1-f)*ramp(t,29.053,29.194);
   g.strokeStyle=age>0?'#fffae9':'#a7441c';g.lineWidth=4.5;g.shadowColor='#ffffcc';g.shadowBlur=8*scale;g.beginPath();g.arc(0,0,17+39*f,0,tau);g.stroke();g.restore();
  });
 }
 if(t>54.39&&t<55.773){
  const f=ramp(t,54.39,54.899)*(1-ramp(t,55.36,55.773));
  for(const [x,y,r] of [[477,348,56],[403,476,24],[1423,250,32],[1528,396,59]]){
   g.save();g.translate(x,y-66*f);g.rotate(.16*sin(x+t*4));g.scale(r*f,r*f);g.fillStyle='#ffdf68';g.strokeStyle='#fff5c8';g.lineWidth=.081;
   g.beginPath();g.moveTo(0,-1.19);for(let i=0;i<4;i++){g.quadraticCurveTo(.058,-.101,1,0);g.rotate(PI/2);}g.closePath();g.fill();g.stroke();g.restore();
  }
 }
}
function steam(t){
 if(t<41.68||t>48.29)return;
 const f=ramp(t,42.35,43.05)*(1-ramp(t,47.455,48.265));g.save();g.globalAlpha=f;g.globalCompositeOperation='screen';
 for(let j=0;j<7;j++){
  const a=(j*.317+t*.59)%1,px=932+(j-3)*133-476*ramp(t,44.48,46),py=603-481*a;
  g.save();g.translate(px+35*sin(t*2+j),py);g.scale(.58,1.43);const gr=g.createRadialGradient(0,0,0,0,0,117);gr.addColorStop(0,`rgba(255,253,226,${.245*sin(PI*a)})`);gr.addColorStop(1,'#fffae100');g.fillStyle=gr;g.fillRect(-119,-119,238,238);g.restore();
 }g.restore();
}
window.poster=()=>{
 if(!supper)throw Error('Render the dinner scene first');
 const rig=supper(49.14);rig.head.rotation.set(-.013,-.169,-.058);
 shoot(-1.739,1.81,-1.016,6.363,11,0,2.187);
 snow(48.68,true);view.liquid.render(view);g.drawImage(view.canvas,0,0,W,H);
 glow(947,537,1255,'#49120800','#26080588',.706);title(59.32,true);
 g.fillStyle=g.createPattern(grain,'repeat');g.fillRect(0,0,W,H);
 return canvas.toDataURL('image/jpeg',.979).split(',')[1];
};
window.frame=(idx,skip=false)=>{
 const t=idx/24;
 if(t>=3.5)block(t,1/24);
 if(skip)return;
 if(t<3.5||t>=44.55)snow(t,t>44);
 else {blockColor('#795239',1);g.drawImage(blur,808,261,1050,208,0,0,W,380);}
 if(t>=3.5){view.liquid.render(view);g.drawImage(view.canvas,0,0,W,H);}
 steam(t);
 g.save();g.globalCompositeOperation='soft-light';blockColor('#f6a86e',.104);g.restore();
 glow(955,504,1232,'#49120800','#26080587',.728);
 if(t<3.5)title(t);
 if(t>=56)title(t,true);
 caption(t);flourishes(t);g.fillStyle=g.createPattern(grain,'repeat');g.fillRect(0,0,W,H);
 for(const [at,w] of [[3.5,.397],[42,.332],[56.036,.545]])blockColor('#fff4dc',pulse(t,at,w));
 blockColor('#1a1011',1-ramp(t,-.04,.43)+ramp(t,59.54,60));
 return canvas.toDataURL('image/jpeg',.962).split(',')[1];
};
})();

