(function(root){
  'use strict';
  const E=typeof module!=='undefined'?require('./engine.js'):root.Epoch;
  const stats=['name','era','weapon','population','working_citizens','soldiers','supplies','knowledge','army_power','defense_power','capital_health','capital_max_health','farms','workshops','research_centers','fortifications'];
  function values(c){return [c.name,E.ERAS[c.era].name,E.ERAS[c.era].weapon,c.pop,c.pop-c.troops,c.troops,c.supplies,c.knowledge,+E.power(c).toFixed(2),+E.power(c,true).toFixed(2),c.hp,c.maxHp,c.farm,c.workshop,c.lab,c.wall];}
  function choiceText(item){const key=typeof item==='string'?item:item.key;return key==='attack'?'Attack':(E.ACTIONS[key]?.title||(key.startsWith('technology:')?E.technology.PATHS[key.slice(11)]?.title:null)||key)+(typeof item==='object'?' ('+item.amount+' supplies)':'');}
  function choices(items){return items.map(choiceText).join('; ')||'None';}
  function spending(items){return items.reduce((total,item)=>total+(typeof item==='object'?item.amount:(E.ACTIONS[item]?.cost||0)),0);}
  const fundingKeys=['farm','workshop','lab','recruit','wall'];
  function cell(value){
    let text=String(value??'');
    // Keep names and event text literal when the CSV is opened in a spreadsheet.
    if(typeof value==='string'&&/^[\s]*[=+\-@]/.test(text))text="'"+text;
    return '"'+text.replace(/"/g,'""')+'"';
  }
  function csv(campaigns){
    const rows=[['campaign_id','logging_started_utc','difficulty','campaign_status','logging_from_year','year','year_result','growth_and_income_applied','player_choices','computer_choices',...stats.map(k=>'player_'+k),...stats.map(k=>'computer_'+k),'player_supplies_invested','computer_supplies_invested',...fundingKeys.map(k=>'player_'+k+'_funding'),...fundingKeys.map(k=>'computer_'+k+'_funding'),'events']];
    for(const campaign of campaigns)for(const record of campaign.history||[]){
      rows.push([campaign.id,campaign.loggedAt,campaign.difficulty,campaign.status,campaign.fromYear,record.year,
        record.result==='player'?'Player victory':record.result==='enemy'?'Computer victory':'Ongoing',record.harvested?'Yes':'No',choices(record.playerChoices),choices(record.enemyChoices),...values(record.player),...values(record.enemy),spending(record.playerChoices),spending(record.enemyChoices),...fundingKeys.map(k=>E.funding(record.player,k)),...fundingKeys.map(k=>E.funding(record.enemy,k)),record.events.join('\n')]);
    }
    rows[0].push('player_specialization','player_specialization_level','computer_specialization','computer_specialization_level');
    let index=1;
    for(const campaign of campaigns)for(const record of campaign.history||[])rows[index++].push(E.technology.path(record.player)||'None',E.technology.level(record.player),E.technology.path(record.enemy)||'None',E.technology.level(record.enemy));
    return '\uFEFF'+rows.map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
  }
  function summary(s){return {id:s.campaignId,loggedAt:s.loggedAt,difficulty:s.difficulty,fromYear:s.loggingFromYear,status:s.winner==='player'?'Player victory':s.winner==='enemy'?'Computer victory':'In progress',history:s.history||[]};}
  function upsert(archive,report){return [...archive.filter(item=>item.id!==report.id),report];}
  const api={csv,summary,upsert,choiceText};if(typeof module!=='undefined')module.exports=api;root.EpochReports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
