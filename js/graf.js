// Små grafer uden bibliotek: linjer, stablede søjler og vandrette bjælker.
const tab = (id, head, rows) => `<details id="${id}"><summary>Vis som tabel</summary><div class="scroll"><table><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody class="num">${rows.map(r => `<tr>${r.map(c => `<td>${esc(c ?? '–')}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
const legend = l => `<div class="leg">${l.map(([c, n]) => `<span><span class="dot ${c}"></span>${esc(n)}</span>`).join('')}</div>`;
// ser: [{n, c, v: [tal|null]}], alle på samme skala. xl: tekst pr. punkt
function lines(ser, xl, { f = v => nf(v), h = 170, inv = false, band, fill = false, label = '', ticks = 4 } = {}) {
  const all = [...ser.flatMap(s => s.v), ...(band ? band.flat() : [])].filter(v => v != null && isFinite(v)); if (all.length < 2) return '<p class="dim">Der er for få målinger til en kurve endnu.</p>';
  let lo = Math.min(...all), hi = Math.max(...all); const pad = (hi - lo || Math.abs(hi) * .05 || 1) * .12; lo -= pad; hi += pad;
  const N = xl.length, x = i => (N > 1 ? i / (N - 1) * 100 : 50).toFixed(2), y = v => { const p = (v - lo) / (hi - lo) * 100; return (inv ? p : 100 - p).toFixed(2); };
  const path = v => { let d = '', on = false; v.forEach((q, i) => { if (q == null || !isFinite(q)) return; d += `${on ? 'L' : 'M'}${x(i)} ${y(q)}`; on = true; }); return d; };
  const area = band ? `<path d="M${band.map((b, i) => `${x(i)} ${y(b[1])}`).join('L')}L${[...band].map((b, i) => [b, i]).reverse().map(([b, i]) => `${x(i)} ${y(b[0])}`).join('L')}Z" fill="#ffffff1f"/>` : '';
  const at = Array.from({ length: ticks }, (_, i) => Math.round(i * (N - 1) / (ticks - 1)));
  return `<div class="gr" role="img" aria-label="${esc(label)}"><div class="ga num">${[hi - pad, (hi + lo) / 2, lo + pad].map(v => `<span style="top:${y(v)}%">${esc(f(v))}</span>`).join('')}</div>
  <div class="gp" style="height:${h}px"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${area}${ser.map(s => `${fill ? `<path class="${s.c}" d="${path(s.v)}L100 100L0 100Z" fill="var(--c)" opacity=".16"/>` : ''}<path class="${s.c}" d="${path(s.v)}" fill="none" stroke="var(--c)" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`).join('')}</svg>
  <div class="gh">${xl.map((t, i) => { const v = ser.filter(s => s.v[i] != null); return `<i ${v.length ? `data-tip="${esc(t + '\n' + v.map(s => `${s.n} ${f(s.v[i])}`).join('\n'))}"` : ''}></i>`; }).join('')}</div></div>
  <div class="gx num">${at.map(i => `<span>${esc(xl[i])}</span>`).join('')}</div></div>`;
}
// rk: [{l, tip, v: [tal pr. serie], top}]
function stack(rk, cls, h = 200) {
  const mx = Math.max(.001, ...rk.map(r => r.v.reduce((a, b) => a + b, 0)));
  return `<div class="bars" style="height:${h}px">${rk.map(r => `<button data-tip="${esc(r.tip)}" aria-label="${esc(r.tip.replace(/\n/g, ', '))}">${r.top ? `<em class="num">${esc(r.top)}</em>` : ''}${r.v.map((v, j) => [v, j]).reverse().map(([v, j]) => v > 0 ? `<i class="${cls[j]}" style="height:${v / mx * 84}%"></i>` : '').join('')}</button>`).join('')}</div><div class="xs num">${rk.map(r => `<span>${esc(r.l)}</span>`).join('')}</div>`;
}
const hbar = (n, sub, pct, val, cls = '') => `<li class="hb"><span>${esc(n)}${sub ? ` <small>${esc(sub)}</small>` : ''}</span><b class="num">${esc(val)}</b><span class="meter ${cls}"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></span></li>`;
function gauge(v, l) { const a = i => { const t = (-220 + 260 * i) * Math.PI / 180; return [Math.cos(t), Math.sin(t)]; }; return `<svg class="gauge" viewBox="0 0 300 235" style="width:100%;display:block" role="img" aria-label="Parathed ${v ?? 'ukendt'} af 100">${Array.from({ length: 51 }, (_, i) => { const [c, s] = a(i / 50), on = v != null && i * 2 <= v, r = on ? 134 : 126; return `<line x1="${150 + 110 * c}" y1="${145 + 110 * s}" x2="${150 + r * c}" y2="${145 + r * s}" stroke="${on ? 'var(--red)' : '#6e3a3d'}" stroke-width="3"/>`; }).join('')}<text class="v" x="150" y="160">${v ?? '–'}</text><text x="150" y="190">${esc(l)}</text></svg>`; }
