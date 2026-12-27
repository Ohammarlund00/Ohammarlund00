// Forsiden: døgnskiven og dagens overblik.
const pol = (r, m) => { const a = (m / 1440 * 360 - 90) * Math.PI / 180; return [200 + r * Math.cos(a), 200 + r * Math.sin(a)].map(x => x.toFixed(2)); };
const arc = (r, a, b) => { const [x, y] = pol(r, a), [p, q] = pol(r, b); return `M${x} ${y}A${r} ${r} 0 ${b - a > 720 ? 1 : 0} 1 ${p} ${q}`; };
function dial(ev) {
  const n = new Date(), m = n.getHours() * 60 + n.getMinutes(), timed = lanes(ev.filter(e => e.s != null)), [hx, hy] = pol(172, m), [ix, iy] = pol(112, m);
  return `<div class="dial"><svg class="d" viewBox="0 0 400 400" role="group" aria-label="Døgnskive med dagens planer">
  <defs><radialGradient id="glo"><stop offset="0" stop-color="#7a1119" stop-opacity=".75"/><stop offset=".62" stop-color="#2a0a0d" stop-opacity=".5"/><stop offset="1" stop-color="#070708" stop-opacity="0"/></radialGradient></defs>
  <circle cx="200" cy="200" r="200" fill="url(#glo)"/>
  <path d="${arc(150, 0, m || 1)}" fill="none" stroke="#3d0f14" stroke-width="44"/>
  <g stroke="#8a4148">${Array.from({ length: 96 }, (_, i) => { const [a, b] = pol(174, i * 15), [c, d] = pol(i % 4 ? 178 : 184, i * 15); return `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke-width="${i % 4 ? .7 : 1.6}"/>`; }).join('')}</g>
  ${[0, 3, 6, 9, 12, 15, 18, 21].map(h => { const [x, y] = pol(194, h * 60); return `<text x="${x}" y="${y}">${p2(h)}</text>`; }).join('')}
  <circle cx="200" cy="200" r="172" fill="none" stroke="#4a2026"/><circle cx="200" cy="200" r="128" fill="none" stroke="#4a2026"/>
  <circle class="spin" cx="200" cy="200" r="118" fill="none" stroke="var(--red)" stroke-opacity=".7" stroke-width="2" stroke-dasharray="90 24 8 24 200 60"/>
  <circle class="spin r" cx="200" cy="200" r="109" fill="none" stroke="var(--red)" stroke-opacity=".35" stroke-width="5" stroke-dasharray="2 7"/>
  ${timed.map(e => { const w = Math.min(34 / e.n, 26), r = 166 - (e.c + .5) * 34 / e.n; return `<path class="a ${areaCls(e.area)}" ${evAttr(e)} tabindex="0" role="button" aria-label="${esc(e.t)} kl. ${hm(e.s)}" data-tip="${esc(e.t + '\nkl. ' + hm(e.s))}" d="${arc(r, e.s, Math.min(1439, Math.max(e.e2, e.s + 20)))}" fill="none" stroke="var(--c)" stroke-width="${w - 2}"/>`; }).join('')}
  <line x1="${ix}" y1="${iy}" x2="${hx}" y2="${hy}" stroke="var(--warn)" stroke-width="2.5"/><circle cx="${hx}" cy="${hy}" r="4.5" fill="var(--warn)"/>
  <text class="clock num" x="200" y="190">${hm(m)}</text><text class="sub" x="200" y="230">${esc(cap(fmt(today(), { weekday: 'long' })))}</text><text class="sub" x="200" y="250">${esc(fmt(today(), { day: 'numeric', month: 'long' }))}</text></svg></div>`;
}
V.hjem = () => {
  const n = today(), ev = agenda(n, n), T = list('tasks').filter(t => !t.done).sort(byDue), due = T.filter(t => t.due && t.due <= n), now = new Date(), m = now.getHours() * 60 + now.getMinutes(), nx = ev.find(e => e.s != null && e.s > m), h = now.getHours();
  loadExt(add(n, -30), add(n, 60));
  const wk = G.acts ? sumActs(monday(n), () => 1, 'sec') / 3600 : null, din = S.plan.get(n)?.aften;
  return `<div class="home">${dial(ev)}<div><h1>${h < 5 ? 'God nat' : h < 10 ? 'Godmorgen' : h < 18 ? 'Goddag' : 'Godaften'}</h1><p style="font-size:19px;margin:12px 0 20px;max-width:44ch">${nx ? `Næste er ${esc(nx.t)} kl. ${hm(nx.s)}.` : 'Resten af dagen er fri i kalenderen.'} ${due.length ? `Du har ${due.length} ${due.length === 1 ? 'opgave' : 'opgaver'} til i dag.` : 'Ingen opgaver venter.'}</p>
  <div class="row" style="margin-bottom:22px"><button class="b pri ai" data-act="brief">Giv mig dagens briefing</button><button class="b" data-act="new" data-k="event">Begivenhed</button><button class="b" data-act="new" data-k="task">Opgave</button><button class="b" data-act="new" data-k="page">Side</button></div>
  <section class="sec"><div class="sh"><h2>I dag</h2><button class="ib" data-act="go" data-id="kalender" aria-label="Åbn kalender">${ic('h')}</button></div>${ev.length ? `<ul>${ev.slice(0, 8).map(evRow).join('')}</ul>` : '<p class="dim">Kalenderen er tom i dag.</p>'}</section></div>
  <div class="read"><button data-act="go" data-id="traening"><strong class="num">${G.ready?.score ?? '–'}</strong><span>Parathed</span></button><button data-act="go" data-id="traening"><strong class="num">${G.sleep?.date === n ? nf(G.sleep.sleep_seconds / 3600) + ' t' : '–'}</strong><span>Søvn i nat</span></button><button data-act="go" data-id="traening"><strong class="num">${wk != null ? nf(wk) + ' t' : '–'}</strong><span>Trænet i ugen</span></button><button data-act="go" data-id="mad"><strong style="${din ? 'font-size:20px;line-height:35px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' : ''}">${din ? esc(mealName(din)) : '–'}</strong><span>Aftensmad</span></button></div>
  <div class="cols"><section class="sec"><div class="sh"><h2>Opgaver</h2><button class="ib" data-act="go" data-id="opgaver" aria-label="Alle opgaver">${ic('h')}</button></div>${T.length ? `<ul>${T.slice(0, 6).map(taskRow).join('')}</ul>` : '<p class="dim">Ingen åbne opgaver.</p>'}</section>
  <section class="sec"><div class="sh"><h2>Mål</h2><button class="ib" data-act="go" data-id="maal" aria-label="Alle mål">${ic('h')}</button></div>${S.goals.size ? goalsSorted().slice(0, 4).map(g => `<button class="it ${areaCls(g.area)}" data-act="edit" data-k="goal" data-id="${g.id}"><span class="t">${esc(g.title)}<span class="meter" style="display:block;margin-top:8px"><i style="width:${gpct(g)}%;background:var(--c)"></i></span></span><span class="num">${nf(gpct(g), 0)} %</span></button>`).join('') : '<button class="b" data-act="new" data-k="goal">Sæt dit første mål</button>'}</section>
  <section class="sec"><div class="sh"><h2>Seneste sider</h2><button class="ib" data-act="go" data-id="filer" aria-label="Alle filer">${ic('h')}</button></div>${S.pages.size ? `<ul>${list('pages').sort((a, b) => b.upd - a.upd).slice(0, 5).map(pageRow).join('')}</ul>` : '<p class="dim">Ingen sider endnu.</p>'}</section></div></div>`;
};
