// Opstart og fælles hændelser.
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!e.target.closest('#bar')) $('#hits').hidden = true;
  if (b) { const f = Act[b.dataset.act]; if (f) f(b, e); } else if (e.target === $('#dlg') && !$('#dform')) closeDlg();
});
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'dform') saveForm(); else Submit[e.target.dataset.form]?.(e.target); });
document.addEventListener('change', e => Change[e.target.dataset.change]?.(e.target));
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#cmd').focus(); }
  if (e.target.matches?.('path[data-act]') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); Act[e.target.dataset.act](e.target, e); }
  if (e.key === 'Escape' && NP.open && !$('#dlg').open) Act.navtoggle();
  else if (e.key === 'Escape' && !$('#dlg').open && !$('#chat').hidden) Act.chatclose();
});
$('#dlg').addEventListener('close', () => { D = null; });
const tipAt = e => { const b = e.target.closest?.('[data-tip]'), t = $('#tip'); t.hidden = !b; if (!b) return; t.textContent = b.dataset.tip; const r = e.type === 'focusin' ? b.getBoundingClientRect() : null, x = r ? r.left : e.clientX, y = r ? r.top : e.clientY; t.style.left = Math.max(8, Math.min(x + 12, innerWidth - t.offsetWidth - 8)) + 'px'; t.style.top = Math.max(8, y - t.offsetHeight - 10) + 'px'; };
document.addEventListener('pointermove', tipAt); document.addEventListener('focusin', tipAt); document.addEventListener('pointerdown', tipAt);
addEventListener('hashchange', () => U.ready && route()); addEventListener('pagehide', () => saveEditor());
document.addEventListener('visibilitychange', () => { if (document.hidden) saveEditor(); else if (U.ready) later(); });
let lastDay = today();
setInterval(() => { if (lastDay !== today()) { lastDay = today(); U.calDay = lastDay; loadGarmin(); } if (U.view === 'hjem' && !document.hidden && U.ready && !$('#dlg').open) render(); }, 30000);

async function start(prev) {
  drawNav(); await connect(); U.ready = true;
  if (prev?.u) for (const k of ['calMode', 'calDay', 'week', 'taskArea', 'hide']) if (prev.u[k] !== undefined) U[k] = prev.u[k];
  if (prev?.chat) chat = prev.chat.filter(m => !m.w);
  route();
  if (prev?.cmd) $('#cmd').value = prev.cmd;
  if (prev?.q) $('#chatq').value = prev.q;
  if (prev?.open) openChat();
  if (prev?.d && Forms[prev.d.kind] && prev.d.kind !== 'block' && (!prev.d.id || !Forms[prev.d.kind].col || S[Forms[prev.d.kind].col].has(prev.d.id))) try { openForm(prev.d.kind, prev.d.id, prev.d.ctx, prev.d.vals); } catch { closeDlg(); }
}
{
  const c = window.claude, hot = c?.hot, use = n => { try { return Promise.resolve(c?.use?.(n)).catch(() => null); } catch { return Promise.resolve(null); } };
  hot?.snapshot?.(() => { saveEditor(); return { u: { calMode: U.calMode, calDay: U.calDay, week: U.week, taskArea: U.taskArea, hide: U.hide }, chat: chat.slice(-30), cmd: $('#cmd').value, q: $('#chatq').value, open: !$('#chat').hidden, d: D && { ...D, vals: $('#dform') ? formVals() : null } }; });
  hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
  use('mcp').then(m => { mcp = m; if (m) { loadGarmin(); if (U.ready) later(); } });
  use('assets').then(a => assets = a); use('sample').then(s => ask = s);
  use('tts').then(t => { tts = t; $('#say').hidden = !t; });
  use('dictation').then(d => { dict = d; if (!d) return; $('#mic').hidden = false; let base = ''; d.onPartial(({ text }) => $('#cmd').value = base + text); d.onFinal(({ text }) => { base += text + ' '; $('#cmd').value = base; }); d.onState(({ state }) => { const on = state === 'listening'; $('#mic').classList.toggle('on', on); if (on) base = ''; else if (base.trim()) { const q = base.trim(); base = ''; clearCmd(); voice = !!tts; $('#say').classList.toggle('on', voice); talk(q); } }); });
}
