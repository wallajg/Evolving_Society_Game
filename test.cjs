const assert=require('node:assert/strict');
const E=require('./dist/engine.js');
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
assert(E.attack(s));assert.equal(s.winner,'player');assert.equal(E.endTurn(s),false);assert.equal(E.act(s,'farm'),false);
s=E.create();s.year=5;s.player.troops=0;s.enemy.troops=100;s.enemy.pop=110;s.player.hp=1;E.endTurn(s);assert.equal(s.winner,'enemy');
s=E.create();s.player.hp=100;assert(E.act(s,'repair'));assert.equal(s.player.hp,120);assert.equal(E.act(s,'repair'),false);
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
console.log('Rules, resource invariants, both victory paths, and 90 complete campaigns passed.');
for(const [k,v]of Object.entries(results))console.log(k,JSON.stringify({wins:v.wins,losses:v.losses,minYears:Math.min(...v.years),maxYears:Math.max(...v.years)}));
