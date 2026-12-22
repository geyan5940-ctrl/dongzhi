(() => {
  'use strict';
  const $=id=>document.getElementById(id), {min,max,abs,round,floor,ceil}=Math;
  const sound=window.KitchenSound, {steps,stages,good,quality,seams}=Recipe;
  let s=Recipe.fresh(), scene, paused=false;
  let pointer=null,dragging=null,last=null,keyboard=false,toastTimer=0,oldMode='',prevStage=-1;
  const pref={sound:true,music:true,motion:true,hints:true,high:true,record:0};
  try{const data=JSON.parse(localStorage.getItem('dongzhi-kitchen-v1'));if(data)for(let k in pref)if(typeof data[k]===typeof pref[k])pref[k]=data[k];}catch{}
  function store(){try{localStorage.setItem('dongzhi-kitchen-v1',JSON.stringify(pref));}catch{}}
  function say(text,warn=false){
    const el=$('toast');el.textContent=text;el.className=warn?'show warn':'show';
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.className='',2070);
  }
  const btn=(id,name,cl='',title='')=>`<button type="button" data-do="${id}" class="${cl}" ${title?`title="${title}" aria-label="${title}"`:''}>${name}</button>`;
  const next=(name='下一步')=>btn('next',name+icon('right'),'primary');
  const mini=(a,i,title)=>btn(a,icon(i),'small-button',title);
  const hold=(name)=>btn('work',icon('finger')+name,'work');
  const switcher=(id,title)=>`<button class="switch" aria-pressed="${pref[id]}" data-do="${id}" aria-label="${title}"><span></span></button>`;
  const meter=(label,unit,lo=0,hi=0,extra='')=>`<div class="line"><span>${label}</span><span><b id="value"></b> ${unit}</span></div><div class="track"><i id="level"></i>${hi?`<em style="left:${lo}%;width:${hi-lo}%"></em><u id="pointer"></u>`:''}</div><div class="under" id="under">${extra}</div>`;
  const nfmt=n=>Math.min(100,Math.max(0,n));
  function progress(n,text,desc,tone='') {
    $('level').style.width=nfmt(n)+'%';if($('pointer'))$('pointer').style.left=nfmt(n)+'%';
    $('value').textContent=text;$('under').textContent=desc;$('under').className='under '+tone;
  }
  const action=id=>$('actions').querySelector(`[data-do="${id}"]`);
  const canWrap=()=>s.pieces>0&&s.filling>=6;
  const cutting=()=>['chop','divide','dice'].includes(s.mode);
  const gestural=()=>['mix','blend','knead','rope','thin','roll'].includes(s.mode);
  const full=()=>s.mode==='dice'?s.diced===s.sections[s.section]:s.mode==='divide'?s.divided===s.sections.length:false;
  function valid(){
    switch(s.mode){
      case 'chop':return s.cuts.every(n=>n>0);
      case 'mix':return s.mix>=65;
      case 'gather':return Recipe.waterPlan(s).canMix&&!s.pouring&&!s.dip&&!s.spoon;
      case 'blend':return s.blend>=65&&Recipe.waterPlan(s).canTurn;
      case 'knead':return !scene.tipping&&s.knead>=62;
      case 'rope':case 'thin':return s[s.mode]>=75;
      case 'divide':case 'dice':return full();
      case 'roll':return canWrap()&&s.roll>=43;
      case 'fill':return Recipe.canFold(s)&&!scene.dropping;
      case 'seal':return !scene.folding&&s.mask!==0;
      case 'ready':return s.heat>=1;
      case 'cook':return s.cooked>=100;
      default:return true;
    }
  }
  const source=(kind,title)=>`<button class="source ${kind}" data-source="${kind}">${icon(kind==='water'?'drop':'flour')}<span>${title}</span></button>`;
  const destination=()=>btn('pour','倒入盆中','destination');
  function markSupply(){
    const overlay=$('overlay'),p=s.spoon||s.dip||s.pouring;
    const cook=s.mode==='cook',canAdd=cook?Recipe.canCool(s):true;
    const pour=overlay.querySelector('[data-do="pour"]');
    pour.hidden=!p||!!s.pouring||!canAdd;pour.textContent=cook?'点凉水':'倒入盆中';
    for(const el of overlay.querySelectorAll('[data-source]')){
      const kind=el.dataset.source,water=kind==='water',available=water?s.bucket:s.bag;
      el.disabled=!!s.pouring||(cook&&s.cooled>=Recipe.cycles(s));
      el.classList.toggle('loaded',p?.kind===kind);
      const label=el.querySelector('span');
      const text=cook&&s.cooled===Recipe.cycles(s)?'点水已足':p?.kind===kind?(s.pouring?'正在倒':s.dip?'舀取中':'已舀好'):!available?(water?'续满水桶':'开新面袋'):water?'舀凉水':'舀面粉';
      if(label.textContent!==text)label.textContent=text;
    }
    if(!cook){
      const {note,wet,dry,valid:balanced}=Recipe.waterPlan(s);
      const message=p?(s.pouring?'正往盆里倒…':`${p.level<.22?'小半勺':p.level<.62?'半勺左右':p.level<.87?'大半勺':'满满一勺'}${p.kind==='water'?'清水':'面粉'} · 拖到盆里或点盆`):note;
      $('texture').textContent=message;$('texture').className='under '+(p?'':balanced?'green':s.water&&(wet||dry)?'bad':'');
      $('bagLevel').style.width=100*s.bag/Recipe.bagSize+'%';
      $('approx').textContent=s.flour?`约够包 ${Recipe.yieldCount(s)} 只`:'还没加粉';
      action('shallow').textContent=p?'放回原处':s.shallow?'正常舀取':'只舀一点';
      action('shallow').disabled=!!s.pouring||!!s.dip;
      if(!p)$('hint').textContent=s.shallow?'浅浅舀一点，适合调整干湿。再点按钮可恢复。':steps.gather[2];
    }
  }
  function update(){
    const ok=valid(),m=s.mode;
    if(action('next'))action('next').disabled=!ok;
    if(action('work'))action('work').classList.toggle('active',s.held);
    $('kitchen').classList.toggle('no-hints',!pref.hints);
    switch(m){
      case 'recipe':
        document.querySelectorAll('[data-recipe]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.recipe===s.recipe));
        $('bowls').textContent=s.bowls;$('overlay').querySelector('[data-do="less"]').disabled=s.bowls===1;break;
      case 'chop':{
        const n=s.cuts.filter(i=>!i).length,coarse=min(...s.cuts);
        progress(100*Recipe.fineness(s),s.chops,n?`还有 ${n} 处没切开 · 按住可连切`:coarse<2?'粗粒 · 可以再剁细些':coarse<4?'细碎 · 还可以继续剁':'细蓉 · 可随时收刀拌馅',ok?'green':'');
        $('cutTitle').textContent=s.lastCut===-1?'落刀':Recipe.ingredients[s.recipe][s.lastCut];break;
      }
      case 'mix':progress(s.mix,floor(s.mix),s.mix>=94?'馅料拌匀了':ok?'可以留在一旁，去和面':'按住筷子画圈搅拌',ok?'green':'');break;
      case 'gather':markSupply();break;
      case 'blend':{
        const p=Recipe.waterPlan(s);progress(s.blend,floor(s.blend),p.note,p.valid?'green':'bad');
        $('hint').textContent=!p.canTurn?'还抱不成团，可以先搅，再回盆边添料。':steps.blend[2];break;
      }
      case 'knead':{
        const p=Recipe.waterPlan(s);action('work').disabled=action('adjust').disabled=scene.tipping;
        progress(s.knead,floor(s.knead),scene.tipping?'把面絮倒上案板…':!p.valid?p.note:s.knead>=87?'光滑有弹性，可以搓条了':'推开、折回，再揉一揉',!p.valid?'bad':ok?'green':'');break;
      }
      case 'rope':case 'thin':progress(s[m],floor(s[m]),ok?'长条粗细均匀，可以下刀':'左右推搓，慢慢拉长',ok?'green':'');break;
      case 'divide':case 'dice':{
        const big=m==='divide',done=big?s.divided:s.diced,total=big?s.sections.length:s.sections[s.section];
        progress(100*done/total,done,ok?big?'逐节取出，分别搓细':'这一节切好了':big?'先切成几大节':'切到最后一刀，留下两个面剂',ok?'green':'');
        action('work').disabled=ok;if($('repeatCuts'))$('repeatCuts').hidden=!ok;break;
      }
      case 'roll':{
        progress(s.roll,floor(s.roll),s.roll>80?'太薄了，容易破皮':s.roll>=62?'厚薄正好！':ok?'稍厚，再擀薄些':'上下推动擀面杖',s.roll>80?'bad':s.roll>=62?'green':'');
        if($('batch'))$('batch').hidden=!!s.roll;break;
      }
      case 'fill':{
        const limit=Recipe.fillingLimit(s),over=s.fill>limit;
        progress(s.fill/Recipe.maxFilling*100,s.fill/Recipe.fillingScoop,over?'馅太多了，退回一些':s.fill<6?'再加一点馅':s.fill<12?'馅稍少，可以合拢':s.fill>17?'小心撑破饺子皮':'饱满合适，留边捏紧',over?'bad':ok?'green':'');
        action('undo').disabled=!s.fill;action('work').disabled=s.fill>=Recipe.maxFilling||s.filling<Recipe.fillingScoop;
        $('fillStock').textContent=fillingText();break;
      }
      case 'seal':{
        const q=quality(s),risk=q.strength<65,seam=seams(s.mask);
        progress(seam*20,seam,seam<5?`还有 ${5-seam} 处没捏紧`:risk?`${q.reason} · 有破皮风险`:'五道褶都捏紧了',seam===5&&!risk?'green':seam?'bad':'');
        document.querySelectorAll('[data-seam]').forEach((el,i)=>{el.classList.toggle('sealed',!!(s.mask&(1<<i)));el.setAttribute('aria-pressed',!!(s.mask&(1<<i)));});break;
      }
      case 'ready':case 'cook':{
        const cold=m==='ready',batch=Recipe.inPot(s),total=Recipe.cycles(s),hot=s.heat>=1;
        const text=!s.fire?'凉水 · 请先开火':hot?'水开了':s.heat<.36?'水温渐升':s.heat<.75?'锅边冒小泡':'快烧开了';
        $('waterState').textContent=text;$('thermo').style.width=s.heat*100+'%';
        $('overlay').querySelectorAll('[data-fire]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.fire===s.fire));
        if(cold){
          action('ignite').disabled=!!s.fire;action('ignite').textContent=s.fire?'已开火':'开火';
          progress(s.heat*100,batch.length,hot?'水已烧开，现在下饺子':s.fire?'等到水开再下锅':'从凉水开始，点火烧水',hot?'green':'');
        }else{
          markSupply();
          const bottom=batch.filter(d=>!d.loose&&!d.torn),floating=batch.filter(d=>d.rise>=.95&&!d.torn).length;
          $('intact').textContent=`浮起 ${floating} / ${batch.length}`;
          const warn=bottom.length>0||Recipe.canCool(s);
          progress(s.cooked,s.cooled,ok?'最后一开，熟了，快捞！':bottom.length?(bottom.some(d=>d.stuck)?'开始粘底！赶快推开':'刚下锅，先沿锅底搅动'):Recipe.canCool(s)?s.spoon?'点锅里，倒入凉水':'水开了！从右边水桶舀凉水':s.cooled===total?'点水已够，等最后一次沸腾':'等水再开，开了再点凉水',ok?'green':warn?'bad':'');
          $('hint').textContent=`${s.recipe===1?'素馅':'荤馅'}点 ${total} 次凉水，最后再烧开。完好 ${batch.filter(d=>!d.torn).length} 只。`;
          $('overlay').classList.toggle('needs-water',Recipe.canCool(s));
        }break;
      }
    }
    $('guide').classList.toggle('quiet',s.held||ok);
  }
  const fillingText=()=>s.filling<12?s.filling?'余馅少许':'馅已用完':`余馅约 ${round(s.filling/14)} 份`;
  function trayControls(){
    const {items,pages}=Recipe.plate(s);
    if(pages<2)return '';
    return `<div class="tray-nav">${btn('prevTray','‹','','上一盘')}<span>第 ${s.tray+1} / ${pages} 盘 · ${items.length} 只</span>${btn('nextTray','›','','下一盘')}</div>`;
  }
  function turnTray(delta){
    const {pages}=Recipe.plate(s);s.tray=(s.tray+delta+pages)%pages;
    scene.station(s);$('overlay').innerHTML=trayControls();
  }
  function setMode(mode){
    stop();Recipe.putBack(s);s.mode=mode;s.dx=s.dy=0;s.carry=0;s.dip=s.pouring=null;
    const [stage,title,hint]=steps[mode];
    clearTimeout(toastTimer);$('toast').className='';$('overlay').className='';$('world').title='';
    $('kitchen').dataset.mode=mode;
    $('stages').innerHTML=stages.map(([name,label],i)=>`<li class="${i<stage?'past':i===stage?'current':''}" ${i===stage?'aria-current="step"':''}><span>${icon(name)}${i<stage?`<i>${icon('check')}</i>`:''}</span><b>${label}</b></li>`).join('');
    let rd='',act='',overlay='',guide='',sub='';
    $('num').textContent='0'+(stage+1);$('step').textContent=title;$('hint').textContent=hint;
    $('guide').className='';$('panel').hidden=mode==='end';$('results').hidden=mode!=='end';
    if(stage===3&&mode!=='stock')sub=`${icon('wrap')}已包 ${s.wrapped.length} 只<span></span>面剂 ${s.pieces} 个<span></span><b id="fillStock">${fillingText()}</b>`;
    if(mode==='recipe'){
      rd='<div class="choices">'+Food.recipes.map((r,i)=>`<button data-recipe="${i}">${r}</button>`).join('')+'</div>';
      act=next('开始切菜');overlay=`<div class="quantity">${btn('less','−','','少备一碗')}<span>备馅 <b id="bowls"></b> 碗</span>${btn('more','＋','','多备一碗')}</div>`;
    }else if(mode==='chop'){
      sub=icon('mix')+[...new Set(Recipe.ingredients[s.recipe])].join(' · ')+`<span></span>${s.bowls} 碗`;
      rd=meter('<strong id="cutTitle"></strong>','刀');act=btn('work','按住连切','work')+next('去拌馅');guide='按住连续剁';
    }else if(mode==='mix'){
      rd=meter('拌馅进度','%');act=btn('work','搅一圈','work')+next('去和面');guide='绕圈搅拌';
    }else if(mode==='gather'){
      sub=`${icon('flour')}一袋约做 200 只<span></span>水多补面，面干添水`;
      rd='<div class="line"><span>袋里余粉</span><strong id="approx"></strong></div><div class="track"><i id="bagLevel"></i></div><div id="texture" class="under"></div>';
      act=btn('shallow','只舀一点','neutral')+next('搅成面絮');overlay=source('flour','舀面粉')+source('water','舀凉水')+destination();
    }else if(mode==='blend'){
      rd=meter('搅拌','%');act=btn('adjust','再添料','neutral')+btn('work','搅一搅','work')+next('倒上案板');guide='沿盆边搅拌';
    }else if(mode==='knead'){
      rd=meter('揉面','%');act=btn('adjust','再添料','neutral')+btn('work','揉一揉','work')+next('搓长条');guide='来回推揉';
    }else if(mode==='rope'||mode==='thin'){
      rd=meter('搓条','%');act=btn('work','搓一搓','work')+next(mode==='rope'?'切大节':'切小剂');guide='左右推搓';
    }else if(mode==='divide'||mode==='dice'){
      const big=mode==='divide',more=s.section+1<s.sections.length;
      rd=meter(big?'大面段':'本节面剂',`/ ${big?s.sections.length:s.sections[s.section]}`);act=btn('work','落刀','work')+next(big?'逐节搓细':more?'下一节':'去擀皮');
      if(!big&&more)overlay=`<button id="repeatCuts" class="repeat" data-do="repeatCuts">照样搓切余下 ${s.sections.length-s.section-1} 节</button>`;
    }else if(mode==='roll'){
      rd=meter('擀皮','%',62,80);act=mini('undo','undo','重新擀皮')+btn('work','擀一下','work')+next('放馅');guide='上下滚动';
      if(s.wrapped.length)overlay=`<div class="batch-tools">${Recipe.repeatCount(s)?`<button id="batch" class="neutral" data-do="batch">照上只再包 ${Recipe.repeatCount(s)} 只</button>`:''}${btn('finish','先煮这些','neutral')}</div>`;
    }else if(mode==='fill'){
      rd=meter('放馅','小勺',1200/Recipe.maxFilling,min(17,Recipe.fillingLimit(s))*100/Recipe.maxFilling);
      act=mini('undo','minus','放回一小勺馅')+hold('按住放馅')+next('合拢');guide='按住加馅';
    }else if(mode==='seal'){
      rd=meter('封口','/ 5');act=mini('undo','undo','重新擀皮和放馅')+next('包好这只');
      for(let i=0;i<5;i++)overlay+=`<div class="pin"><i></i><button data-seam="${i}" class="seam" aria-label="捏紧第 ${i+1} 道褶">${icon('check')}</button></div>`;
    }else if(mode==='stock'){
      rd=`<div class="line">${Food.recipes[s.recipe]}<span>已包 <b>${s.wrapped.length}</b> 只</span></div><div class="under">${Recipe.leftovers(s)}</div>`;
      act=(canWrap()?btn('continue','接着包','neutral'):'')+btn('inspect','检查封口','neutral')+next('去烧水');
    }else if(mode==='ready'||mode==='cook'){
      const cold=mode==='ready',more=s.served+Recipe.potSize<s.wrapped.length;
      rd=cold?meter(`第 ${floor(s.served/Recipe.potSize)+1} 锅`,'只'):meter('已点凉水',`/ ${Recipe.cycles(s)} 次`);
      act=cold?btn('ignite','开火','work')+next('下饺子'):btn('work','沿锅底推','work')+next(more?'捞出换锅':'捞出锅');
      overlay=`<div class="flames"><div class="heat-head">${icon('flame')}<span id="waterState"></span><div class="heat-strip"><i id="thermo"></i></div><span id="intact">待煮 ${s.wrapped.length-s.served} 只</span></div><div class="fire-row">${['小火','中火','大火'].map((f,i)=>`<button data-fire="${i+1}">${f}</button>`).join('')}</div></div>`;
      if(!cold)overlay+=source('water','舀凉水')+destination();
    }
    if(mode==='thin'||mode==='dice')sub=`${icon('knead')}第 ${s.section+1} / ${s.sections.length} 节<span></span>逐节搓细再切`;
    if(mode==='stock'||mode==='end'){s.tray=0;overlay=trayControls();}
    $('substep').innerHTML=sub;$('substep').hidden=!sub;
    $('readout').innerHTML=rd;$('actions').innerHTML=act;$('overlay').innerHTML=overlay;
    $('guide').innerHTML=guide?`<span>${icon('finger')}${guide}</span>`:'';
    scene.station(s);
    if(mode==='end'){results();sound.effect('finish');}
    else if(oldMode)sound.effect(prevStage!==stage?'ding':'whoosh',.85);
    if(mode==='cook')sound.effect('splash');
    oldMode=mode;prevStage=stage;
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('panel').animate([{transform:'translate(-50%,9px)',opacity:.85},{transform:'translate(-50%,0)',opacity:1}],{duration:239,easing:'ease-out'});
    update();align();
  }
  function nextStep(){
    if(!valid())return;
    switch(s.mode){
      case 'recipe':setMode('chop');break;
      case 'chop':setMode('mix');break;
      case 'mix':Recipe.prepare(s);setMode('gather');break;
      case 'gather':setMode('blend');if(!Recipe.waterPlan(s).valid)say(Recipe.waterPlan(s).note,true);break;
      case 'blend':setMode('knead');break;
      case 'knead':Recipe.planCuts(s);setMode('rope');break;
      case 'rope':setMode('divide');break;
      case 'divide':setMode('thin');break;
      case 'thin':setMode('dice');break;
      case 'dice':Recipe.advanceSection(s);setMode(s.section<s.sections.length?'thin':'roll');break;
      case 'roll':setMode('fill');break;
      case 'fill':setMode('seal');break;
      case 'seal':if(Recipe.seal(s))setMode(canWrap()?'roll':'stock');break;
      case 'stock':setMode('ready');break;
      case 'ready':if(Recipe.drop(s))setMode('cook');break;
      case 'cook':
        s.served+=Recipe.inPot(s).length;
        if(s.served<s.wrapped.length){s.heat=0;s.fire=0;setMode('ready');say(`已捞出 ${s.served} 只，换水煮下一锅`);}
        else setMode('end');break;
    }
  }
  function undo(){
    if(s.mode==='roll')s.roll=0;
    if(s.mode==='fill'&&s.fill){Recipe.returnFilling(s,Recipe.fillingScoop);scene.removePortion();}
    if(s.mode==='seal'){Recipe.returnFilling(s);s.roll=s.mask=0;setMode('roll');return;}
    update();sound.effect('click');
  }
  function pinch(i){
    if(s.mode!=='seal'||scene.folding||(s.mask&(1<<i)))return;
    s.mask|=1<<i;scene.pulse();sound.effect(s.mask===31?'ding':'pinch');update();align();
  }
  function work(amount=1,index){
    const m=s.mode,was=valid();
    if(gestural()){
      if(scene.tipping)return;
      const rate={knead:9.6,blend:16,mix:16,roll:14,rope:15,thin:19}[m];
      s[m]=nfmt(s[m]+amount*rate);scene.pulse();sound.effect(m==='mix'||m==='blend'?'stir':m==='knead'?'knead':'roll');
    }else if(cutting()){
      if(full())return;
      if(m==='chop')Recipe.chop(s,index);
      else if(m==='divide')Recipe.cutSection(s);
      else Recipe.cutPiece(s);
      scene.pulse();sound.effect('chop');
    }else if(m==='fill'){
      if(!Recipe.addFilling(s))return;
      scene.placePortion(s.fill/Recipe.fillingScoop);sound.effect('fill');
    }else if(m==='cook'){
      Recipe.stir(s);sound.effect('stir');scene.emit(2,[.83,1.295,0],13,[0,1.347,0],.863,.435);
    }else return;
    if(!was&&valid())sound.effect('ding',.65);update();
  }
  function press(x,y,onButton=false){
    s.held=true;dragging={x,y,dist:0,carry:0,onButton,prev:Math.atan2(y-innerHeight*.49,x-innerWidth*.5)};
    s.dx=s.dy=0;
    if(cutting()||s.mode==='cook'||s.mode==='fill'){
      let i;if(s.mode==='chop'&&!onButton){
        const points=scene.cutTargets;
        const pick=points.reduce((a,b)=>abs(b.x-x)<abs(a.x-x)?b:a);
        if(abs(pick.y-y)<innerHeight*.128&&abs(pick.x-x)<innerHeight*.039)i=points.indexOf(pick);
      }
      work(1,i);
    }
    update();
  }
  function stop(tap=false){
    const d=dragging;pointer=null;dragging=null;s.held=false;keyboard=false;
    if(s.dip){
      if(tap)Recipe.scoop(s,s.dip.kind,s.dip.level);
      s.dip=null;
      if(tap&&d?.over)pour();else s.carry=0;
    }
    if(!s.pouring)sound.loop(null);
    if(d&&tap&&gestural()&&!d.repeated&&(d.dist<10||d.onButton))work();
    if(d)update();
  }
  function slide(x,y){
    const d=dragging;if(!d||d.onButton)return;
    const unit=min(innerWidth,innerHeight),delta=Math.hypot(x-d.x,y-d.y);
    if(delta<1)return;
    d.dist+=delta;
    s.dx=Craft.clamp((x-innerWidth*.5)/(unit*.232),-1,1);s.dy=Craft.clamp((y-innerHeight*.488)/(unit*.166),-1,1);
    if(s.mode==='end')scene.turn+=(x-d.x)*6.6/unit;
    if(s.mode==='roll')work((abs(y-d.y)+abs(x-d.x)*.15)/(unit*.204));
    if(s.mode==='knead')work(delta/(unit*.136));
    if(s.mode==='rope'||s.mode==='thin')work((abs(x-d.x)+abs(y-d.y)*.26)/(unit*.207));
    if(s.mode==='mix'||s.mode==='blend'){
      const a=Math.atan2(y-innerHeight*.49,x-innerWidth*.5),change=Math.atan2(Math.sin(a-d.prev),Math.cos(a-d.prev));
      if(Math.hypot(x-innerWidth*.5,y-innerHeight*.49)>unit*.048)work(abs(change)/Math.PI);d.prev=a;
    }
    d.x=x;d.y=y;
  }
  let pins=[];
  function align(){
    const overlay=$('overlay');
    if(s.mode==='seal'){
      const gap=max(37,min(innerWidth*.095,innerHeight*.068,72));
      pins=scene.anchors.map(({x,y},i)=>{
        const el=overlay.children[i],point=scene.anchors[2];
        const px=point.x+(i-2)*gap,py=point.y-gap*(1.46-.156*(i-2)**2);
        el.style.visibility=scene.folding?'hidden':'visible';el.style.left=px+'px';el.style.top=py+'px';
        const line=el.firstElementChild;line.style.height=Math.hypot(y-py,x-px)+'px';line.style.transform=`rotate(${Math.atan2(px-x,y-py)}rad)`;
        return {x:px,y:py};
      });
    }
    if(s.mode==='gather'||s.mode==='cook'){
      overlay.querySelectorAll('[data-source],[data-do="pour"]').forEach(el=>{
        const k=el.dataset.source||'bowl',p=scene.targets[k];
        const w=el.offsetWidth/2+6;
        el.style.left=Craft.clamp(p.x,w,innerWidth-w)+'px';
        el.style.top=(k==='bowl'?p.y:min(p.bottom+15,innerHeight*.682))+'px';
      });
    }
  }
  function hit(key,x,y){
    const p=scene.targets[key];if(!p)return false;
    const r=max(p.r,26),h=key==='bowl'?r*.79:max(r*.93,p.bottom-p.y);
    return ((x-p.x)/r)**2+((y-p.y)/(y>p.y?h:r*.83))**2<=1.1;
  }
  function dip(kind){
    if(s.pouring||s.mode==='cook'&&(kind!=='water'||s.cooled>=Recipe.cycles(s)))return;
    Recipe.putBack(s);
    const stock=kind==='water'?'bucket':'bag';
    if(!s[stock]){s[stock]=kind==='water'?Recipe.bucketSize:Recipe.bagSize;say(kind==='water'?'水桶续满了':'新开一袋面粉');update();return;}
    const level=s.mode==='gather'&&s.shallow?.071:.348;
    s.dip={kind,level,base:level,elapsed:0};s.carry=0;sound.effect(kind==='water'?'splash':'sprinkle',.62);update();
  }
  function pour(){
    if(!s.spoon||s.pouring)return;
    if(s.mode==='cook'&&!Recipe.canCool(s)){s.carry=0;say('等锅里的水重新沸腾再点',true);return;}
    s.pouring={...s.spoon,age:0,applied:false};update();
  }
  function position(e){
    if(pref.motion&&e.pointerType==='mouse'&&!paused&&!s.held){scene.cursor.x=(e.clientX/innerWidth-.5)*2;scene.cursor.y=(e.clientY/innerHeight-.5)*2;}
    if(paused||e.pointerId!==pointer)return;
    if(s.dip){
      const p=scene.targets[s.dip.kind];dragging.over=hit('bowl',e.clientX,e.clientY);
      s.carry=Craft.clamp((e.clientX-p.x)/(scene.targets.bowl.x-p.x));return;
    }
    if(s.mode==='seal'){
      if(scene.folding)return;
      pins.forEach(({x,y},i)=>{if(Math.hypot(x-e.clientX,y-e.clientY)<max(21,min(36,innerHeight*.035)))pinch(i);});
    }else slide(e.clientX,e.clientY);
  }
  function startPointer(e){
    if(e.button!==0||!e.isPrimary)return;
    sound.unlock();if(paused||pointer!==null)return;
    const t=e.target.closest('button'),w=t?.dataset.do==='work',x=e.clientX,y=e.clientY;
    if(t?.disabled||!t&&e.target.id!=='world')return;
    if((s.mode==='gather'||s.mode==='cook')&&(!t||t.dataset.source)){
      const k=t?.dataset.source||['flour','water'].find(k=>hit(k,x,y));
      if(k){
        dip(k);if(s.dip){pointer=e.pointerId;dragging={x,y};s.held=true;e.target.setPointerCapture?.(pointer);}return;
      }
      if(hit('bowl',x,y)&&s.spoon){pour();return;}
      if(s.mode==='gather'){say('从袋口或水桶舀起，再倒进面盆');return;}
    }
    if(t&&!w&&t.dataset.seam===undefined)return;
    if(!w&&s.mode==='recipe'){s.recipe=Craft.clamp(round((x-innerWidth*.5)/(scene.height/scene.viewHeight*2.69*scene.stage.scale.x))+1,0,2);update();sound.effect('click');return;}
    if(['ready','stock'].includes(s.mode))return;
    pointer=e.pointerId;
    if(s.mode==='seal'){if(t)pinch(+t.dataset.seam);else if(!scene.folding)position(e);return;}
    e.target.setPointerCapture?.(e.pointerId);press(x,y,!!w);
  }
  function updateSound(){
    $('audio').innerHTML=icon(pref.sound?'volume':'mute');
    $('audio').title=pref.sound?'静音':'打开声音';$('audio').setAttribute('aria-label',$('audio').title);
    sound.setEnabled(pref.sound);sound.setMusic(pref.music);store();
  }
  const actionHandlers={
    prevTray:()=>turnTray(-1),nextTray:()=>turnTray(1),
    next:nextStep,undo,pour,more:()=>{s.bowls++;update();},less:()=>{s.bowls=max(1,s.bowls-1);update();},
    adjust:()=>setMode('gather'),shallow:()=>{if(s.spoon)Recipe.putBack(s);else s.shallow=!s.shallow;update();},
    repeatCuts:()=>{if(s.mode==='dice'&&full()){Recipe.advanceSection(s,true);setMode('roll');}},
    batch:()=>{if(s.mode==='roll'&&Recipe.repeatWrap(s))setMode('stock');},
    finish:()=>{s.roll=0;setMode('stock');},continue:()=>{if(canWrap())setMode('roll');},
    ignite:()=>{s.fire=3;update();},
    inspect:()=>dialog('inspect'),repair:()=>{
      s.wrapped.forEach(o=>{if(o.mask!==31){const fixed=quality({...s,mask:31,roll:o.roll,fill:o.fill});Object.assign(o,fixed);}});
      scene.station(s);sound.effect('pinch');dialog('inspect');
    },
    close:resume,settings:()=>dialog('settings'),help:()=>dialog('help'),restart:()=>dialog('restart'),
    fresh:()=>{resume();s=Recipe.fresh();setMode('recipe');},sound:()=>{pref.sound=!pref.sound;updateSound();if(paused)dialog('settings');},
    music:()=>{pref.music=!pref.music;updateSound();dialog('settings');},
    motion:()=>{pref.motion=!pref.motion;if(!pref.motion)scene.cursor={x:0,y:0};store();dialog('settings');},
    hints:()=>{pref.hints=!pref.hints;update();store();dialog('settings');},
    high:()=>{pref.high=!pref.high;scene.high=pref.high;scene.resize();store();dialog('settings');},
    fullscreen:async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{say('浏览器不支持全屏，可按 F11。');}dialog('settings');},
    save:()=>shareCard()
  };
  function click(e) {
    const t=e.target.closest('button');if(!t||t.disabled)return;
    if(paused&&!t.closest('#modal'))return;
    sound.unlock();const a=t.dataset.do||t.id;
    if(t.dataset.recipe){s.recipe=+t.dataset.recipe;update();sound.effect('click');return;}
    if(t.dataset.fire){s.fire=+t.dataset.fire;update();sound.effect('click');return;}
    if(t.dataset.seam){pinch(+t.dataset.seam);return;}
    if(t.dataset.source){
      if(e.detail===0){dip(t.dataset.source);if(s.dip){Recipe.scoop(s,s.dip.kind,s.dip.level);s.dip=null;update();}}return;
    }
    if(a==='work'){if(e.detail===0)work();return;}
    if(a==='audio'){actionHandlers.sound();return;}
    if(a!=='next')sound.effect('click');
    actionHandlers[a]?.();
  }
  function keydown(e) {
    sound.unlock();if(e.repeat)return;
    if(e.key==='Escape'){if(paused)resume();else dialog('settings');return;}
    if(paused)return;
    if(e.code==='Space'){
      if(e.target.closest('button')&&e.target.matches(':focus-visible')&&e.target.dataset.do!=='work')return;
      e.preventDefault();if(s.mode==='seal'){let i=0;while(s.mask&(1<<i))i++;if(i<5)pinch(i);return;}
      if(s.mode==='ready'){if(!s.fire)actionHandlers.ignite();else nextStep();return;}
      if(s.mode==='gather'){pour();return;}
      if(!dragging){keyboard=true;press(0,0,true);}return;
    }
    if(e.key==='Enter'&&!e.target.closest('button'))nextStep();
    if(e.key==='Backspace'){e.preventDefault();undo();}
    if(e.key==='m'||e.key==='M')actionHandlers.sound();
    if(['1','2','3'].includes(e.key)){
      if(s.mode==='recipe')s.recipe=+e.key-1;
      if(s.mode==='cook'||s.mode==='ready')s.fire=+e.key;update();
    }
  }
  let lastFocus=null;
  function dialog(type) {
    if(!paused)lastFocus=document.activeElement;
    stop();paused=true;sound.loop(null);
    let title='',html='';
    if(type==='settings'){
      title='小铺歇一歇';
      html=`<div class="settings-list">${[['sound','全部声音'],['music','古筝与笛子'],['hints','底部操作提示'],['motion','镜头随鼠标轻移'],['high','高清画面']].map(([k,l])=>`<div>${l}${switcher(k,l)}</div>`).join('')}<div>${document.fullscreenElement?'退出全屏':'全屏游玩'}${mini('fullscreen','expand','切换全屏')}</div></div><div class="dialog-buttons">${btn('restart','重新开始','neutral')}${btn('close','继续制作','primary')}</div>`;
    }else if(type==='restart'){
      title='重新开一桌？';html=`<p>这次做好的面团、馅料和饺子都会清空。</p><div class="dialog-buttons">${btn('close','接着做','neutral')}${btn('fresh','重新开始','primary')}</div>`;
    }else if(type==='help'){
      title='冬至饺子食谱';const guide=[
        '选馅和备馅碗数。点想切的食材，或按住连切，越剁越细，切好后搅匀。',
        '从面袋或水桶拖到盆里，或先点袋、桶，再点面盆。按久舀得多，也能选「只舀一点」。水多补面，面干添水，倒进去的水不能舀回。搅成絮，倒上案板揉。',
        '把面团搓成长条，切大节。每一节再搓成小条，切成小面剂。一袋面粉大约能做 200 只。',
        '逐个擀皮、放馅、捏褶。每包一只都要用掉面剂和馅，可照上一只接着包，剩下的原料会留着。',
        '凉水开火，水开下锅，随即沿锅底推开，避免粘破。下锅前那一开不算。再开时从水桶舀凉水点入锅里，荤馅点三次，素馅点两次，最后烧开再捞。量大分锅煮。'];
      html=`<ol class="manual">${stages.map(([i,n],j)=>`<li>${icon(i)}<div><b>${n}</b><p>${guide[j]}</p></div></li>`).join('')}</ol><p class="keyboard">空格：操作　 回车：下一步　 Esc：暂停　 M：静音</p>${btn('close','回到厨房','primary wide')}`;
    }else if(type==='inspect'){
      title='下锅前检查';const gaps=s.wrapped.some(d=>d.mask!==31);
      html=`<ul class="inspect">${s.wrapped.map((d,i)=>`<li><b>第 ${i+1} 只</b><span>封口 ${seams(d.mask)} / 5</span><em class="${d.strength<65?'bad':'green'}">${d.strength<82?d.reason:'牢靠'}</em></li>`).join('')}</ul><p>补捏可以封住缺口。皮太薄、馅太多的饺子仍可能煮破。</p><div class="dialog-buttons">${gaps?btn('repair','补捏所有缺口','neutral'):''}${btn('close','回到案板','primary')}</div>`;
    }
    $('dialog').innerHTML=mini('close','close','关闭')+`<h2 id="dialogTitle">${title}</h2>`+html;
    $('modal').hidden=false;for(const n of $('kitchen').children)if(n!==$('modal'))n.inert=true;
    $('dialog').querySelector('button').focus({preventScroll:true});
  }
  function resume(){
    $('modal').hidden=true;for(const n of $('kitchen').children)n.inert=false;
    paused=false;if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});
  }
  function results() {
    const {intact,score,title,line,taste,craft,heat}=Recipe.tally(s);
    pref.record=max(pref.record,score);store();
    $('results').innerHTML=`<div class="grade"><h2>${title}</h2><strong>${score}<small> 分</small></strong></div><div class="report paper"><div><h3>${Food.recipes[s.recipe]} · 完整 ${intact} / ${s.wrapped.length} 只</h3><p>${line}</p><p>${Recipe.leftovers(s)}</p><small>手艺 ${craft}　口感 ${taste}　火候 ${heat}　最佳 ${pref.record}</small></div><div class="report-buttons">${btn('save',icon('save')+'保存成绩图','neutral')}${btn('fresh','再做一锅','primary')}</div></div>`;
    $('world').title='左右拖动转一转，选好角度再保存成绩图';
  }
  function shareCard(){
    const {intact,score,title,taste,craft,heat}=Recipe.tally(s),shot=scene.still();
    const card=Craft.canvas(1200,1440,(c,w,h)=>{
      c.fillStyle='#902d21';c.fillRect(0,0,w,h);c.fillStyle='#fff0d0';c.fillRect(33,33,w-66,h-66);
      c.strokeStyle='#c9864d';c.lineWidth=3;c.strokeRect(52,52,w-104,h-104);
      const text=(str,y,font,col='#662a1b')=>{c.fillStyle=col;c.textAlign='center';c.font=font;c.fillText(str,600,y);};
      text('冬 至 饺 子 铺',144,'56px Brush, KaiTi');text(title,277,'118px Brush, KaiTi','#b43824');
      c.save();c.beginPath();c.roundRect(91,337,1018,672,34);c.clip();c.fillStyle='#bd6636';c.fillRect(91,337,1018,672);
      const k=min(shot.width/1018,shot.height*.7/672);c.drawImage(shot,(shot.width-k*1018)/2,shot.height*.51-k*336,k*1018,k*672,91,337,1018,672);c.restore();
      text(`${Food.recipes[s.recipe]}饺子　${intact} / ${s.wrapped.length} 只完整　${score} 分`,1119,'bold 52px Microsoft YaHei, sans-serif');
      text(`手艺 ${craft}　　口感 ${taste}　　火候 ${heat}`,1206,'36px Microsoft YaHei, sans-serif','#945537');
      text('一碗热饺，愿你冬日安暖',1324,'61px Brush, KaiTi','#b34328');
    });
    const a=document.createElement('a');a.href=card.toDataURL('image/png');a.download=`冬至饺子铺-${Food.recipes[s.recipe]}-${score}分.png`;a.click();
  }
  function frame(time){
    const dt=last===null?0:min(.16,max(0,(time-last)*.001));last=time;
    if(!paused&&!document.hidden){
      if(s.dip){
        if(s.carry<.12)s.dip.elapsed+=dt;
        const d=s.dip;d.level=min(1,d.base+max(0,d.elapsed-.19)*d.base*1.55);markSupply();
      }else if(dragging){
        const rate=cutting()?6.4:s.mode==='fill'?2.88:gestural()&&dragging.onButton?4.6:0;
        dragging.carry+=dt*rate;
        if(dragging.carry>=1){dragging.carry-=1;dragging.repeated=true;work();}
      }
      if(s.pouring){
        const p=s.pouring;p.age+=dt;
        if(!p.applied&&p.age>=.318){
          p.applied=Recipe.pour(s);scene.pulse();sound.loop(p.kind);
          if(s.mode==='cook'){scene.emit(2,[.14,1.46,.03],23,[0,1.09,0],.94,.5);sound.effect('splash');}
        }
        if(p.age>=.9){
          s.pouring=null;s.carry=0;sound.loop(null);update();
          if(s.mode==='gather'&&s.water&&s.flour&&!Recipe.waterPlan(s).valid)say(Recipe.waterPlan(s).note,true);
        }
      }
      if(s.mode==='ready'||s.mode==='cook'){
        const wasHot=s.heat>=1,ready=valid(),torn=Recipe.physical(s,dt);update();
        if(!s.pouring)sound.loop(s.heat>.851?'boil':null);
        if(torn.length){sound.effect('tear');say(`第 ${torn[0]+1} 只破了！${s.wrapped[torn[0]].cause}`,true);}
        if(!ready&&valid()){sound.effect('ding');say(s.mode==='ready'?'水开了，可以下饺子了':'饺子熟了，快捞出锅！');}
        else if(!wasHot&&Recipe.canCool(s)){sound.effect('ding');say(`水开了，点第 ${s.cooled+1} 次凉水`);}
      }
      const busy=scene.dropping||scene.tipping||scene.folding;scene.tick(dt);align();
      if(busy&&!scene.dropping&&!scene.tipping&&!scene.folding)update();
    }
    requestAnimationFrame(frame);
  }
  async function init(){
    $('help').innerHTML=icon('book');$('settings').innerHTML=icon('gear');updateSound();
    $('flakes').innerHTML=Array.from({length:72},()=>`<i style="left:${Math.random()*99}%;--s:${1+Math.random()*4}px;--d:${3.2+Math.random()*6}s;--t:${-Math.random()*10}s"></i>`).join('');
    try{
      await document.fonts.load('42px Brush','冬至饺子铺面').catch(()=>{});
      scene=new Worktop($('world'));scene.high=pref.high;scene.resize();setMode('recipe');scene.tick(.001);
    }catch(err){
      console.error(err);$('cover').innerHTML='<h2>厨房暂时没能点火</h2><p>请检查游戏文件是否已完整解压，并在新版 Chrome 或 Edge 中开启硬件加速后重新打开。</p>';return;
    }
    window.addEventListener('resize',()=>{scene.resize();scene.tick(0);align();});
    document.addEventListener('pointerdown',startPointer);
    document.addEventListener('pointermove',position);
    document.addEventListener('pointerup',e=>{if(e.pointerId===pointer){if(s.dip)position(e);stop(true);}});
    document.addEventListener('pointercancel',e=>{if(e.pointerId===pointer)stop();});
    document.addEventListener('click',click);
    document.addEventListener('contextmenu',e=>e.preventDefault());
    document.addEventListener('keydown',keydown);
    window.addEventListener('keyup',e=>{if(e.code==='Space'&&keyboard){e.preventDefault();stop(true);}});
    window.addEventListener('blur',()=>{if(pointer!==null||keyboard)stop();});
    document.addEventListener('visibilitychange',()=>{last=null;if(document.hidden&&dragging)stop();if(document.hidden&&['cook','ready'].includes(s.mode)&&!paused)dialog('settings');});
    $('modal').addEventListener('click',e=>{if(e.target===$('modal'))resume();});
    $('cover').classList.add('gone');setTimeout(()=>$('cover').remove(),600);
    requestAnimationFrame(frame);
  }
  init();
})();
