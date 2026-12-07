const assert=require('node:assert/strict');
const E=require('./dist/engine.js'),T=E.technology,R=require('./dist/reports.js'),Y=require('./dist/year-recap.js');
const copy=value=>JSON.parse(JSON.stringify(value));
function ready(){const s=E.create('standard',451);s.player.era=1;s.player.knowledge=60;s.player.supplies=200;return s;}

// Missing technology is the legacy format and must be completely neutral.
const legacy=E.create('standard',451);
assert.equal(T.level(legacy.player),0);assert.equal(T.path(legacy.player),null);
assert.equal(E.income(legacy.player),26);assert.equal(E.research(legacy.player),3);assert.equal(E.power(legacy.player),12);
for(const bad of [undefined,'unknown','toString','__proto__']){const before=JSON.stringify(legacy);assert(!E.chooseTechnology(legacy,bad));assert.equal(JSON.stringify(legacy),before);}
assert.match(E.technologyReason(legacy,'science'),/Bronze/);
const locked=JSON.stringify(legacy);assert(!E.chooseTechnology(legacy,'science'));assert.equal(JSON.stringify(legacy),locked);

for(const key of Object.keys(T.PATHS)){
  let s=ready();const original=copy(s.player),seed=s.seed,enemy=copy(s.enemy),log=copy(s.log);
  const baseline={income:E.income(s.player),research:E.research(s.player),power:E.power(s.player),defense:E.power(s.player,true)};
  assert(E.chooseTechnology(s,key));assert.equal(s.player.supplies,160);assert.equal(s.actions,2);assert.equal(T.level(s.player),1);
  assert.equal(E.income(s.player),baseline.income+(key==='economy'?8:0));
  assert.equal(E.research(s.player),baseline.research+(key==='science'?6:0));
  assert.equal(E.power(s.player),baseline.power*(key==='military'?1.15:1));
  assert.equal(E.power(s.player,true),baseline.defense*(key==='military'?1.15:1));
  assert.equal(s.seed,seed);assert.deepEqual(s.enemy,enemy);assert.deepEqual(s.log,log);
  assert.match(E.technologyReason(s,key),/Iron/);
  for(const other of Object.keys(T.PATHS).filter(k=>k!==key)){const before=JSON.stringify(s);assert(!E.chooseTechnology(s,other));assert.equal(JSON.stringify(s),before);}
  s=copy(s);assert(E.undo(s));assert.deepEqual(s.player,original);assert.equal(s.actions,3);
  assert(E.chooseTechnology(s,key));s.player.era=2;s.player.knowledge=170;
  assert(E.chooseTechnology(s,key));assert.equal(T.level(s.player),2);assert.equal(s.actions,1);assert.equal(s.player.supplies,100);
  assert.match(E.technologyReason(s,key),/Mastery completed/);assert(!E.chooseTechnology(s,key));
  assert(E.undo(s));assert.equal(T.level(s.player),1);assert.equal(s.actions,2);assert.equal(s.player.supplies,160);
}
for(const setup of [s=>s.player.supplies=39,s=>s.actions=.99,s=>s.winner='enemy']){
  const s=ready();setup(s);const before=JSON.stringify(s);assert(!E.chooseTechnology(s,'economy'));assert.equal(JSON.stringify(s),before);
}
// Mixed fractional spending, attack planning and undo share one exact decision budget.
const budget=ready();budget.year=5;assert(E.act(budget,'farm',12));assert(E.chooseTechnology(budget,'military'));assert(E.attack(budget));assert.equal(budget.actions,.5);
assert(!E.chooseTechnology(budget,'military'));assert(E.undo(budget));assert(!budget.pendingAttack);assert.equal(budget.actions,1.5);
assert(E.undo(budget));assert.equal(T.level(budget.player),0);assert.equal(budget.actions,2.5);assert(E.clearPlan(budget));assert.equal(budget.actions,3);

// Commit keeps immutable snapshots, reports spending, and adds the real upgrade to the recap.
const record=ready();record.campaignId='technology';record.loggedAt='2026-12-03T00:00:00Z';record.loggingFromYear=1;
assert(E.chooseTechnology(record,'science'));const before=Y.capture(record),replica=copy(record);
E.endTurn(record);E.endTurn(replica);assert.deepEqual(record,replica);assert.equal(record.player.knowledge,69);
assert.equal(record.history[0].playerChoices[0].amount,40);assert.match(record.history[0].events.join('\n'),/Scientific specialization/);
assert(Y.build(before,record).player.projects.includes('Scientific specialization · Foundation'));
const first=JSON.stringify(record.history[0]);assert(E.act(record,'farm',1));assert.equal(JSON.stringify(record.history[0]),first);
assert.equal(R.choiceText({key:'technology:science',amount:40}),'Scientific specialization (40 supplies)');
const csv=R.csv([R.summary(record)]);assert.match(csv,/"player_specialization","player_specialization_level","computer_specialization","computer_specialization_level"/);
assert(csv.includes('"science","1","None","0"'));assert(csv.includes('Scientific specialization (40 supplies)'));
const old=E.create('relaxed',1);old.campaignId='old';old.loggedAt=record.loggedAt;old.loggingFromYear=1;E.endTurn(old);assert(R.csv([R.summary(old)]).includes('"None","0","None","0"'));

// The AI pays the same prices and spends one decision per tier, never a free upgrade.
for(const difficulty of ['relaxed','standard','formidable']){
  const s=E.create(difficulty,11);s.enemy.era=2;s.enemy.knowledge=170;s.enemy.pop=100;s.enemy.troops=30;s.enemy.supplies=200;
  const start=s.enemy.supplies;E.endTurn(s);const choices=s.history[0].enemyChoices,tech=choices.filter(c=>c.key?.startsWith('technology:'));
  assert.equal(tech.length,2);assert.deepEqual(tech.map(c=>c.amount),[40,60]);assert.equal(T.level(s.enemy),2);
  assert.equal(choices.length,difficulty==='relaxed'?2:3);
  const spent=choices.reduce((sum,c)=>sum+(c.amount||0),0);
  // Harvest computes income before growth, so use the pre-growth working population.
  const earned=E.income({...s.enemy,pop:100});
  assert.equal(s.enemy.supplies,start+(difficulty==='formidable'?8:0)-spent+earned);
}
console.log('Technology prerequisites, costs, exclusivity, both tiers, effects, undo/reload, shared budget, AI parity, deterministic commit, CSV and recap tests passed.');
