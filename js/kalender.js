// Kalender: egne begivenheder + opgaver, mål, måltider, træning og eksterne kalendere.
const EXT = {}; // kilde -> {st:'ok'|'wait'|'err', msg, ev:[], from, to}
const SRC = {
  google: { n: 'Google Kalender', server: 'Google Calendar', how: 'Forbind "Google Calendar" under Connectors i Claude, og tryk så Slå til her. Alle dine kalendere vises.' },
  outlook: { n: 'Outlook', server: 'Microsoft 365', how: 'Forbind "Microsoft 365" under Connectors i Claude. Den er lavet til arbejds- og skolekonti. Har du en privat Outlook, kan du hente en kalenderfil og importere den nedenfor.' },
  apple: { n: 'Apple Kalender', server: 'athletedata', how: 'Læses fra din iPhone gennem athletedata. Det kræver et aktivt abonnement eller prøveperiode hos dem, og kun de næste 14 dage er med.' }
};
Forms.event = {
  title: id => id ? 'Ret begivenhed' : 'Ny begivenhed', col: 'events', make: () => ({ date: today(), start: '', end: '', area: 'fritid', rep: '' }),
  fields: () => [['title', 'Titel', 'text', { req: 1 }], [['date', 'Dato', 'date', { req: 1 }], ['start', 'Fra', 'time'], ['end', 'Til', 'time']], [['area', 'Område', 'select', { opts: areaOpts }], ['rep', 'Gentag', 'select', { opts: [['', 'Aldrig'], ['d', 'Hver dag'], ['h', 'Hverdage'], ['w', 'Hver uge'], ['2w', 'Hver anden uge'], ['m', 'Hver måned'], ['y', 'Hvert år']] }], ['until', 'Gentag til', 'date']], ['place', 'Sted'], ['note', 'Note', 'area', { rows: 3 }]],
  check: v => v.start && v.end && v.end <= v.start ? 'Sluttidspunktet skal ligge efter starten.' : ''
};
function repeats(e, d) {
  if (d < e.date || (e.until && d > e.until)) return false; if (d === e.date) return true;
  const a = day(e.date), b = day(d), n = diff(e.date, d);
  const last = new Date(b.getFullYear(), b.getMonth() + 1, 0).getDate(), sameDay = b.getDate() === Math.min(a.getDate(), last);
  switch (e.rep) { case 'd': return true; case 'h': return b.getDay() % 6 !== 0; case 'w': return n % 7 === 0; case '2w': return n % 14 === 0; case 'm': return sameDay; case 'y': return sameDay && a.getMonth() === b.getMonth(); }
  return false;
}
const MEALS = [['morgen', 'Morgen', 450], ['frokost', 'Frokost', 720], ['aften', 'Aften', 1080]];
// Alt der sker i perioden, dag for dag
function agenda(from, to) {
  const out = [], push = o => { if (o.d >= from && o.d <= to && !U.hide[o.area]) out.push(o); };
  for (const e of list('events')) for (let d = from < e.date ? e.date : from; d <= to; d = add(d, 1)) { if (repeats(e, d)) push({ d, s: mins(e.start), e: mins(e.end), t: e.title, area: e.area, k: 'event', id: e.id, sub: e.place, drag: !e.rep }); if (!e.rep) break; }
  for (const t of list('tasks')) if (t.due && !t.done) push({ d: t.due, s: mins(t.time), t: t.title, area: t.area, k: 'task', id: t.id, sub: 'Opgave', drag: true });
  for (const g of list('goals')) if (g.due && !g.arch) push({ d: g.due, s: null, t: 'Mål: ' + g.title, area: g.area, k: 'goal', id: g.id, sub: 'Deadline' });
  for (const p of list('plan')) for (const [k, n, m] of MEALS) if (p[k]) push({ d: p.id, s: m, e: m + 30, t: mealName(p[k]), area: 'mad', k: 'meal', id: p.id + '|' + k, sub: n });
  for (const w of G.sched || []) push({ d: w.date, s: null, t: w.name || 'Træning', area: 'sport', k: 'garmin', id: '', sub: 'Garmin' + (w.estimated_duration_seconds ? ' · ' + dur(w.estimated_duration_seconds) : '') });
  for (const k in EXT) if (conf()['src_' + k]) for (const e of EXT[k].ev || []) push({ ...e, area: conf()['area_' + k] || 'arbejde', k: 'ext', sub: SRC[k].n });
  for (const f of list('ics')) for (const e of icsExpand(f, from, to)) push({ ...e, area: f.area || 'fritid', k: 'ext', sub: f.name });
  return out.sort((a, b) => a.d.localeCompare(b.d) || (a.s ?? -1) - (b.s ?? -1) || a.t.localeCompare(b.t));
}
const evAttr = e => `data-act="open" data-k="${e.k}" data-id="${esc(e.id || '')}" data-t="${esc(e.t)}" data-s="${esc((e.s != null ? 'Kl. ' + hm(e.s) + (e.e ? '–' + hm(e.e) : '') + ' · ' : 'Hele dagen · ') + (e.sub || ''))}"`;
const evRow = e => `<li><button class="it ${areaCls(e.area)}" ${evAttr(e)}><time>${e.s != null ? hm(e.s) + (e.e ? '–' + hm(e.e) : '') : 'Hele dagen'}</time><span class="t">${esc(e.t)}${e.sub ? `<small>${esc(e.sub)}</small>` : ''}</span><span class="dot"></span></button></li>`;
const evChip = e => `<button class="ev ${areaCls(e.area)}" ${evAttr(e)} ${e.drag ? 'draggable="true"' : ''} title="${esc(e.t)}">${e.s != null ? `<span class="num">${hm(e.s)}</span> ` : ''}${esc(e.t)}</button>`;
Act.open = e => { const { k, id, t, s } = e.dataset; if (['event', 'task', 'goal'].includes(k)) openForm(k, id); else if (k === 'meal') Act.meal(e); else openForm('info', '', { t, s }); };
Forms.info = { title: (_, c) => c.t, html: (_, c) => `<div class="stackd"><p class="dim">${esc(c.s)}</p><p>Den kommer fra en anden kalender og rettes dér.</p></div>` };

V.kalender = () => {
  const m = U.calMode, d = U.calDay, title = m === 'uge' ? `Uge ${weekNo(d)}, ${fmt(d, { month: 'long', year: 'numeric' })}` : cap(fmt(d, { month: 'long', year: 'numeric' }));
  loadExt(add(monday(d.slice(0, 8) + '01'), -7), add(d.slice(0, 8) + '01', 52));
  const errs = Object.keys(SRC).filter(k => conf()['src_' + k] && EXT[k]?.st === 'err');
  return `<div class="head"><h1>${title}</h1><span class="stepr"><button class="ib" data-act="calmove" data-id="-1" aria-label="Forrige">${ic('v')}</button><button class="b" data-act="calmove" data-id="0">I dag</button><button class="ib" data-act="calmove" data-id="1" aria-label="Næste">${ic('h')}</button></span><button class="b pri" data-act="new" data-k="event" data-ctx='{"date":"${d}"}'>${ic('plus')}Ny</button></div>
  <div class="row" style="margin-bottom:18px"><div class="chips seg">${[['maaned', 'Måned'], ['uge', 'Uge'], ['liste', 'Liste']].map(([k, n]) => `<button data-act="calmode" data-id="${k}" aria-pressed="${m === k}">${n}</button>`).join('')}</div><span class="sp"></span><div class="chips">${AREAS.map(([k, n]) => `<button class="${k}" data-act="calhide" data-id="${k}" aria-pressed="${!U.hide[k]}"><span class="dot"></span>${n}</button>`).join('')}</div></div>
  ${errs.map(k => `<p class="warn" style="margin-bottom:12px">${SRC[k].n}: ${esc(EXT[k].msg)} <a href="#kilder" style="color:inherit">Se kilder</a></p>`).join('')}
  ${m === 'uge' ? week(d) : m === 'liste' ? agList(d, 30) : month(d)}`;
};
function month(sel) {
  const a = monday(sel.slice(0, 8) + '01'), end = new Date(day(sel).getFullYear(), day(sel).getMonth() + 1, 0), n = Math.ceil((diff(a, ymd(end)) + 1) / 7) * 7;
  const by = {}; for (const e of agenda(a, add(a, n - 1))) (by[e.d] ||= []).push(e);
  const cells = Array.from({ length: n }, (_, i) => { const d = add(a, i), l = by[d] || []; return `<div class="day ${d.slice(0, 7) !== sel.slice(0, 7) ? 'out' : ''} ${d === today() ? 'today' : ''} ${d === sel ? 'sel' : ''}" data-act="calday" data-id="${d}"><button class="n num" data-act="calday" data-id="${d}" aria-label="${fmt(d, { day: 'numeric', month: 'long' })}, ${l.length} ting">${+d.slice(8)}</button>${l.slice(0, 3).map(evChip).join('')}${l.length > 3 ? `<small class="more dim" style="font-size:13px;padding-inline-start:6px">${l.length - 3} mere</small>` : ''}<span class="dots">${l.slice(0, 4).map(e => `<span class="dot ${areaCls(e.area)}"></span>`).join('')}</span></div>`; });
  const dl = by[sel] || [];
  return `<div class="cal">${WD.map(w => `<div class="wd">${w}</div>`).join('')}${cells.join('')}</div><section class="sec" style="margin-top:18px"><div class="sh"><h2>${cap(fmt(sel, { weekday: 'long', day: 'numeric', month: 'long' }))}</h2><button class="ib" data-act="new" data-k="event" data-ctx='{"date":"${sel}"}' aria-label="Ny begivenhed denne dag">${ic('plus')}</button></div>${dl.length ? `<ul>${dl.map(evRow).join('')}</ul>` : '<p class="dim">Ingen planer denne dag.</p>'}</section>`;
}
function lanes(l) { // overlappende tider side om side
  const out = []; let grp = [], end = -1;
  const close = () => { const cols = []; for (const e of grp) { let c = cols.findIndex(x => x <= e.s); if (c < 0) c = cols.length; cols[c] = e.e2; e.c = c; } grp.forEach(e => out.push({ ...e, n: cols.length })); grp = []; };
  for (const e of l.map(e => ({ ...e, e2: Math.max(e.e || e.s + 45, e.s + 30) }))) { if (e.s >= end) close(), end = -1; grp.push(e); end = Math.max(end, e.e2); }
  close(); return out;
}
function week(sel) {
  const a = monday(sel), by = {}; for (const e of agenda(a, add(a, 6))) (by[e.d] ||= []).push(e);
  const ds = WD.map((_, i) => add(a, i)), H0 = 6, px = 0.8, now = new Date();
  const top = m => Math.max(0, (Math.min(m, 1380) - H0 * 60) * px);
  return `<div class="wk"><div class="wkin"><div></div>${ds.map((d, i) => `<button class="wd ${d === today() ? 'today' : ''}" data-act="calday" data-id="${d}">${WD[i]} ${+d.slice(8)}</button>`).join('')}<div></div>${ds.map(d => `<div class="ad">${(by[d] || []).filter(e => e.s == null).map(evChip).join('')}</div>`).join('')}
  <div class="hrs">${Array.from({ length: 16 }, (_, i) => `<span style="top:${(i + 1) * 60 * px}px">${p2(H0 + i + 1)}</span>`).join('')}</div>${ds.map(d => `<div class="dc" data-act="weekadd" data-id="${d}">${lanes((by[d] || []).filter(e => e.s != null)).map(e => { const t = top(e.s), h = Math.max(24, top(e.e2) - t); return evChip(e).replace('<button', `<button style="top:${Math.min(t, 792)}px;height:${h}px;left:${e.c / e.n * 100}%;width:${100 / e.n}%"`); }).join('')}${d === today() ? `<span class="now" style="top:${top(now.getHours() * 60 + now.getMinutes())}px"></span>` : ''}</div>`).join('')}</div></div>`;
}
function agList(from, n) {
  const by = {}; for (const e of agenda(from, add(from, n))) (by[e.d] ||= []).push(e);
  const k = Object.keys(by); return k.length ? '<div class="box">' + k.map(d => `<div class="agday ${d === today() ? 'today' : ''}"><h3>${when(d)}</h3><ul>${by[d].map(evRow).join('')}</ul></div>`).join('') + '</div>' : '<p class="empty">Ingen planer de næste 30 dage.</p>';
}
Object.assign(Act, {
  calmode: e => { U.calMode = e.dataset.id; render(); }, calhide: e => { U.hide[e.dataset.id] = !U.hide[e.dataset.id]; render(); },
  calday: e => { U.calDay = e.dataset.id; if (U.calMode === 'uge') U.calMode = 'liste'; render(); },
  calmove: e => { const n = +e.dataset.id; if (!n) U.calDay = today(); else if (U.calMode === 'maaned') { const d = day(U.calDay); d.setDate(1); d.setMonth(d.getMonth() + n); U.calDay = ymd(d); } else U.calDay = add(U.calDay, n * (U.calMode === 'uge' ? 7 : 30)); render(); },
  weekadd: (e, ev) => { const m = Math.max(0, Math.floor((ev.clientY - e.getBoundingClientRect().top) / 0.8 / 30) * 30 + 360); openForm('event', '', { date: e.dataset.id, start: hm(m), end: hm(Math.min(m + 60, 1439)) }); }
});
// træk en begivenhed eller opgave til en anden dag
document.addEventListener('dragstart', e => { const b = e.target.closest?.('.ev[draggable]'); if (b) e.dataTransfer.setData('text/plain', b.dataset.k + '|' + b.dataset.id); });
document.addEventListener('dragover', e => { const d = e.target.closest?.('.day'); if (d) { e.preventDefault(); document.querySelectorAll('.day.over').forEach(x => x !== d && x.classList.remove('over')); d.classList.add('over'); } });
document.addEventListener('drop', e => { const d = e.target.closest?.('.day'); if (!d) return; e.preventDefault(); const [k, id] = e.dataTransfer.getData('text/plain').split('|'); if (k === 'event' && S.events.has(id)) patch('events', id, { date: d.dataset.id }); else if (k === 'task' && S.tasks.has(id)) patch('tasks', id, { due: d.dataset.id }); else d.classList.remove('over'); });

// --- eksterne kalendere via brugerens egne forbindelser ---
let mcp = null;
const mcpMsg = e => ({ needs_reauth: 'Log ind igen under Connectors i Claude.', server_not_connected: 'Er ikke forbundet endnu i Claude.', server_not_found: 'Er ikke forbundet endnu i Claude.', approval_required: 'Hugin mangler din tilladelse.', not_granted: 'Hugin mangler din tilladelse.', consent_required: 'Hugin mangler din tilladelse.', selection_required: 'Vælg hvilken konto der skal bruges i Claude.', rate_limited: 'For mange opslag lige nu. Prøv igen om lidt.', blocked_by_policy: 'Er blokeret af kontoens regler.' }[e?.code] || 'Svarer ikke lige nu.');
const texts = r => (r?.content || []).filter(b => b.type === 'text').map(b => b.text);
const payloads = r => { const t = texts(r).map(x => { try { return JSON.parse(x); } catch { return null; } }).filter(Boolean); return t.length ? t : r?.payload && typeof r.payload === 'object' ? [r.payload] : []; };
function toEvents(x, out = [], depth = 0) {
  if (!x || typeof x !== 'object' || depth > 7) return out;
  if (Array.isArray(x)) { x.forEach(y => toEvents(y, out, depth + 1)); return out; }
  const pick = n => { const v = x[n] ?? x[n + 'Iso'] ?? x[n + '_time'] ?? x[n + 'Time'] ?? x[n + 'DateTime'] ?? x[n + 'Date'] ?? x[n + '_date']; if (v && typeof v === 'object') { const s = v.dateTime || v.date_time || v.date; return s && v.timeZone === 'UTC' && !/Z$/.test(s) && s.length > 10 ? s + 'Z' : s; } return v; };
  const t = x.title ?? x.summary ?? x.subject, s = pick('start'), e = pick('end');
  if (typeof t === 'string' && typeof s === 'string' && /^\d{4}-\d\d-\d\d/.test(s)) {
    if (x.canceled || x.isCancelled || x.status === 'cancelled' || x.selfResponse === 'declined') return out;
    if (s.length === 10 || x.allDay === true || x.isAllDay === true) { const a = s.slice(0, 10), z = typeof e === 'string' ? e.slice(0, 10) : a; let d = a, i = 0; do { out.push({ d, s: null, t }); d = add(d, 1); } while (d < z && ++i < 60); }
    else { const a = new Date(s), b = e ? new Date(e) : null; if (!isNaN(a)) { const m = a.getHours() * 60 + a.getMinutes(); out.push({ d: ymd(a), s: m, e: b && !isNaN(b) ? (ymd(b) === ymd(a) ? b.getHours() * 60 + b.getMinutes() : 1439) : null, t }); } }
    return out;
  }
  for (const k in x) toEvents(x[k], out, depth + 1); return out;
}
// Navnene på felterne læses fra værktøjets eget skema, så ændringer hos udbyderen ikke knækker opslaget.
async function argsFor(server, tool, from, to, fb, extra = {}) {
  let p; try { p = (await mcp.describeTool(server, tool)).inputSchema?.properties; } catch { }
  if (!p) return { ...fb, ...extra };
  const a = {}, iso = (d, k) => /date$/i.test(k) && !/time/i.test(k) ? d : new Date(day(d)).toISOString(), top = p => Math.min(250, p.maximum || 250);
  for (const k in p) {
    if (/^(start(_?(date)?_?time)?|start_?date|time_?min|after(_?date)?(_?time)?)$/i.test(k)) a[k] = iso(from, k);
    else if (/^(end(_?(date)?_?time)?|end_?date|time_?max|before(_?date)?(_?time)?)$/i.test(k)) a[k] = iso(to, k);
    else if (/^(limit|page_?size|max_?results)$/i.test(k)) a[k] = top(p[k]);
    else if (k === 'query' && tool === 'outlook_calendar_search') a[k] = '*';
    else if (k in extra) a[k] = extra[k];
  }
  return a;
}
async function loadExt(from, to, force) {
  if (!mcp) return;
  for (const k in SRC) {
    const x = EXT[k]; if (!conf()['src_' + k] || (!force && x && (x.st === 'wait' || (x.from <= from && x.to >= to)))) continue;
    const f = x?.from < from ? x.from : from, t = x?.to > to ? x.to : to;
    EXT[k] = { st: 'wait', ev: x?.ev || [], from: f, to: t };
    fetchExt(k, f, t).then(ev => EXT[k] = { st: 'ok', ev, from: f, to: t, at: Date.now() }, e => EXT[k] = { st: 'err', msg: e?.own || mcpMsg(e), ev: [], from: f, to: t }).then(later);
  }
}
async function fetchExt(k, from, to) {
  const srv = SRC[k].server, call = async (tool, a) => { const r = await mcp.callTool(srv, tool, a); return r; };
  if (k === 'google') {
    let ids = [];
    try { const w = x => { if (Array.isArray(x)) x.forEach(w); else if (x && typeof x === 'object') { if (typeof x.id === 'string' && (x.summary || x.name || x.title)) ids.push(x.id); else Object.values(x).forEach(w); } }; payloads(await call('list_calendars', {})).forEach(w); } catch (e) { if (e?.code !== 'tool_error' && e?.code !== 'bad_request') throw e; }
    if (!ids.length) ids = ['primary'];
    const rs = await Promise.allSettled(ids.slice(0, 10).map(async calendarId => toEvents(payloads(await call('list_events', await argsFor(srv, 'list_events', from, to, { startTime: day(from).toISOString(), endTime: day(to).toISOString(), pageSize: 250 }, { calendarId }))))));
    if (rs.every(r => r.status === 'rejected')) throw rs[0].reason;
    const seen = new Set(); return rs.flatMap(r => r.value || []).filter(e => { const i = e.d + e.s + e.t; return !seen.has(i) && seen.add(i); });
  }
  if (k === 'outlook') return toEvents(payloads(await call('outlook_calendar_search', await argsFor(srv, 'outlook_calendar_search', from, to, { query: '*', afterDateTime: day(from).toISOString(), beforeDateTime: day(to).toISOString() }))));
  const r = await call('apple_calendar_get_events', { start_date: from, end_date: to, limit: 500 }), ev = toEvents(payloads(r));
  if (!ev.length && /billing|isn.t active|free 7-day/i.test(texts(r).join(' ') + JSON.stringify(r?.payload ?? ''))) throw { own: 'athletedata kræver et aktivt abonnement, før kalenderen kan læses.' };
  return ev;
}

// --- .ics-filer ---
function icsParse(txt) {
  const L = txt.replace(/\r?\n[ \t]/g, '').split(/\r?\n/), ev = []; let e = null, sub = 0;
  const un = s => s.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1');
  const dt = v => { const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d\d(Z)?)?/.exec(v); if (!m) return null; if (!m[4]) return { d: `${m[1]}-${m[2]}-${m[3]}`, s: null }; const x = m[6] ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5])) : new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]); return { d: ymd(x), s: x.getHours() * 60 + x.getMinutes() }; };
  for (const l of L) {
    if (l === 'BEGIN:VEVENT') { e = { x: [] }; sub = 0; continue; } if (!e) continue;
    if (l.startsWith('BEGIN:')) { sub++; continue; } if (l === 'END:VEVENT') { if (e.d && e.t && !e.c) ev.push(e); e = null; continue; } if (l.startsWith('END:')) { sub--; continue; } if (sub) continue;
    const i = l.search(/:(?=(?:[^"]*"[^"]*")*[^"]*$)/), k = l.slice(0, i).split(';')[0], v = l.slice(i + 1);
    if (k === 'SUMMARY') e.t = un(v).slice(0, 200); else if (k === 'DTSTART') Object.assign(e, dt(v)); else if (k === 'DTEND') { const z = dt(v); if (z) { e.ed = z.d; e.e = z.s; } }
    else if (k === 'RRULE') e.r = Object.fromEntries(v.split(';').map(p => p.split('='))); else if (k === 'EXDATE') e.x.push(...v.split(',').map(q => dt(q)?.d)); else if (k === 'STATUS' && v === 'CANCELLED') e.c = 1; else if (k === 'UID') e.u = v; else if (k === 'RECURRENCE-ID') e.rid = dt(v)?.d;
  }
  for (const o of ev.filter(o => o.rid)) ev.find(m => m.u === o.u && !m.rid)?.x.push(o.rid);
  return ev.map(({ u, rid, c, ...o }) => { if (!o.x.length) delete o.x; return o; });
}
const DN = { MO: 0, TU: 1, WE: 2, TH: 3, FR: 4, SA: 5, SU: 6 };
function icsExpand(f, from, to) {
  const out = [];
  for (const e of f.ev || []) {
    const span = e.s == null && e.ed ? Math.max(1, diff(e.d, e.ed)) : 1, emit = d => { for (let i = 0; i < Math.min(span, 60); i++) { const q = add(d, i); if (q >= from && q <= to) out.push({ d: q, s: e.s, e: e.s == null || !e.ed ? null : e.ed === e.d ? e.e : 1439, t: e.t }); } };
    if (!e.r) { if (e.d <= to && add(e.d, span) >= from) emit(e.d); continue; }
    const r = e.r, n = +(r.INTERVAL || 1), u = r.UNTIL ? `${r.UNTIL.slice(0, 4)}-${r.UNTIL.slice(4, 6)}-${r.UNTIL.slice(6, 8)}` : '9999', by = r.BYDAY?.split(','), a = day(e.d); let c = +(r.COUNT || 1e9);
    if (u < from) continue;
    const m0 = monday(e.d), wd = (a.getDay() + 6) % 7;
    for (let d = r.COUNT || span > 1 || e.d > from ? e.d : from, i = 0; d <= to && d <= u && c > 0 && i < 6000; d = add(d, 1), i++) {
      const x = day(d), w = (x.getDay() + 6) % 7, mo = (x.getFullYear() - a.getFullYear()) * 12 + x.getMonth() - a.getMonth(); let hit = false;
      const nth = () => by.some(b => { const k = DN[b.slice(-2)], o = parseInt(b); if (k !== w) return false; if (!o) return true; const last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); return o > 0 ? Math.ceil(x.getDate() / 7) === o : Math.ceil((last - x.getDate() + 1) / 7) === -o; });
      if (r.FREQ === 'DAILY') hit = diff(e.d, d) % n === 0 && (!by || by.some(b => DN[b] === w));
      else if (r.FREQ === 'WEEKLY') hit = (diff(m0, monday(d)) / 7) % n === 0 && (by ? by.some(b => DN[b.slice(-2)] === w) : w === wd);
      else if (r.FREQ === 'MONTHLY') hit = mo % n === 0 && (by ? nth() : r.BYMONTHDAY ? r.BYMONTHDAY.split(',').some(q => +q === x.getDate()) : x.getDate() === a.getDate());
      else if (r.FREQ === 'YEARLY') hit = mo % (12 * n) === 0 && (by ? nth() : x.getDate() === a.getDate());
      if (hit) { c--; if (!e.x?.includes(d)) emit(d); }
    }
  }
  return out;
}
async function importIcs(file) {
  const min = add(today(), -90), ev = icsParse(await file.text()).filter(e => e.r || (e.ed || e.d) >= min);
  if (!ev.length) return toast('Filen indeholder ingen kommende begivenheder.');
  const name = file.name.replace(/\.ics$/i, '');
  list('ics').filter(f => f.name === name).forEach(f => del('ics', f.id));
  for (let i = 0; i < ev.length; i += 700) put('ics', uid(), { name, area: 'fritid', ev: ev.slice(i, i + 700), at: Date.now() });
  toast(`${ev.length} begivenheder hentet fra ${name}`);
}
V.kilder = () => {
  const names = [...new Set(list('ics').map(f => f.name))];
  return `<div class="head"><h1>Kilder</h1></div><p class="dim" style="max-width:65ch;margin-bottom:24px">Hugin læser dine kalendere og din træning gennem de forbindelser, du selv har i Claude. Den kan ikke ændre noget i dem.</p>
  <div class="goals">${Object.entries(SRC).map(([k, s]) => { const on = conf()['src_' + k], x = EXT[k]; return `<section class="sec"><div class="sh"><h2>${s.n}</h2></div><p style="margin-bottom:10px" class="${on && x?.st === 'err' ? 'warn' : ''}">${!on ? 'Slået fra' : !mcp ? 'Ikke tilgængelig i denne visning' : !x || x.st === 'wait' ? 'Henter …' : x.st === 'err' ? esc(x.msg) : `Forbundet, ${x.ev.length} begivenheder hentet`}</p><p class="dim" style="font-size:15px">${s.how}</p><div class="row" style="margin-top:14px"><button class="b ${on ? '' : 'pri'}" data-act="src" data-id="${k}">${on ? 'Slå fra' : 'Slå til'}</button>${on ? `<button class="b" data-act="srcretry">Hent igen</button>` : ''}</div>${on ? `<label style="margin-top:12px">Vis som<select id="ar-${k}" data-change="srcarea" data-id="${k}">${AREAS.map(([a, n]) => `<option value="${a}" ${(conf()['area_' + k] || 'arbejde') === a ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}</section>`; }).join('')}
  <section class="sec"><div class="sh"><h2>Kalenderfil (.ics)</h2></div><p class="dim" style="font-size:15px">Virker med alle tre kalendere. Eksportér en .ics-fil, og vælg den her. Det er et øjebliksbillede: importér samme fil igen for at opdatere.</p><div class="row" style="margin:14px 0"><button class="b pri" data-act="icspick">Vælg fil</button></div><ul>${names.map(n => `<li class="it"><span class="t">${esc(n)}</span><button class="ib" data-act="icsdel" data-id="${esc(n)}" aria-label="Fjern ${esc(n)}">${ic('slet')}</button></li>`).join('')}</ul></section>
  <section class="sec"><div class="sh"><h2>Garmin</h2></div><p style="margin-bottom:10px" class="${G.err ? 'warn' : ''}">${G.err ? esc(G.err) : G.acts ? `Forbundet, ${G.acts.length} træninger hentet` : mcp ? 'Henter …' : 'Ikke tilgængelig i denne visning'}</p><p class="dim" style="font-size:15px">Træninger, søvn, parathed og planlagte pas hentes, når du åbner Hugin.</p><div class="row" style="margin-top:14px"><button class="b" data-act="garminretry">Hent igen</button></div></section></div>`;
};
const setConf = d => put('settings', 'main', { ...conf(), ...d });
Object.assign(Act, {
  src: e => { const k = 'src_' + e.dataset.id; setConf({ [k]: !conf()[k] }); delete EXT[e.dataset.id]; loadExt(add(today(), -30), add(today(), 60)); },
  srcretry: () => { loadExt(add(today(), -30), add(today(), 60), true); render(); }, garminretry: () => loadGarmin(),
  icspick: () => pickFile('.ics,text/calendar', importIcs), icsdel: e => list('ics').filter(f => f.name === e.dataset.id).forEach(f => del('ics', f.id, 'Kalenderen er fjernet'))
});
const Change = { srcarea: e => setConf({ ['area_' + e.dataset.id]: e.value }) };
function pickFile(accept, fn) { const p = $('#pick'); p.accept = accept; p.value = ''; p.onchange = () => p.files[0] && fn(p.files[0]); p.click(); }
