const assert=require('node:assert/strict');
const E=require('./dist/engine.js'),R=require('./dist/reports.js'),H=require('./dist/history-model.js');
const clone=value=>JSON.parse(JSON.stringify(value));
function freeze(value){if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}return value;}
function campaign(s,id='current'){return {...R.summary({...s,campaignId:id,loggedAt:'2026-12-03T12:00:00Z',loggingFromYear:1})};}
let state=E.create('standard',24);
assert.deepEqual(H.build(campaign(state)).rows,[]);
E.endTurn(state);
const initial=H.build(campaign(state));
assert.equal(initial.rows.length,1);
assert.equal(initial.rows[0].year,1);
const single=H.plot(initial.rows,'population');
assert.equal(single.x(1),234);
assert(single.series.every(s=>s.points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))));
const csvBefore=R.csv([campaign(state)]),seed=state.seed;
E.act(state,'lab',1);
assert.deepEqual(H.build(campaign(state)),initial,'Pending investment never enters history');
E.undo(state);
assert.deepEqual(H.build(campaign(state)),initial,'Undo leaves committed history unchanged');
assert.equal(state.seed,seed,'History does not consume randomness');
assert.equal(R.csv([campaign(state)]),csvBefore,'Dashboard does not alter CSV exports');
for(let i=0;i<10&&!state.winner;i++)E.endTurn(state);
const source=freeze(campaign(state)),before=JSON.stringify(source);
const model=H.build(source);
assert.equal(JSON.stringify(source),before,'Model building does not mutate frozen campaign');
assert.equal(model.rows.length,state.history.length);
model.rows.forEach((row,i)=>{
 const snapshot=state.history[i];
 for(const side of ['player','enemy']){
  assert.deepEqual(row[side],{population:snapshot[side].pop,supplies:snapshot[side].supplies,knowledge:snapshot[side].knowledge,power:+E.power(snapshot[side]).toFixed(2)});
 }
});
assert(model.milestones.some(m=>m.kind==='battle'));
assert(model.milestones.some(m=>m.kind==='result'));
assert.equal(model.rows.at(-1).result,'enemy');
assert.equal(model.rows.at(-1).harvested,false,'Final year does not imply another harvest');
// Legacy histories lack structured battles; event text still supplies milestones.
const legacy=clone(source);
legacy.history.forEach(r=>delete r.battles);
const legacyModel=H.build(legacy);
assert.deepEqual(legacyModel.rows,model.rows);
assert.equal(legacyModel.milestones.filter(m=>m.kind==='battle').length,model.milestones.filter(m=>m.kind==='battle').length);
const eraRecord=clone(state.history[0]);eraRecord.year=10;eraRecord.player.era=1;eraRecord.events=['Dawn Republic entered the Bronze Age. All soldiers now use bronze blades.'];eraRecord.battles=[];
const historical={id:'old',fromYear:10,history:[eraRecord]};
assert.equal(H.build(historical).fromYear,10);
assert.equal(H.build(historical).milestones.filter(m=>m.kind==='era').length,1,'First available year can report an era event without inventing a baseline');
const nextRecord=clone(eraRecord);nextRecord.year=11;nextRecord.player.era=2;nextRecord.events=[];
assert.equal(H.build({history:[eraRecord,nextRecord]}).milestones.filter(m=>m.kind==='era').length,2,'Snapshot changes cover missing era event text');
const duplicate=clone(nextRecord);duplicate.events=['Dawn Republic entered the Iron Age. All soldiers now use iron legions.'];
assert.equal(H.build({history:[eraRecord,duplicate]}).milestones.filter(m=>m.kind==='era').length,2,'Era markers are not doubled');
const current=campaign(E.create(),'new');
const archive=freeze([source,historical,{...current,history:[eraRecord]}]);
const choices=H.campaigns(archive,current);
assert.deepEqual(choices.map(c=>c.id),['new','old','current']);
assert.equal(choices[0].history.length,0,'Current campaign replaces stale archive entry without mutating it');
assert.equal(archive[2].history.length,1);
const zeros=H.plot([{year:1,player:{power:0},enemy:{power:0}}],'power');
assert.equal(zeros.maximum,1);assert(zeros.series.every(s=>s.points[0].y===154));
const gap=H.plot([{year:1,player:{power:null},enemy:{power:0}},{year:3,player:{power:4},enemy:{power:0}}],'power');
assert.equal(gap.series[0].points[0].y,null);assert.equal(gap.x(3),416);
assert.equal(H.build({history:[nextRecord,eraRecord]}).firstYear,10,'Sorting a copy preserves historical order');
console.log('History dashboard: exact snapshot values, pending-plan isolation, read-only archives, legacy milestones, final years, and chart edge cases passed.');
