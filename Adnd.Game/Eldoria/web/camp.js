// The camp screen of Eldoria: a dark-fantasy card with the party as character cards, the camp actions (inspect, equip,
// reorder, rest) and the rest dialog. It only talks to the game through `post`; the game answers with new rows.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hue = name => [...String(name)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 17);
const D20 = `<svg viewBox="0 0 64 64" width="34" height="34" aria-hidden="true"><g fill="none" stroke="#e8c66a" stroke-width="3" stroke-linejoin="round">
  <path d="M32 4 56 18v28L32 60 8 46V18z"/><path d="M32 4 8 46h48zM8 18l24 14 24-14M32 32v28"/></g>
  <text x="32" y="42" text-anchor="middle" font-size="15" font-family="Georgia,serif" font-weight="bold" fill="#e8c66a">20</text></svg>`;

export function createCampUi({ post, hour, onLeave }) {
  const root = document.createElement('div');
  root.id = 'camp';
  document.body.appendChild(root);
  const bar = document.createElement('div');
  bar.id = 'restBar';
  document.body.appendChild(bar);

  let rows = [];
  let selected = 0;
  let mode = 'menu';          // menu | rest | reorder
  let hours = 8;
  let order = [];
  let open = false;
  let notice = '';

  const clockText = h => {
    const x = ((h % 24) + 24) % 24;
    return `${String(Math.floor(x)).padStart(2, '0')}:${String(Math.floor((x % 1) * 60)).padStart(2, '0')}`;
  };
  const act = (action, extra = {}) => post({ type: 'campAction', action, ...extra });
  const alive = r => !/Dead|Ashes|Lost|Down/.test(r.status);

  function memberCard(r, i) {
    const pct = Math.max(0, Math.min(100, r.maxHp ? (r.hp / r.maxHp) * 100 : 0));
    const col = pct > 60 ? '#5ab05a' : pct > 30 ? '#d8a63a' : '#c04040';
    const badge = mode === 'reorder' && order.includes(i) ? `<span class="badge">${order.indexOf(i) + 1}</span>` : '';
    const cls = ['mcard', i === selected && mode !== 'reorder' ? 'sel' : '', mode === 'reorder' && order.includes(i) ? 'picked' : '', alive(r) ? '' : 'down'].join(' ');
    return `<div class="${cls}" data-i="${i}">${badge}
      <div class="portrait" style="--h:${hue(r.name)}">${esc(r.name[0])}</div>
      <div class="minfo"><div class="mname"><span class="mnum">${i + 1}</span>${esc(r.name)}</div>
        <div class="msub">${esc(r.cls)} &middot; Lv ${esc(r.level)} &middot; AC ${esc(r.ac)}${r.status !== '-' ? ` &middot; <em>${esc(r.status)}</em>` : ''}</div>
        <div class="hprow">${mode === 'reorder' ? `<b class="hplabel">HP ${r.hp}/${r.maxHp}</b>` : ''}<div class="hp"><div class="hpfill" style="width:${pct}%;background:${col}"></div><span>${r.hp} / ${r.maxHp}</span></div></div></div></div>`;
  }

  function actionsHtml() {
    const b = (k, key, label, cls = '') => `<button class="${cls}" data-act="${k}"><kbd>${key}</kbd>${label}</button>`;
    return `<div class="actions">${b('equipAll', 'A', 'Equip all')}${b('reorder', 'O', 'Reorder')}${b('search', 'S', 'Search area')}${b('useKey', 'U', 'Use castle key')}${b('rest', 'R', 'Rest', 'primary')}${b('leave', 'Esc', 'Break camp', 'ghost')}</div>`;
  }

  function restInfo() {
    const heal = rows.filter(alive).map(r => Math.min(hours, Math.max(0, r.maxHp - r.hp)));
    const total = heal.reduce((a, b) => a + b, 0);
    return `Every living member recovers <b>1 HP per hour</b> (up to their maximum).<br>
        The camp lasts from <b>${clockText(hour())}</b> until <b>${clockText(hour() + hours)}</b>${total ? ` &middot; ${total} HP restored in all` : ' &middot; nobody needs healing'}.`;
  }
  const unitText = () => `hour${hours === 1 ? '' : 's'}${hours >= 24 ? ` (${(hours / 24).toFixed(hours % 24 ? 1 : 0)} days)` : ''}`;

  function restHtml() {
    return `<div class="panel"><h3>How long will the party rest?</h3>
      <div class="stepper"><button data-h="-1" aria-label="fewer">&minus;</button>
        <div class="big"><span id="hv">${hours}</span><small id="hu">${unitText()}</small></div>
        <button data-h="1" aria-label="more">+</button></div>
      <input id="hr" type="range" min="1" max="48" value="${Math.min(48, hours)}">
      <div class="presets">${[1, 4, 8, 12, 24].map(h => `<button data-set="${h}" class="${h === hours ? 'on' : ''}">${h}h</button>`).join('')}</div>
      <p class="hint" id="hint">${restInfo()}</p>
      <div class="actions"><button class="primary" data-act="doRest"><kbd>&crarr;</kbd>Make camp</button><button class="ghost" data-act="back"><kbd>Esc</kbd>Back</button></div></div>`;
  }

  function reorderHtml() {
    return `<div class="panel"><h3>Marching order</h3>
      <p class="hint">Click the members in the order they should walk: front row first.</p>
      <div class="actions"><button class="primary" data-act="doOrder" ${order.length === rows.length ? '' : 'disabled'}><kbd>&crarr;</kbd>Confirm</button>
      <button data-act="resetOrder"><kbd>&#9003;</kbd>Start over</button><button class="ghost" data-act="back"><kbd>Esc</kbd>Back</button></div></div>`;
  }

  function render() {
    if (!open) { root.style.display = 'none'; return; }
    root.style.display = 'flex';
    root.innerHTML = `<div class="card"><div class="head">${D20}<div><div class="title">Camp</div><div class="sub">${clockText(hour())} &middot; the party takes a moment</div></div></div>
      <div class="members">${rows.map(memberCard).join('')}</div>
      ${notice ? `<p class="hint" role="status">${esc(notice)}</p>` : ''}
      ${mode === 'rest' ? restHtml() : mode === 'reorder' ? reorderHtml() : actionsHtml()}</div>`;
  }

  function show(newRows, message = '') {
    rows = newRows ?? rows;
    notice = message;
    selected = Math.min(selected, Math.max(0, rows.length - 1));
    open = true;
    if (mode === 'reorder') mode = 'menu';
    render();
  }
  function hide() { open = false; render(); }

  function doAction(a) {
    if (a === 'inspect' || a === 'equip') act(a, { who: selected });
    else if (a === 'search' || a === 'useKey') act(a);
    else if (a === 'equipAll') act('equipAll');
    else if (a === 'reorder') { if (rows.length < 2) return; mode = 'reorder'; order = []; render(); }
    else if (a === 'rest') { mode = 'rest'; render(); }
    else if (a === 'back') { mode = 'menu'; render(); }
    else if (a === 'resetOrder') { order = []; render(); }
    else if (a === 'doOrder') { if (order.length === rows.length) { const o = order; mode = 'menu'; order = []; act('reorder', { order: o }); } }
    else if (a === 'doRest') { mode = 'menu'; act('rest', { hours }); }
    else if (a === 'leave') { open = false; render(); onLeave(); act('leave'); }
  }

  function pickMember(i) {
    if (mode === 'reorder') {
      if (!order.includes(i)) order.push(i);
    } else {
      selected = i;
      if (mode === 'menu') doAction('inspect');
    }
    render();
  }

  root.addEventListener('click', e => {
    const card = e.target.closest('.mcard');
    if (card) return pickMember(+card.dataset.i);
    const btn = e.target.closest('button');
    if (!btn || btn.disabled) return;
    if (btn.dataset.act) doAction(btn.dataset.act);
    else if (btn.dataset.h) { hours = Math.max(1, Math.min(72, hours + +btn.dataset.h)); render(); }
    else if (btn.dataset.set) { hours = +btn.dataset.set; render(); }
  });
  root.addEventListener('input', e => {
    if (e.target.id !== 'hr') return;
    hours = +e.target.value;
    root.querySelector('#hv').textContent = hours;
    root.querySelector('#hu').textContent = unitText();
    root.querySelector('#hint').innerHTML = restInfo();
    root.querySelectorAll('.presets button').forEach(b => b.classList.toggle('on', +b.dataset.set === hours));
  });

  window.addEventListener('keydown', e => {
    if (!open) return;
    e.stopPropagation();
    const k = e.key.toLowerCase();
    if (mode === 'rest') {
      if (e.key === 'Escape') doAction('back');
      else if (e.key === 'Enter') doAction('doRest');
      else if (e.key === 'ArrowUp' || e.key === 'ArrowRight' || k === '+') { hours = Math.min(72, hours + 1); render(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft' || k === '-') { hours = Math.max(1, hours - 1); render(); }
    } else if (/^[1-9]$/.test(k) && +k <= rows.length) {
      if (!e.repeat) pickMember(+k - 1);
    } else if (mode === 'reorder') {
      if (e.key === 'Escape') doAction('back');
      else if (e.key === 'Enter') doAction('doOrder');
      else if (e.key === 'Backspace') { order.pop(); render(); }
    } else {
      if (k === 'i') doAction('inspect');
      else if (k === 'e') doAction('equip');
      else if (k === 'a') doAction('equipAll');
      else if (k === 'o') doAction('reorder');
      else if (k === 's') doAction('search');
      else if (k === 'u') doAction('useKey');
      else if (k === 'r') doAction('rest');
      else if (e.key === 'Escape' || k === 'l') doAction('leave');
    }
    if (e.key !== 'F5' && e.key !== 'F12') e.preventDefault();
  }, true);

  // The strip shown while the party rests.
  function progress(text, frac, onSkip) {
    if (bar.style.display !== 'block') {
      bar.style.display = 'block';
      bar.innerHTML = `<div class="rtext"></div><div class="rtrack"><div></div></div><button id="restSkip">Skip &#9197;</button>`;
      bar.querySelector('#restSkip').onclick = onSkip;
    }
    bar.querySelector('.rtext').textContent = text;
    bar.querySelector('.rtrack div').style.width = Math.round(frac * 100) + '%';
  }
  function endProgress() { bar.style.display = 'none'; }

  return { show, hide, progress, endProgress, get isOpen() { return open; } };
}
