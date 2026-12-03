(function(root){
  'use strict';
  const $=id=>document.getElementById(id),E=root.Epoch,Y=root.EpochRecap;
  let playback=null,finishCallback=null;
  function text(tag,value,className){const el=document.createElement(tag);el.textContent=value;if(className)el.className=className;return el;}
  function statCard(change,enemy){
    const card=document.createElement('section');card.className='year-society'+(enemy?' ember':'');
    card.append(text('h3',change.name),text('p',(change.eraChanged?'New era: ':'')+change.era,change.eraChanged?'era-discovery':'year-era'));
    const stats=document.createElement('dl');
    for(const [label,previous,current]of change.stats){const pair=document.createElement('div'),delta=current-previous;
      pair.append(text('dt',label),text('dd',`${previous} → ${current}${delta?' ('+(delta>0?'+':'')+delta+')':''}`));stats.append(pair);}
    card.append(stats,text('p',change.projects.join(' · ')||'No new buildings completed.','year-projects'));return card;
  }
  function troops(era,color,count){
    return Array.from({length:Math.min(4,count)},(_,i)=>`<g transform="translate(${i*17} ${i%2*10})">${era>=3?`<rect x="-9" y="-8" width="21" height="12" rx="3" fill="${color}"/><path d="M1-9v-5h15" stroke="${color}" stroke-width="4"/><circle cx="-4" cy="6" r="4" fill="#17252c"/><circle cx="9" cy="6" r="4" fill="#17252c"/>`:`<circle cy="-17" r="5" fill="#e3d2a7"/><path d="M0-10v16m-5-12h10m-5 8-5 8m5-8 5 8" stroke="${color}" stroke-width="5"/><path d="M8-24v28" stroke="#e0d7b5" stroke-width="2"/><path d="m8-29-3 6h6Z" fill="#d6dfca"/>`}</g>`).join('');
  }
  function scene(before,s,village){
    return `<svg viewBox="0 0 820 320" role="img" aria-label="Dawn Republic and Ember Dominion evolve across the river"><defs><linearGradient id="year-sky" x2="0" y2="1"><stop stop-color="#253d4b"/><stop offset="1" stop-color="#68826a"/></linearGradient></defs><path d="M0 0h820v320H0Z" fill="url(#year-sky)"/><circle class="year-sun" cx="105" cy="75" r="29" fill="#edd5a0"/><path d="m0 150 105-68 84 44 101-61 104 78 118-57 106 62 108-69 94 71v170H0Z" fill="#314c43"/><path d="M0 200Q200 100 410 180T820 180v140H0Z" fill="#47604a"/><path d="M430 115c-79 46 50 72 2 110s-35 59-16 95h59c-46-57-11-64 16-96s-63-75-12-109Z" fill="#427079"/><path d="m404 253 79-15 7 20-78 14Z" fill="#b5aa7c"/><g class="year-cloud"><path d="M110 45h70m-45-8h60" stroke="#d6e5d5" stroke-opacity=".25" stroke-width="9" stroke-linecap="round"/></g><g class="year-cloud second"><path d="M570 65h90m-50-8h80" stroke="#d6e5d5" stroke-opacity=".18" stroke-width="8" stroke-linecap="round"/></g><g class="village-before">${village(before.player,205,210,false)}${village(before.enemy,620,210,true)}</g><g class="village-after">${village(s.player,205,210,false)}${village(s.enemy,620,210,true)}</g><g class="growth-glow"><ellipse cx="205" cy="245" rx="104" ry="42"/><ellipse cx="620" cy="245" rx="104" ry="42"/></g><g class="battle-units"><g class="dawn-march"><g transform="translate(275 264)" id="dawn-squad"></g></g><g class="ember-march"><g transform="translate(535 264)" id="ember-squad"></g></g><g class="battle-impact" transform="translate(436 253)"><circle r="25" fill="#e9c889" fill-opacity=".3"/><path d="m-16-19 32 38m0-38-32 38" stroke="#f2ddb3" stroke-width="4"/></g></g><rect class="dusk-shade" width="820" height="320" fill="#0b172c"/></svg>`;
  }
  function show(before,s,village,onClosed){
    const model=Y.build(before,s),dialog=$('year-dialog');
    finishCallback=onClosed;
    $('year-scene').innerHTML=scene(before,s,village);
    $('year-recap-label').textContent=`THE RIVERLANDS · YEAR ${model.completedYear}`;
    $('year-summary').replaceChildren(statCard(model.player,false),statCard(model.enemy,true));
    $('year-battles').replaceChildren(...model.battles.map(b=>text('li',`${b.attackerName} attacked ${b.defenderName}: ${b.lostAttackers} attackers and ${b.lostDefenders} defenders lost; ${b.capitalDamage} capital damage.`)));
    $('year-battle-summary').hidden=!model.battles.length;$('year-battle-summary').open=false;
    $('year-summary').hidden=true;$('year-continue').hidden=true;$('year-skip').hidden=false;
    $('year-continue').textContent=s.winner?'See campaign result':`Continue to year ${s.year}`;
    $('year-scene').className='year-scene';
    const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches||!$('animate-years').checked;
    if(reducedMotion)$('year-scene').classList.add('motion-off');
    const complete=()=>{
      $('year-scene').dataset.phase='summary';$('year-title').textContent=model.title;$('year-narration').textContent=model.subtitle;
      $('year-summary').hidden=false;$('year-skip').hidden=true;$('year-continue').hidden=false;
      $('year-continue').focus({preventScroll:true});
    };
    dialog.showModal();
    playback=Y.play(model,{reducedMotion,complete,stage(step){
      $('year-scene').dataset.phase=step.kind;
      if(step.kind==='dusk'){
        $('year-title').textContent=`Year ${model.completedYear} draws to a close`;
        $('year-narration').textContent=model.battles.length?'Orders reach the frontier. The armies prepare.':'The frontier is quiet. Both societies prepare for a new year.';
      }else if(step.kind==='battle'){
        const b=step.battle,playerAttacks=b.attacker==='player';
        $('year-title').textContent=`${b.attackerName} attacks`;
        $('year-narration').textContent=`${b.lostAttackers} attackers lost · ${b.lostDefenders} defenders lost · ${b.capitalDamage?b.capitalDamage+' capital damage':'Defenders hold the line'}`;
        // Replacing the squads restarts their animation for a counterattack.
        $('dawn-squad').innerHTML=troops(playerAttacks?b.attackerEra:b.defenderEra,'#b9df9a',playerAttacks?b.attackerTroops:b.defenderTroops);
        $('ember-squad').innerHTML=troops(playerAttacks?b.defenderEra:b.attackerEra,'#eda77c',playerAttacks?b.defenderTroops:b.attackerTroops);
        const units=$('year-scene').querySelector('.battle-units');units.replaceWith(units.cloneNode(true));
        $('year-scene').dataset.attacker=b.attacker;
      }else{
        $('year-title').textContent=s.winner?'The Riverlands fall silent':'The villages evolve';
        const eras=[model.player,model.enemy].filter(c=>c.eraChanged).map(c=>`${c.name} reaches the ${c.era}`);
        $('year-narration').textContent=eras.join(' · ')||(s.winner?'The campaign has reached its conclusion.':'The year’s changes settle across both communities.');
      }
    }});
    if(!reducedMotion)$('year-skip').focus({preventScroll:true});
  }
  function close(){
    if(!finishCallback)return;playback?.cancel();const callback=finishCallback;finishCallback=null;playback=null;
    $('year-dialog').close();callback();
  }
  function init(){
    try{$('animate-years').checked=localStorage.getItem('epoch-animate-years')!=='off';}catch{}
    $('animate-years').addEventListener('change',()=>{try{localStorage.setItem('epoch-animate-years',$('animate-years').checked?'on':'off');}catch{}});
    $('year-skip').addEventListener('click',()=>playback?.skip());
    $('year-continue').addEventListener('click',close);
    $('year-dialog').addEventListener('cancel',event=>{event.preventDefault();close();});
  }
  root.EpochYearView={init,show};
})(window);
