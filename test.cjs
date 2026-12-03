const assert=require('node:assert/strict');
const E=require('./dist/engine.js');
const R=require('./dist/reports.js');
const Y=require('./dist/year-recap.js');
let s=E.create('standard',42);
assert.equal(E.attack(s),false,'Truce prevents attacks');
for(const key of ['workshop','lab'])assert(E.act(s,key));
assert.equal(s.player.supplies,26);
assert.equal(E.act(s,'workshop'),false,'Cannot overspend');
E.endTurn(s);assert.equal(s.year,2);assert.equal(s.player.knowledge,9);assert.equal(s.actions,3);
s.player.knowledge=599;E.endTurn(s);assert.equal(s.player.era,4,'Can advance multiple ages');
s=E.create('standard',3);s.player.supplies=1000;
for(let i=0;i<3;i++)assert(E.act(s,'recruit'));assert.equal(E.act(s,'recruit'),false,'Decision limit');
s=E.create('standard',1);s.year=5;s.player.troops=100;s.player.pop=110;s.enemy.troops=0;s.enemy.hp=1;
assert(E.attack(s));assert.equal(s.winner,null,'Planning a winning attack must not end the campaign');assert(E.endTurn(s));assert.equal(s.winner,'player');assert.equal(E.endTurn(s),false);assert.equal(E.act(s,'farm'),false);assert.equal(E.undo(s),false);
s=E.create();s.year=5;s.player.troops=0;s.enemy.troops=100;s.enemy.pop=110;s.player.hp=1;E.endTurn(s);assert.equal(s.winner,'enemy');
s=E.create();s.player.hp=100;assert(E.act(s,'repair'));assert.equal(s.player.hp,120);assert.equal(E.act(s,'repair'),false);
// Every investment restores all player fields, including repair flags and max health.
for(const key of Object.keys(E.ACTIONS)){
 const draft=E.create('standard',19);if(key==='repair')draft.player.hp=90;
 const original=JSON.parse(JSON.stringify(draft.player));
 assert(E.act(draft,key));assert(E.undo(draft));assert.deepEqual(draft.player,original,key+' undo');assert.equal(draft.actions,3);
 assert.equal(E.undo(draft),false);assert(E.act(draft,key),'Undone selection can be made again');
}
s=E.create('standard',20);const original=JSON.parse(JSON.stringify(s));
for(const key of ['workshop','lab','farm'])assert(E.act(s,key));
assert.equal(s.actions,0);assert.equal(E.act(s,'recruit'),false);assert.equal(s.plan.length,3,'Rejected choices do not add history');
assert(E.undo(s));assert.equal(s.player.supplies,26);assert.equal(s.actions,1);assert(E.act(s,'recruit'));
s=JSON.parse(JSON.stringify(s));assert(E.clearPlan(s),'Saved plans can be undone after reload');assert.deepEqual(s.player,original.player);assert.equal(s.actions,3);assert.equal(s.seed,original.seed);assert.deepEqual(s.enemy,original.enemy);
assert.equal(E.clearPlan(s),false);
s=E.create('standard',21);s.year=5;const enemyBefore=JSON.parse(JSON.stringify(s.enemy)),seedBefore=s.seed,logBefore=JSON.stringify(s.log);
assert(E.attack(s));assert.equal(E.attack(s),false,'Only one attack can be planned');assert.deepEqual(s.enemy,enemyBefore);assert.equal(s.seed,seedBefore);assert.equal(JSON.stringify(s.log),logBefore);
assert(E.act(s,'recruit'));assert(E.undo(s));assert(s.pendingAttack);assert(E.undo(s));assert(!s.pendingAttack);assert.equal(s.actions,3);assert.equal(s.seed,seedBefore);
assert(E.attack(s));assert(E.act(s,'recruit'));const committedCopy=JSON.parse(JSON.stringify(s));
E.endTurn(s);E.endTurn(committedCopy);assert.deepEqual(s,committedCopy,'Serialized plans resolve identically');assert.equal(s.plan.length,0);assert.equal(E.undo(s),false,'Committed choices cannot be undone');
assert(s.log.some(l=>l.text.includes('Dawn Republic attacked:')&&l.text.includes('5 defenders lost')),'Investments made after planning an attack apply before battle');
const legacy=E.create();legacy.actions=1;legacy.player.supplies=12;assert(!legacy.plan);assert.equal(E.undo(legacy),false);assert(E.endTurn(legacy));assert.equal(legacy.actions,3,'Legacy saves still advance');
function invariant(s){for(const c of [s.player,s.enemy]){for(const k of ['pop','troops','supplies','hp','knowledge','era'])assert(Number.isFinite(c[k])&&c[k]>=0,`${k} invalid`);assert(c.pop>=c.troops);assert(c.hp<=c.maxHp);assert(c.era<5);}assert(s.actions>=0&&s.actions<=3);}
function strategy(s){const p=s.player,e=s.enemy;for(let i=0;i<3&&!s.winner;i++){
 let k;
 if(!E.attackReason(s)&&E.power(p)>E.power(e,true)*(s.year>35?.86:1.1)){E.attack(s);continue;}
 if(p.hp<p.maxHp*.7)k='repair';
 else if(p.workshop<Math.min(5,Math.ceil(s.year/3)))k='workshop';
 else if(p.pop>E.capacity(p)-15)k='farm';
 else if(p.era<4&&p.lab<Math.min(8,Math.ceil(s.year/2)))k='lab';
 else k='recruit';
 if(!E.act(s,k)){for(const alt of ['farm','recruit','workshop','lab'])if(E.act(s,alt))break;}
}E.endTurn(s);invariant(s);}
const results={};for(const difficulty of ['relaxed','standard','formidable']){results[difficulty]={wins:0,losses:0,unfinished:0,years:[]};for(let seed=1;seed<=30;seed++){const match=E.create(difficulty,seed);while(!match.winner&&match.year<150)strategy(match);results[difficulty][match.winner==='player'?'wins':match.winner==='enemy'?'losses':'unfinished']++;results[difficulty].years.push(match.year);}assert.equal(results[difficulty].unfinished,0,'Balanced strategy campaigns should resolve');}
const a=E.create('standard',333),b=E.create('standard',333);for(let i=0;i<30;i++){strategy(a);strategy(b);}assert.deepEqual(a,b,'Seeded campaigns are reproducible');
// Records exist only at the commit boundary, not for provisional decisions.
let logged=E.create('relaxed',81);logged.campaignId='test-campaign';logged.loggedAt='2026-12-02T12:00:00Z';logged.loggingFromYear=1;
assert(E.act(logged,'farm'));assert(E.undo(logged));assert(!logged.history);
assert(E.act(logged,'workshop'));E.endTurn(logged);assert.equal(logged.history.length,1);assert.equal(logged.history[0].year,1);assert.equal(logged.history[0].harvested,true);
assert.deepEqual(logged.history[0].playerChoices,[{key:'workshop',amount:28}]);assert(logged.history[0].enemyChoices.length>0);assert.deepEqual(logged.history[0].player,logged.player);
const firstRecord=JSON.stringify(logged.history[0]);E.act(logged,'recruit');assert.equal(JSON.stringify(logged.history[0]),firstRecord,'History must not change during later planning');
logged=JSON.parse(JSON.stringify(logged));E.endTurn(logged);assert.equal(logged.history.length,2);assert.equal(JSON.stringify(logged.history[0]),firstRecord);
for(const winner of ['player','enemy']){
 const last=E.create('standard',91);last.year=5;
 if(winner==='player'){last.player.pop=110;last.player.troops=100;last.enemy.troops=0;last.enemy.hp=1;E.attack(last);}
 else{last.enemy.pop=110;last.enemy.troops=100;last.player.troops=0;last.player.hp=1;}
 E.endTurn(last);assert.equal(last.history.length,1);assert.equal(last.history[0].result,winner);assert.equal(last.history[0].harvested,false);assert(last.history[0].events.some(t=>t.includes('won the campaign')));
 E.endTurn(last);assert.equal(last.history.length,1,'No duplicate final record');
}
let archived=R.upsert([],R.summary(logged));archived=R.upsert(archived,R.summary(logged));assert.equal(archived.length,1,'Saving does not duplicate a campaign');
const next=E.create('standard',82);next.campaignId='second-campaign';next.loggedAt=logged.loggedAt;next.loggingFromYear=1;E.endTurn(next);archived=R.upsert(archived,R.summary(next));
assert.equal(archived.length,2);assert.equal(archived[0].history.length,2);
// Parse CSV quoting, escaped quotes, CRLF records, and multiline events independently.
function parseCsv(csv){const rows=[];let row=[],cell='',quoted=false;for(let i=1;i<csv.length;i++){const ch=csv[i];if(ch==='"'){if(quoted&&csv[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(ch===','&&!quoted){row.push(cell);cell='';}else if(ch==='\r'&&csv[i+1]==='\n'&&!quoted){row.push(cell);rows.push(row);row=[];cell='';i++;}else cell+=ch;}assert(!quoted);return rows;}
archived[0].history[0].events.push('A "quoted", comma event\nSecond line');archived[0].history[0].player.name='=formula';
const csv=R.csv(archived),parsed=parseCsv(csv);assert.equal(csv.charCodeAt(0),0xfeff);assert.equal(parsed.length,4);assert(parsed.every(row=>row.length===parsed[0].length));
const header=parsed[0];assert.equal(parsed[1][header.indexOf('campaign_id')],'test-campaign');assert.equal(parsed[3][header.indexOf('campaign_id')],'second-campaign');
assert(parsed[1][header.indexOf('events')].includes('A "quoted", comma event\nSecond line'));assert.equal(parsed[1][header.indexOf('player_name')],"'=formula");
assert.equal(parseCsv(R.csv([])).length,1,'Empty reports contain headers only');
// Incremental funding consumes proportional work and survives years, saves, and undo.
let incremental=E.create('standard',101);const initialPlayer=JSON.parse(JSON.stringify(incremental.player));
assert(E.act(incremental,'farm',1));assert.equal(incremental.player.farm,0);assert.equal(E.funding(incremental.player,'farm'),1);assert.equal(incremental.player.supplies,79);
assert(E.undo(incremental));assert.deepEqual(incremental.player,initialPlayer);assert.equal(incremental.actions,3);
assert(E.act(incremental,'farm',12));assert.equal(incremental.actions,2.5);E.endTurn(incremental);
incremental=JSON.parse(JSON.stringify(incremental));assert.equal(E.funding(incremental.player,'farm'),12);assert(E.act(incremental,'farm',12));assert.equal(incremental.player.farm,1);assert.equal(E.funding(incremental.player,'farm'),0);
const small=E.create('standard',102),bulk=E.create('standard',102);
for(let i=0;i<78;i++)assert(E.act(small,'lab',1));assert(E.act(bulk,'lab',78));assert.deepEqual(small.player,bulk.player);assert.equal(small.actions,0);assert.equal(bulk.actions,0);assert.equal(E.act(small,'farm',1),false,'Tiny investments cannot exceed work budget');
assert(E.clearPlan(small));assert.equal(small.player.supplies,80);assert.equal(small.actions,3);
for(const invalid of [0,-1,.5,NaN,Infinity,'5',Number.MAX_SAFE_INTEGER+1]){const prior=JSON.stringify(small);assert.equal(E.act(small,'farm',invalid),false);assert.equal(JSON.stringify(small),prior,'Invalid amount must not mutate state');}
const treasury=E.create();treasury.player.supplies=7;assert.equal(E.maxInvestment(treasury,'workshop'),7);assert.equal(E.act(treasury,'workshop',8),false);assert(E.act(treasury,'workshop',7));assert.equal(treasury.player.supplies,0);assert.equal(E.funding(treasury.player,'workshop'),7);
const people=E.create();people.player.pop=21;people.player.troops=12;assert.equal(E.maxInvestment(people,'recruit'),3);assert(E.act(people,'recruit',2));assert.equal(people.player.troops,12);assert.equal(E.maxInvestment(people,'recruit'),1);assert(E.act(people,'recruit',1));assert.equal(people.player.troops,13);assert.equal(E.maxInvestment(people,'recruit'),0);
const walls=E.create();walls.player.wall=4;assert.equal(E.maxInvestment(walls,'wall'),24);assert(E.act(walls,'wall',23));assert.equal(walls.player.wall,4);assert.equal(E.maxInvestment(walls,'wall'),1);assert(E.act(walls,'wall',1));assert.equal(walls.player.wall,5);assert.equal(E.maxInvestment(walls,'wall'),0);
const repair=E.create();repair.player.hp=20;assert(E.act(repair,'repair',3));assert.equal(repair.player.hp,26);assert.equal(E.maxInvestment(repair,'repair'),17);assert(E.act(repair,'repair',17));assert.equal(repair.player.hp,60);assert.equal(E.maxInvestment(repair,'repair'),0);assert(E.undo(repair));assert.equal(E.maxInvestment(repair,'repair'),17);E.endTurn(repair);assert.equal(E.maxInvestment(repair,'repair'),20);
const nearFull=E.create();nearFull.player.hp=119;assert.equal(E.maxInvestment(nearFull,'repair'),1);assert.equal(E.act(nearFull,'repair',2),false);assert(E.act(nearFull,'repair',1));assert.equal(nearFull.player.hp,120);
const attackBudget=E.create();attackBudget.year=5;assert(E.act(attackBudget,'lab',53));assert(E.attackReason(attackBudget).includes('Reserve'));assert.equal(E.attack(attackBudget),false);assert(E.undo(attackBudget));assert(E.act(attackBudget,'lab',52));assert(E.attack(attackBudget));assert.equal(attackBudget.actions,0);
const legacyPlan=E.create();legacyPlan.plan=[{key:'workshop',before:{player:JSON.parse(JSON.stringify(legacyPlan.player)),actions:3}}];legacyPlan.player.workshop=1;legacyPlan.player.supplies=52;legacyPlan.actions=2;assert(E.undo(legacyPlan));assert.equal(legacyPlan.player.supplies,80);
const exportState=E.create();exportState.campaignId='incremental';exportState.loggedAt='2026-12-02T12:00:00Z';exportState.loggingFromYear=1;assert(E.act(exportState,'workshop',7));E.endTurn(exportState);
const exportRows=parseCsv(R.csv([R.summary(exportState)])),exportHeader=exportRows[0];assert.equal(exportRows[1][exportHeader.indexOf('player_supplies_invested')],'7');assert.equal(exportRows[1][exportHeader.indexOf('player_workshop_funding')],'7');assert(exportRows[1][exportHeader.indexOf('player_choices')].includes('(7 supplies)'));
assert.equal(R.choiceText('workshop'),'Build a workshop','Old CSV records still render');
console.log('Incremental funding, limits, proportional budget, repair caps, save migration, and CSV amounts passed.');
// Recaps use the committed baseline and structured battle results, not guessed events.
const peaceful=E.create('standard',213);E.act(peaceful,'farm',24);const beforePeace=Y.capture(peaceful);assert.equal(beforePeace.player.farm,0);E.endTurn(peaceful);
const peaceRecap=Y.build(beforePeace,peaceful);assert.equal(peaceRecap.completedYear,1);assert.equal(peaceRecap.nextYear,2);assert.equal(peaceRecap.battles.length,0);assert(peaceRecap.player.projects.includes('1 new farm'));assert.equal(peaceRecap.player.stats[0][1],42);
const war=E.create('standard',214);war.year=5;war.player.pop=110;war.player.troops=100;war.enemy.troops=0;war.enemy.hp=1;
const beforeWar=Y.capture(war);E.attack(war);E.endTurn(war);const warRecap=Y.build(beforeWar,war);assert.equal(warRecap.winner,'player');assert.equal(warRecap.nextYear,5);assert.equal(warRecap.battles.length,1);
assert.equal(warRecap.battles[0].capitalDamage,1,'Recap reports actual health lost, including overkill');assert.equal(warRecap.battles[0].capitalHealth,0);assert.equal(warRecap.battles[0].attackerTroops,100);
const defeat=E.create('standard',215);defeat.year=5;defeat.player.troops=0;defeat.player.hp=1;defeat.enemy.troops=100;defeat.enemy.pop=110;E.endTurn(defeat);assert.equal(defeat.history[0].battles[0].attacker,'enemy');
function clockHarness(){let next=0;const pending=new Map();return {setTimer(fn){const id=++next;pending.set(id,fn);return id;},clearTimer(id){pending.delete(id);},drain(){while(pending.size){const [id,fn]=pending.entries().next().value;pending.delete(id);fn();}},count(){return pending.size;}};}
for(const model of [peaceRecap,warRecap]){
 const clock=clockHarness(),steps=[];let finished=0;const source=JSON.stringify(model);
 const playback=Y.play(model,{...clock,stage:step=>steps.push(step.kind),complete:()=>finished++});clock.drain();playback.skip();
 assert.deepEqual(steps,model.battles.length?['dusk','battle','growth']:['dusk','growth']);assert.equal(finished,1);assert.equal(JSON.stringify(model),source,'Animations never mutate campaign results');
}
for(const method of ['skip','cancel']){const clock=clockHarness();let finished=0;const playback=Y.play(warRecap,{...clock,stage(){},complete:()=>finished++});playback[method]();playback[method]();clock.drain();assert.equal(finished,method==='skip'?1:0);assert.equal(clock.count(),0);}
{const clock=clockHarness();let finished=0,stages=0;Y.play(warRecap,{...clock,reducedMotion:true,stage:()=>stages++,complete:()=>finished++});assert.equal(stages,0);assert.equal(finished,1);assert.equal(clock.count(),0);}
console.log('Peaceful, battle, victory/defeat, skip/cancel, and reduced-motion recaps passed.');
console.log('Yearly snapshots, both final outcomes, archive persistence, and CSV round-trip checks passed.');
console.log('Rules, resource invariants, both victory paths, and 90 complete campaigns passed.');
for(const [k,v]of Object.entries(results))console.log(k,JSON.stringify({wins:v.wins,losses:v.losses,minYears:Math.min(...v.years),maxYears:Math.max(...v.years)}));
