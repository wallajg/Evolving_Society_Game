(function (root) {
  'use strict';
  const T=typeof module!=='undefined'?require('./technology.js'):root.EpochTechnology;
  const ERAS = [
    {name:'Stone Age', weapon:'Stone spears', threshold:0, power:1},
    {name:'Bronze Age', weapon:'Bronze blades', threshold:60, power:1.55},
    {name:'Iron Age', weapon:'Iron legions', threshold:170, power:2.3},
    {name:'Industrial Age', weapon:'Rifles & artillery', threshold:340, power:3.4},
    {name:'Modern Age', weapon:'Armored divisions', threshold:600, power:5}
  ];
  const ACTIONS = {
    farm:{title:'Cultivate land',cost:24,desc:'+2 growth / year · +25 capacity'},
    workshop:{title:'Build a workshop',cost:28,desc:'+8 supplies / year'},
    lab:{title:'Invest in discovery',cost:26,desc:'+6 knowledge / year'},
    recruit:{title:'Recruit soldiers',cost:18,desc:'3 supplies per soldier · 18 per decision'},
    wall:{title:'Fortify capital',cost:24,desc:'+12% defense · +20 capital health'},
    repair:{title:'Restore capital',cost:20,desc:'Repair in increments · 20 supplies per decision'}
  };
  function civ(name){return {name,pop:42,troops:12,supplies:80,farm:0,workshop:0,lab:0,wall:0,knowledge:0,era:0,hp:120,maxHp:120};}
  function create(difficulty='standard',seed=Date.now()) {return {version:1,year:1,actions:3,difficulty,seed:seed>>>0,player:civ('Dawn Republic'),enemy:civ('Ember Dominion'),attacked:false,winner:null,log:[{year:1,text:'Two settlements rise across the river. Invest wisely. The truce ends in year 5.',kind:'story'}]};}
  function rand(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296;}
  function capacity(c){return 70+c.farm*25+c.era*20;}
  function growth(c){return Math.min(Math.max(0,capacity(c)-c.pop),3+c.farm*2+c.era);}
  function income(c){return Math.floor(24+c.workshop*8+(c.pop-c.troops)*.18+c.era*5)-Math.ceil(c.troops*.22)+T.bonus(c,'income');}
  function research(c){return 3+c.lab*6+T.bonus(c,'research');}
  function power(c,defense=false){return c.troops*ERAS[c.era].power*(1+T.bonus(c,'power'))*(defense?1+c.wall*.12:1);}
  function note(s,text,kind='story'){s.log.unshift({year:s.year,text,kind});s.log=s.log.slice(0,65);if(s.yearEvents)s.yearEvents.push(text);}
  // Integer work ticks prevent repeated small investments from rounding past the yearly cap.
  const WORK=32760;
  function funding(c,key){return c.funding?.[key]||0;}
  function unitCost(key){return key==='recruit'?3:ACTIONS[key]?.cost;}
  function repairSpent(c){return c.repairSpent??(c.repaired?20:0);}
  function resourceLimit(c,key){
    if(!ACTIONS[key])return 0;
    let limit=Math.max(0,Math.floor(c.supplies));
    if(key==='wall')limit=Math.min(limit,Math.max(0,(5-c.wall)*24-funding(c,key)));
    if(key==='recruit')limit=Math.min(limit,Math.max(0,(c.pop-c.troops-8)*3-funding(c,key)));
    if(key==='repair')limit=Math.min(limit,Math.max(0,20-repairSpent(c)),Math.ceil((c.maxHp-c.hp)/2));
    return Math.max(0,Math.floor(limit));
  }
  function maxInvestment(s,key){
    if(s.winner||!ACTIONS[key])return 0;
    return Math.min(resourceLimit(s.player,key),Math.floor(Math.round(s.actions*WORK)/(WORK/ACTIONS[key].cost)));
  }
  function defaultAmount(c,key){return key==='repair'?Math.min(20,resourceLimit(c,key)):ACTIONS[key]?.cost;}
  function reason(s,c,key,amount=defaultAmount(c,key)){
    if(s.winner)return 'This campaign has ended.';
    if(!ACTIONS[key])return 'Unknown investment.';
    if(!Number.isSafeInteger(amount)||amount<1)return 'Enter a whole number of supplies, at least 1.';
    if(c.supplies<amount)return 'Not enough supplies.';
    if(key==='recruit'&&amount>resourceLimit(c,key))return 'Keep at least 8 citizens working.';
    if(key==='wall'&&amount>resourceLimit(c,key))return 'Maximum fortification level is 5.';
    if(key==='repair'){
      if(c.hp>=c.maxHp)return 'Capital is already at full health.';
      if(repairSpent(c)>=20)return 'Yearly repair limit reached (20 supplies).';
      if(amount>resourceLimit(c,key))return 'Spend only what is needed, within the yearly repair limit.';
    }
    return '';
  }
  function investmentReason(s,key,amount){
    const why=reason(s,s.player,key,amount);if(why)return why;
    if(amount>maxInvestment(s,key))return 'Yearly decision budget exceeded. Reduce the amount or undo a choice.';
    return '';
  }
  function invest(s,c,key,amount=defaultAmount(c,key)){
    if(reason(s,c,key,amount))return false;
    c.supplies-=amount;
    if(key==='repair'){c.hp=Math.min(c.maxHp,c.hp+amount*2);c.repairSpent=repairSpent(c)+amount;}
    else{
      c.funding=c.funding||{};
      const total=funding(c,key)+amount,cost=unitCost(key),completed=Math.floor(total/cost);
      c.funding[key]=total%cost;
      if(key==='recruit')c.troops+=completed;
      else if(key==='wall'){c.wall+=completed;c.maxHp+=completed*20;c.hp+=completed*20;}
      else c[key]+=completed;
    }
    return true;
  }
  // Keep only the mutable planning state; combat and random rolls wait for commit.
  function remember(s,key,amount=0){
    s.plan=s.plan||[];
    s.plan.push({key,amount,before:{player:JSON.parse(JSON.stringify(s.player)),actions:s.actions,pendingAttack:!!s.pendingAttack}});
  }
  function undo(s){
    if(s.winner||!s.plan?.length)return false;
    const {before}=s.plan.pop();
    s.player=before.player;s.actions=before.actions;s.pendingAttack=before.pendingAttack;
    return true;
  }
  function clearPlan(s){let changed=false;while(undo(s))changed=true;return changed;}
  function act(s,key,amount=defaultAmount(s.player,key)){
    if(investmentReason(s,key,amount))return false;
    remember(s,key,amount);invest(s,s.player,key,amount);
    s.actions=(Math.round(s.actions*WORK)-amount*(WORK/ACTIONS[key].cost))/WORK;
    return true;
  }
  function attackReason(s){if(s.winner)return 'Campaign complete';if(s.year<5)return 'Truce until year 5';if(s.pendingAttack)return 'Attack planned — resolves when you commit';if(s.attacked)return 'Already attacked this year';if(Math.round(s.actions*WORK)<WORK)return 'Reserve 1 full decision for an attack';if(s.player.troops<6)return 'Recruit at least 6 soldiers';return '';}
  function technologyReason(s,key){return T.reason(s,s.player,key)||(Math.round(s.actions*WORK)<WORK?'Reserve 1 full decision for a specialization.':'');}
  function chooseTechnology(s,key){
    if(technologyReason(s,key))return false;
    remember(s,'technology:'+key,T.cost(s.player));T.purchase(s,s.player,key);
    s.actions=(Math.round(s.actions*WORK)-WORK)/WORK;return true;
  }
  function fight(s,a,d){
    s.lastBattle=s.year;
    const attackerTroops=a.troops,defenderTroops=d.troops;
    const atk=power(a)*(0.92+rand(s)*.16),def=power(d,true)*(0.92+rand(s)*.16);
    const lostA=Math.min(a.troops,Math.max(1,Math.ceil(d.troops*.20*ERAS[d.era].power/ERAS[a.era].power)));
    const lostD=Math.min(d.troops,Math.max(1,Math.ceil(a.troops*.23*ERAS[a.era].power/ERAS[d.era].power/(1+d.wall*.12))));
    const damage=atk>def*.85?Math.min(140,Math.max(8,Math.round((atk-def*.65)*.9))):0;
    const capitalDamage=Math.min(d.hp,damage);
    a.troops-=lostA;a.pop-=lostA;d.troops-=lostD;d.pop-=lostD;d.hp=Math.max(0,d.hp-damage);
    if(s.yearBattles)s.yearBattles.push({attacker:a===s.player?'player':'enemy',attackerName:a.name,defenderName:d.name,attackerEra:a.era,defenderEra:d.era,attackerTroops,defenderTroops,lostAttackers:lostA,lostDefenders:lostD,capitalDamage,capitalHealth:d.hp});
    note(s,`${a.name} attacked: ${lostA} attackers and ${lostD} defenders lost. ${capitalDamage?`${d.name}'s capital took ${capitalDamage} damage.`:'The defenders held the line.'}`,a===s.player?'battle':'danger');
    if(d.hp===0){s.winner=a===s.player?'player':'enemy';note(s,`${a.name} has won the campaign!`, 'era');}
  }
  function attack(s){if(attackReason(s))return false;remember(s,'attack');s.actions=(Math.round(s.actions*WORK)-WORK)/WORK;s.pendingAttack=true;return true;}
  function harvest(s,c){
    c.supplies+=income(c);c.pop+=growth(c);c.knowledge+=research(c);
    while(c.era<ERAS.length-1&&c.knowledge>=ERAS[c.era+1].threshold){c.era++;note(s,`${c.name} entered the ${ERAS[c.era].name}. All soldiers now use ${ERAS[c.era].weapon.toLowerCase()}.`,'era');}
    if(c.supplies<0){const deserters=Math.min(c.troops,Math.ceil(-c.supplies/2));c.troops-=deserters;c.supplies=0;note(s,`${c.name} could not pay upkeep: ${deserters} soldiers returned to civilian life.`,'danger');}
  }
  function ai(s,choices=[]){
    const c=s.enemy,p=s.player;let budget=s.difficulty==='relaxed'?2:3;
    if(s.difficulty==='formidable')c.supplies+=8;
    while(budget>0&&!s.winner){
      let key;
      if(c.hp<c.maxHp*.65&&!reason(s,c,'repair'))key='repair';
      else if(c.troops<Math.max(18,p.troops*.85)&&!reason(s,c,'recruit'))key='recruit';
      else if(s.year>=5&&c.troops>=10&&power(c)>power(p,true)*(c.hp<45||s.year-(s.lastBattle||5)>=5?.85:1.12)&&!c.didAttack){fight(s,c,p);choices.push('attack');c.didAttack=true;budget--;continue;}
      else if(c.era>0){
        const specialization=T.path(c)||(power(c)<power(p,true)?'military':c.lab>c.workshop?'science':'economy');
        if(!T.reason(s,c,specialization)){
          const amount=T.cost(c);T.purchase(s,c,specialization);budget--;
          choices.push({key:'technology:'+specialization,amount});note(s,`${c.name} adopted ${T.label(c)}.`,'era');continue;
        }
      }
      if(!key&&c.workshop<Math.min(6,Math.ceil(s.year/4))&&!reason(s,c,'workshop'))key='workshop';
      else if(!key&&c.pop>capacity(c)-12&&!reason(s,c,'farm'))key='farm';
      else if(!key&&c.era<4&&c.lab<Math.min(7,Math.ceil(s.year/3))&&!reason(s,c,'lab'))key='lab';
      else if(!key&&c.troops<Math.max(30,p.troops*1.3)&&!reason(s,c,'recruit'))key='recruit';
      else if(!key){const options=['recruit','lab','workshop','farm','wall'].filter(k=>(k!=='lab'||c.era<4)&&!reason(s,c,k));key=options[Math.floor(rand(s)*options.length)];}
      if(!key)break;const amount=defaultAmount(c,key);if(!invest(s,c,key,amount))break;choices.push({key,amount});budget--;
    }
    delete c.didAttack;
  }
  function endTurn(s){
    if(s.winner)return false;
    const year=s.year,playerChoices=(s.plan||[]).map(entry=>({key:entry.key,amount:entry.amount??(ACTIONS[entry.key]?.cost||0)})),enemyChoices=[];
    s.yearEvents=[];s.yearBattles=[];
    for(const choice of playerChoices.filter(c=>c.key.startsWith('technology:')))note(s,`${s.player.name} invested ${choice.amount} supplies in ${T.PATHS[choice.key.slice(11)].title}.`,'era');
    s.plan=[];
    if(s.pendingAttack){s.pendingAttack=false;s.attacked=true;fight(s,s.player,s.enemy);}
    if(!s.winner)ai(s,enemyChoices);
    const harvested=!s.winner;
    if(harvested){s.year++;harvest(s,s.player);harvest(s,s.enemy);delete s.player.repaired;delete s.enemy.repaired;delete s.player.repairSpent;delete s.enemy.repairSpent;s.actions=3;s.attacked=false;}
    s.history=s.history||[];
    s.history.push({year,harvested,result:s.winner||'ongoing',playerChoices,enemyChoices,events:s.yearEvents,battles:s.yearBattles,
      player:JSON.parse(JSON.stringify(s.player)),enemy:JSON.parse(JSON.stringify(s.enemy))});
    delete s.yearEvents;delete s.yearBattles;
    return true;
  }
  const api={ERAS,ACTIONS,technology:T,technologyReason,chooseTechnology,create,capacity,growth,income,research,power,funding,unitCost,maxInvestment,investmentReason,reason,act,attackReason,attack,undo,clearPlan,endTurn};
  if(typeof module!=='undefined')module.exports=api;root.Epoch=api;
})(typeof globalThis!=='undefined'?globalThis:this);
