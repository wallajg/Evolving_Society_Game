(function(root){
  'use strict';
  const PATHS={
    economy:{title:'Economic specialization',effect:'income',perLevel:8,benefit:level=>`+${8*level} supplies / year`},
    science:{title:'Scientific specialization',effect:'research',perLevel:6,benefit:level=>`+${6*level} knowledge / year`},
    military:{title:'Military specialization',effect:'power',perLevel:.15,benefit:level=>`+${15*level}% army power in attack and defense`}
  };
  function level(c){return Object.hasOwn(PATHS,c.technology?.path)&&Number.isInteger(c.technology.level)?Math.max(0,Math.min(2,c.technology.level)):0;}
  function path(c){return level(c)?c.technology.path:null;}
  function cost(c){return level(c)?60:40;}
  function bonus(c,effect){const selected=PATHS[path(c)];return selected?.effect===effect?selected.perLevel*level(c):0;}
  function label(c){return path(c)?`${PATHS[path(c)].title} · ${level(c)===2?'Mastery':'Foundation'}`:'Not specialized';}
  function reason(s,c,key){
    if(s.winner)return 'This campaign has ended.';
    if(!Object.hasOwn(PATHS,key))return 'Unknown specialization.';
    if(path(c)&&path(c)!==key)return 'Your specialization is fixed for this campaign. Undo an uncommitted choice to change it.';
    if(level(c)===2)return 'Mastery completed.';
    if(c.era<(level(c)?2:1))return level(c)?'Requires the Iron Age.':'Requires the Bronze Age.';
    if(c.supplies<cost(c))return `Requires ${cost(c)} supplies.`;
    return '';
  }
  function purchase(s,c,key){if(reason(s,c,key))return false;const amount=cost(c);c.supplies-=amount;c.technology={path:key,level:level(c)+1};return true;}
  const api={PATHS,level,path,cost,bonus,label,reason,purchase};
  if(typeof module!=='undefined')module.exports=api;root.EpochTechnology=api;
})(typeof globalThis!=='undefined'?globalThis:this);
