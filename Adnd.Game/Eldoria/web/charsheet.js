// The character dialog of Eldoria: a modern AD&D styled window with Overview, Inventory (equip/unequip), Spells (read/cast)
// and the detailed character sheet. The game owns all rules; this only draws the payload and posts actions.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hue = name => [...String(name)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 17);
const SLOT_NAMES = { MainHand: 'Main hand', OffHand: 'Off hand', Range: 'Ranged', Ammo: 'Ammunition', Ring1: 'Ring', Ring2: 'Ring', Body: 'Body', Head: 'Head', Feet: 'Feet', Hands: 'Hands', Back: 'Cloak', Neck: 'Neck', Belt: 'Belt' };
const slotName = s => SLOT_NAMES[s] ?? s.replace(/([a-z])([A-Z])/g, '$1 $2');

// Hover help for the fields; keyed by the visible label.
const TIPS = {
  'Armor Class': 'Armor Class (AC): lower is better. 10 is unarmored; armor, shields, magic items and Dexterity lower it. An attacker must roll THAC0 minus your AC or more on a d20 to hit you.',
  'Experience': 'Experience points (XP) earned from monsters and treasure. Reaching the next threshold for your class raises your level.',
  'Next level in': 'XP still needed to reach the next level (one value per class for multi-class characters).',
  'Gold': 'Gold pieces carried (1 gp = 10 sp = 200 cp). Spent in shops, temples and for training.',
  'Carrying': 'Weight carried / maximum before being encumbered. Strength and magic items change the maximum.',
  'Age': 'Age in years. Older characters may suffer ability changes and dragons/undead may age you.',
  'Class / level': 'Class(es) and level in each. Multi-class characters split XP between classes; dual-classed ones changed class once.',
  'Race': 'Race decides ability limits, infravision, level caps and bonuses such as resistance to magic or poison.',
  'Gender': 'Gender can limit the Strength maximum of some races.',
  'Alignment': 'Moral outlook (law/chaos, good/evil). Some classes and items demand a specific alignment.',
  'Dual class': 'Dual-classed characters changed class once: they cannot use the old class abilities until the new class passes the old level.',
  'THAC0': 'To Hit Armor Class 0: the d20 roll needed to hit AC 0. Lower is better; it improves with level and class.',
  'THAC0 calc.': 'THAC0 from the class table, minus Strength to-hit and magic item bonuses = the number actually used.',
  'Attacks / round': 'Melee attacks per round. Fighters gain extra attacks with level; fractions such as 3/2 mean two attacks every second round.',
  'Damage': 'Damage dice of the wielded weapon plus Strength and magic bonuses.',
  'Base damage': 'Damage dice of the weapon before Strength and magic bonuses.',
  'Movement': 'Movement rate in inches (1 inch = 10 feet outdoors/round). Armor and encumbrance slow it.',
  'Weapon proficiencies': 'Weapons the character is trained in. Fighting with another weapon gives a to-hit penalty.',
  'Languages': 'Languages known: Common, alignment tongue, race languages, and more with Intelligence.',
  'Paralyzation / Poison / Death': 'Saving throw: roll a d20 and score this or more to resist paralysis, poison and death magic. Lower is better.',
  'Petrification / Polymorph': 'Saving throw against being turned to stone or polymorphed. Roll this or more on a d20.',
  'Rod / Staff / Wand': 'Saving throw against magical rods, staves and wands. Roll this or more on a d20.',
  'Breath Weapon': 'Saving throw against dragon and monster breath. Success usually halves the damage.',
  'Spell': 'Saving throw against spells not covered above. Roll this or more on a d20.',
  'Main hand': 'Main weapon hand. Two-handed weapons also occupy the off hand.',
  'Off hand': 'Shield or second weapon. A shield lowers AC; a second weapon adds an off-hand attack with a to-hit penalty.',
  'Ranged': 'Bow, crossbow, sling or throwing weapon used from a distance. Needs matching ammunition if it fires any.',
  'Ammunition': 'Arrows, bolts or stones for the ranged weapon.',
  'Ring': 'Magic ring; two can be worn, but rings of the same kind do not stack.',
  'Body': 'Armor or robe worn on the body; the main source of Armor Class.',
  'Head': 'Helmet or hat.', 'Feet': 'Boots.', 'Hands': 'Gloves or gauntlets.', 'Cloak': 'Cloak or cape.',
  'Abilities': 'The six ability scores (3-18, higher is better). Hover each score for what it does for this character.',
  'Saving throws': 'Rolled on a d20; the character needs the number shown or higher.',
  'Backpack': 'Carried items that are not worn. Equippable items are listed first.'
};
const tipFor = el => TIPS[el.textContent.trim()] ?? (/^L\d+/.test(el.textContent.trim()) && el.classList.contains('pip')
  ? 'Spell slots left today at this level / slots per day. Resting restores them.' : null);

export function createCharUi({ post, onClose }) {
  const root = document.createElement('div');
  root.id = 'chr';
  document.body.appendChild(root);

  let data = null;       // last payload
  let who = -1;
  let party = [];
  let tab = 'overview';
  let note = '';
  let pending = null;    // spell waiting for a target
  let openSpell = null;
  let size = null;       // size the player dragged the window to

  const act = (action, extra = {}) => post({ type: 'charAction', who, action, ...extra });

  function bars(d) {
    const pct = Math.max(0, Math.min(100, d.maxHp ? (d.hp / d.maxHp) * 100 : 0));
    const col = pct > 60 ? '#5ab05a' : pct > 30 ? '#d8a63a' : '#c04040';
    return `<div class="hp"><div class="hpfill" style="width:${pct}%;background:${col}"></div><span>HP ${d.hp} / ${d.maxHp}</span></div>`;
  }

  const CAMP_ONLY = ['wiz_kandi', 'wiz_malor'];
  const isLocate = id => id === 'locate_object' || id === 'locate_object_magic_user';
  const enemyOnly = s => s.range !== 'Self' && s.range !== 'Ally' && s.id !== 'dispel_magic' && !CAMP_ONLY.includes(s.id);

  function equipList(d, withButtons) {
    return `<div class="slots">${d.equipment.map(e => `<div class="slot ${e.item ? '' : 'empty'}">
      <span class="sn">${esc(slotName(e.slot))}</span>
      <span class="si">${e.item ? esc(e.item) : '&mdash;'}${e.info ? `<small>${esc(e.info)}</small>` : ''}</span>
      ${withButtons && e.light ? `<button data-lit="1" ${e.light.can ? '' : 'disabled title="Needs a Tinder Box"'}>${e.light.lit ? 'Unlit' : 'Lit'}</button>` : ''}
      ${withButtons && e.item ? `<button data-un="${esc(e.slot)}" ${e.cursed ? 'disabled title="Cursed"' : ''}>Unequip</button>` : ''}</div>`).join('')}</div>`;
  }

  function overview(d) {
    return `<div class="cols"><div>
        <h4>Abilities</h4><div class="abil">${d.abilities.map(a => `<div title="${esc(a.tip)}"><b>${esc(a.value)}</b><span>${esc(a.label)}</span></div>`).join('')}</div>
        <h4>Vitals</h4><div class="kv"><span>Armor Class</span><b>${d.ac}</b><span>Experience</span><b>${d.xp}</b><span>Next level in</span><b>${esc(d.xpNext)}</b>
          <span>Gold</span><b>${d.gold}</b><span>Carrying</span><b>${d.weight} / ${d.maxWeight}</b><span>Age</span><b>${d.age}</b></div>
        ${d.status.length ? `<div class="status">${d.status.map(s => `<em>${esc(s)}</em>`).join('')}</div>` : ''}
      </div><div><h4>Equipped</h4>${equipList(d, true)}</div></div>`;
  }

  function inventory(d) {
    const sorted = [...d.inventory].sort((a, b) => (b.canEquip ? 1 : 0) - (a.canEquip ? 1 : 0));
    const rows = sorted.map(it => {
      const btns = it.slots.map(s => it.versatile && s === 'MainHand'
        ? `<button data-eq="${it.i}" data-slot="${s}" data-two="0">Main 1H</button><button data-eq="${it.i}" data-slot="${s}" data-two="1">Main 2H</button>`
        : `<button data-eq="${it.i}" data-slot="${esc(s)}" data-two="0">${esc(slotName(s))}</button>`).join('');
      const use = it.canLight ? '<button data-lit="1">Light</button>' : '';
      return `<div class="item ${it.restricted ? 'restricted' : ''}"><div class="iname">${esc(it.name)}${it.qty > 1 ? ` &times;${it.qty}` : ''}
        <small>${esc(it.type)}${it.info ? ' · ' + esc(it.info) : ''}${it.weight ? ` · ${it.weight} wt` : ''}${it.restricted ? ' · cannot be used by this character' : ''}</small></div>
        <div class="ibtns">${use}${btns}</div></div>`;
    }).join('');
    const pct = d.maxWeight > 0 ? Math.min(100, Math.round((d.weight / d.maxWeight) * 100)) : 0;
    const over = d.weight > d.maxWeight;
    const load = d.wizardry ? '' : `<div class="kv acline"><span>Carrying</span><b${over ? ' style="color:#e07060"' : ''}>${d.weight} / ${d.maxWeight} wt</b></div>
      <div style="height:6px;margin:2px 0 8px;background:#2a2010;border:1px solid #5a4620"><div style="height:100%;width:${pct}%;background:${over ? '#c04040' : pct > 75 ? '#d8a63a' : '#5ab05a'}"></div></div>`;
    return `<div class="cols"><div><h4>Backpack</h4>${load}<p class="none">Tip: press a slot button on an item (Body, Main hand, etc.) to equip it there. Use Unequip on the right to take it off.</p>${rows || '<p class="none">Nothing carried.</p>'}</div>
      <div><h4>Equipped</h4><div class="kv acline"><span>Armor Class</span><b>${d.ac}</b></div>${equipList(d, true)}</div></div>`;
  }

  function spells(d) {
    if (!d.spellClasses.length) return '<p class="none">This character does not cast spells.</p>';
    return d.spellClasses.map(sc => {
      const slots = sc.perDay.map((n, i) => n > 0 ? `<span class="pip">L${i + 1} <b>${Math.max(0, n - (sc.used[i] ?? 0))}</b>/${n}</span>` : '').join('');
      const byLevel = {};
      sc.spells.forEach(s => (byLevel[s.level] ??= []).push(s));
      const list = Object.keys(byLevel).sort((a, b) => a - b).map(l => `<div class="lvl">Level ${l}</div>` + byLevel[l].map(s => `<div class="spell ${s.castable ? '' : 'dim'}">
        <div class="sline"><a data-info="${esc(s.id)}">${esc(s.name)}</a>${s.prepared ? `<small>prepared ×${s.prepared}</small>` : ''}
        <button data-cast="${esc(s.id)}" data-range="${esc(s.range)}" ${!s.castable ? 'disabled' : enemyOnly(s) ? 'disabled title="Enemy-target spells require combat."' : ''}>Cast</button></div>
        ${openSpell === s.id ? `<div class="sdesc">${esc(s.desc).replace(/\n/g, '<br>')}</div>` : ''}</div>`).join('')).join('');
      return `<h4>${esc(sc.cls)} spells</h4><div class="pips">${slots}</div>${list || '<p class="none">No spells known yet.</p>'}`;
    }).join('') + (pending && isLocate(pending)
      ? `<div class="target"><h4>Locate Object &ndash; whose belongings?</h4>${(d.lost ?? []).length
          ? d.lost.map(p => `<button data-tgt="${esc(p.name)}">${esc(p.name)} <small>level ${p.level} ${esc(p.cell)}</small></button>`).join('')
          : '<p class="none">No character has been left in the dungeon.</p>'}<button class="ghost" data-tgt="">Cancel</button></div>`
      : pending ? `<div class="target"><h4>Cast on whom?</h4>${party.map(p => `<button data-tgt="${esc(p.name)}">${esc(p.name)} <small>${p.hp}/${p.maxHp}</small></button>`).join('')}<button class="ghost" data-tgt="">Cancel</button></div>` : '');
  }

  function sheet(d) {
    const x = d.detail;
    return `<div class="cols"><div><h4>Identity</h4><div class="kv"><span>Class / level</span><b>${esc(d.classes)}</b><span>Race</span><b>${esc(d.race)}</b>
        <span>Gender</span><b>${esc(d.gender)}</b><span>Alignment</span><b>${esc(d.alignment)}</b><span>Age</span><b>${d.age}</b>${x.dual ? `<span>Dual class</span><b>${esc(x.dual)}</b>` : ''}</div>
        <h4>Abilities</h4><div class="abil">${d.abilities.map(a => `<div title="${esc(a.tip)}"><b>${esc(a.value)}</b><span>${esc(a.full)}</span></div>`).join('')}</div>
        <h4>Saving throws</h4><div class="kv">${x.saves.map(s => `<span>${esc(s.name)}</span><b>${esc(s.value)}</b>`).join('')}</div></div>
      <div><h4>Combat</h4><div class="kv"><span>Armor Class</span><b>${d.ac}</b><span>THAC0</span><b>${x.thac0}</b><span>THAC0 calc.</span><b>${esc(x.thac0Calc)}</b>
        <span>Attacks / round</span><b>${esc(x.attacks)}</b><span>Damage</span><b>${esc(x.damage)}</b><span>Base damage</span><b>${esc(x.baseDamage)}</b><span>Movement</span><b>${esc(x.move)}</b></div>
        <h4>Skills</h4><div class="kv"><span>Weapon proficiencies</span><b>${esc(x.proficiencies)}</b>${x.languages ? `<span>Languages</span><b>${esc(x.languages)}</b>` : ''}</div>
        <h4>Progress</h4><div class="kv"><span>Experience</span><b>${d.xp}</b><span>Next level in</span><b>${esc(d.xpNext)}</b><span>Gold</span><b>${d.gold}</b><span>Carrying</span><b>${d.weight} / ${d.maxWeight}</b></div>
        <h4>Equipped</h4>${equipList(d, false)}</div></div>`;
  }

  function render() {
    if (!data) { root.style.display = 'none'; return; }
    const d = data;
    const tabs = [['overview', 'Overview'], ['inventory', 'Inventory'], ['spells', 'Spells'], ['sheet', 'Character Sheet']];
    const body = { overview, inventory, spells, sheet }[tab](d);
    const old = root.querySelector('.card');
    if (old && old.style.width) size = { w: old.style.width, h: old.style.height };
    root.style.display = 'flex';
    root.innerHTML = `<div class="card">
      <div class="head"><div class="portrait" style="--h:${hue(d.name)}">${esc(d.name[0])}</div>
        <div class="who"><div class="title">${esc(d.name)}</div><div class="sub">${esc(d.race)} ${esc(d.classes)} &middot; ${esc(d.alignment)}</div>${bars(d)}</div>
        <button class="x" data-close>&times;</button></div>
      <div class="tabs">${tabs.map(([k, n]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="note" ${note ? '' : 'style="visibility:hidden"'}>${esc(note || '.').replace(/\n/g, '<br>')}</div>
      <div class="body">${body}</div>
      <div class="foot"><span>Drag the lower-right corner to resize &middot; Esc closes</span></div></div>`;
    if (size) { const c = root.querySelector('.card'); c.style.width = size.w; c.style.height = size.h; }
    root.querySelectorAll('.kv > span, .sn, h4, .pip').forEach(el => { const t = tipFor(el); if (t) el.title = t; });
    root.querySelectorAll('.kv > span').forEach(el => { if (el.textContent === 'Armor Class' && d.acTip) el.title = d.acTip; });
    root.querySelectorAll('.status em').forEach(el => { el.title = 'Condition affecting this character; healing, spells or resting may remove it.'; });
    root.querySelector('.hp')?.setAttribute('title', 'Hit points: current / maximum. At 0 the character is down; below -10 they die.');
    root.querySelectorAll('.lvl').forEach(el => { el.title = 'Spell level. Higher levels are stronger and need a free slot of that level.'; });
  }

  root.addEventListener('click', e => {
    const t = e.target.closest('button, a, .card');
    if (e.target === root) { close(); return; }
    if (!t) return;
    const ds = t.dataset;
    if ('close' in ds) close();
    else if (ds.tab) { tab = ds.tab; pending = null; render(); }
    else if (ds.lit) act('light', {});
    else if (ds.un) act('unequip', { slot: ds.un });
    else if (ds.eq) act('equip', { index: +ds.eq, slot: ds.slot, twoHanded: ds.two === '1' });
    else if (ds.info) { openSpell = openSpell === ds.info ? null : ds.info; render(); }
    else if (ds.cast) {
      if (ds.range === 'Ally' || isLocate(ds.cast)) { pending = ds.cast; render(); } else act('cast', { spell: ds.cast });
    } else if ('tgt' in ds) {
      const spell = pending; pending = null;
      if (spell && ds.tgt) act('cast', { spell, target: ds.tgt }); else render();
    }
  });

  function show(msg) {
    who = msg.who; data = msg.sheet; party = msg.party ?? party; note = msg.note ?? '';
    render();
  }
  function close() {
    if (!data) return;
    data = null; pending = null; note = ''; tab = 'overview'; openSpell = null; render(); onClose?.();
  }
  return { show, close, isOpen: () => !!data, who: () => who };
}
