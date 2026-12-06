const assert=require('node:assert/strict');
const E=require('./dist/engine.js'),A=require('./dist/advisor.js'),H=require('./dist/history-model.js'),R=require('./dist/reports.js');
const copy=x=>JSON.parse(JSON.stringify(x));
for(const path of Object.keys(E.technology.PATHS))for(const tier of [1,2]){
  const s=E.create('standard',451);s.campaignId=`${path}-${tier}`;
  s.player.era=tier;s.player.knowledge=tier===1?60:170;s.player.supplies=300;
  if(tier===2){assert(E.chooseTechnology(s,path));E.endTurn(s);}
  const before=copy(s),baseline=A.build(s).after;
  assert(E.chooseTechnology(s,path));
  const planned=copy(s),forecast=A.build(s);
  assert.equal(forecast.after.income-baseline.income,path==='economy'?8:0);
  assert.equal(forecast.after.research-baseline.research,path==='science'?6:0);
  assert.equal(forecast.after.army,E.power(s.player));
  assert.deepEqual(H.build(R.summary(s)),H.build(R.summary(before)));
  assert.equal(JSON.stringify(s),JSON.stringify(planned));
  assert(E.undo(s));assert.deepEqual(A.build(s).after,baseline);
  assert(E.chooseTechnology(s,path));const projected=A.build(s).after.next;E.endTurn(s);
  assert.equal(projected.supplies,s.player.supplies);
  assert.equal(projected.knowledge,s.player.knowledge);
  assert.equal(projected.army,E.power(s.player));
  const row=H.build(R.summary(s)).rows.at(-1);
  assert.equal(row.player.power,+E.power(s.player).toFixed(2));
  assert.equal(row.player.knowledge,s.player.knowledge);
  assert.equal(row.player.supplies,s.player.supplies);
}
console.log('All specialization paths and tiers: advisor forecasts, undo, committed dashboard values and pending-plan isolation passed.');
