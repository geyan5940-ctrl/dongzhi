// node --test tests/recipe.test.cjs
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const R=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../game/rules.js'),'utf8')+'\nRecipe');
const fresh=overrides=>({...R.fresh(),...overrides});
const scoop=(s,k,depth=.36,random=.5)=>R.scoop(s,k,depth,()=>random);
const seconds=(s,t)=>{for(let i=0;i<Math.round(t*40);i++)R.physical(s,.025);};
function heat(s){assert.ok(s.fire);for(let i=0;i<700&&s.heat<1;i++)R.physical(s,.025);assert.equal(s.heat,1);}
function batch(recipe=0,n=7){
  const s=fresh({recipe,mode:'ready',wrapped:Array.from({length:n},()=>({strength:100,taste:100,torn:false}))});
  s.fire=3;heat(s);assert.equal(R.drop(s),true);s.mode='cook';return s;
}
function point(s){assert.ok(R.canCool(s));scoop(s,'water');assert.ok(R.pour(s));assert.ok(s.heat<1);assert.ok(!R.canCool(s));}

test('start with ingredients, not flour; chopping is unbounded and remains local to the ingredient',()=>{
  const s=fresh();assert.equal(s.mode,'recipe');
  assert.equal(R.ingredients[0][8],'猪肉');assert.equal(R.ingredients[1][8],'鸡蛋');assert.equal(R.ingredients[2][0],'虾仁');
  R.chop(s,8);assert.equal(s.cuts[8],1);assert.equal(s.cuts[0],0);
  for(let i=0;i<500;i++){const before=R.fineness(s);R.chop(s);assert.ok(R.fineness(s)>before);}
  assert.equal(s.chops,501);assert.ok(s.cuts.every(n=>n>=50));
});
test('source -> loaded ladle -> bowl; no click on an empty ladle can dispense anything',()=>{
  const s=fresh({mode:'gather'});assert.equal(R.pour(s),false);
  scoop(s,'flour',.4,0);const light=s.spoon.amount;
  assert.equal(s.flour,0);assert.equal(s.bag+light,R.bagSize);
  R.putBack(s);assert.equal(s.bag,R.bagSize);
  scoop(s,'flour',.4,1);assert.ok(s.spoon.amount>light);R.pour(s);
  const first=s.flour;scoop(s,'flour',.91);R.pour(s);assert.ok(s.flour>first*2);
  assert.equal(s.flour+s.bag,R.bagSize);assert.equal(R.pour(s),false);
  scoop(s,'water');assert.equal(s.water,0);R.pour(s);
  assert.equal(s.water+s.bucket,R.bucketSize);assert.ok(s.water>0);
});
test('water cannot be removed; overpour can be stirred and corrected with flour',()=>{
  const s=fresh({mode:'gather'});
  scoop(s,'flour',.5);R.pour(s);assert.ok(!R.waterPlan(s).canMix);
  scoop(s,'water',1);R.pour(s);const w=s.water;
  assert.ok(R.waterPlan(s).wet);assert.ok(R.waterPlan(s).canMix);assert.ok(!R.waterPlan(s).canTurn);
  scoop(s,'water',.2);R.putBack(s);assert.equal(s.water,w);
  scoop(s,'flour',.5);R.pour(s);assert.equal(s.water,w);assert.ok(R.waterPlan(s).valid);
  scoop(s,'flour',1);R.pour(s);assert.ok(R.waterPlan(s).dry);assert.equal(s.water,w);
});
test('one full bag yields 200 pieces after both cuts, with independent filling and no 10-piece cap',()=>{
  const s=fresh({mode:'gather',bowls:26,knead:100,mix:100});R.prepare(s);
  while(s.bag){scoop(s,'flour',.94);R.pour(s);}
  assert.equal(s.flour,R.bagSize);assert.equal(R.yieldCount(s),200);assert.ok(!scoop(s,'flour',.7));
  s.water=R.bagSize/2;R.planCuts(s);
  assert.ok(s.sections.length>2);assert.equal(s.pieces,0);assert.ok(!R.advanceSection(s,true));
  assert.ok(!R.cutPiece(s));while(R.cutSection(s)){}s.thin=100;
  while(R.cutPiece(s)){}assert.equal(s.pieces,s.sections[0]);
  assert.ok(R.advanceSection(s,true));assert.equal(s.pieces,200);
  s.mask=31;s.roll=70;for(let i=0;i<7;i++)R.addFilling(s);
  assert.ok(R.seal(s));assert.equal(R.repeatWrap(s),199);assert.equal(s.pieces,0);assert.equal(s.wrapped.length,200);
  assert.equal(s.filling,s.prepared-200*14);assert.ok(s.filling>0);assert.equal(R.repeatWrap(s),0);
});
test('manual section work never duplicates pieces and returning filling never mints stock',()=>{
  for(const n of [1,2,6,11,19,201]){
    const s=fresh({flour:12*n+3});R.planCuts(s);while(R.cutSection(s)){}
    while(s.section<s.sections.length){s.thin=100;while(R.cutPiece(s)){}assert.ok(R.advanceSection(s));}
    assert.equal(s.pieces,n);assert.ok(!R.cutPiece(s));
    R.prepare(s);for(let j=0;j<21;j++)R.addFilling(s);assert.equal(s.fill,R.maxFilling);
    R.returnFilling(s,2);R.returnFilling(s);R.returnFilling(s);assert.equal(s.filling,s.prepared);assert.equal(s.fill,0);
  }
});
test('batch wrapping can run out of filling first and saves every unwrapped piece',()=>{
  const s=fresh({pieces:18,water:72,flour:144,roll:70,mask:31});R.prepare(s);
  for(let i=0;i<7;i++)R.addFilling(s);
  assert.ok(R.seal(s));R.repeatWrap(s);assert.equal(s.wrapped.length,7);assert.equal(s.pieces,11);assert.equal(s.filling,12);
  assert.equal(s.wrapped.reduce((t,d)=>t+d.fill,0)+s.filling,s.prepared);
});
test('excess stuffing cannot close in a small or thin skin',()=>{
  for(const [roll,limit] of [[45,16],[70,20],[95,18]]){
    const s=fresh({roll,pieces:1});for(let i=0;i<=28;i+=2){s.fill=i;assert.equal(R.canFold(s),i>=6&&i<=limit);}
  }
});
test('no heat before ignition, no dropping into cold or warm water, first boil never counts',()=>{
  const s=fresh({mode:'ready',wrapped:[{}]});seconds(s,45);assert.equal(s.heat,0);assert.ok(!R.drop(s));
  s.fire=2;seconds(s,2);assert.ok(s.heat>0&&s.heat<1);assert.ok(!R.drop(s));heat(s);
  assert.ok(!R.canCool(s));assert.ok(R.drop(s));assert.equal(s.cooked,0);assert.equal(s.cooled,0);assert.equal(s.wrapped[0].rise,0);
});
for(const [recipe,n] of [[0,3],[1,2],[2,3]])test(`filling ${recipe}: needs ${n} cold-water pours and a final reboil`,()=>{
  const s=batch(recipe);R.stir(s);scoop(s,'water');assert.ok(!R.pour(s));R.putBack(s);
  for(let i=0;i<n;i++){
    heat(s);seconds(s,1.4);assert.ok(s.cooked<100);assert.equal(s.cooled,i);
    point(s);assert.equal(s.cooled,i+1);assert.ok(s.cooked<100);assert.equal(R.pour(s),false);
  }
  heat(s);assert.equal(s.cooked,100);assert.ok(!R.canCool(s));assert.equal(R.good(s),7);assert.ok(s.wrapped.every(d=>d.rise>.94));
});
test('neglecting the bottom tears the skins; staying at one boil never finishes cooking',()=>{
  const s=batch();seconds(s,3.65);assert.ok(s.wrapped.some(d=>d.stuck));seconds(s,5);
  assert.ok(s.wrapped.every(d=>d.torn&&d.cause==='粘底破皮'));assert.equal(s.cooled,0);assert.ok(s.cooked<100);
});
test('early stirring rescues sticking dumplings, then they rise at different times, including batches of seven',()=>{
  const s=batch();seconds(s,3.7);assert.equal(R.good(s),7);R.stir(s);point(s);heat(s);
  const afloat=s.wrapped.filter(d=>d.rise>.94).length;assert.ok(afloat>0&&afloat<7);assert.ok(s.wrapped.every(d=>!d.stuck&&!d.torn));
});
test('full-bag cooking is split by pot capacity, without counting the next pot or losing the previous pot',()=>{
  const s=batch(0,200);let pots=0;
  while(s.served<s.wrapped.length){
    if(s.served){s.mode='ready';s.heat=0;heat(s);assert.ok(R.drop(s));s.mode='cook';}
    const current=R.inPot(s);assert.ok(current.length<=R.potSize);assert.ok(current.every(d=>!d.rise));R.stir(s);
    for(let j=0;j<3;j++){heat(s);point(s);}heat(s);assert.equal(s.cooked,100);
    s.served+=current.length;pots++;
  }
  assert.equal(s.served,200);assert.equal(pots,13);assert.equal(R.tally(s).intact,200);
});

test('every dumpling appears on exactly one uncooked tray and one serving plate',()=>{
  const s=fresh({wrapped:Array.from({length:200},(_,id)=>({id}))});
  for(const mode of ['stock','end']){
    s.mode=mode;const all=[];
    for(s.tray=0;s.tray<R.plate(s).pages;s.tray++)all.push(...R.plate(s).items);
    assert.deepEqual(all,s.wrapped);
  }
});
test('each real cut splits two portions at the end, and top-ups keep water and some of the mixed dough',()=>{
  const s=fresh({flour:96,water:48,mode:'gather',blend:90,knead:75});
  scoop(s,'flour',.09);R.pour(s);assert.equal(s.water,48);assert.ok(s.blend>0&&s.blend<65);assert.equal(s.knead,0);
  R.planCuts(s);assert.equal(s.sections.length,2);R.cutSection(s);assert.equal(s.divided,2);assert.equal(R.cutSection(s),false);
  s.thin=95;const n=s.sections[0];for(let i=1;i<n;i++)R.cutPiece(s);assert.equal(s.pieces,n);assert.equal(R.cutPiece(s),false);
});
