(function(root){
  'use strict';
  const el=(tag,text,className)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node;};
  const number=value=>Number.isInteger(value)?String(value):value.toFixed(1);
  const signed=value=>(value>0?'+':'')+number(value);
  function render(s){
    const host=document.getElementById('council-advisor'),m=root.EpochAdvisor.build(s);
    host.replaceChildren();
    host.append(el('h3','Council advisor'));
    if(m.ended){host.append(el('p','The campaign is complete. Review your final world and campaign records; there is no next-year forecast.'));return;}
    host.append(el('p',m.hasPlan?`${m.spent} supplies allocated in your pending plan · ${m.remaining} supplies remain.`:'Add investments to compare their effects with your starting position.','advisor-intro'));
    const table=el('table'),caption=el('caption','Plan effects before battles'),head=el('thead'),row=el('tr');
    for(const title of ['Measure','Before plan','With plan']){const cell=el('th',title);cell.scope='col';row.append(cell);}head.append(row);
    const body=el('tbody');
    for(const [label,key,isRate]of [['Annual supply income','income',true],['Population growth this year','growth',true],['Knowledge gained this year','research',true],['Army power now','army',false],['Capital defense now','defense',false]]){
      const tr=el('tr'),labelCell=el('th',label);labelCell.scope='row';tr.append(labelCell,el('td',isRate?signed(m.before[key]):number(m.before[key])));
      const change=m.after[key]-m.before[key],current=el('td',isRate?signed(m.after[key]):number(m.after[key]));
      if(change)current.append(el('span',` (${signed(change)})`,'advisor-delta'));tr.append(current);body.append(tr);
    }
    table.append(caption,head,body);const wrapper=el('div',undefined,'advisor-table');wrapper.append(table);host.append(wrapper);
    host.append(el('h4',`Year ${m.nextYear} outlook`),el('p','Conditional estimate: assumes the campaign continues, no battles change your society, and no further investments. Rival actions and combat can change these totals.','advisor-assumption'));
    const next=m.after.next,stats=el('dl',undefined,'advisor-outlook');
    for(const [label,value]of [['Supplies',next.supplies],['Population',next.population],['Knowledge',next.knowledge],['Army power',number(next.army)]]){const pair=el('div');pair.append(el('dt',label),el('dd',String(value)));stats.append(pair);}host.append(stats);
    host.append(el('p',`Projected age: ${next.era}${next.deserters?` · ${next.deserters} soldiers return to civilian life from unpaid upkeep`:''}.`));
    const a=m.attack,attackBox=el('div',undefined,'advisor-attack');attackBox.append(el('h4','Attack assessment'),el('p',a.status));
    if(s.year>=5){attackBox.append(el('p',`${a.risk}: your attack power ${number(a.attack)} against their defense ${number(a.defense)}.`));
      attackBox.append(el('p',`Battle strength range: yours ${number(a.low)}–${number(a.high)}; theirs ${number(a.lowDefense)}–${number(a.highDefense)}. This compares current forces, not a win probability or guaranteed capital damage. Casualties occur even in favorable attacks, and the rival may counterattack.`,'advisor-assumption'));}
    else attackBox.append(el('p','Use the truce to grow your economy, research stronger weapons, and prepare your army.'));
    host.append(attackBox);
    if(m.warnings.length){const list=el('ul',undefined,'advisor-notes');for(const warning of m.warnings)list.append(el('li',warning));host.append(list);}
    if(m.unavailable.length){const details=el('details'),summary=el('summary',`Why some choices are unavailable (${m.unavailable.length})`),list=el('ul');
      for(const option of m.unavailable)list.append(el('li',`${option.title}: ${option.reason}`));details.append(summary,list);host.append(details);}
  }
  root.EpochAdvisorView={render};
})(window);
