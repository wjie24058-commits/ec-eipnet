/* Interactive Overview. No analytics, remote scripts or cookies. */
(() => {
  'use strict';
  const $ = (s, root = document) => root.querySelector(s);
  const all = (s, root = document) => Array.from(root.querySelectorAll(s));
  const pressed = (el, value) => el.setAttribute('aria-pressed', String(value));
  const label = (el, text) => {
    el.title = text;
    el.setAttribute('aria-label', text);
  };
  const viewer = $('#viewer'), player = $('video', viewer);
  const menu = $('.menu'), links = $('#links'), motion = $('.motion');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduce.matches;
  const replay = $('#run-video'), scrub = $('.scrub input'), clock = $('.clock');
  const choices = all('.responses button');
  let current = choices.findIndex(el => el.getAttribute('aria-pressed') === 'true');

  function setMenu(open) {
    links.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  menu.onclick = () => setMenu(!links.classList.contains('open'));
  document.addEventListener('click', e => { if (!menu.contains(e.target)) setMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && links.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });

  // Scroll position and section navigation.
  const markers = all('#links a[href^="#"]').map(a => [a, $(a.hash)]);
  const progress = $('.progress');
  let waiting = false;
  function position() {
    waiting = false;
    const distance = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    progress.style.transform = 'scaleX(' + Math.min(1, Math.max(0, scrollY / distance)) + ')';
    let active = 0;
    markers.forEach(([,section], i) => { if (section.getBoundingClientRect().top < 140) active = i; });
    if (scrollY + 3 >= distance) active = markers.length - 1;
    markers.forEach(([a], i) => {
      if (i === active) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }
  const updatePosition = () => { if (!waiting) requestAnimationFrame(position); waiting = true; };
  addEventListener('resize', updatePosition);
  addEventListener('scroll', updatePosition, {passive:true});
  all('details').forEach(el => el.addEventListener('toggle', updatePosition));

  // Lightweight traffic illustration. Suspend it when the hero is out of sight.
  const lanes = all('.way').map((el, i) => {
    const path = $('path', el);
    return {path, distance:path.getTotalLength(), car:$('.car', el), period:i ? 13300 : 11200, offset:i ? .36 : .255};
  });
  let anim = 0, elapsed = 0, previous = 0, nearTop = true;
  function travel(now) {
    if (previous) elapsed += Math.min(80, now - previous);
    previous = now;
    for (const {path, distance, car, period, offset} of lanes) {
      const d = ((elapsed / period + offset) % 1) * (distance - 1);
      const pt = path.getPointAtLength(d), ahead = path.getPointAtLength(d + 1);
      car.style.transform = 'translate(' + pt.x + 'px,' + pt.y + 'px) rotate(' +
        Math.atan2(ahead.y - pt.y, ahead.x - pt.x) + 'rad)';
    }
    anim = requestAnimationFrame(travel);
  }
  function animate() {
    const go = nearTop && !paused && !document.hidden && !viewer.open;
    if (go && !anim) anim = requestAnimationFrame(travel);
    if (!go && anim) { cancelAnimationFrame(anim); previous = anim = 0; }
    $('.hero').classList.toggle('still', !go);
  }

  // Keep media local, silent and paused outside the viewport.
  const media = new Map();
  function register(v, control, name, src) {
    const entry = {v, control, name, src, visible:false, manual:null, loading:false};
    media.set(v, entry);
    v.muted = true;
    const paint = () => {
      control.classList.toggle('stopped', v.paused);
      label(control, (v.paused ? 'Play ' : 'Pause ') + name);
    };
    v.addEventListener('play', paint);
    v.addEventListener('pause', paint);
    v.addEventListener('emptied', paint);
    paint();
    control.onclick = () => {
      entry.manual = v.paused;
      entry.visible = true;
      refresh(entry);
    };
  }
  register(replay, $('.play-run'), 'replay');
  replay.onclick = () => $('.play-run').click();
  all('.tile').forEach(tile => {
    const a = $('.watch', tile);
    register($('video', tile), $('.mini-play', tile), a.dataset.title, a.getAttribute('href'));
  });
  function refresh(item) {
    const {v, manual, visible, src, loading} = item;
    const play = (manual === null ? !paused : manual) && visible && !document.hidden &&
                 !viewer.open && !loading && !v.closest('[hidden]');
    if (!play) { if (!v.paused) v.pause(); return; }
    if (!v.hasAttribute('src') && src) v.src = src;
    if (v.paused) v.play().catch(() => {}); // Some browsers require a tap.
  }
  function refreshAll() { media.forEach(refresh); animate(); }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const item = media.get(entry.target);
        if (item) { item.visible = entry.isIntersecting; refresh(item); }
        else { nearTop = entry.isIntersecting; animate(); }
      }
    });
    media.forEach(({v}) => io.observe(v));
    io.observe($('.hero'));
  } else {
    media.forEach(item => { item.visible = true; });
  }
  function motionState(value) {
    paused = value;
    pressed(motion, paused);
    label(motion, paused ? 'Resume motion and autoplay' : 'Pause motion and autoplay');
    document.documentElement.classList.toggle('no-motion', paused);
    media.forEach(item => { item.manual = null; });
    refreshAll();
  }
  motion.onclick = () => motionState(!paused);
  reduce.addEventListener?.('change', e => motionState(e.matches));
  document.addEventListener('visibilitychange', refreshAll);
  window.addEventListener('pageshow', refreshAll);

  // All five runs begin on the same simulation clock and last eight seconds.
  const times = new WeakMap();
  const getTime = video => times.get(video) ?? video.currentTime;
  function seek(v, t) {
    if (v.readyState < 1) times.set(v, t);
    else {
      v.currentTime = Math.max(0, Math.min(t, v.duration - .03));
      times.delete(v);
    }
  }
  replay.addEventListener('error', () => {
    media.get(replay).loading = false;
    $('#choice-text').textContent = 'This clip could not load. Select the response again to retry.';
  });
  function loadAt(v, src, t, ready) {
    v.pause();
    times.set(v, t);
    v.onloadedmetadata = () => {
      if (v.readyState < 1) return;
      v.onloadedmetadata = null;
      seek(v, getTime(v));
      ready();
    };
    v.preload = 'auto';
    v.src = src;
    v.load();
  }
  function readout() {
    const t = getTime(replay);
    scrub.value = String(t);
    scrub.style.setProperty('--played', 100 * t / +scrub.max + '%');
    clock.textContent = '0:0' + Math.floor(t);
    scrub.setAttribute('aria-valuetext', t.toFixed(1) + ' seconds');
  }
  replay.addEventListener('timeupdate', readout);
  replay.addEventListener('loadedmetadata', () => {
    if (times.has(replay) && !media.get(replay).loading) seek(replay, getTime(replay));
    readout();
  });
  scrub.oninput = () => { seek(replay, +scrub.value); readout(); };
  const responses = choices.map(el => ({
    title:el.textContent.trim(), src:'response-' + el.dataset.key + '.mp4',
    info:el.dataset.desc + ' Direct planner request at 2 s in CARLA Town04.'
  }));
  function selectResponse(i, t = getTime(replay)) {
    const old = current;
    current = i;
    choices.forEach((btn,j) => pressed(btn, i === j));
    $('#choice-text').textContent = choices[i].dataset.desc;
    const r = responses[i];
    replay.setAttribute('aria-label', r.title + ' in CARLA, three camera angles');
    if (old === i && !replay.error) { if (t !== getTime(replay)) seek(replay, t); return; }
    const item = media.get(replay);
    item.loading = true;
    replay.removeAttribute('poster');
    loadAt(replay, r.src, t, () => { item.loading = false; readout(); refresh(item); });
  }
  choices.forEach((btn, i) => { btn.onclick = () => selectResponse(i); });
  const steps = all('.steps button');
  steps.forEach((btn,i) => {
    btn.onclick = () => {
      steps.forEach((other,j) => pressed(other, i === j));
      $('.viewbox').dataset.part = btn.dataset.focus;
      $('.step-copy').textContent = $('small',btn).textContent;
      updatePosition();
    };
  });

  // Deep links remain valid when a study is hidden in another tab.
  const tabs = all('.tabs a'), panels = all('.study');
  $('.tabs').setAttribute('role', 'tablist');
  function activate(index, focus = false) {
    tabs.forEach((tab,i) => {
      const active = i === index;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      panels[i].hidden = !active;
      if (active && focus) panels[i].classList.add('fresh');
    });
    refreshAll();
    updatePosition();
  }
  function chooseTab(index) {
    const tab = tabs[index];
    activate(index, true);
    tab.focus({preventScroll:true});
    if (location.hash !== tab.hash) {
      try { history.pushState(null, '', tab.hash); }
      catch { location.hash = tab.hash; }
    }
  }
  function arrows(group, pick) {
    group.forEach((el,i) => el.addEventListener('keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const last = group.length - 1;
      const j = ({ArrowRight:i === last ? 0 : i+1,ArrowLeft:i === 0 ? last : i-1,Home:0,End:last})[e.key];
      if (j === undefined) return;
      e.preventDefault();
      group[j].focus({preventScroll:true});
      pick(j);
    }));
  }
  tabs.forEach((el,i) => {
    el.setAttribute('role','tab');
    panels[i].setAttribute('role','tabpanel');
    el.onclick = e => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      e.preventDefault();
      chooseTab(i);
    };
  });
  arrows(tabs, chooseTab);
  arrows(steps, i => steps[i].click());
  arrows(choices, i => choices[i].click());
  function route(initial) {
    const i = tabs.findIndex(t => t.hash === location.hash);
    if (i !== -1 || initial) activate(Math.max(i,0));
    const el = document.getElementById(location.hash.slice(1));
    if (el?.matches('details')) el.open = true;
    if (i !== -1) {
      requestAnimationFrame(() => $('#experiments').scrollIntoView({behavior:'instant', block:'start'}));
    } else if (initial && el) requestAnimationFrame(() => el.scrollIntoView({behavior:'instant'}));
  }
  addEventListener('hashchange', () => route(false));

  // The same viewer handles diagrams, the short film and grouped replays.
  const image = $('.full-image', viewer), count = $('.count', viewer);
  const prev = $('.prev', viewer), next = $('.next', viewer);
  let list = [], cursor = 0, returnTile = null;
  function show(index, time = 0) {
    cursor = (index + list.length) % list.length;
    const clip = list[cursor];
    $('#viewer-title').textContent = clip.title;
    $('.viewer-info').textContent = clip.info;
    count.textContent = (cursor+1) + ' / ' + list.length;
    count.hidden = prev.hidden = next.hidden = list.length === 1;
    player.hidden = !!clip.image;
    image.hidden = !clip.image;
    if (clip.image) {
      $('img',image).src = clip.image;
    } else {
      if (clip.poster) player.poster = clip.poster;
      else player.removeAttribute('poster');
      player.loop = list.length > 1;
      player.muted = true;
      loadAt(player,clip.src,time,() => {
        if (viewer.open && !document.hidden) player.play().catch(() => {});
      });
    }
  }
  function openViewer(items, index = 0, time = 0, anchors = null) {
    list = items;
    returnTile = anchors;
    viewer.showModal();
    refreshAll();
    show(index,time);
  }
  function move(delta) {
    if (list.length < 2) return;
    show(cursor + delta, list === responses ? getTime(player) : 0);
  }
  prev.onclick = () => move(-1);
  next.onclick = () => move(1);
  $('.dismiss',viewer).onclick = () => viewer.close();
  viewer.addEventListener('click', e => {
    if (e.target !== viewer) return;
    const r = viewer.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) viewer.close();
  });
  viewer.addEventListener('keydown', e => {
    if (e.target === player || list.length < 2) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      move(e.key === 'ArrowRight' ? 1 : -1);
    }
  });
  viewer.addEventListener('close', () => {
    player.pause();
    if (list === responses) selectResponse(cursor, getTime(player));
    else if (returnTile) {
      const v = $('video',returnTile[cursor]);
      if (v.readyState >= 1) seek(v, getTime(player));
    }
    player.onloadedmetadata = null;
    player.removeAttribute('src');
    player.removeAttribute('poster');
    times.delete(player);
    player.load();
    list = [];
    returnTile = null;
    refreshAll();
  });
  $('.expand-run').onclick = () => openViewer(responses,current,getTime(replay));
  function modalLink(a, action) {
    a.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !viewer.showModal) return;
      e.preventDefault();
      action();
    });
  }
  const film = $('#play-film');
  modalLink(film, () => openViewer([{
    title:'A passenger’s view of the drive', src:film.getAttribute('href'),poster:'film-cover.webp',
    info:'Follow the gaze marker, seat pressure map and planned path across three CARLA scenes. This one-minute film is silent.'
  }]));
  modalLink($('.framework'), () => openViewer([{
    title:'EC-EIPNet framework',image:'framework.png',
    info:'Passenger sensing, preference inference and the three studies. Select the figure to open it at full resolution.'
  }]));
  panels.forEach(panel => {
    const tiles = all('.watch',panel);
    const scenes = tiles.map(a => ({
      title:a.dataset.title, info:a.dataset.info, src:a.getAttribute('href'),
      poster:$('video',a).getAttribute('poster')
    }));
    tiles.forEach((a,i) => modalLink(a, () => openViewer(scenes,i,getTime($('video',a)),tiles)));
  });
  route(true);
  motionState(paused);
  position();
})();
