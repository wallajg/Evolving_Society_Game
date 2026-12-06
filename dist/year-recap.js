(function(root){
  'use strict';
  const E=typeof module!=='undefined'?require('./engine.js'):root.Epoch;
  function capture(s){
    return JSON.parse(JSON.stringify({player:s.plan?.[0]?.before.player||s.player,enemy:s.enemy}));
  }
  function changes(before,after){
    const projects=[['farm','farm'],['workshop','workshop'],['lab','research center'],['wall','fortification']].flatMap(([key,label])=>{
      const count=after[key]-before[key];return count>0?[`${count} new ${label}${count===1?'':'s'}`]:[];
    });
    if(E.technology.level(after)>E.technology.level(before))projects.push(E.technology.label(after));
    return {name:after.name,era:E.ERAS[after.era].name,eraChanged:after.era>before.era,projects,
      stats:[['Population',before.pop,after.pop],['Soldiers',before.troops,after.troops],['Knowledge',before.knowledge,after.knowledge],['Capital health',before.hp,after.hp]]};
  }
  function build(before,s){
    const record=s.history[s.history.length-1];
    return {completedYear:record.year,nextYear:s.year,winner:s.winner,battles:record.battles||[],
      player:changes(before.player,s.player),enemy:changes(before.enemy,s.enemy),
      title:s.winner?`Campaign decided in year ${record.year}`:`Year ${s.year} begins`,
      subtitle:s.winner?'The final battle is over.':`Year ${record.year} is complete. A new chapter opens in the Riverlands.`};
  }
  // Playback only presents resolved results. Skip/cancel never advance the simulation.
  function play(model,{stage,complete,reducedMotion=false,setTimer=setTimeout,clearTimer=clearTimeout}){
    let timer=null,stopped=false;
    const steps=[{kind:'dusk',duration:650},...model.battles.map(battle=>({kind:'battle',battle,duration:1650})),{kind:'growth',duration:1600}];
    function finish(){if(stopped)return;stopped=true;if(timer!==null)clearTimer(timer);complete();}
    function next(index){if(stopped)return;if(index===steps.length){finish();return;}stage(steps[index]);timer=setTimer(()=>next(index+1),steps[index].duration);}
    if(reducedMotion)finish();else next(0);
    return {skip:finish,cancel(){if(stopped)return;stopped=true;if(timer!==null)clearTimer(timer);}};
  }
  const api={capture,changes,build,play};if(typeof module!=='undefined')module.exports=api;root.EpochRecap=api;
})(typeof globalThis!=='undefined'?globalThis:this);
