// ---------- course rules ----------
const TOTAL_CLASSES = 12;
const FEE_AT = [1, 5, 9];                       // classes where an instalment is due
const classesDone = s => Math.max(0, Math.min(TOTAL_CLASSES, Number(s.classesDone) || 0));
const curWeekNo = s => Math.min(TOTAL_CLASSES, classesDone(s) + 1);
const totalFee = s => Number(s.total) || 6000;
const paidSum = s => sumBy(s.payments || [], 'amount');
const commSum = s => sumBy(s.comms || [], 'amount');
// Instalments of the total, due at classes 1 · 5 · 9. Paid status follows the running total of payments.
function instalments(s) {
  const tot = totalFee(s), base = Math.round(tot / FEE_AT.length), paid = paidSum(s); let acc = 0;
  return FEE_AT.map((cls, i) => { const amt = i === FEE_AT.length - 1 ? tot - base * (FEE_AT.length - 1) : base; acc += amt; return { cls, amount: amt, paid: paid >= acc - 0.01 }; });
}
// Date of the class `cls`, estimated from the regular weekday (counting from today).
function classDate(s, cls) {
  const ahead = cls - curWeekNo(s); if (!hasDay(s)) return null;
  const d = parseISO(todayISO()); let k = (Number(s.dayIdx) - d.getDay() + 7) % 7; d.setDate(d.getDate() + k + Math.max(0, ahead) * 7); return localISO(d);
}
function nextFee(s) { const ins = instalments(s), n = ins.find(x => !x.paid); if (!n) return null; return Object.assign({ date: n.cls >= curWeekNo(s) ? classDate(s, n.cls) : null, late: n.cls < curWeekNo(s) || (n.cls === curWeekNo(s) && classesDone(s) >= n.cls) }, n); }
const groupOf = s => isArthur(s) ? 'Arthur' : (Number(s.dayIdx) === 1 ? 'MukiMon' : Number(s.dayIdx) === 3 ? 'MukiWed' : 'MukiOther');
const GROUPS = ['MukiMon', 'MukiWed', 'MukiOther', 'Arthur'];
const sortStudents = list => list.slice().sort((a, b) => GROUPS.indexOf(groupOf(a)) - GROUPS.indexOf(groupOf(b)) || slotSort(a) - slotSort(b) || (a.name || '').localeCompare(b.name || ''));

// ---------- state ----------
let auth = null, db = null, me = null, owner = false;
let students = new Map(), portals = new Map(), notices = [], files = [], lastPortal, myNotices = { all: [], mine: [] };
const fileUrls = {};
let unsubs = [];
let mentorFilter = 'all', moneyFilter = 'all', noticeGroup = 'Muki';
try { mentorFilter = localStorage.getItem('tmb-mentor') || 'all'; moneyFilter = localStorage.getItem('tmb-mentor2') || 'all'; } catch (e) {}

function rerender() {
  $('#today').textContent = new Date().toLocaleDateString(lang === 'ko' ? 'ko-KR' : 'en-AU', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
  if (owner) { renderStudents(); renderMoney(); renderNotices(); }
  else if (lastPortal !== undefined) renderMine(lastPortal);
}

// ---------- language + tabs ----------
function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-t]').forEach(n => { const v = t(n.dataset.t); if (/<b>/.test(v)) n.innerHTML = v; else n.textContent = v; });
  document.querySelectorAll('.langsw button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  document.title = 'TOMODACHI';
  showDoc(curDoc); renderCurriculum(); renderFiles(); rerender();
}
document.querySelectorAll('.langsw button').forEach(b => b.addEventListener('click', () => { lang = b.dataset.lang; try { localStorage.setItem('tmb-lang', lang); } catch (e) {} applyLang(); }));
function showTab(name) {
  document.querySelectorAll('nav.tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
  ['mine', 'students', 'money', 'curriculum', 'materials'].forEach(x => { const sec = $('#tab-' + x); if (sec) sec.hidden = x !== name; });
  try { localStorage.setItem('tmb-tab4', name); } catch (e) {}
}
document.querySelectorAll('nav.tabs button').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
let curDoc = null;
function showDoc(name) {
  curDoc = name; $('#mat-home').hidden = !!name; $('#mat-doc').hidden = !name;
  document.querySelectorAll('article.doc').forEach(a => { a.hidden = !(a.dataset.docid === name && a.dataset.lang === lang); });
}
document.querySelectorAll('.matcard').forEach(b => b.addEventListener('click', () => { showDoc(b.dataset.doc); window.scrollTo(0, 0); }));
$('#mat-back').addEventListener('click', () => showDoc(null));
function setFilter(sel, val, key) { document.querySelectorAll(sel + ' button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.m === val))); try { localStorage.setItem(key, val); } catch (e) {} }
document.querySelectorAll('#mfilter button').forEach(b => b.addEventListener('click', () => { mentorFilter = b.dataset.m; setFilter('#mfilter', mentorFilter, 'tmb-mentor'); renderStudents(); }));
document.querySelectorAll('#money-filter button').forEach(b => b.addEventListener('click', () => { moneyFilter = b.dataset.m; setFilter('#money-filter', moneyFilter, 'tmb-mentor2'); renderMoney(); }));
setFilter('#mfilter', mentorFilter, 'tmb-mentor'); setFilter('#money-filter', moneyFilter, 'tmb-mentor2');

// ---------- shared pieces ----------
const sref = id => doc(db, 'students', id);
async function saveStudent(id, fields) { try { await updateDoc(sref(id), fields); return true; } catch (e) { setStatus(t('saveFail')); return false; } }
function delBtn(fn, label) { const b = el('button', { class: 'linkbtn', type: 'button', text: label || '×', 'aria-label': t('del') }); b.addEventListener('click', () => { if (b.dataset.armed) fn(); else { b.dataset.armed = '1'; b.textContent = t('reallyDel'); b.style.color = 'var(--bad)'; } }); return b; }
function noteBox(id, field, value, ph) {
  const ta = el('textarea', { placeholder: ph, maxlength: '2000', 'aria-label': ph }); ta.value = value || '';
  const ok = el('div', { class: 'saved' });
  ta.addEventListener('change', async () => { if (await saveStudent(id, { [field]: ta.value.trim() })) { ok.textContent = t('savedOk'); setTimeout(() => { ok.textContent = ''; }, 1500); } });
  return [ta, ok];
}
function dotsRow(s, editable) {
  const done = classesDone(s), row = el('div', { class: 'dots', role: 'group', 'aria-label': t('classes') });
  for (let i = 1; i <= TOTAL_CLASSES; i++) {
    const b = el('button', { type: 'button', class: 'dot' + (i <= done ? ' on' : '') + (FEE_AT.includes(i) ? ' fee' : ''), text: String(i), 'aria-label': t('classN', i), 'aria-pressed': String(i <= done), disabled: !editable });
    if (editable) b.addEventListener('click', () => saveStudent(s.id, { classesDone: i === done ? i - 1 : i }));
    row.append(b);
  }
  return row;
}
const groupTitle = g => ({ MukiMon: ['MUKI', t('every', dayName(1))], MukiWed: ['MUKI', t('every', dayName(3))], MukiOther: ['MUKI', t('otherDays')], Arthur: ['ARTHUR', t('arthurStudents')] })[g];
function groupHead(g, n) { const [k, title] = groupTitle(g); return el('div', { class: 'grp' }, el('h2', {}, el('span', { class: 'k', text: k }), document.createTextNode(title)), el('span', { class: 'cnt', text: t('people', n) })); }
function grouped(filter) { const out = new Map(); for (const s of sortStudents([...students.values()].filter(s => matchMentor(s, filter)))) { const g = groupOf(s); if (!out.has(g)) out.set(g, []); out.get(g).push(s); } return out; }

// ---------- students tab ----------
function renderStudents() {
  const box = $('#groups'); box.textContent = '';
  const gs = grouped(mentorFilter);
  if (!gs.size) { box.append(el('p', { class: 'muted', style: 'margin:24px 6px', text: t('noStudents') })); return; }
  for (const [g, list] of gs) {
    box.append(groupHead(g, list.length));
    const grid = el('div', { class: 'grid' });
    for (const s of list) {
      const done = classesDone(s), edit = el('button', { class: 'iconbtn', type: 'button', text: '⋯', 'aria-label': t('editStudent') });
      edit.addEventListener('click', () => openEdit(s.id));
      const [ta, ok] = noteBox(s.id, 'note', s.note, t('notePh'));
      grid.append(el('div', { class: 'scard' },
        el('div', { class: 'shead' }, el('div', { class: 'nm' }, el('b', { text: s.name }), el('small', { text: `${slotText(s)}${s.email ? ' · ' + t('linkedShort') : ''}` })), el('span', { class: 'wkbadge', text: done >= TOTAL_CLASSES ? t('allDone') : t('weekOf', curWeekNo(s)) }), edit),
        dotsRow(s, true),
        el('div', { class: 'dotlbl' }, el('span', { text: t('doneOf', done) }), el('span', { text: t('feeDots') })),
        ta, ok));
    }
    box.append(grid);
  }
}

// ---------- fees tab ----------
function payList(s, field, withMethod) {
  const wrap = el('div', { class: 'plist' });
  const list = (s[field] || []).slice().sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  if (!list.length) wrap.append(el('div', { class: 'small muted', text: t('noPaid') }));
  for (const p of list) wrap.append(el('div', { class: 'pr' }, el('span', { class: 'd', text: (p.date ? fmtDate(p.date) : t('noRecord')) + (withMethod && p.note ? ' · ' + p.note : '') }), el('span', { class: 'a', text: money(p.amount) }), delBtn(() => saveStudent(s.id, { [field]: (s[field] || []).filter(x => x.id !== p.id) }))));
  const d = el('input', { type: 'date', 'aria-label': t('colDate') }); d.value = todayISO();
  const a = el('input', { type: 'number', min: '0', step: '1', placeholder: '$', 'aria-label': t('colAmount') });
  const add = el('button', { class: 'btn minibtn', type: 'button', text: t('add') });
  add.addEventListener('click', async () => { const amt = Number(a.value); if (!amt) { a.focus(); return; } const item = { id: uid(), date: d.value, amount: amt }; if (withMethod) item.account = 'Cash'; if (await saveStudent(s.id, { [field]: [...(s[field] || []), item] })) a.value = ''; });
  return [wrap, el('div', { class: 'addrow' }, d, a, add)];
}
function renderMoney() {
  const box = $('#money'); box.textContent = '';
  for (const [g, list] of grouped(moneyFilter)) {
    box.append(groupHead(g, list.length));
    const grid = el('div', { class: 'grid' });
    for (const s of list) {
      const card = el('div', { class: 'fcard' }, el('div', { class: 'shead' }, el('div', { class: 'nm' }, el('b', { text: s.name }), el('small', { text: slotText(s) })), el('span', { class: 'wkbadge', text: t('weekOf', curWeekNo(s)) })));
      if (isArthur(s)) {
        card.append(el('div', { class: 'fnum' }, el('div', {}, el('div', { class: 'k', text: t('paidTotalK') }), el('div', { class: 'v', text: `${money(paidSum(s))}` })), el('div', {}, el('div', { class: 'k', text: t('commK') }), el('div', { class: 'v', text: money(commSum(s)) }))));
        card.append(el('div', { class: 'sublbl', text: t('payHist') }), ...payList(s, 'payments', true));
        card.append(el('div', { class: 'sublbl', text: t('commHist') }), ...payList(s, 'comms', false));
      } else {
        const ins = instalments(s), nf = nextFee(s);
        card.append(el('div', { class: 'fnum' }, el('div', {}, el('div', { class: 'k', text: t('paidTotalK') }), el('div', { class: 'v', text: `${money(paidSum(s))} / ${money(totalFee(s))}` }))));
        card.append(el('div', { class: 'inst' }, ...ins.map(x => el('span', { class: x.paid ? 'paid' : (nf && nf.cls === x.cls ? 'next' : ''), text: `${t('classN', x.cls)} · ${x.paid ? '✓' : money(x.amount)}` }))));
        card.append(el('div', { class: 'nextfee' + (nf && nf.late ? ' late' : ''), text: !nf ? t('feeAllPaid') : nf.late ? t('feeLate', nf.cls, money(nf.amount)) : t('feeNext', nf.cls, nf.date ? fmtDate(nf.date) : '-', money(nf.amount)) }));
        card.append(el('div', { class: 'sublbl', text: t('payHist') }), ...payList(s, 'payments', true));
      }
      const [ta, ok] = noteBox(s.id, 'feeNote', s.feeNote, t('feeNotePh'));
      card.append(ta, ok); grid.append(card);
    }
    box.append(grid);
  }
}

// ---------- notices ----------
document.querySelectorAll('#n-group button').forEach(b => b.addEventListener('click', () => { noticeGroup = b.dataset.g; document.querySelectorAll('#n-group button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }));
$('#n-toggle').addEventListener('click', () => { $('#n-form').hidden = !$('#n-form').hidden; if (!$('#n-form').hidden) $('#n-text').focus(); });
$('#n-form').addEventListener('submit', async e => {
  e.preventDefault(); const text = $('#n-text').value.trim(); if (!text) return;
  try { await addDoc(collection(db, 'notices', noticeGroup, 'items'), { text, at: Date.now(), group: noticeGroup }); $('#n-text').value = ''; $('#n-form').hidden = true; setStatus(t('noticeSent')); setTimeout(() => setStatus(''), 1800); } catch (err) { setStatus(t('saveFail')); }
});
$('#n-mail').addEventListener('click', () => {
  const to = [...students.values()].filter(s => s.email && (noticeGroup === 'all' || mentorKey(s) === noticeGroup)).map(s => s.email);
  location.href = `mailto:?bcc=${encodeURIComponent(to.join(','))}&subject=${encodeURIComponent('TOMODACHI')}&body=${encodeURIComponent($('#n-text').value)}`;
});
function noticeItem(n, canDel) {
  const g = n.group === 'all' ? t('toAll') : n.group === 'Arthur' ? t('toArthur') : t('toMuki');
  const meta = el('div', { class: 'meta' }, el('span', { text: `${fmtStamp(n.at)}${canDel ? ' · ' + g : ''}` }));
  if (canDel) meta.append(delBtn(() => deleteDoc(doc(db, 'notices', n.group, 'items', n.id)).catch(() => setStatus(t('saveFail')))));
  return el('div', { class: 'nitem' }, meta, el('p', { text: n.text }));
}
function renderNotices() { const box = $('#n-list'); box.textContent = ''; notices.slice().sort((a, b) => b.at - a.at).slice(0, 6).forEach(n => box.append(noticeItem(n, true))); }

// ---------- add / edit sheet ----------
function openSheet(title, body) { $('#sheet-body').textContent = ''; const close = el('button', { class: 'iconbtn', type: 'button', text: '×', 'aria-label': t('cancel') }); close.addEventListener('click', closeSheet); $('#sheet-body').append(el('div', { class: 'sheet-h' }, el('h2', { text: title }), close), body); $('#sheet').hidden = false; $('#scrim').hidden = false; }
function closeSheet() { $('#sheet').hidden = true; $('#scrim').hidden = true; $('#sheet-body').textContent = ''; }
$('#scrim').addEventListener('click', closeSheet);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });
function field(label, input) { return el('label', { class: 'f' }, el('span', { text: label }), input); }
function studentForm(s) {
  const inp = (type, v, attrs = {}) => { const i = el('input', Object.assign({ type }, attrs)); i.value = v == null ? '' : v; return i; };
  const name = inp('text', s.name, { maxlength: '60', required: true }), day = el('select'), time = inp('time', s.time || '11:00'), mentor = el('select'), contact = inp('text', s.contact, { maxlength: '120' }), email = inp('email', s.email, { maxlength: '200', placeholder: 'name@gmail.com' }), total = inp('number', s.total || 6000, { min: '0', step: '100' });
  day.append(el('option', { value: '', text: t('slotUnset') })); [1, 2, 3, 4, 5, 6, 0].forEach(i => day.append(el('option', { value: String(i), text: dayName(i) }))); day.value = hasDay(s) ? String(s.dayIdx) : '';
  ['Muki', 'Arthur'].forEach(m => mentor.append(el('option', { value: m, text: m }))); mentor.value = mentorKey(s);
  const form = el('form', { class: 'stackf' }, field(t('lName'), name), el('div', { class: 'frow' }, field(t('lDay'), day), field(t('lTime'), time)), el('div', { class: 'frow' }, field(t('lMentor'), mentor), field(t('lTotal'), total)), field(t('lContact'), contact), field(t('lSEmail'), email), el('p', { class: 'small muted', style: 'margin:0', text: t('accessHelp3') }));
  const read = () => ({ name: name.value.trim(), dayIdx: day.value === '' ? null : Number(day.value), time: time.value, mentor: mentor.value, contact: contact.value.trim(), email: normEmail(email.value), total: Number(total.value) || 6000 });
  return [form, read];
}
function openEdit(id) {
  const s = students.get(id); const [form, read] = studentForm(s);
  const save = el('button', { class: 'btn primary', type: 'submit', text: t('save') });
  const del = delBtn(async () => { closeSheet(); try { if (s.email) await deleteDoc(doc(db, 'portal', normEmail(s.email))); await deleteDoc(sref(id)); } catch (e) { setStatus(t('saveFail')); } }, t('delStudent'));
  form.append(el('div', { class: 'rowbtns', style: 'justify-content:space-between' }, save, del));
  form.addEventListener('submit', async e => { e.preventDefault(); const v = read(); if (!v.name) return; const old = normEmail(s.email); if (old && old !== v.email) { try { await deleteDoc(doc(db, 'portal', old)); } catch (err) {} } if (await saveStudent(id, v)) closeSheet(); });
  openSheet(s.name, form);
}
$('#show-add').addEventListener('click', () => {
  const [form, read] = studentForm({ mentor: mentorFilter === 'Arthur' ? 'Arthur' : 'Muki', total: 6000 });
  form.append(el('div', { class: 'rowbtns' }, el('button', { class: 'btn primary', type: 'submit', text: t('add') })));
  form.addEventListener('submit', async e => { e.preventDefault(); const v = read(); if (!v.name) return; try { await addDoc(collection(db, 'students'), Object.assign(v, { classesDone: 0, payments: [], comms: [], note: '', feeNote: '', state: 'active', createdAt: Date.now() })); closeSheet(); } catch (err) { setStatus(t('saveFail')); } });
  openSheet(t('addStudent'), form);
});

// ---------- backup ----------
$('#import-file').addEventListener('change', async () => {
  const f = $('#import-file').files[0]; if (!f) return;
  try { const data = JSON.parse(await f.text()); const st = data.students || {}; const ids = Object.keys(st); if (!ids.length) throw new Error('empty');
    if (confirm(t('importConfirm', ids.length))) { const b = writeBatch(db); ids.forEach(id => b.set(doc(db, 'students', id), st[id])); await b.commit(); setStatus(t('importDone', ids.length)); } }
  catch (e) { setStatus(t('importFail')); }
  $('#import-file').value = '';
});
$('#export-btn').addEventListener('click', () => {
  const data = { app: 'tomodachi-board', version: 2, savedAt: new Date().toISOString(), students: Object.fromEntries([...students].map(([id, s]) => { const c = Object.assign({}, s); delete c.id; return [id, c]; })) };
  const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' })), download: `tomodachi-board-${todayISO()}.json` });
  document.body.append(a); a.click(); a.remove();
});

// ---------- modes ----------
function setMode(isOwner) {
  owner = isOwner;
  document.querySelectorAll('.owner-only').forEach(x => { x.hidden = !owner; });
  document.querySelector('nav.tabs [data-tab="mine"]').hidden = owner;
  subFiles();
  if (owner) ownerInit(); else studentInit();
}
function ownerInit() {
  let tab = 'students'; try { const x = localStorage.getItem('tmb-tab4'); if (x && x !== 'mine') tab = x; } catch (e) {}
  showTab(tab);
  unsubs.push(onSnapshot(collection(db, 'portal'), snap => { portals = new Map(snap.docs.map(d => [d.id, d.data()])); syncPortals(); }, () => {}));
  const parts = {};
  ['Muki', 'Arthur', 'all'].forEach(g => unsubs.push(onSnapshot(query(collection(db, 'notices', g, 'items'), orderBy('at', 'desc'), limit(20)), q => { parts[g] = q.docs.map(d => Object.assign({ id: d.id }, d.data(), { group: g })); notices = [].concat(...Object.values(parts)); renderNotices(); }, () => {})));
}
function studentInit() {
  showTab('mine'); setStatus(t('loading'));
  const email = normEmail(me.email); let noticeSubs = [];
  unsubs.push(onSnapshot(doc(db, 'portal', email), d => {
    setStatus(''); lastPortal = d.exists() ? d.data() : null; renderMine(lastPortal);
    if (lastPortal && !noticeSubs.length) {
      const sub = (g, key) => onSnapshot(query(collection(db, 'notices', g, 'items'), orderBy('at', 'desc'), limit(10)), q => { myNotices[key] = q.docs.map(x => x.data()); renderMine(lastPortal); }, () => {});
      noticeSubs = [sub('all', 'all'), sub(lastPortal.mentor === 'Arthur' ? 'Arthur' : 'Muki', 'mine')]; unsubs.push(...noticeSubs);
    }
  }, () => { setStatus(''); lastPortal = null; renderMine(null); }));
}

// ---------- apprentice home ----------
function renderMine(p) {
  const box = $('#mine'); box.textContent = '';
  if (!p) { box.append(el('div', { class: 'card' }, el('h2', { text: t('notLinked') }), el('p', { text: t('notLinkedBody', me ? me.email : '') }))); return; }
  const done = Math.min(TOTAL_CLASSES, Number(p.classesDone) || 0), wk = Math.min(TOTAL_CLASSES, done + 1);
  const dots = el('div', { class: 'dots' }); for (let i = 1; i <= TOTAL_CLASSES; i++) dots.append(el('span', { class: 'dot' + (i <= done ? ' on' : '') + (FEE_AT.includes(i) ? ' fee' : ''), text: String(i) }));
  box.append(el('div', { class: 'card hero' }, el('div', { class: 'hello', text: t('hello', p.name) }), el('div', { class: 'wk', text: done >= TOTAL_CLASSES ? t('allDone') : t('weekBig', wk) }), el('div', { class: 'of', text: t('ofTotal', done) }), dots));
  const grid = el('div', { class: 'mgrid' });
  const info = el('div', { class: 'card' }, el('h2', { text: t('myInfo'), style: 'margin-bottom:8px' }), el('div', { class: 'kv' }, el('span', { text: t('regular') }), el('b', { text: slotText(p) })));
  const nc = p.nextClass; if (nc) info.append(el('div', { class: 'kv' }, el('span', { text: t('nextClass') }), el('b', { text: `${fmtDate(nc)} · ${t('classN', wk)}` })));
  grid.append(info);
  const fee = el('div', { class: 'card' }, el('h2', { text: '💰 ' + t('feeNotice'), style: 'margin-bottom:8px' }));
  (p.fees || []).forEach(f => fee.append(el('div', { class: 'kv' }, el('span', { text: t('feeAtClass', f.cls) }), el('span', {}, el('b', { text: money(f.amount) + ' ' }), el('span', { class: 'pill ' + (f.paid ? 'good' : 'warn'), text: f.paid ? t('feePaid') : t('feeDue') })))));
  grid.append(fee);
  const ns = [...myNotices.all, ...myNotices.mine].sort((a, b) => b.at - a.at);
  const nb = el('div', { class: 'card ncard' }, el('h2', { text: '📢 ' + t('noticeT') }));
  const nl = el('div', { class: 'nlist' }); if (!ns.length) nl.append(el('div', { class: 'small muted', text: t('noNotices') })); ns.slice(0, 8).forEach(n => nl.append(noticeItem(n, false))); nb.append(nl);
  grid.append(nb);
  box.append(grid);
}

// ---------- apprentice portal sync (owner writes a safe copy keyed by email) ----------
function portalPayload(s) {
  const ins = instalments(s);
  return { name: s.name || '', mentor: mentorKey(s), dayIdx: hasDay(s) ? Number(s.dayIdx) : null, time: s.time || '', classesDone: classesDone(s), nextClass: classDate(s, curWeekNo(s)),
    fees: ins.map(x => ({ cls: x.cls, amount: x.amount, paid: x.paid })) };
}
let syncing = false;
async function syncPortals() {
  if (!owner || syncing) return; syncing = true;
  try { for (const s of students.values()) { const em = normEmail(s.email); if (!em) continue; const want = portalPayload(s); if (JSON.stringify(portals.get(em)) !== JSON.stringify(want)) { await setDoc(doc(db, 'portal', em), want); portals.set(em, want); } } }
  catch (e) { setStatus(t('saveFail')); }
  syncing = false;
}
