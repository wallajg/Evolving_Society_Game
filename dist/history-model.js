(function(root){
  'use strict';
  const E=typeof module!=='undefined'?require('./engine.js'):root.Epoch;
  const metrics=[{key:'population',label:'Population',unit:'people',read:c=>c.pop},
    {key:'supplies',label:'Supplies',unit:'supplies',read:c=>c.supplies},
    {key:'knowledge',label:'Knowledge',unit:'knowledge',read:c=>c.knowledge},
    {key:'power',label:'Military strength',unit:'army power',read:c=>E.power(c)}];
  function campaigns(archive,current){
    const seen=new Set();
    return [current,...(archive||[]).slice().reverse()].filter(c=>{
      if(!c?.id||seen.has(c.id))return false;seen.add(c.id);return true;
    });
  }
  function build(campaign){
    const records=(campaign?.history||[]).filter(r=>Number.isFinite(r.year)&&r.player&&r.enemy).slice().sort((a,b)=>a.year-b.year);
    const rows=records.map(r=>({year:r.year,harvested:!!r.harvested,result:r.result,
      player:Object.fromEntries(metrics.map(m=>[m.key,number(m.read(r.player))])),
      enemy:Object.fromEntries(metrics.map(m=>[m.key,number(m.read(r.enemy))]))}));
    const milestones=[];
    records.forEach((r,i)=>{
      const events=Array.isArray(r.events)?r.events.filter(e=>typeof e==='string'):[];
      if(Array.isArray(r.battles)&&r.battles.length){
        r.battles.forEach(b=>milestones.push({year:r.year,kind:'battle',text:`${b.attackerName} attacked ${b.defenderName}: ${b.lostAttackers} attackers and ${b.lostDefenders} defenders lost; ${b.capitalDamage} capital damage.`}));
      }else{
        events.filter(e=>/attacked:/i.test(e)).forEach(text=>milestones.push({year:r.year,kind:'battle',text}));
      }
      const eraEvents=events.filter(e=>/entered the .*age/i.test(e));
      eraEvents.forEach(text=>milestones.push({year:r.year,kind:'era',text}));
      for(const side of ['player','enemy']){
        const c=r[side],previous=records[i-1]?.[side];
        if(previous&&c.era>previous.era&&!eraEvents.some(e=>e.includes(c.name))){
          milestones.push({year:r.year,kind:'era',text:`${c.name} reached the ${E.ERAS[c.era]?.name||'next age'}.`});
        }
      }
      if(r.result==='player'||r.result==='enemy')milestones.push({year:r.year,kind:'result',text:r.result==='player'?'Dawn Republic won the campaign.':'Ember Dominion won the campaign.'});
    });
    return {rows,milestones,firstYear:rows[0]?.year,lastYear:rows[rows.length-1]?.year,
      fromYear:campaign?.fromYear||rows[0]?.year||1};
  }
  function number(value){return Number.isFinite(value)?+value.toFixed(2):null;}
  // Each series has an independent vertical scale, shared by the two societies.
  function plot(rows,key){
    const values=rows.flatMap(r=>[r.player[key],r.enemy[key]]).filter(Number.isFinite);
    const maximum=Math.max(1,...values),first=rows[0]?.year||1,last=rows[rows.length-1]?.year||first;
    const x=year=>rows.length===1?234:52+(year-first)/Math.max(1,last-first)*364;
    const y=value=>154-value/maximum*126;
    return {maximum,x,y,series:['player','enemy'].map(side=>({side,points:rows.map(r=>({year:r.year,value:r[side][key],x:x(r.year),y:Number.isFinite(r[side][key])?y(r[side][key]):null}))}))};
  }
  const api={metrics,campaigns,build,plot};
  if(typeof module!=='undefined')module.exports=api;root.EpochHistory=api;
})(typeof globalThis!=='undefined'?globalThis:this);
