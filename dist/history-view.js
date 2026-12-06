(function(root){
  'use strict';
  const H=root.EpochHistory,$=id=>document.getElementById(id),ns='http://www.w3.org/2000/svg';
  let selectedId=null,currentId=null,items=[],selectedYear=null,initialized=false,lastSignature='';
  function el(tag,text,className){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(className)n.className=className;return n;}
  function svg(tag,attrs,text){const n=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs||{}))n.setAttribute(k,v);if(text!==undefined)n.textContent=text;return n;}
  const fmt=n=>Number.isFinite(n)?n.toLocaleString(undefined,{maximumFractionDigits:2}):'Unavailable';
  function chart(metric,model,row){
    const figure=el('figure',undefined,'history-chart'),heading=el('h3',metric.label),summary=el('p',`Year ${row.year}: Dawn ${fmt(row.player[metric.key])} · Ember ${fmt(row.enemy[metric.key])}`,'history-chart-summary');
    const p=H.plot(model.rows,metric.key),graph=svg('svg',{viewBox:'0 0 440 190',role:'img','aria-label':`${metric.label} over committed years ${model.firstYear} to ${model.lastYear}. Solid green is Dawn Republic; dashed orange is Ember Dominion. Exact values follow in the yearly data table.`});
    graph.append(svg('title',{},`${metric.label}: both civilizations`));
    [0,.5,1].forEach(f=>{const y=p.y(p.maximum*f);graph.append(svg('line',{x1:52,x2:416,y1:y,y2:y,class:'history-gridline'}),svg('text',{x:44,y:y+4,'text-anchor':'end',class:'history-axis'},fmt(p.maximum*f)));});
    graph.append(svg('line',{x1:p.x(row.year),x2:p.x(row.year),y1:22,y2:158,class:'history-selection'}));
    const markYears=[...new Set(model.milestones.map(m=>m.year))];
    markYears.forEach(year=>graph.append(svg('line',{x1:p.x(year),x2:p.x(year),y1:24,y2:154,class:'history-milestone-line'})));
    for(const series of p.series){
      let path='',drawing=false;
      for(const point of series.points){if(point.y===null){drawing=false;continue;}path+=`${drawing?'L':'M'}${point.x} ${point.y} `;drawing=true;}
      graph.append(svg('path',{d:path,class:`history-line ${series.side}`}));
      for(const point of series.points){if(point.y===null)continue;
        const dot=svg('circle',{cx:point.x,cy:point.y,r:point.year===row.year?5:2.5,class:`history-point ${series.side}`});
        dot.append(svg('title',{},`Year ${point.year}, ${series.side==='player'?'Dawn Republic':'Ember Dominion'}: ${fmt(point.value)} ${metric.unit}`));graph.append(dot);
      }
    }
    [...new Set([model.firstYear,model.lastYear])].forEach(year=>graph.append(svg('text',{x:p.x(year),y:180,'text-anchor':'middle',class:'history-axis'},`Year ${year}`)));
    figure.append(heading,summary,graph);return figure;
  }
  function draw(){
    const campaign=items.find(c=>c.id===selectedId)||items[0];if(!campaign)return;
    selectedId=campaign.id;const model=H.build(campaign);
    $('history-status').textContent=`${campaign.id===currentId?'Current campaign':'Archived campaign'} · ${campaign.difficulty||'Unknown difficulty'} · ${campaign.status||'In progress'} · ${model.rows.length} recorded year${model.rows.length===1?'':'s'}`;
    const empty=!model.rows.length;$('history-empty').hidden=!empty;$('history-content').hidden=empty;
    if(empty){$('history-empty').textContent=campaign.id===currentId?'Your history begins when you commit the first year. Pending investments do not change these charts.':'This campaign has no recorded years.';return;}
    if(!model.rows.some(r=>r.year===selectedYear))selectedYear=model.lastYear;
    const yearSelect=$('history-year');yearSelect.replaceChildren(...model.rows.map(r=>{const option=el('option',`Year ${r.year}${r.result==='player'||r.result==='enemy'?' · Final year':''}`);option.value=r.year;return option;}));yearSelect.value=selectedYear;
    const row=model.rows.find(r=>r.year===selectedYear);
    $('history-coverage').textContent=`Recorded years ${model.firstYear}–${model.lastYear}. ${model.firstYear>1?'Earlier years were not recorded. ':''}Values match the committed snapshots used by CSV exports. Continuing years include growth, income, and research; final years stop after combat. Military strength is offensive army power, before random combat variation.`;
    $('history-charts').replaceChildren(...H.metrics.map(m=>chart(m,model,row)));
    const relevant=model.milestones.filter(m=>m.year===selectedYear);
    $('history-year-events').textContent=relevant.length?relevant.map(m=>m.text).join(' '):`No battle or age milestone recorded in year ${selectedYear}.`;
    $('history-milestones').replaceChildren(...model.milestones.map(m=>{const li=el('li');li.append(el('strong',`Year ${m.year} · ${m.kind==='era'?'New age':m.kind==='battle'?'Battle':'Campaign result'}`),el('span',m.text));return li;}));
    $('history-no-milestones').hidden=!!model.milestones.length;
    const body=$('history-table-body');body.replaceChildren(...model.rows.flatMap(r=>['player','enemy'].map(side=>{const tr=el('tr');const year=el('th',`Year ${r.year}`);year.scope='row';tr.append(year,el('td',side==='player'?'Dawn Republic':'Ember Dominion'),...H.metrics.map(m=>el('td',fmt(r[side][m.key]))));return tr;})));
  }
  function render(archive,current){
    if(!$('history-dashboard'))return;
    if(!initialized){initialized=true;
      $('history-campaign').addEventListener('change',event=>{selectedId=event.target.value;selectedYear=null;draw();});
      $('history-year').addEventListener('change',event=>{selectedYear=Number(event.target.value);draw();});
    }
    const next=H.campaigns(archive,current),signature=JSON.stringify(next);
    if(signature===lastSignature)return;lastSignature=signature;
    const wasCurrent=selectedId===null||selectedId===currentId;
    currentId=current.id;items=next;
    if(wasCurrent)selectedId=currentId;
    if(!items.some(c=>c.id===selectedId))selectedId=currentId;
    $('history-campaign').replaceChildren(...items.map((c,i)=>{
      const date=new Date(c.loggedAt),when=Number.isFinite(date.getTime())?date.toLocaleString():'Start date unavailable';
      const option=el('option',`${c.id===currentId?'Current campaign':`Archived campaign ${i}`} · ${when} · ${c.difficulty||'Unknown difficulty'} · ${c.status||'In progress'}`);option.value=c.id;return option;
    }));$('history-campaign').value=selectedId;draw();
  }
  root.EpochHistoryView={render};
})(window);
