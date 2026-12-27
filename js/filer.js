// Filer: mapper, sider med blokeditor og uploadede filer.
let assets = null;
const kids = p => list('folders').filter(f => (f.parent || '') === p).sort((a, b) => (a.ord || 0) - (b.ord || 0) || a.name.localeCompare(b.name, 'da'));
const pagesIn = p => list('pages').filter(f => (f.folder || '') === p).sort((a, b) => (b.upd || 0) - (a.upd || 0));
const pathOf = id => { const o = []; let i = 0; while (id && S.folders.has(id) && i++ < 20) { o.unshift({ id, ...S.folders.get(id) }); id = S.folders.get(id).parent; } return o; };
const under = (id, root) => pathOf(id).some(f => f.id === root);
const folderOpts = not => { const o = [['', 'Øverste niveau']]; const w = (p, l) => kids(p).forEach(f => { if (f.id === not) return; o.push([f.id, '  '.repeat(l) + f.name]); if (l < 12) w(f.id, l + 1); }); w('', 0); return o; };
Forms.folder = {
  title: id => id ? 'Ret mappe' : 'Ny mappe', col: 'folders', make: () => ({ parent: '', area: '' }),
  fields: (_, id) => [['name', 'Navn', 'text', { req: 1 }], [['parent', 'Ligger i', 'select', { opts: folderOpts(id) }], ['area', 'Område', 'select', { opts: [['', 'Intet'], ...AREAS] }]]],
  remove: id => { // indholdet rykker et niveau op, så intet går tabt
    const f = S.folders.get(id), up = f.parent || '', mv = kids(id).map(x => x.id), pg = pagesIn(id).map(x => x.id);
    mv.forEach(i => patch('folders', i, { parent: up })); pg.forEach(i => patch('pages', i, { folder: up })); S.folders.delete(id); queue('folders', id, null); goto(up ? 'mappe-' + up : 'filer');
    toast(mv.length + pg.length ? 'Mappen er slettet. Indholdet ligger nu et niveau højere.' : 'Mappen er slettet', () => { put('folders', id, f); mv.forEach(i => patch('folders', i, { parent: id })); pg.forEach(i => patch('pages', i, { folder: id })); });
  }
};
Forms.move = { title: 'Flyt side', ok: 'Flyt', make: () => ({}), fields: () => [['folder', 'Til mappe', 'select', { opts: folderOpts() }]], save: (v, _, c) => { patch('pages', c.pid, { folder: v.folder }); toast('Flyttet'); render(); } };
const TPL = {
  tom: ['Tom side', '', [['p', '']]],
  moede: ['Mødenoter', 'Møde', [['h2', 'Deltagere'], ['b', ''], ['h2', 'Dagsorden'], ['n', ''], ['h2', 'Beslutninger'], ['b', ''], ['h2', 'Næste skridt'], ['t', '']]],
  projekt: ['Projekt', 'Nyt projekt', [['h2', 'Formål'], ['p', ''], ['h2', 'Milepæle'], ['t', ''], ['h2', 'Noter'], ['p', '']]],
  uge: ['Ugeplan', 'Ugeplan', [['h2', 'Vigtigst i denne uge'], ['t', ''], ['h2', 'Arbejde'], ['t', ''], ['h2', 'Sport'], ['t', ''], ['h2', 'Fritid'], ['t', ''], ['h2', 'Tilbageblik'], ['p', '']]]
};
Forms.page = { title: 'Ny side', html: (_, c) => `<div class="stackd">${Object.entries(TPL).map(([k, t]) => `<button class="b" data-act="mkpage" data-id="${k}" data-f="${esc(c.folder || '')}">${ic('side')}${t[0]}</button>`).join('')}${assets ? `<button class="b" data-act="upfile" data-f="${esc(c.folder || '')}">${ic('fil')}Upload en fil</button>` : ''}</div>` };
const newPage = (title, blocks, folder = '') => put('pages', uid(), { title, folder, kind: 'side', blocks, at: Date.now(), upd: Date.now() });
Object.assign(Act, {
  mkpage: e => { const [, t, b] = TPL[e.dataset.id]; closeDlg(); U.focus = true; goto('side-' + newPage(t, b.map(([t, x]) => ({ t, x })), e.dataset.f)); },
  upfile: e => { const f = e.dataset.f; closeDlg(); pickFile('image/*,application/pdf,text/*,.csv,.md,.json,video/*', async file => { try { toast('Uploader …'); const a = await assets.upload(file); put('pages', uid(), { title: file.name, folder: f, kind: 'fil', asset: a.id, type: a.contentType, size: a.sizeBytes, at: Date.now(), upd: Date.now() }); toast('Filen er gemt'); } catch (x) { toast(x?.message || 'Filen kunne ikke uploades.'); } }); },
  delpage: e => { const id = e.dataset.id, f = S.pages.get(id)?.folder; clearTimeout(edT); edT = 0; if (U.view === 'side') { $('#ed')?.remove(); U.view = 'x'; goto(f ? 'mappe-' + f : 'filer'); } del('pages', id, 'Siden er slettet'); },
  movepage: e => { saveEditor(true); openForm('move', '', { pid: e.dataset.id, folder: S.pages.get(e.dataset.id).folder }); }
});
const tree = (cur, page) => { const w = (p, l) => l > 12 ? '' : kids(p).map(f => `<a href="#mappe-${f.id}" style="--l:${l}" class="${f.id === cur && !page ? 'on' : ''}">${ic('filer')}<span>${esc(f.name)}</span></a>${under(cur, f.id) ? w(f.id, l + 1) + pagesIn(f.id).filter(p => p.kind !== 'fil').slice(0, 12).map(p => `<a href="#side-${p.id}" style="--l:${l + 1}" class="${p.id === page ? 'on' : ''}">${ic('side')}<span>${esc(p.title || 'Uden titel')}</span></a>`).join('') : ''}`).join(''); return `<nav class="tree" aria-label="Mapper"><a href="#filer" class="${!cur && !page ? 'on' : ''}">${ic('hjem')}<span>Alle filer</span></a>${w('', 0)}</nav>`; };
const crumb = (id, last) => `<div class="crumb"><a href="#filer">Filer</a>${pathOf(id).map(f => `<span class="dim">/</span><a href="#mappe-${f.id}">${esc(f.name)}</a>`).join('')}${last ? `<span class="dim">/</span><span style="align-self:center">${esc(last)}</span>` : ''}</div>`;
const pageRow = p => p.kind === 'fil'
  ? `<li class="it">${ic('fil')}<a class="t" style="color:inherit" href="/_blob/${encodeURIComponent(p.asset)}" target="_blank" rel="noopener">${esc(p.title)}<small>${nf(p.size / 1024, 0)} kB</small></a><button class="ib" data-act="movepage" data-id="${p.id}" aria-label="Flyt ${esc(p.title)}">${ic('filer')}</button><button class="ib" data-act="delpage" data-id="${p.id}" aria-label="Slet ${esc(p.title)}">${ic('slet')}</button></li>`
  : `<li><button class="it" data-act="go" data-id="side-${p.id}">${ic('side')}<span class="t">${esc(p.title || 'Uden titel')}<small>Rettet ${when(ymd(new Date(p.upd || p.at))).toLowerCase()}</small></span></button></li>`;
V.filer = V.mappe = () => {
  const id = U.view === 'mappe' && S.folders.has(U.arg) ? U.arg : '', f = S.folders.get(id), sub = kids(id), pg = pagesIn(id), ctx = esc(JSON.stringify({ parent: id, folder: id, area: f?.area || '' }));
  return `<div class="files">${tree(id)}<div class="stk"><div class="head">${id ? crumb(f.parent) : ''}<h1>${id ? esc(f.name) : 'Filer'}</h1>${id ? `<button class="ib" data-act="edit" data-k="folder" data-id="${id}" aria-label="Ret mappe">${ic('ret')}</button>` : ''}<button class="b" data-act="new" data-k="folder" data-ctx="${ctx}">${ic('filer')}Ny mappe</button><button class="b pri" data-act="new" data-k="page" data-ctx="${ctx}">${ic('plus')}Ny side</button></div>
  ${sub.length ? `<div class="fold">${sub.map(x => `<a href="#mappe-${x.id}" class="${areaCls(x.area)}">${ic('filer')}<span>${esc(x.name)}<br><small>${pagesIn(x.id).length + kids(x.id).length || 'Ingen'} ${pagesIn(x.id).length + kids(x.id).length === 1 ? 'fil' : 'filer'}</small></span></a>`).join('')}</div>` : ''}
  ${pg.length ? `<ul class="box">${pg.map(pageRow).join('')}</ul>` : `<p class="empty box">${sub.length ? 'Ingen løse sider her.' : 'Her er tomt. Opret en side til noter og planer, eller en mappe til at samle dem i.'}</p>`}</div></div>`;
};

// --- blokeditor ---
// Blokke: {t:type, x:tekst med **fed** og __kursiv__, d:afkrydset}
const BT = [['p', 'Tekst'], ['h1', 'Stor overskrift'], ['h2', 'Overskrift'], ['t', 'Tjekliste'], ['b', 'Punktliste'], ['n', 'Nummereret liste'], ['q', 'Fremhævet'], ['c', 'Kode'], ['hr', 'Skillelinje'], ['img', 'Billede']];
let B = [], edT = 0, edStamp = 0, slash = null;
const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/__(.+?)__/g, '<i>$1</i>');
const wrap = (m, s) => s.trim() ? s.replace(/^(\s*)([\s\S]*?)(\s*)$/, `$1${m}$2${m}$3`) : s;
const plain = n => [...n.childNodes].map(c => c.nodeType === 3 ? c.data : c.nodeName === 'BR' ? '\n' : /^(B|STRONG)$/.test(c.nodeName) ? wrap('**', plain(c)) : /^(I|EM)$/.test(c.nodeName) ? wrap('__', plain(c)) : plain(c)).join('');
const read = el => plain(el).replace(/\u00a0/g, ' ').replace(/\n$/, '');
V.side = () => {
  const p = S.pages.get(U.arg);
  if (!p) return `<p class="empty">Siden findes ikke længere. <a href="#filer" style="color:var(--red)">Gå til filer</a></p>`;
  B = (p.blocks?.length ? p.blocks : [{ t: 'p', x: '' }]).map(b => ({ ...b })); edStamp = p.upd;
  return `<div class="files">${tree(p.folder, U.arg)}<div class="box"><div class="row">${crumb(p.folder)}<span class="sp"></span><button class="ib" data-act="movepage" data-id="${U.arg}" aria-label="Flyt siden">${ic('filer')}</button><button class="ib" data-act="delpage" data-id="${U.arg}" aria-label="Slet siden">${ic('slet')}</button></div><textarea id="ptitle" rows="1" placeholder="Uden titel" aria-label="Titel">${esc(p.title)}</textarea><div id="ed" data-id="${U.arg}">${blocksHtml()}</div></div></div>`;
};
After.side = () => { const t = $('#ptitle'); if (t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; if (U.focus) { U.focus = false; t.focus(); t.select(); } } };
const blocksHtml = () => { let n = 0; return B.map((b, i) => { n = b.t === 'n' ? n + 1 : 0; return `<div class="bl ${b.t} ${b.t === 't' && b.d ? 'done' : ''}" data-i="${i}"><button class="hd" data-act="blmenu" data-id="${i}" tabindex="-1" aria-label="Blokvalg">${ic('greb')}</button>${b.t === 't' ? chk('bldone', i, b.d) : b.t === 'b' ? '<span class="mk">•</span>' : b.t === 'n' ? `<span class="mk num">${n}.</span>` : ''}${b.t === 'hr' ? '<hr>' : b.t === 'img' ? `<img src="/_blob/${encodeURIComponent(b.a)}" alt="${esc(b.x)}">` : `<div class="tx" contenteditable="true" role="textbox" aria-label="${BT.find(x => x[0] === b.t)?.[1] || 'Tekst'}">${rich(b.x)}</div>`}</div>`; }).join(''); };
const txAt = i => $(`#ed .bl[data-i="${i}"] .tx`);
function caret(el, pos) { if (!el) return; el.focus(); const r = document.createRange(), w = document.createTreeWalker(el, 4); let n, left = pos ?? 0; if (pos === 'end') { r.selectNodeContents(el); r.collapse(false); } else { r.setStart(el, 0); while ((n = w.nextNode())) { if (left <= n.length) { r.setStart(n, left); break; } left -= n.length; } r.collapse(true); } const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
const caretPos = el => { const s = getSelection(); if (!s.rangeCount || !el.contains(s.anchorNode)) return null; const r = s.getRangeAt(0), q = r.cloneRange(); q.selectNodeContents(el); q.setEnd(r.startContainer, r.startOffset); return { n: q.toString().length, col: r.collapsed, r }; };
function redraw(i, pos) { slash = null; $('#ed').innerHTML = blocksHtml(); if (i != null) caret(txAt(i), pos); dirty(); }
function dirty() { clearTimeout(edT); edT = setTimeout(saveEditor, 700); }
function saveEditor() {
  if (!edT) return; clearTimeout(edT); edT = 0; const e = $('#ed'), id = e?.dataset.id; if (!id || !S.pages.has(id)) return;
  edStamp = Date.now(); const { ...p } = S.pages.get(id), blocks = B.map(b => ({ ...b }));
  if (JSON.stringify(blocks).length > 220000) return note('Siden er for lang til at blive gemt. Del den i to.');
  put('pages', id, { ...p, title: $('#ptitle').value.replace(/\n/g, ' '), blocks, upd: edStamp });
  const a = $(`.tree a[href="#side-${id}"] span`); if (a) a.textContent = S.pages.get(id).title || 'Uden titel';
}
// true = behold editoren, som den er (brugeren skriver, eller intet er ændret udefra)
function editorKeep() { const p = S.pages.get(U.arg); return !!p && (!!edT || p.upd === edStamp); }
const MD = [[/^# $/, 'h1'], [/^## $/, 'h2'], [/^\[ ?\] $/, 't'], [/^[-*] $/, 'b'], [/^1\. $/, 'n'], [/^> $/, 'q'], [/^``` ?$/, 'c'], [/^---$/, 'hr']];
function setType(i, t) {
  if (t === 'img') { if (!assets) return toast('Upload er ikke tilgængelig i denne visning.'); return pickFile('image/*', async f => { try { toast('Uploader …'); const a = await assets.upload(f); B[i] = { t: 'img', a: a.id, x: f.name }; if (!B[i + 1]) B.push({ t: 'p', x: '' }); redraw(i + 1); toast('Billedet er indsat'); } catch (x) { toast(x?.message || 'Billedet kunne ikke uploades.'); } }); }
  B[i] = { t, x: t === 'hr' ? '' : B[i].x || '' }; if (t === 'hr' && !B[i + 1]) B.push({ t: 'p', x: '' }); redraw(t === 'hr' ? i + 1 : i, t === 'hr' ? 0 : 'end');
}
function splitAt(i, el) {
  const c = caretPos(el), r = c.r; r.deleteContents(); const e = r.cloneRange(); e.selectNodeContents(el); e.setStart(r.startContainer, r.startOffset);
  const rest = document.createElement('div'); rest.append(e.extractContents()); const b = B[i]; b.x = read(el); const tail = read(rest);
  if (!b.x && !tail && 'tbn'.includes(b.t)) { b.t = 'p'; return redraw(i, 0); }
  B.splice(i + 1, 0, { t: 'tbn'.includes(b.t) ? b.t : 'p', x: tail }); redraw(i + 1, 0);
}
function backAt(i, el) { // true hvis håndteret
  const c = caretPos(el); if (!c || !c.col || c.n) return false;
  if (B[i].t !== 'p') { B[i].t = 'p'; delete B[i].d; redraw(i, 0); return true; }
  if (!i) return true; const p = B[i - 1];
  if (p.t === 'hr' || p.t === 'img') { B.splice(i - 1, 1); redraw(i - 1, 0); return true; }
  const n = txAt(i - 1).textContent.length; p.x += B[i].x; B.splice(i, 1); redraw(i - 1, n); return true;
}
function drawSlash(i, q) {
  const o = BT.filter(b => b[1].toLowerCase().includes(q.toLowerCase()) && (b[0] !== 'img' || assets)); $('#slash')?.remove(); if (!o.length) return slash = null;
  slash = { i, o, k: Math.min(slash?.k || 0, o.length - 1) }; const d = document.createElement('div'); d.id = 'slash'; d.innerHTML = o.map((b, k) => `<button data-act="slash" data-id="${b[0]}" class="${k === slash.k ? 'on' : ''}">${b[1]}</button>`).join(''); $(`#ed .bl[data-i="${i}"]`).append(d); d.scrollIntoView({ block: 'nearest' });
}
const pickSlash = t => { const i = slash.i; B[i].x = ''; setType(i, t); };
Object.assign(Act, {
  slash: e => pickSlash(e.dataset.id), bldone: e => { const i = +e.dataset.id; B[i].d = !B[i].d; redraw(); }, blmenu: e => openForm('block', '', { i: +e.dataset.id }),
  bltype: e => { const i = D.ctx.i; closeDlg(); setType(i, e.dataset.id); },
  blop: e => { const i = D.ctx.i, o = e.dataset.id; closeDlg(); if (o === 'op' && i) [B[i - 1], B[i]] = [B[i], B[i - 1]]; if (o === 'ned' && B[i + 1]) [B[i + 1], B[i]] = [B[i], B[i + 1]]; if (o === 'kopi') B.splice(i, 0, { ...B[i] }); if (o === 'slet') { B.splice(i, 1); if (!B.length) B.push({ t: 'p', x: '' }); } if (o === 'opgave') { put('tasks', uid(), { title: (B[i].x || '').replace(/\*\*|__/g, '') || 'Opgave', due: today(), area: S.folders.get(S.pages.get(U.arg)?.folder)?.area || 'arbejde', prio: '2', done: false, at: Date.now() }); toast('Lagt i Opgaver til i dag'); } redraw(); }
});
Forms.block = { title: 'Blok', html: (_, c) => `<div class="stackd"><div class="row">${[['op', 'Flyt op'], ['ned', 'Flyt ned'], ['kopi', 'Dublér'], ['opgave', 'Lav til opgave'], ['slet', 'Slet']].map(([k, n]) => `<button class="b" data-act="blop" data-id="${k}">${n}</button>`).join('')}</div><p class="dim">Lav om til</p><div class="chips">${BT.filter(b => b[0] !== 'img' || assets).map(([k, n]) => `<button data-act="bltype" data-id="${k}" aria-pressed="${B[c.i]?.t === k}">${n}</button>`).join('')}</div></div>` };
const V0 = $('#view'), blk = e => { const el = e.target.closest?.('.tx'); return el ? [el, +el.parentNode.dataset.i] : []; };
V0.addEventListener('input', e => {
  if (e.target.id === 'ptitle') { After.side(); return dirty(); }
  const [el, i] = blk(e); if (!el) return; let x = read(el); B[i].x = x; if (!el.textContent) el.innerHTML = '';
  if (B[i].t === 'p') for (const [r, t] of MD) if (r.test(x)) { B[i].x = ''; return setType(i, t); }
  if (/^\/\S*$/.test(x)) drawSlash(i, x.slice(1)); else if (slash) { slash = null; $('#slash')?.remove(); }
  dirty();
});
V0.addEventListener('beforeinput', e => { const [el, i] = blk(e); if (!el) return; if (e.inputType === 'insertParagraph') { e.preventDefault(); if (slash) return pickSlash(slash.o[slash.k][0]); if (B[i].t === 'c') return document.execCommand('insertText', false, '\n'); splitAt(i, el); } else if (e.inputType === 'deleteContentBackward' && backAt(i, el)) e.preventDefault(); });
V0.addEventListener('keydown', e => {
  if (e.target.id === 'ptitle' && e.key === 'Enter') { e.preventDefault(); return caret(txAt(0), 0); }
  const [el, i] = blk(e); if (!el || e.isComposing) return;
  if (slash && ['ArrowDown', 'ArrowUp', 'Escape'].includes(e.key)) { e.preventDefault(); if (e.key === 'Escape') { slash = null; $('#slash')?.remove(); } else { slash.k = (slash.k + (e.key === 'ArrowDown' ? 1 : slash.o.length - 1)) % slash.o.length; drawSlash(i, read(el).slice(1)); } return; }
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { const c = caretPos(el); if (!c?.col) return; const up = e.key === 'ArrowUp', box = el.getBoundingClientRect(), cr = c.r.getClientRects()[0]; if (cr && (up ? cr.top - box.top > 24 : box.bottom - cr.bottom > 24)) return; let j = i + (up ? -1 : 1); while (B[j] && !txAt(j)) j += up ? -1 : 1; if (txAt(j)) { e.preventDefault(); caret(txAt(j), up ? 'end' : 0); } else if (up) { e.preventDefault(); $('#ptitle').focus(); } }
});
V0.addEventListener('paste', e => {
  const [el, i] = blk(e); if (!el) return; e.preventDefault(); const L = e.clipboardData.getData('text/plain').replace(/\r/g, '').split('\n');
  if (L.length === 1 || B[i].t === 'c') return document.execCommand('insertText', false, L.join('\n'));
  document.execCommand('insertText', false, L[0]); const add = mdBlocks(L.slice(1).join('\n')); B.splice(i + 1, 0, ...add); redraw(i + add.length, 'end');
});
V0.addEventListener('focusout', e => { if (e.target.closest?.('#ed') || e.target.id === 'ptitle') saveEditor(); });
const mdBlocks = s => { const o = String(s).split('\n').filter(l => l.trim()).map(l => { l = l.trim(); let m; if ((m = /^#\s+(.*)/.exec(l))) return { t: 'h1', x: m[1] }; if ((m = /^#{2,6}\s+(.*)/.exec(l))) return { t: 'h2', x: m[1] }; if ((m = /^(?:[-*]\s+)?\[([ xX]?)\]\s+(.*)/.exec(l))) return { t: 't', x: m[2], d: /x/i.test(m[1]) }; if ((m = /^[-*•]\s+(.*)/.exec(l))) return { t: 'b', x: m[1] }; if ((m = /^\d+[.)]\s+(.*)/.exec(l))) return { t: 'n', x: m[1] }; if ((m = /^>\s*(.*)/.exec(l))) return { t: 'q', x: m[1] }; if (/^-{3,}$/.test(l)) return { t: 'hr', x: '' }; return { t: 'p', x: l }; }); return o.length ? o : [{ t: 'p', x: '' }]; };
