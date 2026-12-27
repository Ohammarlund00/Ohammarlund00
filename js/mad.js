// Opskrifter, madplan og indkøbsliste.
const mealName = m => m.r && S.recipes.has(m.r) ? S.recipes.get(m.r).title : m.t || 'Slettet ret';
const lines = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
const FR = { '½': .5, '¼': .25, '¾': .75, '⅓': 1 / 3, '⅔': 2 / 3 };
function ingr(l) { const m = /^(?:(\d+)\s+(\d)\/(\d)|(\d+)\/(\d+)|(\d+(?:[.,]\d+)?)?\s*([½¼¾⅓⅔])|(\d+(?:[.,]\d+)?))\s*(?:(kg|g|l|dl|cl|ml|stk\.?|tsk\.?|spsk\.?|fed|dåser?|pk\.?|bdt\.?|knsp\.?)(?=\s|$))?\s*(.*)$/i.exec(l); if (!m || !m[10]) return { n: l }; const q = m[1] ? +m[1] + m[2] / m[3] : m[4] ? m[4] / m[5] : m[7] ? (parseFloat((m[6] || '0').replace(',', '.')) + FR[m[7]]) : parseFloat(m[8].replace(',', '.')); return { q, u: (m[9] || '').toLowerCase().replace('.', '').replace('dåser', 'dåse'), n: m[10] }; }
const ishow = (i, k = 1) => i.q ? `${nf(i.q * k, 2)} ${i.u ? i.u + ' ' : ''}${i.n}` : i.n;
Forms.recipe = {
  title: id => id ? 'Ret opskrift' : 'Ny opskrift', col: 'recipes', make: () => ({ serv: '2' }),
  fields: () => [['title', 'Navn', 'text', { req: 1 }], [['serv', 'Portioner', 'number', { req: 1 }], ['time', 'Minutter', 'number'], ['tag', 'Type', 'text', { ph: 'Aftensmad, vegetar' }]], ['ing', 'Ingredienser, én pr. linje', 'area', { rows: 7, ph: '400 g kylling\n2 dl ris\n1 løg' }], ['steps', 'Fremgangsmåde, ét trin pr. linje', 'area', { rows: 6 }]]
};
Forms.rview = {
  title: (_, c) => S.recipes.get(c.r)?.title || '', html: (_, c) => { const r = S.recipes.get(c.r), n = c.n || +r.serv || 2, k = n / (+r.serv || 2); return `<div class="stackd"><p class="dim">${[r.time && r.time + ' min', r.tag].filter(Boolean).map(esc).join(' · ')}</p><div class="row"><button class="b" data-act="rserv" data-id="-1" aria-label="Færre portioner">−</button><span class="num">${n} portioner</span><button class="b" data-act="rserv" data-id="1" aria-label="Flere portioner">+</button></div><h3>Ingredienser</h3><ul>${lines(r.ing).map(l => `<li class="it" style="min-height:38px">${esc(ishow(ingr(l), k))}</li>`).join('')}</ul><h3>Sådan gør du</h3><ol>${lines(r.steps).map((s, i) => `<li class="it" style="align-items:flex-start"><span style="color:var(--ice);width:22px">${i + 1}</span><span class="t">${esc(s.replace(/^\d+[.)]\s*/, ''))}</span></li>`).join('')}</ol><div class="row"><button class="b pri" data-act="new" data-k="meal" data-ctx="${esc(JSON.stringify({ r: c.r, n, d: today(), m: 'aften' }))}">Læg i madplan</button><button class="b" data-act="edit" data-k="recipe" data-id="${c.r}">Ret</button></div></div>`; }
};
Forms.meal = {
  title: 'Måltid', make: () => ({ d: today(), m: 'aften', n: '2' }), fields: d => [[['d', 'Dag', 'date', { req: 1 }], ['m', 'Måltid', 'select', { opts: MEALS.map(m => [m[0], m[1]]) }]], ['r', 'Opskrift', 'select', { opts: [['', 'Skriv selv'], ...list('recipes').sort((a, b) => a.title.localeCompare(b.title, 'da')).map(r => [r.id, r.title])] }], [['t', 'Eller fri tekst', 'text', { ph: 'Rester, ude at spise' }], ['n', 'Portioner', 'number']]],
  check: v => v.r || v.t ? '' : 'Vælg en opskrift, eller skriv hvad I skal have.', save: v => { patch('plan', v.d, { [v.m]: { r: v.r, t: v.r ? '' : v.t, n: +v.n || 2 } }); toast('Lagt i madplanen'); }
};
Forms.mealv = { title: (_, c) => c.t, html: (_, c) => `<div class="row">${c.r ? `<button class="b pri" data-act="rview" data-id="${c.r}" data-n="${c.n}">Se opskrift</button>` : ''}<button class="b" data-act="new" data-k="meal" data-ctx="${esc(JSON.stringify(c))}">Skift</button><button class="b bad" data-act="mealdel" data-id="${c.d}|${c.m}">Fjern</button></div>` };
Object.assign(Act, {
  rview: e => openForm('rview', '', { r: e.dataset.id, n: +e.dataset.n || 0 }), rserv: e => { const c = D.ctx, n = c.n || +S.recipes.get(c.r).serv || 2; openForm('rview', '', { ...c, n: Math.max(1, n + +e.dataset.id) }); },
  meal: e => { const [d, m] = e.dataset.id.split('|'), x = S.plan.get(d)?.[m]; x ? openForm('mealv', '', { ...x, r: S.recipes.has(x.r) ? x.r : '', d, m, t: mealName(x) }) : openForm('meal', '', { d, m }); },
  mealdel: e => { const [d, m] = e.dataset.id.split('|'), old = S.plan.get(d); closeDlg(); const { [m]: _, ...r } = old; put('plan', d, r); toast('Fjernet', () => put('plan', d, old)); },
  weekmove: e => { U.week = +e.dataset.id ? add(U.week, 7 * e.dataset.id) : monday(today()); render(); },
  shop: e => { const w = S.shop.get(U.week) || {}, c = { ...w.c }, k = e.dataset.id; c[k] ? delete c[k] : c[k] = 1; put('shop', U.week, { ...w, c }); },
  shopdel: e => { const w = S.shop.get(U.week); put('shop', U.week, { ...w, x: (w.x || []).filter(t => t !== e.dataset.id) }); },
  shopcopy: () => navigator.clipboard.writeText(shopList().filter(i => !i.on).map(i => i.t).join('\n')).then(() => toast('Listen er kopieret'), () => toast('Browseren gav ikke lov til at kopiere.'))
});
Submit.shopadd = f => { const i = f.querySelector('input'), t = i.value.trim(); if (!t) return; i.value = ''; const w = S.shop.get(U.week) || {}; if (!(w.x || []).includes(t)) put('shop', U.week, { ...w, x: [...(w.x || []), t] }); };
function shopList() {
  const m = new Map(), w = S.shop.get(U.week) || {};
  for (let i = 0; i < 7; i++) { const p = S.plan.get(add(U.week, i)); if (p) for (const [k] of MEALS) { const r = p[k]?.r && S.recipes.get(p[k].r); if (r) for (const l of lines(r.ing)) { const g = ingr(l), key = g.n.toLowerCase() + '|' + (g.u || ''), o = m.get(key) || { ...g, q: 0 }; o.q += (g.q || 0) * (p[k].n || +r.serv || 2) / (+r.serv || 2); m.set(key, o); } } }
  return [...[...m].map(([k, i]) => ({ k, t: ishow(i) })).sort((a, b) => a.k.localeCompare(b.k, 'da')), ...(w.x || []).map(t => ({ k: 'x:' + t, t, own: 1 }))].map(i => ({ ...i, on: !!w.c?.[i.k] }));
}
V.mad = () => {
  const L = shopList(), rs = list('recipes').sort((a, b) => a.title.localeCompare(b.title, 'da'));
  return `<div class="head"><h1>Madplan, uge ${weekNo(U.week)}</h1><span class="stepr"><button class="ib" data-act="weekmove" data-id="-1" aria-label="Forrige uge">${ic('v')}</button><button class="b" data-act="weekmove" data-id="0">Denne uge</button><button class="ib" data-act="weekmove" data-id="1" aria-label="Næste uge">${ic('h')}</button></span><button class="b ai" data-act="aiplan">Foreslå madplan</button></div>
  <div class="plan">${WD.map((n, i) => { const d = add(U.week, i), p = S.plan.get(d) || {}; return `<section class="${d === today() ? 'today' : ''}"><h3>${cap(n)} ${+d.slice(8)}.</h3>${MEALS.map(([k, l]) => `<button class="m" data-act="meal" data-id="${d}|${k}"><small>${l}</small>${p[k] ? esc(mealName(p[k])) : '<span class="add">Tilføj</span>'}</button>`).join('')}</section>`; }).join('')}</div>
  <div class="food"><section class="sec"><div class="sh"><h2>Opskrifter</h2><button class="b" data-act="new" data-k="recipe">${ic('plus')}Ny</button></div>${rs.length ? `<ul>${rs.map(r => `<li><button class="it" data-act="rview" data-id="${r.id}"><span class="t">${esc(r.title)}<small>${[r.time && r.time + ' min', r.serv + ' portioner', r.tag].filter(Boolean).map(esc).join(' · ')}</small></span>${ic('h')}</button></li>`).join('')}</ul>` : '<p class="empty">Ingen opskrifter endnu. Skriv din første ind, eller skriv til Hugin foroven: "Lav en opskrift på lasagne til fire".</p>'}</section>
  <section class="sec"><div class="sh"><h2>Indkøbsliste</h2>${L.length ? '<button class="b" data-act="shopcopy">Kopiér</button>' : ''}</div><form class="row" data-form="shopadd"><input class="f" id="sa" style="flex:1;margin:0" placeholder="Tilføj vare" aria-label="Tilføj vare"><button class="b">Tilføj</button></form>${L.length ? `<ul style="margin-top:8px">${L.sort((a, b) => a.on - b.on).map(i => `<li class="it ${i.on ? 'done' : ''}">${chk('shop', i.k, i.on, 'Købt: ' + i.t)}<span class="t">${esc(i.t)}</span>${i.own ? `<button class="ib" data-act="shopdel" data-id="${esc(i.t)}" aria-label="Fjern ${esc(i.t)}">${ic('x')}</button>` : ''}</li>`).join('')}</ul>` : '<p class="empty">Listen fylder sig selv, når du lægger opskrifter i ugens madplan.</p>'}</section></div>`;
};
