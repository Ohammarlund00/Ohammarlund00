// Forsiden: "Lige nu" med det næste, du skal, og dagens tidslinje.
function nowMin() { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
const span = m => { const h = Math.floor(m / 60), r = m % 60; return h ? `${h} t${r ? ` ${r} min` : ''}` : `${r} min`; };
// Første ledige tid på mindst en halv time mellem nu og kl. 22
function freeTime(ev, m) {
  let t = Math.max(m, 420);
  for (const e of ev) { if (e.s - t >= 30) return [t, Math.min(e.s, 1320)]; t = Math.max(t, e.e || e.s + 30); }
  return 1320 - t >= 30 ? [t, 1320] : null;
}
function nowBox(ev, tomorrow, m, due) {
  const timed = ev.filter(e => e.s != null), cur = timed.filter(e => e.s <= m && e.e > m).sort((a, b) => a.e - b.e)[0], nx = timed.find(e => e.s > m), tm = tomorrow.find(e => e.s != null);
  const at = e => `kl. ${hm(e.s)}${e.e ? '–' + hm(e.e) : ''}${e.sub ? ' · ' + esc(e.sub) : ''}`, link = e => `<button class="lnk" ${evAttr(e)}>${esc(e.t)}</button>`;
  const big = cur || nx, [lab, count] = cur ? ['Lige nu', `slutter om ${span(cur.e - m)}`] : nx ? ['Næste', `om ${span(nx.s - m)}`] : ['Lige nu', ''];
  const free = freeTime(timed, m), H = Math.min(6, Math.floor((timed[0]?.s ?? 360) / 60), Math.floor(m / 60)) * 60, x = t => ((Math.min(t, 1440) - H) / (1440 - H) * 100).toFixed(2);
  const facts = [cur && nx && `Derefter ${link(nx)} kl. ${hm(nx.s)}`, !nx && tm && `I morgen: ${link(tm)} kl. ${hm(tm.s)}`, free && (nx || cur) && (free[0] <= m ? `Du har fri nu og til ${hm(free[1])}` : `Næste ledige tid er ${hm(free[0])}–${hm(free[1])}`), due && `<a href="#opgaver">${due} ${due === 1 ? 'opgave' : 'opgaver'} til i dag</a>`].filter(Boolean);
  return `<section class="box now"><p class="nl"><span>${lab}</span><span class="dim">${cap(fmt(today(), { weekday: 'long', day: 'numeric', month: 'long' }))}</span></p>
  <h1>${big ? `<button ${evAttr(big)}>${esc(big.t)}</button>` : 'Fri resten af dagen'}${count ? ` <em class="num">${count}</em>` : ''}</h1>${big ? `<p class="dim num">${at(big)}</p>` : ''}
  <div class="tl" role="group" aria-label="Dagens tidslinje"><div class="tr0"><i class="gone" style="width:${x(m)}%"></i>${lanes(timed).map(e => `<button class="${areaCls(e.area)} ${e.e2 <= m ? 'past' : ''}" ${evAttr(e)} aria-label="${esc(e.t)} ${esc(at(e))}" data-tip="${esc(e.t + '\nkl. ' + hm(e.s) + (e.e ? '–' + hm(e.e) : ''))}" style="left:${x(e.s)}%;width:${x(e.e2) - x(e.s)}%;top:${e.c / e.n * 100}%;height:${100 / e.n}%">${e.e2 - e.s >= 120 && e.n < 3 ? `<span>${esc(e.t)}</span>` : ''}</button>`).join('')}<b style="left:${x(m)}%"></b></div>
  <div class="hr num" aria-hidden="true">${Array.from({ length: 8 }, (_, i) => i * 180).filter(t => t >= H).map(t => `<span style="left:${x(t)}%">${p2(t / 60)}</span>`).join('')}</div></div>
  ${facts.length ? `<ul class="facts">${facts.map(f => `<li>${f}</li>`).join('')}</ul>` : ''}
  <div class="row"><button class="b pri ai" data-act="brief">Giv mig dagens briefing</button><button class="b" data-act="new" data-k="event">Begivenhed</button><button class="b" data-act="new" data-k="task">Opgave</button><button class="b" data-act="new" data-k="page">Side</button></div></section>`;
}
V.hjem = () => {
  const n = today(), T = list('tasks').filter(t => !t.done).sort(byDue), due = T.filter(t => t.due && t.due <= n), all = agenda(n, add(n, 1)), ev = all.filter(e => e.d === n);
  loadExt(add(n, -30), add(n, 60));
  const wk = G.acts ? sumActs(monday(n), () => 1, 'sec') / 3600 : null, din = S.plan.get(n)?.aften;
  return `<div class="home">${nowBox(ev, all.filter(e => e.d > n), nowMin(), due.length)}
  <div class="read box"><button data-act="go" data-id="traening"><strong class="num">${G.ready?.score ?? '–'}</strong><span>Parathed</span></button><button data-act="go" data-id="traening"><strong class="num">${G.sleep?.date === n ? nf(G.sleep.sleep_seconds / 3600) + ' t' : '–'}</strong><span>Søvn i nat</span></button><button data-act="go" data-id="traening"><strong class="num">${wk != null ? nf(wk) + ' t' : '–'}</strong><span>Trænet i ugen</span></button><button data-act="go" data-id="mad"><strong style="${din ? 'font-size:20px;line-height:35px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' : ''}">${din ? esc(mealName(din)) : '–'}</strong><span>Aftensmad</span></button></div>
  <div class="cols"><section class="sec"><div class="sh"><h2>I dag</h2><button class="ib" data-act="go" data-id="kalender" aria-label="Åbn kalender">${ic('h')}</button></div>${ev.length ? `<ul>${ev.slice(0, 8).map(evRow).join('')}</ul>` : '<p class="dim">Kalenderen er tom i dag.</p>'}</section>
  <section class="sec"><div class="sh"><h2>Opgaver</h2><button class="ib" data-act="go" data-id="opgaver" aria-label="Alle opgaver">${ic('h')}</button></div>${T.length ? `<ul>${T.slice(0, 6).map(taskRow).join('')}</ul>` : '<p class="dim">Ingen åbne opgaver.</p>'}</section>
  <section class="sec"><div class="sh"><h2>Mål</h2><button class="ib" data-act="go" data-id="maal" aria-label="Alle mål">${ic('h')}</button></div>${S.goals.size ? goalsSorted().slice(0, 4).map(g => `<button class="it ${areaCls(g.area)}" data-act="edit" data-k="goal" data-id="${g.id}"><span class="t">${esc(g.title)}<span class="meter" style="display:block;margin-top:8px"><i style="width:${gpct(g)}%;background:var(--c)"></i></span></span><span class="num">${nf(gpct(g), 0)} %</span></button>`).join('') : '<button class="b" data-act="new" data-k="goal">Sæt dit første mål</button>'}</section>
  <section class="sec"><div class="sh"><h2>Seneste sider</h2><button class="ib" data-act="go" data-id="filer" aria-label="Alle filer">${ic('h')}</button></div>${S.pages.size ? `<ul>${list('pages').sort((a, b) => b.upd - a.upd).slice(0, 5).map(pageRow).join('')}</ul>` : '<p class="dim">Ingen sider endnu.</p>'}</section></div></div>`;
};
