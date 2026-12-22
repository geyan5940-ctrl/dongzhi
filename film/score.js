// Film coda for the original game's sound.js. render.py attaches this after
// the instrument definitions, in an isolated OfflineAudioContext, not in-game.
let cueTime=0;
function cue(t,name,intensity=1){cueTime=t;effect(name,intensity);}
function bed(name,knots,x=0){
 const track=ctx.createBufferSource(),mixer=gain(pan(fx,x),0);
 track.buffer=texture(name);track.loop=true;track.connect(mixer);
 for(const [sec,lv] of knots)mixer.gain.linearRampToValueAtTime(lv,sec);
 track.start(knots[0][0],between(0,1.9));track.stop(knots.at(-1)[0]+.01);
}
function wash(t,len,lv,kind='water',x=0){bed(kind,[[t,0],[t+len*.18,lv],[t+len*.61,lv*.92],[t+len,0]],x);}
function porcelain(t,v){
 hit(t,1683,1657,.286,.064*v,.002);hit(t+.002,2560,2512,.234,.036*v,.002);
 hit(t,558,427,.114,.067*v,.002);brush(t,2360,720,.085,.093*v,.004);
}
function chopsticks(t,v){
 hit(t,885,690,.073,.112*v,.002);hit(t+.004,1742,1449,.067,.036*v,.002);
 brush(t,3100,809,.101,.156*v,.004);hit(t+.013,369,187,.099,.046*v,.002);
}
function bite(t,level){
 // Soft wrapper tearing, followed by two small, irregular closed-mouth chews.
 brush(t-.056,890,1920,.245,.156*level,.047,.67,fx,.091);
 brush(t,3080,514,.194,.214*level,.014,.91,fx,.044);
 hit(t+.009,396,92,.194,.119*level,.011); hit(t+.058,738,321,.092,.05*level,.004);
 for(let j=0;j<12;j++){
   const at=t+.126*between(0,1);brush(at,between(805,3912),493,.045,between(.058,.111)*level,.003,1.19);
 }
 for(const [i,dt] of [.245,.533,.827].entries()){
   const a=t+dt,f=level*(1-.19*i);
   brush(a,419,920,.169,.174*f,.02);brush(a+.049,1721,533,.193,.133*f,.009);
   hit(a+.038,269,114,.146,.093*f,.012);hit(a+.093,446,743,.073,.046*f,.009);
 }
}
window.score=async()=>{
 let seed=721923;Math.random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
 ctx=new OfflineAudioContext(2,48000*60,48000);hidden=false;build();
 main.gain.setValueAtTime(0,0);main.gain.linearRampToValueAtTime(.889,.112);
 main.gain.setValueAtTime(.889,58.108);main.gain.linearRampToValueAtTime(.0001,59.96);
 for(const [t,v] of [[0,.928],[3.55,.889],[5.24,.65],[7.66,.79],[15,.776],[20,.856],[27,.807],[32.42,.867],[34.34,.671],[41.92,.798],[43.5,.847],[47.06,.72],[49.4,.564],[50.95,.536],[52,.704],[53.13,.53],[54.31,.68],[55.74,.905]])musicBus.gain.linearRampToValueAtTime(v,t);
 nextBar=.086;for(let i=0;i<24;i++){bar=i<16?i:i+8;writeBar();}
 for(const v of queue){
  if(v.kind==='flute')flute(v.n,v.t,v.len,v.level*.819);
  else note(v.kind,v.n,v.t,v.level,v.x,musicBus,v.bend);
 }
 // Snow in the lane, a small chime and an open door. Leave space for the knife.
 brush(.01,419,696,2.854,.067,.775,.7,pan(fx,-.285),1.852);
 brush(.813,927,336,2.848,.06,.925,.89,pan(fx,.27),1.897);
 note('bell',19,.564,.062,.43,fx);note('bell',24,1.131,.044,-.141,fx);
 cue(3.229,'whoosh',.88);porcelain(3.794,.64);cue(4.631,'ding',.604);
 for(const [j,t] of [5.46,5.68,5.90,6.12,6.34,6.58,6.8,7.02,7.24,7.46].entries()){
   cue(t,'chop',j%3===0?.965:.796);if(j<5)brush(t-.03,3850,1104,.13,.121,.016);else hit(t+.003,186,86,.226,.063);
 }
 porcelain(7.78,.794);for(const t of [7.87,8.245,8.62,9.01])cue(t,'stir',.85);
 wash(9.613,.567,.976,'flour',-.21);cue(9.796,'sprinkle',.828);cue(10.039,'whoosh',.392);
 wash(10.312,.565,1.068,'flour',-.06);cue(10.391,'sprinkle',1.174);
 cue(11.467,'scoop',.765);wash(11.437,.442,.56,'water',.29);wash(12.072,.57,.83,'water',.046);cue(12.241,'splash',.641);
 porcelain(12.841,.575);for(const t of [13.07,13.48,13.889,14.234])cue(t,'stir',.859);
 brush(14.903,541,1459,.619,.135,.192);porcelain(14.957,.591);cue(15.473,'knead',1.201);cue(15.51,'sprinkle',.719);
 for(const t of [16.161,16.65,17.127])cue(t,'knead',1.003);
 for(const t of [17.871,18.26,18.667,19.11])cue(t,'roll',.933);
 cue(20.098,'chop',1.027);for(const t of [20.818,21.246,21.622])cue(t,'roll',.82);
 for(const t of [22.237,22.599,22.961,23.323])cue(t,'chop',.843);
 for(let i=0;i<7;i++)cue(23.79+.306*i,'roll',.974);
 for(let i=0;i<6;i++){const t=26.055+i*.387;porcelain(t,.364);cue(t+.294,'fill',.743);}
 cue(28.57,'whoosh',.688);
 for(const [i,t] of [29.21,29.53,29.85,30.17,30.49].entries()){
  cue(t,'pinch',.813);note('wood',[0,4,7,9,12][i],t+.009,.079,(i-2)*.136,fx);
 }
 cue(30.981,'ding',.848);brush(31.07,640,228,.6,.13,.072);
 // Ignition, icy water and the three cool-down / reboil cycles.
 hit(32.864,1633,738,.089,.089,.002);brush(32.898,303,813,.743,.267,.055,.59,fx,.185);hit(32.91,183,78,.483,.1,.04);
 bed('boil',[[33.214,0],[33.823,.43],[34.34,1.33],[34.677,.878],[35.225,.485],[36.514,1.334],[36.888,.409],[38.027,1.317],[38.4,.456],[39.633,1.27],[39.943,.397],[41.017,1.327],[41.566,1.294],[42.11,0]]);
 for(let i=0;i<9;i++)cue(34.916+.072*i,'splash',.472+.105*(i%3));
 wash(34.895,1.147,.615);cue(35.379,'stir',.786);cue(35.874,'stir',.732);
 for(const [j,t] of [36.66,38.18,39.70].entries()){
   cue(t-.628,'scoop',.564);wash(t-.024,.398,.814);cue(t+.061,'splash',.733);
   note('bell',[7,9,12][j],t+.072,.078,.105,fx);
 }
 cue(41.237,'scoop',.852);wash(41.392,.472,.591);cue(41.862,'whoosh',.624);
 porcelain(42.417,.482);cue(43.035,'fill',.692);porcelain(43.078,.866);cue(43.276,'ding',.777);
 chopsticks(44.737,.812);chopsticks(44.86,.679);porcelain(45.53,.395);chopsticks(45.631,.994);
 brush(46.27,525,1176,.465,.09,.069);wash(47.248,.329,.372);hit(47.327,324,734,.167,.068,.01);
 wash(47.625,.251,.374);hit(48.135,507,1074,.188,.074,.008);hit(48.153,1326,1455,.125,.037);
 // Cooling breath, first bite, filling reveal, final bite and a satisfied cadence.
 brush(48.867,764,1590,.611,.091,.151,.742,fx,.338);
 bite(50.047,1.135);note('bell',19,51.173,.064,-.315,fx);note('bell',24,51.462,.048,.375,fx);
 bite(53.394,1.169);hit(54.331,251,107,.264,.068,.033);brush(54.498,546,1121,.398,.061,.047);
 cue(54.72,'finish',.679);cue(55.902,'whoosh',.584);chopsticks(56.14,.616);
 brush(56.13,715,355,2.824,.043,.457,.786,pan(fx,-.23),1.35);
 note('bell',12,57.571,.073,-.18,fx);note('zheng',0,57.703,.09,.155,fx);note('bell',24,57.885,.047,.24,fx);
 const buf=await ctx.startRendering(),left=buf.getChannelData(0),right=buf.getChannelData(1),pcm=new Int16Array(2*left.length);
 let peak=0;for(let i=0;i<left.length;i++)peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
 if(!(peak>.018))throw Error('Silent audio output');
 const volume=.86*32767/peak;
 for(let i=0;i<left.length;i++){pcm[2*i]=Math.round(left[i]*volume);pcm[2*i+1]=Math.round(right[i]*volume);}
 const bytes=new Uint8Array(pcm.buffer);window.waveChunk=i=>{let s='';for(let j=i;j<i+262144&&j<bytes.length;j+=16384)s+=String.fromCharCode(...bytes.subarray(j,j+16384));return btoa(s);};
 return bytes.length;
};
})();
