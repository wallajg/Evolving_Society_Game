(function(root){
  'use strict';
  const E=typeof module!=='undefined'?require('./engine.js'):root.Epoch;
  const copy=value=>JSON.parse(JSON.stringify(value));
  function outlook(c){
    const income=E.income(c),growth=E.growth(c),research=E.research(c),next=copy(c);
    // Mirror the harvest order on a private copy; never resolve a turn or roll combat.
    next.supplies+=income;next.pop+=growth;next.knowledge+=research;
    while(next.era<E.ERAS.length-1&&next.knowledge>=E.ERAS[next.era+1].threshold)next.era++;
    const deserters=next.supplies<0?Math.min(next.troops,Math.ceil(-next.supplies/2)):0;
    next.troops-=deserters;next.supplies=Math.max(0,next.supplies);
    return {income,growth,research,army:E.power(c),defense:E.power(c,true),next:{
      supplies:next.supplies,population:next.pop,knowledge:next.knowledge,soldiers:next.troops,
      army:E.power(next),era:E.ERAS[next.era].name,deserters
    }};
  }
  function attackOutlook(s){
    const attack=E.power(s.player),defense=E.power(s.enemy,true);
    // Each side's battle multiplier lies between 0.92 and 1.08. This is a
    // strength comparison, not a simulated battle or a probability of victory.
    const low=attack*.92,high=attack*1.08,lowDefense=defense*.92,highDefense=defense*1.08;
    const risk=low>highDefense?'Favorable strength':high<lowDefense?'Outmatched':'Close contest';
    return {attack,defense,low,high,lowDefense,highDefense,risk,
      status:s.pendingAttack?'Attack is in your plan.':E.attackReason(s)||'An attack is available.',
      planned:!!s.pendingAttack,available:!E.attackReason(s)};
  }
  function build(s){
    const baseline=s.plan?.[0]?.before?.player||s.player,planned=s.player;
    const before=outlook(baseline),after=outlook(planned),warnings=[];
    if(after.next.deserters)warnings.push(`Without battle losses, upkeep would exhaust your supplies and ${after.next.deserters} soldiers would return to civilian life.`);
    else if(after.income<0)warnings.push('Your army costs more than you earn. Your reserve supplies will shrink each year at this rate.');
    if(after.growth===0)warnings.push('Population has reached capacity. Complete a farm or advance an age to make room for growth.');
    const unfinished=Object.keys(E.ACTIONS).filter(key=>key!=='repair'&&E.funding(planned,key)>0);
    if(unfinished.length)warnings.push('Partially funded projects have no benefit until completed: '+unfinished.map(key=>E.ACTIONS[key].title.toLowerCase()).join(', ')+'.');
    const unavailable=Object.entries(E.ACTIONS).filter(([key])=>E.maxInvestment(s,key)===0)
      .map(([key,a])=>({key,title:a.title,reason:E.investmentReason(s,key,1)}));
    return {year:s.year,nextYear:s.year+1,ended:!!s.winner,hasPlan:!!s.plan?.length,before,after,
      spent:baseline.supplies-planned.supplies,remaining:planned.supplies,
      attack:attackOutlook(s),unavailable,warnings};
  }
  const api={build,outlook,attackOutlook};if(typeof module!=='undefined')module.exports=api;root.EpochAdvisor=api;
})(typeof globalThis!=='undefined'?globalThis:this);
