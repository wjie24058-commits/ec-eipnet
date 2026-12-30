'use strict';
(() => {
  const viewer = document.querySelector('.demo-view');
  const player = viewer.querySelector('video');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cards = Array.from(document.querySelectorAll('.demo-tile'), el => ({
    el, video:el.querySelector('video'), link:el.querySelector('a'), toggle:el.querySelector('button'),
    title:el.querySelector('.demo-name').textContent.trim(), visible:false, manual:null
  }));
  let current = null, group = [];
  function label(card, isPlaying) {
    const action = isPlaying ? 'Pause' : 'Play';
    card.toggle.dataset.state = action.toLowerCase();
    card.toggle.setAttribute('aria-label', action + ' preview of ' + card.title);
    card.toggle.title = action + ' preview';
  }
  function refresh(card) {
    const {video,link,visible,manual} = card;
    if (document.hidden || viewer.open || !visible || !(manual ?? !motion.matches)) {
      video.pause();
      return;
    }
    if (!video.hasAttribute('src')) {
      video.autoplay = false;
      video.muted = true;
      video.src = link.href;
    }
    if (video.paused) video.play().catch(()=>label(card,!video.paused));
  }
  const refreshAll = () => cards.forEach(refresh);
  const byTile = new Map(cards.map(c=>[c.el,c]));
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries=>{
    for (const entry of entries) {
      const card = byTile.get(entry.target);
      card.visible = entry.isIntersecting && entry.intersectionRatio >= .12;
      refresh(card);
    }
  },{threshold:[0,.12]}) : null;
  function enlarge(card) {
    const opening = !viewer.open;
    current = card;
    group = cards.filter(c=>c.el.parentElement===card.el.parentElement);
    viewer.querySelector('strong').textContent = card.title;
    viewer.querySelector('small').textContent = (group.indexOf(card)+1)+' / '+group.length;
    viewer.querySelector('.demo-description').textContent = card.link.dataset.description;
    player.setAttribute('aria-label',card.title);
    player.poster = card.video.poster;
    player.src = card.link.href;
    player.muted = true;
    if (opening) {
      viewer.showModal();
      refreshAll();
    }
    player.play().catch(()=>{ /* The native controls remain available. */ });
  }
  const step = direction => enlarge(group[(group.indexOf(current)+direction+group.length)%group.length]);
  cards.forEach(card=>{
    const {el,video,toggle,link} = card;
    toggle.hidden=false;
    label(card,false);
    video.addEventListener('playing',()=>label(card,true));
    video.addEventListener('pause',()=>label(card,false));
    toggle.addEventListener('click',()=>{
      card.manual=video.paused;
      if(card.manual)card.visible=true;
      refresh(card);
    });
    link.addEventListener('click',event=>{
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || !viewer.showModal) return;
      event.preventDefault();
      enlarge(card);
    });
    if (observer) observer.observe(el);
    else {card.visible=true;refresh(card);}
  });
  viewer.querySelector('[data-prev]').addEventListener('click',()=>step(-1));
  viewer.querySelector('[data-next]').addEventListener('click',()=>step(1));
  viewer.querySelector('[data-close]').addEventListener('click',()=>viewer.close());
  viewer.addEventListener('click',ev=>{if(ev.target===viewer)viewer.close();});
  viewer.addEventListener('close',()=>{
    player.pause();
    player.removeAttribute('src');
    player.load();
    current = null;
    refreshAll();
  });
  viewer.addEventListener('keydown', ev=>{
    if (ev.target===player) return;
    if (ev.key==='ArrowLeft'||ev.key==='ArrowRight') {
      ev.preventDefault();
      step(ev.key==='ArrowRight' ? 1 : -1);
    }
  });
  document.addEventListener('visibilitychange',refreshAll);
  window.addEventListener('pageshow', refreshAll);
  if(motion.addEventListener)motion.addEventListener('change',refreshAll);
})();