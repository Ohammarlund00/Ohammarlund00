// Garmin Connect: hver nøgle i Q er ét opslag, som først hentes, når en side beder om det med need().
let mcp = null;
const mcpMsg = e => ({ needs_reauth: 'Log ind igen under Connectors i Claude.', server_not_connected: 'Er ikke forbundet endnu i Claude.', server_not_found: 'Er ikke forbundet endnu i Claude.', approval_required: 'Hugin mangler din tilladelse.', not_granted: 'Hugin mangler din tilladelse.', consent_required: 'Hugin mangler din tilladelse.', selection_required: 'Vælg hvilken konto der skal bruges i Claude.', rate_limited: 'For mange opslag lige nu. Prøv igen om lidt.', blocked_by_policy: 'Er blokeret af kontoens regler.' }[e?.code] || 'Svarer ikke lige nu.');
const texts = r => (r?.content || []).filter(b => b.type === 'text').map(b => b.text);
const payloads = r => { const t = texts(r).map(x => { try { return JSON.parse(x); } catch { return null; } }).filter(Boolean); return t.length ? t : r?.payload && typeof r.payload === 'object' ? [r.payload] : []; };
const G = {}, GE = {}, GA = {}; // data, fejl og hentetidspunkt pr. nøgle
try { const c = JSON.parse(localStorage.getItem('hugin:garmin2') || '{}'); Object.assign(G, c.G); Object.assign(GA, c.GA); } catch { }
const arr = v => [].concat(v ?? []);
const slim = a => ({ id: a.id, name: a.name || '', type: a.type || '', race: a.event_type === 'race', start: a.start_time || '', dist: a.distance_meters || 0, sec: a.duration_seconds || 0, hr: a.avg_hr_bpm, mhr: a.max_hr_bpm, kcal: a.calories, up: a.elevation_gain_meters });
const back = n => ({ start_date: add(today(), -n), end_date: today() }), onDay = () => ({ date: today() });
const actPage = p => ['get_activities_by_date', () => ({ start_date: '2006-01-01', end_date: today(), page: p, page_size: 200 }), v => { if (v.has_more && p < 40) { Q['acts' + (p + 1)] ||= actPage(p + 1); need('acts' + (p + 1)); } return arr(v.activities).map(slim); }];
const Q = {
  acts0: actPage(0),
  ready: ['get_training_readiness', onDay, (v, all) => all.flat().filter(x => x.score != null).sort((a, b) => b.timestamp.localeCompare(a.timestamp))[0] || null],
  stat: ['get_training_status', onDay, v => v],
  sleep: ['get_sleep_summary_range', () => back(13), v => arr(v.nights).filter(x => x.sleep_seconds)],
  hrv: ['get_hrv_trend', () => back(29), v => arr(v.trend)],
  batt: ['get_body_battery', () => back(6), (v, all) => (all.length > 1 ? all : arr(v)).filter(x => x.date).map(({ date, charged, drained }) => ({ date, charged, drained }))],
  load: ['get_training_load_trend', () => back(55), v => arr(v.trend).map(x => ({ date: x.date, a: x.atl, c: x.ctl, r: x.acwr, lo: x.optimal_chronic_load_min, hi: x.optimal_chronic_load_max }))],
  focus: ['get_training_load_balance', onDay, v => v],
  vo2: ['get_vo2max_trend', () => ({ ...back(83), sport: 'both' }), v => Object.fromEntries(['running', 'cycling'].map(k => [k, arr(v.sports?.[k]?.trend).map(x => [x.date, x.vo2_max])]))],
  endu: ['get_endurance_score', () => back(83), v => ({ now: v.current_score, cls: v.classification, th: v.thresholds, w: arr(v.weekly_breakdown).map(x => [x.week_start, x.avg_score]) })],
  hill: ['get_hill_score', () => back(13), v => ({ all: v.latest_overall_score, str: v.latest_strength_score, end: v.latest_endurance_score })],
  inten: ['get_weekly_intensity_minutes', () => ({ end_date: today(), weeks: 12 }), v => arr(v.weekly_data).sort((a, b) => a.week_start.localeCompare(b.week_start))],
  race: ['get_race_predictions', () => ({}), v => v.predictions || null],
  recs: ['get_personal_record', () => ({}), (v, all) => (all.length > 1 ? all.flat() : arr(v)).filter(x => x.type_id)],
  lact: ['get_lactate_threshold', () => ({}), v => v],
  ftp: ['get_cycling_ftp', () => ({}), v => v],
  zones: ['get_heart_rate_zones', () => ({}), (v, all) => (all.length > 1 ? all.flat() : arr(v)).filter(x => x.zone1Floor)],
  sched: ['get_scheduled_workouts', () => ({ start_date: add(monday(today()), -14), end_date: add(today(), 60) }), v => arr(v.scheduled_workouts).sort((a, b) => a.date.localeCompare(b.date))]
};
const AD = { sum: ['get_activity', 0], laps: ['get_activity_splits', 0], hz: ['get_activity_hr_in_timezones', 0], pz: ['get_activity_power_in_timezones', 0], st: ['get_activity_resampled_stream', 1] };
const watching = new Map();
function watchKey(k, tool, input, map, keep) {
  if (!mcp || watching.has(k)) return;
  watching.set(k, () => { });
  watching.set(k, mcp.watchTool('Garmin', tool, input, ev => {
    if (ev.type === 'data') {
      const all = payloads(ev.result), t = texts(ev.result)[0] || '';
      try {
        if (ev.result?.isError || (!all.length && /^error|failed/i.test(t))) throw 0;
        G[k] = all.length ? map(all[0], all) : null; delete GE[k]; GA[k] = ev.result?.cache?.storedAt || Date.now();
      } catch { GE[k] = 'Garmin gav et svar, som Hugin ikke kunne læse.'; }
      if (keep) try { const o = {}, t = {}; for (const x in G) if (Q[x]) { o[x] = G[x]; t[x] = GA[x]; } localStorage.setItem('hugin:garmin2', JSON.stringify({ G: o, GA: t })); } catch { }
    } else { GE[k] = mcpMsg(ev.error); if (['needs_reauth', 'server_not_connected', 'blocked_by_policy', 'approval_required', 'not_granted'].includes(ev.error?.code)) delete G[k]; }
    later();
  }, { cache: { staleTime: keep ? 600000 : 86400000, gcTime: 86400000 } }));
}
function need(...ks) { for (const k of ks) { const q = Q[k]; watchKey(k, q[0], q[1](), q[2], true); } }
function needAct(id, sec) {
  for (const k in AD) if (k !== 'st') watchKey(k + ':' + id, AD[k][0], { activity_id: id }, k === 'sum' || k === 'laps' ? v => v : (v, all) => (all.length > 1 ? all.flat() : arr(v)).filter(x => x.zoneNumber));
  watchKey('st:' + id, AD.st[0], { activity_id: id, resolution: sec > 7200 ? '60s' : '30s', page_size: 500, fields: ['hr', 'power', 'speed', 'altitude'] }, v => arr(v.data).map(x => ({ t: x.offset_s, hr: x.hr, power: x.power, speed: x.speed, altitude: x.altitude })));
}
function reloadGarmin() { watching.forEach(f => f?.()); watching.clear(); for (const k in GE) delete GE[k]; if (U.ready) render(); }
// Tekst til en boks, der mangler data
const missing = (k, none = 'Garmin har ingen data her endnu.') => `<p class="${GE[k] ? 'warn' : 'dim'}">${GE[k] ? esc(GE[k]) + ' <button data-act="garminretry" class="lnk">Prøv igen</button>' : !mcp ? 'Åbn Hugin i Claude for at hente data fra Garmin.' : G[k] === undefined ? 'Henter fra Garmin …' : none}</p>`;

const SP = [['cyk', 'Cykling'], ['lob', 'Løb'], ['svo', 'Svømning'], ['and', 'Andet']];
const sportIx = t => /cycl|bik|ride/.test(t) ? 0 : /run/.test(t) ? 1 : /swim/.test(t) ? 2 : 3;
const allActs = () => { const g = []; for (let p = 0; G['acts' + p]; p++) g.push(...G['acts' + p]); return [...g, ...list('workouts').map(w => ({ id: w.id, own: 1, name: w.title, type: w.type, start: w.date + ' ' + (w.time || '12:00'), dist: (pnum(w.km) || 0) * 1000, sec: (pnum(w.min) || 0) * 60 }))].sort((a, b) => b.start.localeCompare(a.start)); };
const sumActs = (from, f, k) => allActs().filter(a => a.start.slice(0, 10) >= from && f(a)).reduce((s, a) => s + a[k], 0);
// Planlagte pas: trænet, når samme sport er trænet samme dag
const plan = () => { const A = allActs(); return (G.sched || []).map(s => ({ ...s, done: s.completed || A.some(a => a.start.slice(0, 10) === s.date && sportIx(a.type) === sportIx(s.sport || '')) })); };
Forms.workout = { title: id => id ? 'Ret træning' : 'Log træning', col: 'workouts', make: () => ({ date: today(), type: 'strength' }), fields: () => [['title', 'Hvad trænede du?', 'text', { req: 1 }], [['date', 'Dato', 'date', { req: 1 }], ['type', 'Sport', 'select', { opts: [['strength', 'Styrke'], ['running', 'Løb'], ['cycling', 'Cykling'], ['swimming', 'Svømning'], ['other', 'Andet']] }]], [['min', 'Minutter', 'number', { req: 1 }], ['km', 'Kilometer', 'number']], ['note', 'Note', 'area', { rows: 3 }]] };
