// Kerne: hjælpefunktioner, datalager, dialoger og navigation.
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), b => 'abcdefghijklmnopqrstuvwxyz234567'[b & 31]).join('');
const IC = {
  hjem: 'M12 3a9 9 0 1 0 9 9M12 7v5l3 2M17 3l4 0 0 4', kalender: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5', opgaver: 'M4 6l2 2 3-4M4 14l2 2 3-4M13 6h7M13 14h7M13 20h7',
  filer: 'M3 6h7l2 3h9v10H3z', maal: 'M5 21V4M5 4h13l-3 4 3 4H5', traening: 'M2 12h4l3-8 5 16 3-8h5', mad: 'M6 3v7a2 2 0 0 0 4 0V3M8 12v9M17 3c-3 2-3 8 0 9v9M17 3v9',
  side: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6', plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6 6 18', ok: 'M5 12l5 5 9-11', send: 'M5 12h14M13 6l6 6-6 6', mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M6 11a6 6 0 0 0 12 0M12 17v4',
  v: 'M14 6l-6 6 6 6', h: 'M10 6l6 6-6 6', kilder: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1', slet: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', ret: 'M4 20l1-5L16 4l4 4L9 19z', greb: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01', lyd: 'M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6', fil: 'M20 11l-8 8a5 5 0 0 1-7-7l8-8a3.5 3.5 0 0 1 5 5l-8 8a2 2 0 0 1-3-3l7-7', kurv: 'M3 5h3l2 11h10l2-8H7M9 20h.01M17 20h.01'
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const AREAS = [['arbejde', 'Arbejde'], ['fritid', 'Fritid'], ['sport', 'Sport'], ['mad', 'Mad']];
const areaName = a => (AREAS.find(x => x[0] === a) || [, 'Andet'])[1];
const areaCls = a => AREAS.some(x => x[0] === a) ? a : '';
const areaOpts = AREAS;

// --- datoer (altid lokal tid) ---
const p2 = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => ymd(new Date());
const add = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return ymd(d); };
const diff = (a, b) => Math.round((day(b) - day(a)) / 864e5);
const monday = s => add(s, -((day(s).getDay() + 6) % 7));
const hm = m => `${p2(Math.floor(m / 60) % 24)}:${p2(m % 60)}`;
const mins = t => { const m = /^(\d{1,2})[:.](\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
const fmt = (s, o) => new Intl.DateTimeFormat('da-DK', o).format(day(s));
const WD = ['man', 'tir', 'ons', 'tor', 'fre', 'lør', 'søn'];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const weekNo = s => { const t = day(add(monday(s), 3)); const j = new Date(t.getFullYear(), 0, 4); return 1 + Math.round((t - day(add(monday(ymd(j)), 3))) / 6048e5); };
const when = s => { const n = diff(today(), s); return n === 0 ? 'I dag' : n === 1 ? 'I morgen' : n === -1 ? 'I går' : n > 1 && n < 7 ? cap(fmt(s, { weekday: 'long' })) : fmt(s, { day: 'numeric', month: 'short', ...(s.slice(0, 4) !== today().slice(0, 4) && { year: 'numeric' }) }); };
const nf = (n, d = 1) => new Intl.NumberFormat('da-DK', { maximumFractionDigits: d }).format(n);
const dur = s => { const h = Math.floor(s / 3600), m = Math.round(s % 3600 / 60); return h ? `${h} t ${m} min` : `${m} min`; };
const clock = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${h}:${p2(m)}:${p2(s % 60)}` : `${m}:${p2(s % 60)}`; };

// --- lager: hver ting er sit eget dokument i brugerens private del af databasen ---
const COLS = ['folders', 'pages', 'events', 'tasks', 'goals', 'recipes', 'plan', 'shop', 'workouts', 'ics', 'settings'];
const S = Object.fromEntries(COLS.map(c => [c, new Map()]));
const U = { view: 'hjem', arg: '', calMode: 'maaned', calDay: today(), hide: {}, taskArea: '', week: monday(today()), done: false, ready: false };
const Store = { mode: 'wait', base: '', db: null, pend: new Map(), busy: new Set() };
const list = c => [...S[c]].map(([id, d]) => ({ id, ...d }));
const conf = () => S.settings.get('main') || {};

function put(c, id, d) { const { id: _, ...v } = d; S[c].set(id, v); queue(c, id, v); later(); return id; }
function patch(c, id, d) { put(c, id, { ...S[c].get(id), ...d }); }
function del(c, id, msg) {
  const old = S[c].get(id); if (!old) return;
  S[c].delete(id); queue(c, id, null); later();
  if (msg) toast(msg, () => put(c, id, old));
}
function queue(c, id, v) {
  if (Store.mode === 'local') { try { localStorage.setItem('hugin:' + c, JSON.stringify([...S[c]])); } catch { note('Browseren kan ikke gemme data her.'); } return; }
  Store.pend.set(c + '/' + id, v); flush(c + '/' + id);
}
async function flush(k) {
  if (Store.busy.has(k) || Store.mode !== 'db') return;
  Store.busy.add(k); let tries = 0;
  const [c, id] = k.split('/');
  while (Store.pend.has(k)) {
    const v = Store.pend.get(k), ref = Store.db.collection(Store.base + c).doc(id);
    try { v ? await ref.set(v) : await ref.delete(); if (Store.pend.get(k) === v) Store.pend.delete(k); tries = 0; note(''); }
    catch (e) {
      if (['unavailable', 'resource_exhausted'].includes(e?.code) && ++tries < 5) { note('Gemmer igen om lidt …'); await new Promise(r => setTimeout(r, 1200 * tries + Math.random() * 800)); continue; }
      note(e?.code === 'quota_exceeded' ? 'Databasen er fuld. Slet noget, før du kan gemme mere.' : 'Den seneste ændring blev ikke gemt. Kopiér vigtig tekst, og åbn siden igen.'); break;
    }
  }
  Store.busy.delete(k);
}
const note = t => { if ($('#sync').textContent !== t) $('#sync').textContent = t; };

async function connect() {
  let db = null, id = null;
  try { const c = window.claude; if (c?.use) { const [d, u] = await Promise.all([c.use('db'), c.use('user')]); db = d; id = await u?.id(); } } catch { }
  if (!db || !id) {
    for (const c of COLS) try { S[c] = new Map(JSON.parse(localStorage.getItem('hugin:' + c) || '[]')); } catch { }
    Store.mode = 'local'; note('Uden forbindelse til databasen: alt gemmes kun i denne browser.');
    return true;
  }
  Object.assign(Store, { mode: 'db', db, base: `data/users/${id}/lists/` });
  const seen = new Set(), t = setTimeout(() => note('Kan ikke nå dine data endnu. Prøver stadig …'), 10000);
  await new Promise(go => COLS.forEach(c => db.collection(Store.base + c).onSnapshot(s => {
    const m = new Map(s.docs.map(d => [d.id, d.data()]));
    for (const [k, v] of Store.pend) { const [cc, i] = k.split('/'); if (cc === c) v ? m.set(i, v) : m.delete(i); }
    S[c] = m;
    if (!s.metadata.fromCache) { seen.add(c); if (seen.size === COLS.length) { clearTimeout(t); if ($('#sync').textContent.startsWith('Kan ikke')) note(''); go(); } }
    if (U.ready) later();
  }, e => { clearTimeout(t); note('Forbindelsen til dine data blev afbrudt. Åbn siden igen for at fortsætte.'); })));
  return true;
}

// --- tegning ---
const V = {}; // visninger: V.navn = () => html
const After = {}; // kaldes efter tegning
let tick = 0;
function later() { if (!tick) tick = setTimeout(() => { tick = 0; render(); }, 30); }
function render() {
  if (!U.ready) return;
  const v = $('#view');
  if (U.view === 'side' && $('#ed')?.dataset.id === U.arg && editorKeep()) return;
  const keep = {}, f = document.activeElement, foc = v.contains(f) && f.id ? [f.id, f.selectionStart, f.selectionEnd] : null;
  v.querySelectorAll('input[id],textarea[id]').forEach(e => { if (e.id !== 'ptitle') keep[e.id] = e.value; });
  const open = [...v.querySelectorAll('details[open][id]')].map(e => e.id), top = v.scrollTop, same = v.dataset.k === U.view + U.arg;
  v.innerHTML = (V[U.view] || V.hjem)(); v.dataset.k = U.view + U.arg;
  if (same) { for (const i in keep) { const e = document.getElementById(i); if (e) e.value = keep[i]; } open.forEach(i => { const e = document.getElementById(i); if (e) e.open = true; }); }
  v.scrollTop = same ? top : 0;
  After[U.view]?.();
  if (same && foc) { const e = document.getElementById(foc[0]); if (e) { e.focus({ preventScroll: true }); try { e.setSelectionRange(foc[1], foc[2]); } catch { } } }
  drawNav();
}
const NAV = [['hjem', 'Hjem'], ['kalender', 'Kalender'], ['opgaver', 'Opgaver'], ['filer', 'Filer'], ['maal', 'Mål'], ['traening', 'Træning'], ['mad', 'Mad']];
// Venstre blok: faner i grupper, der kan foldes sammen. Mapperne på øverste niveau er selv faner.
const NAVG = [['Overblik', ['hjem', 'kalender', 'opgaver']], ['Mine mapper', ['filer']], ['Sundhed og mål', ['traening', 'mad', 'maal']], ['System', ['kilder']]];
const small = matchMedia('(max-width:980px)');
const NP = { fold: {}, slim: false, open: false }; try { Object.assign(NP, JSON.parse(localStorage.getItem('hugin:nav') || '{}'), { open: false }); } catch { }
const saveNav = () => { try { localStorage.setItem('hugin:nav', JSON.stringify({ fold: NP.fold, slim: NP.slim })); } catch { } drawNav(); };
function drawNav() {
  const inFiles = U.view === 'side' || U.view === 'mappe', fid = U.view === 'mappe' ? U.arg : U.view === 'side' ? S.pages.get(U.arg)?.folder : '', root = fid ? pathOf(fid)[0]?.id : '';
  const cur = inFiles ? (root ? 'mappe-' + root : 'filer') : U.view, slim = small.matches ? !NP.open : NP.slim, names = Object.fromEntries([...NAV, ['kilder', 'Kilder'], ['filer', 'Alle filer']]);
  document.body.classList.toggle('slim', slim); document.body.classList.toggle('wide', small.matches && NP.open);
  const tab = (h, n, i) => `<a href="#${h}" title="${esc(n)}" aria-label="${esc(n)}" ${h === cur ? 'class="on" aria-current="page"' : ''}>${i}<span>${esc(n)}</span></a>`;
  const nav = $('#nav'), y = nav.scrollTop, f = nav.contains(document.activeElement) ? document.activeElement.id : '';
  nav.innerHTML = `<button class="top" id="navtop" data-act="navtoggle" aria-expanded="${!slim}" aria-label="${slim ? 'Vis fanenavne' : 'Skjul fanenavne'}"><svg class="raven" viewBox="0 0 32 32" aria-hidden="true"><path d="M3 15 14 7l9 1 6 5-7 1-2 7-7 6 1-7-7 3 3-7z"/><circle cx="21" cy="11" r="1.3"/></svg><span>Hugin</span></button>` + NAVG.map(([g, t], i) => {
    const shut = NP.fold[g] && !slim;
    return `<div class="grp"><button class="gh" id="navg${i}" data-act="navfold" data-id="${g}" aria-expanded="${!shut}" ${slim ? 'tabindex="-1" aria-hidden="true"' : ''}><span>${g}</span>${ic('h')}</button>` + (shut ? '' : t.map(k => tab(k, names[k], ic(k))).join('') + (k => k ? kids('').map(x => tab('mappe-' + x.id, x.name, areaCls(x.area) ? `<span class="dot ${x.area}" aria-hidden="true"></span>` : ic('filer'))).join('') + `<button class="add" data-act="new" data-k="folder">${ic('plus')}<span>Ny mappe</span></button>` : '')(t[0] === 'filer')) + '</div>';
  }).join('');
  nav.scrollTop = y; if (f) document.getElementById(f)?.focus({ preventScroll: true });
}
small.addEventListener('change', () => { NP.open = false; drawNav(); });
function route() {
  const h = location.hash.slice(1), m = /^(side|mappe)-([a-z0-9]+)$/.exec(h);
  if (U.view === 'side') saveEditor(true);
  NP.open = false;
  [U.view, U.arg] = m ? [m[1], m[2]] : V[h] && h !== 'side' && h !== 'mappe' ? [h, ''] : ['hjem', ''];
  render();
}
const goto = h => { if (location.hash.slice(1) === h) route(); else location.hash = h; };

let toastT;
function toast(msg, undo) {
  const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button>Fortryd</button>' : ''}`; t.hidden = false;
  if (undo) t.querySelector('button').onclick = () => { undo(); t.hidden = true; };
  clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, undo ? 7000 : 3500);
}

// --- dialoger ---
// Forms[navn] = {title, fields(d), save(vals,id), col, make()}  eller {html(id)}
const Forms = {}; let D = null;
function openForm(kind, id = '', ctx = {}, vals) {
  const F = Forms[kind], d = $('#dlg'); D = { kind, id, ctx };
  const item = id && F.col ? { ...S[F.col].get(id) } : { ...F.make?.(), ...ctx };
  const title = typeof F.title === 'function' ? F.title(id, ctx) : F.title;
  const head = `<div class="dh"><h2>${esc(title)}</h2><button class="ib" type="button" data-act="dlgclose" aria-label="Luk">${ic('x')}</button></div>`;
  if (F.html) d.innerHTML = head + F.html(id, ctx);
  else {
    const fld = f => {
      const [k, l, t = 'text', o = {}] = f, v = vals?.[k] ?? item[k] ?? '', i = `f-${k}`, a = `id="${i}" name="${k}" ${o.req ? 'required' : ''} ${o.ph ? `placeholder="${esc(o.ph)}"` : ''}`;
      if (t === 'area') return `<label>${l}<textarea ${a} rows="${o.rows || 4}">${esc(v)}</textarea></label>`;
      if (t === 'select') return `<label>${l}<select ${a}>${o.opts.map(([x, n]) => `<option value="${esc(x)}" ${String(v) === String(x) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
      return `<label>${l}<input type="${t}" ${a} ${t === 'number' ? 'step="any" inputmode="decimal"' : ''} value="${esc(v)}"></label>`;
    };
    d.innerHTML = head + `<form id="dform">${F.fields(item, id).map(r => Array.isArray(r[0]) ? `<div class="two">${r.map(fld).join('')}</div>` : fld(r)).join('')}<p class="warn" id="ferr" hidden></p><div class="row"><button class="b pri">${esc(F.ok || 'Gem')}</button>${id && F.col ? `<button type="button" class="b bad" data-act="dlgdel">${ic('slet')}Slet</button>` : ''}</div></form>`;
  }
  if (!d.open) d.showModal();
  F.after?.(d);
  if (!F.html && !vals && matchMedia('(min-width:641px)').matches) d.querySelector('form input,form textarea')?.focus();
}
const closeDlg = () => { D = null; $('#dlg').close(); };
const formVals = () => Object.fromEntries(new FormData($('#dform')));
function saveForm() {
  const F = Forms[D.kind], v = formVals(), id = D.id;
  for (const k in v) if (typeof v[k] === 'string') v[k] = v[k].trim();
  const err = F.check?.(v); if (err) { $('#ferr').textContent = err; $('#ferr').hidden = false; return; }
  const c = D.ctx; closeDlg();
  if (F.save) F.save(v, id, c); else { put(F.col, id || uid(), { ...(id ? S[F.col].get(id) : { ...F.make?.(), at: Date.now() }), ...v }); toast('Gemt'); }
}

// --- opgaver ---
Forms.task = {
  title: id => id ? 'Ret opgave' : 'Ny opgave', col: 'tasks', make: () => ({ area: 'arbejde', prio: '2', done: false }),
  fields: () => [['title', 'Opgave', 'text', { req: 1 }], [['due', 'Dato', 'date'], ['time', 'Tidspunkt', 'time']], [['area', 'Område', 'select', { opts: areaOpts }], ['prio', 'Prioritet', 'select', { opts: [['1', 'Høj'], ['2', 'Normal'], ['3', 'Lav']] }]], ['note', 'Note', 'area', { rows: 3 }]]
};
const chk = (act, id, on, l = 'Færdig') => `<button class="chk ${on ? 'on' : ''}" data-act="${act}" data-id="${esc(id)}" role="checkbox" aria-checked="${!!on}" aria-label="${esc(l)}"><i>${ic('ok')}</i></button>`;
const taskRow = t => `<li class="it ${t.done ? 'done' : ''} ${areaCls(t.area)}">${chk('taskdone', t.id, t.done, 'Færdig: ' + t.title)}<button class="t" data-act="edit" data-k="task" data-id="${t.id}">${esc(t.title)}<small>${[t.due && `<span class="${!t.done && t.due < today() ? 'warn' : ''}">${when(t.due)}${t.time ? ' kl. ' + esc(t.time) : ''}</span>`, areaName(t.area), t.prio === '1' && 'Høj prioritet'].filter(Boolean).join(' · ')}</small></button><span class="dot"></span></li>`;
const byDue = (a, b) => (a.due || '9').localeCompare(b.due || '9') || (a.time || '99').localeCompare(b.time || '99') || a.prio - b.prio;
V.opgaver = () => {
  const all = list('tasks').filter(t => !U.taskArea || t.area === U.taskArea).sort(byDue), n = today(), o = all.filter(t => !t.done);
  const g = [['Overskredet', o.filter(t => t.due && t.due < n)], ['I dag', o.filter(t => t.due === n)], ['Kommende', o.filter(t => t.due > n)], ['Uden dato', o.filter(t => !t.due)]];
  const fin = all.filter(t => t.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0)).slice(0, 50);
  return `<div class="head"><h1>Opgaver</h1><button class="b pri" data-act="new" data-k="task">${ic('plus')}Ny opgave</button></div>
  <form class="row" data-form="quicktask" style="margin-bottom:14px"><input class="f" id="qt" style="flex:1 1 220px;margin:0" placeholder="Hurtig opgave til i dag" aria-label="Hurtig opgave"><button class="b">Tilføj</button></form>
  <div class="chips" style="margin-bottom:22px">${[['', 'Alle'], ...AREAS].map(([k, n]) => `<button data-act="taskarea" data-id="${k}" class="${k}" aria-pressed="${U.taskArea === k}">${k ? '<span class="dot"></span>' : ''}${n}</button>`).join('')}</div>
  ${o.length ? `<div class="goals">${g.filter(x => x[1].length).map(([t, l]) => `<section class="sec"><div class="sh"><h2>${t}</h2><span class="dim num">${l.length}</span></div><ul>${l.map(taskRow).join('')}</ul></section>`).join('')}</div>` : '<p class="empty">Ingen åbne opgaver her. Skriv en ovenfor, eller bed Hugin om at lægge en plan for ugen.</p>'}
  ${fin.length ? `<details id="fin"><summary>Færdige (${fin.length})</summary><ul>${fin.map(taskRow).join('')}</ul></details>` : ''}`;
};

// --- handlinger (delegeret) ---
const Act = {
  navtoggle: () => { if (small.matches) { NP.open = !NP.open; drawNav(); } else { NP.slim = !NP.slim; saveNav(); } },
  navfold: e => { NP.fold[e.dataset.id] = !NP.fold[e.dataset.id]; saveNav(); },
  new: e => openForm(e.dataset.k, '', JSON.parse(e.dataset.ctx || '{}')), edit: e => openForm(e.dataset.k, e.dataset.id),
  dlgclose: closeDlg, dlgdel: () => { const F = Forms[D.kind], id = D.id; closeDlg(); (F.remove || (i => del(F.col, i, 'Slettet')))(id); },
  taskdone: e => { const t = S.tasks.get(e.dataset.id); if (t) patch('tasks', e.dataset.id, { done: !t.done, doneAt: t.done ? null : Date.now() }); },
  taskarea: e => { U.taskArea = e.dataset.id; render(); }, go: e => goto(e.dataset.id)
};
const Submit = {
  quicktask: f => { const i = f.querySelector('input'), t = i.value.trim(); if (!t) return; i.value = ''; put('tasks', uid(), { title: t, due: today(), time: '', area: U.taskArea || 'arbejde', prio: '2', note: '', done: false, at: Date.now() }); }
};
