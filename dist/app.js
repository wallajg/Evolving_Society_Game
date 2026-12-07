'use strict';
const E=window.Epoch, R=window.EpochReports, $=id=>document.getElementById(id), KEY='epoch-campaign-v1', ARCHIVE_KEY='epoch-campaign-records-v1';
let state, toastTimer, resultShown=false, transitioning=false;
let archives=[];
const selectedAmounts={};
const budgetText=value=>String(Math.floor(value*1000+1e-7)/1000);
try{const saved=JSON.parse(localStorage.getItem(ARCHIVE_KEY));if(Array.isArray(saved))archives=saved.filter(item=>item.id&&Array.isArray(item.history));}catch{}
try{const saved=JSON.parse(localStorage.getItem(KEY));if(saved?.version===1&&saved.player&&saved.enemy&&saved.year>=1&&Number.isFinite(saved.actions)&&E.ERAS[saved.player.era]&&E.ERAS[saved.enemy.era])state=saved;}catch{}
state=state||E.create();
function identifyCampaign(){
  if(!state.campaignId)state.campaignId=crypto.randomUUID();
  if(!state.loggedAt)state.loggedAt=new Date().toISOString();
  if(!state.loggingFromYear)state.loggingFromYear=state.year;
}
identifyCampaign();
function save(){
  archives=R.upsert(archives,R.summary(state));
  try{localStorage.setItem(KEY,JSON.stringify(state));localStorage.setItem(ARCHIVE_KEY,JSON.stringify(archives));$('save-status').textContent='Saved on this device';$('records-storage').textContent='Logs are saved in this browser. Download CSV files to keep a permanent copy.';}
  catch{$('save-status').textContent='Saving unavailable';$('campaign-status').textContent='Keep this tab open · Saving unavailable';$('records-storage').textContent='Could not save locally. Download all campaigns now to preserve your records.';}
}
function downloadCsv(all=false){
  const reports=all?archives:[R.summary(state)];
  if(!reports.some(report=>report.history.length)){toast('Commit a year to record its results first.');return;}
  const blob=new Blob([R.csv(reports)],{type:'text/csv;charset=utf-8;'}),url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download=all?'epoch-all-campaigns.csv':`epoch-campaign-${state.campaignId}.csv`;
  document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  toast('CSV download started');
}
function toast(text){$('toast').textContent=text;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2400);}
const icons={farm:'♧',workshop:'⚒',lab:'✧',recruit:'⚔',wall:'▥',repair:'✚'};
function card(c,enemy){return `<div class="civ-title"><strong>${c.name}</strong><span>${enemy?'RIVAL':'YOU'}</span></div><div class="hp-line"><span>Capital health</span><span>${c.hp} / ${c.maxHp}</span></div><div class="bar"><i style="width:${c.hp/c.maxHp*100}%"></i></div><div class="civ-stats"><div><strong>${c.pop}</strong><span>Population</span></div><div><strong>${c.troops}</strong><span>Soldiers</span></div><div><strong>${Math.round(E.power(c))}</strong><span>Army power</span></div></div><div class="weapon">${E.ERAS[c.era].weapon} · Defense ${Math.round(E.power(c,true))}</div>`;}
function tree(x,y,scale=1){return `<g transform="translate(${x} ${y}) scale(${scale})"><ellipse cy="5" rx="10" ry="4" fill="#122b27" opacity=".4"/><path d="M-1 2v-18" stroke="#7a8260" stroke-width="3"/><path d="m0-39-13 22h7l-12 17h36L6-17h7Z" fill="#31594b"/><path d="m0-39 13 22H6L18 0H0Z" fill="#24463c"/></g>`;}
function house(x,y,era,color,scale=1){
 let shape;
 if(era===0)shape=`<path d="M-19 0 0-30 19 0 0 9Z" fill="${color}"/><path d="M0-30v39L19 0Z" fill="#776a4d"/><path d="m-5 7 5-15 6 12Z" fill="#1b3030"/><path d="m-4-35 9 8m-9 0 8-8" stroke="#bbbd94" stroke-width="2"/>`;
 else if(era===1||era===2)shape=`<path d="m-19-6 19-10 19 10v24L0 28-19 18Z" fill="${color}"/><path d="M0-16 19-6v24L0 28Z" fill="#887c5b"/><path d="m-23-6 23-22 23 22L0 4Z" fill="${era===2?'#60807a':'#b0865d'}"/><path d="M-7 21V8l8 3v15Z" fill="#253c36"/><path d="m8 6 6-3v9l-6 3Z" fill="#d8c48b"/>`;
 else shape=`<path d="m-20-34 20-11 20 11v51L0 28-20 17Z" fill="${color}"/><path d="M0-45 20-34v51L0 28Z" fill="#607b76"/><path d="m-20-34 20-11 20 11L0-23Z" fill="#c1c9af"/>${[-20,-7,6].map(v=>`<path d="m-14 ${v} 7 3v7l-7-3Zm21 3 7-4v7l-7 4Z" fill="#d6d69c"/>`).join('')}${era===3?'<path d="M-28 9v-52l7-4V6Z" fill="#84948a"/><ellipse cx="-25" cy="-53" rx="8" ry="6" fill="#bec7b5" opacity=".2"/>':''}`;
 return `<g transform="translate(${x} ${y}) scale(${scale})"><ellipse cy="18" rx="32" ry="12" fill="#122c28" opacity=".25"/>${shape}</g>`;
}
function village(c,x,y,enemy){let buildings='';const pos=[[-35,4],[20,-5],[-5,30],[56,22],[-65,30],[40,49],[-40,60],[0,-36],[-83,-6],[80,-9],[-13,71],[69,65]];const count=Math.min(12,3+c.era+Math.max(0,Math.floor((c.pop-42)/18))+c.workshop+c.farm+c.lab);for(let i=0;i<count;i++)buildings+=house(pos[i][0],pos[i][1],c.era,enemy?'#c1a68a':'#c2c59b',i===1?1.2:.8);return `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="25" rx="110" ry="57" fill="${enemy?'#a58d66':'#94a66e'}" opacity=".17"/><path d="M-78 31Q0-10 79 33M-10-25 10 80" stroke="#c4bb80" opacity=".2" fill="none" stroke-width="10"/>${c.farm?'<path d="m-88 45 35 18-22 15-35-18Z" fill="#8c965b"/><path d="m-98 60 34 17m-28-22 34 17m-28-22 34 17" stroke="#4e6845" stroke-width="3"/>':''}${buildings}<path d="M74 9v-62" stroke="#c7c5a2" stroke-width="3"/><path d="m75-52 28 4-7 10-21-2Z" fill="${enemy?'#db9a78':'#b9df9a'}"/>${c.wall?'<path d="M-95 25v18l90 45 105-48V22M-95 33l90 45 105-48" stroke="#a0ac8f" opacity=".7" stroke-width="6" fill="none"/>':''}</g>`;}
function drawWorld(){let trees='';const positions=[[45,160],[70,198],[96,155],[139,208],[65,266],[115,294],[178,282],[244,302],[305,183],[313,252],[352,108],[406,86],[460,118],[523,160],[660,170],[701,206],[725,269],[668,300],[611,297],[542,270],[482,294],[788,185],[774,310],[30,313],[398,280]];positions.forEach(([x,y],i)=>trees+=tree(x,y,.5+(i%4)*.15));
 $('world').innerHTML=`<svg viewBox="0 0 820 350" role="img" aria-label="Two growing settlements on opposite banks of a river"><defs><linearGradient id="land" x2="0" y2="1"><stop stop-color="#2c4640"/><stop offset="1" stop-color="#3a5545"/></linearGradient><linearGradient id="water" x2="1" y2="1"><stop stop-color="#355f64"/><stop offset="1" stop-color="#1e414b"/></linearGradient><pattern id="grain" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="5" cy="8" r=".8" fill="#d4d7a4" opacity=".12"/><circle cx="20" cy="23" r=".6" fill="#d4d7a4" opacity=".16"/></pattern></defs><path fill="url(#land)" d="M0 0h820v350H0z"/><path d="m0 67 74-53 52 43 50-39 79 50 72-62 82 54 54-31 48 39 71-43 57 45 56-34 125 71V0H0Z" fill="#253c38"/><path d="m0 97 74-51 54 40 42-22 100 48 68-44 65 35 63-42 61 46 65-39 87 49 58-39 83 60" stroke="#51654d" opacity=".3" fill="none"/><path d="M401-10c-110 83 82 120 21 187s-57 104-22 183h81c-76-84-30-111 13-179S391 68 468-10Z" fill="#6b7c60" opacity=".5"/><path d="M414-10c-102 83 85 120 23 187s-56 104-9 183h34c-66-84-20-111 22-179S397 68 454-10Z" fill="url(#water)"/><path d="M430 8c-48 69 83 123 27 180s-40 116-13 143" stroke="#7dafa7" stroke-width="1" stroke-dasharray="24 20" fill="none" opacity=".35"/><path d="M0 0h820v350H0z" fill="url(#grain)"/>${trees}<path d="m285 235 98 10m103-16 58-14" stroke="#c3b47a" stroke-width="4" stroke-dasharray="4 7" opacity=".3"/><g transform="translate(416 238) rotate(-15)"><path d="M-35-8h83v28h-83Z" fill="#9c9470"/><path d="M-35-10h83m-83 31h83" stroke="#c4bc91" stroke-width="3"/><path d="M-23-8v28m14-28v28m14-28v28m14-28v28m14-28v28" stroke="#485b4b" stroke-width="2"/></g>${village(state.player,230,218,false)}${village(state.enemy,605,209,true)}<g transform="translate(762 48)" fill="none" stroke="#aabb9b" opacity=".6"><path d="M0-14v28m-14-14h28m-14-14 5 14-5-4-5 4Z"/><text x="0" y="-21" text-anchor="middle" fill="#bbc7ad" stroke="none" font-size="9">N</text></g></svg>`;
}
function render(){$('decision-feedback').textContent='';const p=state.player,e=state.enemy;$('year').textContent=`Year ${state.year}`;$('difficulty-label').textContent=`${state.difficulty.toUpperCase()} CAMPAIGN`;$('actions').textContent=budgetText(state.actions)+' / 3 budget left';$('supplies').textContent=p.supplies;const inc=E.income(p);$('income').textContent=`${inc>=0?'+':''}${inc} / year`;
 $('truce').textContent=state.year<5?`Truce · ${5-state.year} years remaining`:'The frontier is contested';$('player-map-era').textContent=E.ERAS[p.era].name;$('enemy-map-era').textContent=E.ERAS[e.era].name;$('player-card').innerHTML=card(p,false);$('enemy-card').innerHTML=card(e,true);drawWorld();
 $('investments').replaceChildren(...Object.entries(E.ACTIONS).map(([key,a])=>{
   const preferred=Number.isSafeInteger(selectedAmounts[key])&&selectedAmounts[key]>0?selectedAmounts[key]:a.cost;
   const maximum=E.maxInvestment(state,key),amount=Math.min(preferred,maximum),unit=E.unitCost(key),progress=E.funding(p,key);
   const card=document.createElement('div');card.className='investment investment-editor';
   card.innerHTML='<div class="investment-heading"><span class="icon" aria-hidden="true">'+icons[key]+'</span><strong>'+a.title+'</strong></div><p class="investment-description">'+a.desc+'</p><p class="funding-progress">'+(key==='repair'?'2 health per supply · up to 20 supplies / year':progress+' / '+unit+' supplies toward the next '+({farm:'farm',workshop:'workshop',lab:'research center',recruit:'soldier',wall:'fortification'}[key]))+'</p><label for="spend-'+key+'">Supplies to invest · max '+maximum+'</label><div class="amount-controls"><button type="button" class="quiet decrease" aria-label="Decrease '+a.title+' investment">−</button><input type="number" id="spend-'+key+'" aria-label="'+a.title+' supplies" min="1" max="'+maximum+'" step="1" inputmode="numeric" value="'+amount+'"><button type="button" class="quiet increase" aria-label="Increase '+a.title+' investment">+</button><button type="button" class="quiet maximum" aria-label="Maximum '+a.title+' investment">Max</button></div><p class="investment-preview" aria-live="polite"></p><button type="button" class="add-investment quiet" aria-label="Add '+a.title+' investment">Add investment</button>';
   const input=card.querySelector('input'),preview=card.querySelector('.investment-preview');
   const refresh=()=>{
     const value=input.valueAsNumber,why=E.investmentReason(state,key,value);
     input.setAttribute('aria-invalid',why?'true':'false');
     if(why){preview.textContent=maximum===0?(state.winner?'Campaign complete.':E.investmentReason(state,key,1)):why;return;}
     const total=progress+value,completed=Math.floor(total/unit),left=total%unit;
     preview.textContent=(key==='repair'?'Restore '+Math.min(p.maxHp-p.hp,value*2)+' health.':completed+' completed; '+left+' / '+unit+' funded toward the next.')+' Uses '+budgetText(value/a.cost)+' decision budget.';
   };
   const adjust=value=>{input.value=Math.max(0,Math.min(maximum,value));selectedAmounts[key]=Number(input.value);refresh();};
   input.addEventListener('input',()=>{selectedAmounts[key]=input.valueAsNumber;refresh();});
   card.querySelector('.decrease').addEventListener('click',()=>adjust((input.valueAsNumber||0)-1));
   card.querySelector('.increase').addEventListener('click',()=>adjust((input.valueAsNumber||0)+1));
   card.querySelector('.maximum').addEventListener('click',()=>adjust(maximum));
   card.querySelector('.add-investment').addEventListener('click',()=>chooseInvestment(key,input.valueAsNumber));
   input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();chooseInvestment(key,input.valueAsNumber);}});
   refresh();return card;
 }));
 const why=E.attackReason(state);$('attack').disabled=false;$('attack').classList.toggle('unavailable',!!why);const ratio=E.power(p)/Math.max(1,E.power(e,true));$('attack-hint').textContent=why||`${ratio>1.3?'Favorable odds':ratio>.85?'Close battle':'Outmatched — build your army'}. Your power ${Math.round(E.power(p))} vs. defense ${Math.round(E.power(e,true))}.`;$('end-turn').disabled=transitioning||!!state.winner;
 const plan=state.plan||[];
 EpochTechnologyView.render(state,key=>{
   if(transitioning)return;
   if(E.chooseTechnology(state,key)){render();decisionFeedback('Specialization planned. Undo is available until you commit.');}
 });
 $('plan-status').textContent=state.winner?'Campaign complete':plan.length?`${plan.length} pending choice${plan.length===1?'':'s'}`:'No choices planned';
 $('planned-choices').replaceChildren(...plan.map(entry=>{const li=document.createElement('li');li.textContent=R.choiceText(entry.amount===undefined?entry.key:entry);return li;}));
 $('undo').disabled=$('clear-plan').disabled=!!state.winner||!plan.length;
 $('plan-hint').textContent=plan.length?'Stats preview your investments. Undo restores supplies and decisions.':'Choose investments or an attack, then commit when ready.';
 $('commit-hint').textContent=state.pendingAttack?'Apply investments, resolve your attack, then let your rival act.':'Apply investments, let your rival act, and advance the year.';
 $('research-rate').textContent=`+${E.research(p)} knowledge / year`;$('era-track').innerHTML=E.ERAS.map((a,i)=>`<div class="era ${i<=p.era?'active':''}"><strong>${a.name}</strong><small>${i===p.era?'Current age':i<p.era?'Discovered':a.threshold+' knowledge'}</small></div>`).join('');$('research-progress').textContent=p.era<4?`${p.knowledge} / ${E.ERAS[p.era+1].threshold} knowledge to the next age`:`${p.knowledge} knowledge · All ages discovered`;
 $('map-caption').textContent=`Population +${E.growth(p)} / year · ${p.pop} of ${E.capacity(p)} capacity · ${p.pop-p.troops} working citizens`;
 $('chronicle').innerHTML=state.log.slice(0,12).map(l=>`<div class="log-entry ${l.kind}"><time>YEAR ${l.year}</time>${l.text}</div>`).join('');
 EpochAdvisorView.render(state);
 save();
 const yearCount=state.history?.length||0,totalYears=archives.reduce((n,c)=>n+c.history.length,0),campaignCount=archives.filter(c=>c.history.length).length;
 const lastYear=state.history?.[state.history.length-1];$('year-arrival').hidden=!lastYear;$('year-arrival').textContent=lastYear?(state.winner?'Campaign complete in year '+lastYear.year:'Year '+state.year+' is underway · Year '+lastYear.year+' completed')+(lastYear.battles?.length?' · '+lastYear.battles.length+' battle'+(lastYear.battles.length===1?'':'s')+' fought':''):'';
 $('records-summary').textContent=`This campaign: ${yearCount} recorded year${yearCount===1?'':'s'} · All campaigns: ${totalYears} years across ${campaignCount} campaign${campaignCount===1?'':'s'}`;
 $('records-coverage').textContent=state.loggingFromYear>1?`Logging began in year ${state.loggingFromYear}; earlier yearly totals are unavailable.`:'Each row records a committed year after battles and, if the campaign continues, growth, income, and research. Uncommitted choices are excluded.';
 $('download-current').disabled=$('download-result').disabled=!yearCount;$('download-all').disabled=!totalYears;
 EpochHistoryView.render(archives,R.summary(state));
 if(state.winner&&!resultShown&&!transitioning){resultShown=true;const win=state.winner==='player';$('result-eyebrow').textContent=`CAMPAIGN COMPLETE · YEAR ${state.year}`;$('result-title').textContent=win?'An empire rises.':'An empire falls.';$('result-text').textContent=win?`The Ember capital has fallen. Your ${E.ERAS[p.era].name} civilization has claimed the Riverlands with ${p.pop} people and ${p.troops} soldiers remaining.`:`The Ember Dominion has taken your capital. Your people reached the ${E.ERAS[p.era].name}. Try an earlier military buildup or invest more in research.`;$('result-dialog').showModal();}}
 function decisionFeedback(message){$('decision-feedback').textContent=message;toast(message);}
 function chooseInvestment(key,amount){
   if(transitioning)return;
   const why=E.investmentReason(state,key,amount);
   if(why){decisionFeedback(why);return;}
   if(E.act(state,key,amount)){selectedAmounts[key]=amount;render();decisionFeedback(amount+' supplies invested in '+E.ACTIONS[key].title.toLowerCase()+'. Undo is available until you commit.');}
 }

 $('attack').addEventListener('click',()=>{const why=E.attackReason(state);if(why){decisionFeedback(why);return;}if(E.attack(state)){render();decisionFeedback('Attack planned. Commit to resolve the battle.');}});
 $('undo').addEventListener('click',()=>{if(E.undo(state)){render();toast('Last choice undone');}});
 $('clear-plan').addEventListener('click',()=>{if(E.clearPlan(state)){render();toast('Plan cleared. Supplies and decisions restored.');}});
 $('end-turn').addEventListener('click',()=>{
   if(transitioning||state.winner)return;
   transitioning=true;const before=EpochRecap.capture(state);
   E.endTurn(state);save();render();
   EpochYearView.show(before,state,village,()=>{
     transitioning=false;render();
     if(!state.winner){$('year').scrollIntoView({behavior:'instant',block:'center'});$('end-turn').focus({preventScroll:true});toast('Year '+state.year+' has begun. Your next decisions await.');}
   });
 });
 $('help').addEventListener('click',()=>$('help-dialog').showModal());$('new-game').addEventListener('click',()=>{$('difficulty').value=state.difficulty;$('new-dialog').showModal();});
 document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
 $('play-again').addEventListener('click',()=>{$('result-dialog').close();$('new-dialog').showModal();});
 $('start').addEventListener('click',()=>{const previous=R.summary(state);if(!state.winner)previous.status='Ended early';archives=R.upsert(archives,previous);state=E.create($('difficulty').value);identifyCampaign();for(const key of Object.keys(selectedAmounts))delete selectedAmounts[key];resultShown=false;$('new-dialog').close();render();toast('New campaign begun. Previous yearly records are kept.');});
 $('download-current').addEventListener('click',()=>downloadCsv());
 $('download-result').addEventListener('click',()=>downloadCsv());
 $('download-all').addEventListener('click',()=>downloadCsv(true));
 EpochYearView.init();
 render();
