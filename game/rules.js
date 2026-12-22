// Kitchen quantities stay internal. Only cut pieces and finished dumplings are counted on screen.
const Recipe = (()=>{
  const {min,max,abs,round,floor,ceil}=Math;
  const clamp=(n,lo=0,hi=100)=>max(lo,min(n,hi));
  const stages=[['mix','备馅'],['flour','和面'],['knead','做面剂'],['wrap','包饺子'],['boil','煮饺子']];
  const steps={
    recipe:[0,'选馅料','先备馅，再和面。一小碗馅大约够包七八只。'],
    chop:[0,'切食材','点食材落刀，按住连续剁。想切多细，由你决定。'],
    mix:[0,'拌馅料','沿碗边画圈搅匀，拌好的馅先放一边。'],
    gather:[1,'舀粉添水','从面袋或水桶舀起，再拖到盆里。按得越久舀得越满。'],
    blend:[1,'搅成面絮','用筷子把水和面粉搅成絮，干湿不对就再添料。'],
    knead:[1,'案板揉面','面絮倒上案板，来回推揉，直到面团光滑。'],
    rope:[2,'搓成长条','两手从中间向两边推，把大面团搓成长条。'],
    divide:[2,'切成大节','逐刀切开粗面条，每一节还要单独搓细。'],
    thin:[2,'搓小条','取出一节，左右来回搓细，其他面段留在案板边。'],
    dice:[2,'切面剂','沿细条一刀一刀切下小面剂，留着擀皮。'],
    roll:[3,'擀饺子皮','取一个面剂，上下推擀面杖，擀得太薄容易破。'],
    fill:[3,'放馅料','从馅碗舀到皮上，边缘留些空，方便捏紧。'],
    seal:[3,'捏紧封口','沿着五处标记划过，把饺子边捏紧。'],
    stock:[3,'收好饺子','剩下的面和馅会保留，不会自动凑成一只。'],
    ready:[4,'烧开凉水','先开火，等水烧开再下饺子。头一开不算。'],
    cook:[4,'煮饺子','刚下锅要轻轻推底，水开后舀凉水点入锅中。'],
    end:[4,'冬至团圆','']
  };
  const portion=12, bagSize=portion*200,bucketSize=3000,fillingScoop=2,maxFilling=28,potSize=16;
  const hydration={low:.45,ideal:.50,high:.55};
  const ingredients=[['白菜','白菜','白菜','白菜','白菜','猪肉','猪肉','猪肉','猪肉','猪肉'],['韭菜','韭菜','韭菜','韭菜','韭菜','鸡蛋','鸡蛋','鸡蛋','鸡蛋','鸡蛋'],['虾仁','虾仁','虾仁','虾仁','香菇','香菇','鸡蛋','鸡蛋','韭菜','韭菜']];
  function fresh(){return {mode:'recipe',recipe:0,bowls:1,cuts:ingredients[0].map(()=>0),chops:0,lastCut:-1,mix:0,
    filling:0,prepared:0,bag:bagSize,bucket:bucketSize,flour:0,water:0,spoon:null,blend:0,knead:0,rope:0,sections:[],
    divided:0,section:0,thin:0,diced:0,pieces:0,roll:0,fill:0,mask:0,wrapped:[],tray:0,held:false,dx:0,dy:0,
    heat:0,fire:0,cooked:0,cookTime:0,stress:0,stir:0,priorStress:0,cooled:0,boiling:0,served:0};}
  function chop(s,i){
    const n=s.cuts.length;
    if(!Number.isInteger(i)||i<0||i>=n){
      i=(s.lastCut+1)%n;const least=min(...s.cuts);
      while(s.cuts[i]>least)i=(i+1)%n;
    }
    s.cuts[i]++;s.lastCut=i;s.chops++;return i;
  }
  function fineness(s){
    const texture=s.cuts.length/s.cuts.reduce((sum,n)=>sum+1/(n+.4),0)-.4;
    return max(0,texture/(texture+3));
  }
  function prepare(s){s.prepared=s.filling=s.bowls*[110,96,104][s.recipe];}
  function waterPlan(s){
    const ratio=s.flour?s.water/s.flour:s.water?Infinity:0;
    const wet=ratio>hydration.high,dry=ratio<hydration.low;
    const enough=s.flour>=portion,valid=enough&&!wet&&!dry;
    const note=!s.flour&&!s.water?'先从袋口舀一勺面粉':!enough?'面粉太少，再舀一点':!s.water?'还没添水，去水桶舀一勺':wet?'面团太湿了，再添些面粉':dry?'面团太干了，少量添水':'干湿合适，面絮能抱成团了';
    return {ratio,wet,dry,valid,note,canMix:enough&&s.water>0,canTurn:enough&&ratio>=.36&&ratio<=.68};
  }
  // A quick dip and a deep scoop have different yields. Taking a scoop is NOT pouring it.
  function putBack(s){if(!s.spoon)return;s[s.spoon.stock]+=s.spoon.amount;s.spoon=null;}
  function scoop(s,kind,depth=0,random=Math.random){
    putBack(s);
    const stock=kind==='flour'?'bag':'bucket';
    const capacity=kind==='flour'?144:72;
    const amount=min(s[stock],max(1,round(capacity*clamp(depth,0,1)*(.92+random()*.16))));
    if(amount<=0)return false;
    s[stock]-=amount;s.spoon={kind,stock,amount,level:min(1,amount/capacity)};return true;
  }
  function pour(s){
    if(!s.spoon)return false;
    const {kind,amount}=s.spoon;
    if(s.mode==='cook'){
      if(kind!=='water'||!canCool(s))return false;
      s.heat=1-clamp(amount*.014,.28,.46);s.cooled++;s.boiling=0;
    }else if(s.mode==='gather'){
      // Keep the already mixed part when topping up a wet or dry dough.
      const previous=s.flour+s.water;
      s[kind]+=amount;s.blend=min(48,s.blend*previous/(previous+amount));s.knead=0;
    }else return false;
    s.spoon=null;return true;
  }
  const yieldCount=s=>floor(s.flour/portion);
  function planCuts(s){
    const n=yieldCount(s),sections=n<2?1:max(2,ceil(n/7));
    s.sections=Array.from({length:sections},(_,i)=>floor(n/sections)+(i<n%sections?1:0));
    s.section=s.divided=s.diced=s.pieces=s.thin=0;
  }
  // The last separating cut leaves two pieces: there is no extra stroke through empty board.
  function cutSection(s){
    if(!s.sections.length||s.divided>=s.sections.length)return false;
    s.divided++;if(s.divided===s.sections.length-1)s.divided++;
    return true;
  }
  function cutPiece(s){
    if(s.divided!==s.sections.length||s.thin<75||s.diced>=s.sections[s.section]||s.section>=s.sections.length)return false;
    s.diced++;s.pieces++;
    if(s.diced===s.sections[s.section]-1){s.diced++;s.pieces++;}
    return true;
  }
  function advanceSection(s,repeat=false){
    if(s.diced!==s.sections[s.section])return false;
    s.section++;s.thin=s.diced=0;
    if(repeat)while(s.section<s.sections.length)s.pieces+=s.sections[s.section++];
    return true;
  }
  function fillingLimit(s){return s.roll<55?16:s.roll>85?18:20;}
  function canFold(s){return s.pieces>0&&s.fill>=6&&s.fill<=fillingLimit(s);}
  function addFilling(s){
    if(s.fill>=maxFilling||s.filling<fillingScoop||!s.pieces)return false;
    s.fill+=fillingScoop;s.filling-=fillingScoop;return true;
  }
  function returnFilling(s,n=s.fill){const amount=min(n,s.fill);s.fill-=amount;s.filling+=amount;}
  function seams(mask){let n=0;for(let i=0;i<5;i++)if(mask&(1<<i))n++;return n;}
  function quality(s){
    const amount=waterPlan(s).ratio/hydration.ideal,over=max(0,s.fill-17),wet=max(0,abs(amount-1)-.06);
    const penalties=[[amount>1?'面团太湿':'面团太干',wet*116],['揉面不足',max(0,87-s.knead)*.56],
      ['皮擀得太薄',max(0,s.roll-80)*3.7],['塞的馅太多',over*7.65],['封口没捏紧',(5-seams(s.mask))*38]];
    const weakness=penalties.reduce((a,b)=>b[1]>a[1]?b:a);
    return {strength:clamp(100-penalties.reduce((n,a)=>n+a[1],0)),reason:weakness[0],mask:s.mask,roll:s.roll,fill:s.fill,recipe:s.recipe,
      taste:clamp(100-max(0,62-s.roll)*1.38-max(0,12-s.fill)*5.2-(100-s.mix)*.46-(100-s.knead)*.18-wet*60-max(0,.55-fineness(s))*22),torn:false};
  }
  function seal(s){
    if(!s.mask||!canFold(s))return false;
    s.wrapped.push(quality(s));s.pieces--;s.roll=s.mask=s.fill=0;return true;
  }
  const repeatCount=s=>s.wrapped.length?min(s.pieces,floor(s.filling/s.wrapped.at(-1).fill)):0;
  function repeatWrap(s){
    if(s.fill||s.roll)return 0;
    const n=repeatCount(s),last=s.wrapped.at(-1);
    for(let i=0;i<n;i++){s.wrapped.push({...last});s.filling-=last.fill;s.pieces--;}
    return n;
  }
  function leftovers(s){
    const parts=[];
    if(s.pieces)parts.push(`面剂 ${s.pieces} 个`);
    if(s.flour%portion)parts.push('一小块边角面');
    if(s.filling)parts.push(s.filling<12?'少许馅':`馅料约 ${round(s.filling/14)} 份`);
    return parts.length?'余下：'+parts.join('、'):'面和馅刚好用完';
  }
  function plate(s){
    const size=s.mode==='stock'?12:potSize,start=s.tray*size;
    return {items:s.wrapped.slice(start,start+size),pages:ceil(s.wrapped.length/size),start};
  }
  const cycles=s=>s.recipe===1?2:3;
  const inPot=s=>s.wrapped.slice(s.served,s.served+potSize);
  const canCool=s=>s.mode==='cook'&&s.heat>=1&&s.cooled<cycles(s);
  function drop(s){
    if(s.mode!=='ready'||s.heat<1||!s.wrapped[s.served])return false;
    s.priorStress=s.stress;s.heat=.56;s.cooked=s.cookTime=s.stir=s.cooled=s.boiling=0;
    const batch=inPot(s);
    batch.forEach((d,i)=>Object.assign(d,{arrival:i*.65/batch.length,bottom:0,stuck:false,rise:0,loose:false}));
    return true;
  }
  function stir(s){
    s.stir=1.75;
    for(const d of inPot(s))if(!d.torn){d.loose=true;d.bottom=0;d.stuck=false;}
  }
  // A boil is a gate, not a timer. Staying at a rolling boil never counts as another cycle.
  function physical(s,dt){
    s.heat=clamp(s.heat+[0,.064,.119,.185][s.fire]*dt,0,1);
    if(s.mode!=='cook')return [];
    s.cookTime+=dt;s.stir=max(0,s.stir-dt);
    const total=cycles(s),hot=s.heat>=1;
    s.boiling=hot?s.boiling+dt:0;
    const segment=clamp((s.heat-.56)/.44,0,1);
    s.cooked=max(s.cooked,hot&&s.cooled===total?100:min(99,100*(s.cooled+segment)/(total+1)));
    if(s.boiling>5)s.stress+=dt*(s.fire===3?5:2.7);
    const torn=[],batch=inPot(s);
    batch.forEach((d,i)=>{
      const age=s.cookTime-d.arrival;
      if(age<.5||d.torn)return;
      if(s.stir>0)d.loose=true;
      if(!d.loose){
        d.bottom+=dt;d.stuck=d.bottom>2.1+.12*(i%6);
      }
      const start=23+56*i/batch.length;
      if(d.loose)d.rise=min(1,d.rise+dt*1.55,clamp((s.cooked-start)/12,0,1));
      const strain=s.cooked*.68+(s.stress-s.priorStress);
      const stuck=d.stuck&&d.bottom>4.7+(i%7)*.39;
      if(stuck||strain>d.strength){
        d.torn=true;d.cause=stuck?'粘底破皮':d.strength<68?d.reason:'煮得太久';torn.push(s.served+i);
      }
    });
    return torn;
  }
  const good=s=>s.wrapped.filter(o=>!o.torn).length;
  function tally(s){
    const count=s.wrapped.length,intact=good(s),mean=key=>s.wrapped.reduce((a,d)=>a+d[key],0)/count;
    const craft=round(mean('strength')),taste=round(mean('taste')),heat=round(clamp(100-s.stress*.86));
    const score=round(clamp(.18*craft+.18*taste+.19*heat+45*intact/count));
    const title=score===100?'团圆满分宴':score>=85?'冬至好手艺':score>=70?'热腾腾出锅':score>=45?'家常好滋味':'一锅面片汤';
    const causes={};for(let d of s.wrapped)if(d.cause)causes[d.cause]=(causes[d.cause]||0)+1;
    const main=Object.keys(causes).sort((a,b)=>causes[b]-causes[a])[0];
    const tips={'面团太湿':'水多了可以再添些面粉。','面团太干':'下次多加些水，把面团揉软。','揉面不足':'面团揉到光滑，皮会更有韧性。','皮擀得太薄':'擀皮别擀得太薄。','塞的馅太多':'少放一点馅，给封口留点余地。','封口没捏紧':'五道褶都要捏紧。','煮得太久':'每次水开及时点水，最后一开就捞。','粘底破皮':'下锅后及时沿锅底轻轻推开。'};
    const line=main?`${main}，破了 ${causes[main]} 只。${tips[main]}`:'一只都没破！冬至吃碗饺子，暖暖和和过冬。';
    return {intact,score,title,line,taste,craft,heat};
  }
  return {steps,stages,fresh,portion,ingredients,chop,fineness,prepare,bagSize,bucketSize,hydration,waterPlan,scoop,putBack,pour,yieldCount,planCuts,cutSection,cutPiece,advanceSection,
    fillingScoop,maxFilling,fillingLimit,canFold,addFilling,returnFilling,seams,quality,seal,repeatCount,repeatWrap,leftovers,plate,cycles,potSize,inPot,canCool,drop,stir,physical,good,tally};
})();
