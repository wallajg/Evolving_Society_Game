(function(root){
  'use strict';
  const E=root.Epoch,T=E.technology;
  function render(s,onChoose){
    const panel=document.getElementById('technology-options');
    document.getElementById('technology-status').textContent=`Dawn: ${T.label(s.player)} · Ember: ${T.label(s.enemy)}`;
    panel.replaceChildren(...Object.entries(T.PATHS).map(([key,definition])=>{
      const card=document.createElement('section');card.className='technology-card';
      const heading=document.createElement('h3');heading.textContent=definition.title;
      const benefits=document.createElement('p');benefits.textContent=`Foundation: ${definition.benefit(1)}. Mastery: ${definition.benefit(2)} total.`;
      const requirement=document.createElement('p');requirement.textContent='Foundation: Bronze Age, 40 supplies. Mastery: Iron Age, 60 supplies. Each costs 1 decision.';
      const why=E.technologyReason(s,key),selected=T.path(s.player)===key;
      const status=document.createElement('p');status.className='technology-availability';status.textContent=why||(selected?'Mastery available for your chosen path.':'Available — choosing this path locks out the other two after commit.');
      const button=document.createElement('button');button.type='button';button.className='quiet';button.textContent=selected?(T.level(s.player)===2?'Mastery completed':'Upgrade to mastery'):'Choose '+definition.title.toLowerCase();
      button.disabled=!!why;button.addEventListener('click',()=>onChoose(key));
      card.append(heading,benefits,requirement,status,button);return card;
    }));
  }
  root.EpochTechnologyView={render};
})(window);
