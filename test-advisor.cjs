'use strict';
const assert=require('node:assert/strict'),E=require('./dist/engine.js'),A=require('./dist/advisor.js');
const clone=value=>JSON.parse(JSON.stringify(value));
function freeze(value){if(value&&typeof value==='object'){Object.freeze(value);for(const child of Object.values(value))freeze(child);}return value;}
function close(a,b){assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);}

// Baseline includes all choices, even a queued attack as the first plan entry.
const s=E.create('standard',1234),starting=clone(s);
let m=A.build(s);assert.deepEqual(m.before,m.after);assert.equal(m.hasPlan,false);
E.act(s,'workshop',14);m=A.build(s);assert.equal(m.after.income,m.before.income);assert.equal(m.spent,14);
assert.match(m.warnings.join(' '),/Partially funded/);
E.act(s,'workshop',14);m=A.build(s);assert.equal(m.after.income-m.before.income,8);assert.equal(m.spent,28);
E.act(s,'lab',26);m=A.build(s);assert.equal(m.after.research-m.before.research,6);
E.undo(s);assert.equal(A.build(s).after.research,A.build(s).before.research);
E.clearPlan(s);m=A.build(s);assert.deepEqual(m.before,m.after);assert.equal(m.remaining,starting.player.supplies);
E.act(s,'farm',24);assert.equal(A.build(s).after.growth-A.build(s).before.growth,2);
E.clearPlan(s);E.act(s,'recruit',18);m=A.build(s);assert.equal(m.after.army-m.before.army,6);assert.ok(m.after.income<m.before.income);

// Forecast reads neither live random state nor mutations: repeated viewing must
// produce the exact same subsequent committed turn as never opening the advisor.
s.year=5;E.attack(s);const untouched=clone(s),serialized=JSON.stringify(s);
for(let i=0;i<50;i++)A.build(freeze(clone(s)));
assert.equal(JSON.stringify(s),serialized);
const observed=clone(s);for(let i=0;i<50;i++)A.build(observed);
E.endTurn(observed);E.endTurn(untouched);assert.deepEqual(observed,untouched);
const attackFirst=E.create('standard',17);attackFirst.year=5;const baseline=clone(attackFirst.player);
E.attack(attackFirst);E.act(attackFirst,'wall',24);
close(A.build(attackFirst).before.defense,E.power(baseline,true));
assert.ok(A.build(attackFirst).after.defense>A.build(attackFirst).before.defense);
assert.equal(A.build(attackFirst).attack.planned,true);

// No-combat forecasts must match the engine's real harvest order, including
// capped growth before age advances and desertions after income/research.
for(const setup of [
  c=>{},
  c=>{c.pop=70;c.knowledge=59;},
  c=>{c.pop=208;c.troops=200;c.supplies=0;c.knowledge=59;},
  c=>{c.farm=2;c.workshop=3;c.lab=5;c.knowledge=330;c.era=2;},
  c=>{c.era=4;c.knowledge=700;c.pop=150;c.troops=60;}
]){
  const current=E.create('standard',4);setup(current.player);
  const projection=A.build(current).after.next,actual=clone(current);E.endTurn(actual);
  assert.equal(projection.supplies,actual.player.supplies);
  assert.equal(projection.population,actual.player.pop);
  assert.equal(projection.knowledge,actual.player.knowledge);
  assert.equal(projection.soldiers,actual.player.troops);
  assert.equal(projection.era,E.ERAS[actual.player.era].name);
  close(projection.army,E.power(actual.player));
}

// Explain genuine action limits instead of hiding decisions.
const limited=E.create();assert.match(A.build(limited).unavailable.find(x=>x.key==='repair').reason,/full health/);
limited.player.hp=70;limited.player.repairSpent=20;assert.match(A.build(limited).unavailable.find(x=>x.key==='repair').reason,/Yearly repair limit/);
limited.player.wall=5;assert.match(A.build(limited).unavailable.find(x=>x.key==='wall').reason,/Maximum fortification/);
limited.player.pop=20;limited.player.troops=12;assert.match(A.build(limited).unavailable.find(x=>x.key==='recruit').reason,/8 citizens/);
limited.actions=0;assert.equal(A.build(limited).unavailable.length,6);
limited.actions=3;limited.player.supplies=0;assert.equal(A.build(limited).unavailable.length,6);
limited.winner='enemy';assert.equal(A.build(limited).ended,true);

const risk=E.create();risk.year=5;assert.equal(A.build(risk).attack.risk,'Close contest');
risk.player.troops=100;assert.equal(A.build(risk).attack.risk,'Favorable strength');
risk.player.troops=0;assert.equal(A.build(risk).attack.risk,'Outmatched');
risk.enemy.troops=0;assert.equal(A.build(risk).attack.risk,'Close contest');
for(const value of Object.values(A.build(risk).attack).filter(x=>typeof x==='number'))assert.ok(Number.isFinite(value));
console.log('Advisor baseline/undo, partial funding, harvest forecasts, limits, battle estimates, and state/random purity passed.');
