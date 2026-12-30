'use strict';
(() => {
  const byId = id => document.getElementById(id);
  const files = JSON.parse(byId('catalog').textContent);
  const keys = Object.keys(files).sort();
  const query = byId('lookup');
  const listing = byId('listing');
  const nameBox = byId('path');
  const pane = byId('pane');
  const copy = byId('copy');
  const save = byId('save');
  let active = '', previousURL = '', resetTimer;
  function item(kind, text, href) {
    const e = document.createElement(kind);
    e.textContent = text;
    if (href) e.href = href;
    return e;
  }
  const directory = path => path.slice(0, Math.max(0, path.lastIndexOf('/')));
  const title = path => path.split('/').pop();
  function renderList() {
    const words = query.value.trim().toLowerCase().split(/\s+/);
    const filtered = keys.filter(k => words.every(w => k.toLowerCase().includes(w)));
    const frag = document.createDocumentFragment();
    let group;
    for (const k of filtered) {
      const dir = directory(k) || 'Project root';
      if (dir !== group) {
        group = dir;
        frag.append(item('div', group));
      }
      const a = item('a', title(k), '#'+k);
      a.title = k;
      if (active === k) a.setAttribute('aria-current','page');
      frag.append(a);
    }
    if (!filtered.length) frag.append(item('p','No files match this search.'));
    byId('count').textContent = filtered.length + ' of ' + keys.length + ' files';
    listing.replaceChildren(frag);
    const row = listing.querySelector('[aria-current]');
    if (row && (row.offsetTop < listing.scrollTop || row.offsetTop+row.offsetHeight > listing.scrollTop+listing.clientHeight)) {
      listing.scrollTop = Math.max(0,row.offsetTop-75);
    }
  }
  function show() {
    let path = location.hash.slice(1);
    try { path = decodeURIComponent(path); } catch { path = ''; }
    const folder = path.replace(/\/+$/,'');
    const isFolder = folder && keys.some(k=> k.startsWith(folder+'/'));
    if(isFolder || !path) {
      active = '';
      query.value = isFolder ? folder+'/' : '';
    } else {
      active = Object.hasOwn(files,path) ? path : '';
      if (!active || !query.value.trim().toLowerCase().split(/\s+/).every(word=>active.toLowerCase().includes(word))) query.value='';
    }
    renderList();
    nameBox.replaceChildren(item('a','Project','#'));
    const parts = (active || (isFolder ? folder : '')).split('/').filter(Boolean);
    for(let i=0;i<parts.length;i++) {
      nameBox.append(document.createTextNode(' / '));
      nameBox.append(i===parts.length-1 ? item('b',parts[i]) : item('a',parts[i],'#'+parts.slice(0,i+1).join('/')));
    }
    document.title = (active ? title(active) : 'Source') + ' · EC-EIPNet';
    if (previousURL) {URL.revokeObjectURL(previousURL);previousURL='';}
    copy.hidden = !active || files[active] === null;
    save.hidden = !active;
    copy.textContent = 'Copy';
    clearTimeout(resetTimer);
    pane.replaceChildren();
    if(!active) {
      pane.className = 'directory';
      const dir = isFolder ? folder+'/' : '';
      const names = keys.filter(k=> k.startsWith(dir));
      const folders = [...new Set(names.map(k=>k.slice(dir.length)).filter(s=>s.includes('/')).map(s=>s.split('/')[0]))];
      pane.append(item('h2',isFolder ? title(folder) : 'Project files'));
      if(!isFolder) {
        pane.append(item('p','Browse the original project structure or download the ZIP to run the examples. The archive includes 256 Python files, documentation, figures and configuration files.'));
        const shortcuts=item('div','');
        shortcuts.className='quick';
        for(const [label,dest] of [['Keyboard client','demo'],['Temporal model','research/expansion/temporal_v5/net.py'],['MPC controller','research/expansion/mpc_study/mpc.py'],['Study analysis','research/human/analysis/stats14.py']]) shortcuts.append(item('a',label,'#'+dest));
        pane.append(shortcuts);
      }
      for(const f of folders) {
        const link=item('a',f+'/','#'+dir+f);
        link.append(item('span',String(names.filter(k=>k.startsWith(dir+f+'/')).length)+' files'));
        pane.append(link);
      }
      for(const k of names.filter(k=>!k.slice(dir.length).includes('/'))) pane.append(item('a',title(k),'#'+k));
    } else if (files[active]===null) {
      pane.className='preview';
      const image = document.createElement('img');
      image.alt=title(active);
      image.src=title(active);
      pane.append(image);
      save.href=title(active);
      save.download=title(active);
    } else {
      pane.className='codebox';
      const source=files[active];
      const pre=item('pre','');
      const code=item('code',source);
      const n=source.replace(/\n$/,'').split('\n').length;
      const nums=item('span',Array.from({length:n},(_,i)=>i+1).join('\n'));
      nums.setAttribute('aria-hidden','true');
      pre.append(nums,code);
      pane.append(pre);
      previousURL=URL.createObjectURL(new Blob([source],{type:'text/plain;charset=utf-8'}));
      save.href=previousURL;
      save.download=title(active);
    }
    pane.scrollTo(0,0);
  }
  copy.addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(files[active]);copy.textContent='Copied';}
    catch{const range=document.createRange();range.selectNodeContents(pane.querySelector('code'));getSelection().removeAllRanges();getSelection().addRange(range);copy.textContent='Selected';}
    clearTimeout(resetTimer);resetTimer=setTimeout(()=>copy.textContent='Copy',1800);
  });
  byId('clear').addEventListener('click',()=>{query.value='';renderList();query.focus();});
  query.addEventListener('input',renderList);
  query.addEventListener('keydown',ev=>{if(ev.key==='Enter')listing.querySelector('a')?.click();});
  window.addEventListener('hashchange',show);
  show();
})();