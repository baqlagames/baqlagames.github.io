(()=>{
  'use strict';
  const scenes=document.querySelector('.game-scenes');
  const cards=[...scenes.querySelectorAll('a')];
  const picker=document.querySelector('.scene-picker');
  const viewer=document.getElementById('screens');
  const film=document.getElementById('film');
  const mobile=matchMedia('(max-width:700px)');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  function center(i,animate=true) {
    if (!mobile.matches) return;
    const rect=cards[i].getBoundingClientRect();
    const pane=scenes.getBoundingClientRect();
    scenes.scrollBy({left: rect.left+rect.width/2-pane.left-pane.width/2,behavior:animate&&!reduced.matches?'smooth':'instant'});
  }
  const selectors=cards.map((c,i)=>{
    const b=document.createElement('button');
    b.type='button';
    b.setAttribute('aria-controls','gallery');
    b.textContent=c.querySelector('h3').textContent;
    b.addEventListener('click',()=>center(i));
    picker.append(b);
    return b;
  });
  let selected=-1;
  function showSelected(){
    const i=Math.round(scenes.scrollLeft/Math.max(1,scenes.scrollWidth-scenes.clientWidth)*(cards.length-1));
    const next=Math.min(cards.length-1,Math.max(0,i));
    if(selected===next)return;
    selected=next;
    selectors.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===next)));
    cards.forEach((c,j)=>c.dataset.visible=String(j===next));
  }
  picker.hidden=false;
  scenes.addEventListener('scroll',showSelected,{passive:true});
  window.addEventListener('resize',showSelected);
  showSelected();
  if(!viewer.showModal)return;
  function bind(dialog){
    dialog.querySelector('[data-close]').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',event=>{
      const b=dialog.getBoundingClientRect();
      if(event.target===dialog&&(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom))dialog.close();
    });
  }
  bind(viewer);
  const still=viewer.querySelector('img');
  let index=0;
  function display(i){
    index=(i+cards.length)%cards.length;
    const card=cards[index];
    still.alt=card.querySelector('img').alt;
    still.src=card.href;
    viewer.querySelector('h2').textContent=card.querySelector('h3').textContent;
    viewer.querySelector('.position').textContent=`${index+1} / ${cards.length}`;
  }
  const direct=e=>e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.button>0;
  cards.forEach((c,i)=>{
    c.setAttribute('aria-haspopup','dialog');
    c.addEventListener('click',e=>{
      if(direct(e))return;
      e.preventDefault();
      display(i);
      viewer.showModal();
    });
  });
  viewer.addEventListener('close',()=>{
    cards[index].focus({preventScroll:true});
    center(index,false);
  });
  viewer.querySelectorAll('[data-step]').forEach(b=>b.addEventListener('click',()=>display(index+Number(b.dataset.step))));
  viewer.addEventListener('keydown',e=>{
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
    e.preventDefault();
    display(index+(e.key==='ArrowLeft'?-1:1));
  });
  let touch;
  still.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
  still.addEventListener('touchend',e=>{
    if(!touch)return;
    const dx=e.changedTouches[0].clientX-touch.clientX;
    const dy=e.changedTouches[0].clientY-touch.clientY;
    touch=null;
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*2)display(index+(dx<0?1:-1));
  });
  still.addEventListener('touchcancel',()=>{touch=null});
  if(!film)return;
  bind(film);
  const clip=film.querySelector('video');
  const play=document.getElementById('trailer');
  const fallback=film.querySelector('p');
  play.addEventListener('click',e=>{
    if(direct(e))return;
    e.preventDefault();
    fallback.hidden=true;
    film.showModal();
    if(!clip.hasAttribute('src')||clip.error)clip.src=play.href;
    clip.play().catch(()=>{if(film.open)clip.focus()});
  });
  clip.addEventListener('error',()=>{fallback.hidden=false});
  film.addEventListener('close',()=>{
    clip.pause();
    if(clip.readyState)clip.currentTime=0;
    play.focus({preventScroll:true});
  });
})();
