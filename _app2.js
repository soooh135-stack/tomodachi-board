import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, onAuthStateChanged, signOut, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, collection, doc, onSnapshot, updateDoc, setDoc, addDoc, deleteDoc, query, orderBy, limit, writeBatch, getDocs } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

// ---------- language ----------
let lang = 'ko';
try { lang = localStorage.getItem('tmb-lang') || ((navigator.language || '').startsWith('ko') ? 'ko' : 'en'); } catch (e) {}
const t = (k, ...a) => { const v = (I18N[lang] || I18N.ko)[k]; return typeof v === 'function' ? v(...a) : (v == null ? k : v); };
const L = o => (o && typeof o === 'object') ? (o[lang] || o.ko) : o;

// ---------- helpers ----------
const $ = s => document.querySelector(s);
const el = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v; else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v); } for (const k of kids) if (k != null) e.append(k); return e; };
window.$ = $; window.el = el;
const pad = n => String(n).padStart(2, '0');
const localISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayISO = () => localISO(new Date());
const parseISO = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const DAYS_KO = ['일', '월', '화', '수', '목', '금', '토'];
const DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAYS_EN_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const fmtDate = iso => { if (!iso) return '-'; const d = parseISO(iso); return lang === 'ko' ? `${d.getMonth() + 1}/${d.getDate()} (${DAYS_KO[d.getDay()]})` : `${DAYS_EN[d.getDay()]} ${d.getDate()} ${d.toLocaleDateString('en-AU', { month: 'short' })}`; };
const fmtStamp = ms => { const d = new Date(ms); return `${fmtDate(localISO(d))} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const ampm = tm => { if (!tm) return ''; const [h, m] = tm.split(':').map(Number); const hh = h % 12 === 0 ? 12 : h % 12;
  return lang === 'ko' ? `${h < 12 ? '오전' : '오후'} ${hh}시${m ? ' ' + m + '분' : ''}` : `${hh}${m ? ':' + pad(m) : ''} ${h < 12 ? 'am' : 'pm'}`; };
const hasDay = s => s.dayIdx != null && s.dayIdx !== '';
const dayName = i => lang === 'ko' ? DAYS_KO[i] : DAYS_EN_LONG[i];
const slotText = s => !hasDay(s) ? t('slotUnset') : `${t('every', dayName(s.dayIdx))}${s.time ? ' ' + ampm(s.time) : ''}`;
const slotSort = s => !hasDay(s) ? 99999 : ((Number(s.dayIdx) + 6) % 7) * 1440 + (s.time ? Number(s.time.slice(0, 2)) * 60 + Number(s.time.slice(3, 5)) : 0);
const money = n => '$' + (Number(n) || 0).toLocaleString('en-AU', { maximumFractionDigits: 2 });
const uid = () => Math.random().toString(36).slice(2, 10);
const isArthur = s => /arthur|아서/i.test(s.mentor || '');
const mentorKey = s => isArthur(s) ? 'Arthur' : 'Muki';
const matchMentor = (s, m) => m === 'all' || mentorKey(s) === m;
const sumBy = (list, f) => list.reduce((a, p) => a + (Number(p[f]) || 0), 0);
const stat = (k, v, sub, cls) => el('div', { class: 'stat' }, el('div', { class: 'k', text: k }), el('div', { class: 'v' + (cls ? ' ' + cls : ''), text: v }), sub ? el('div', { class: 's', text: sub }) : null);
const daysUntil = iso => Math.round((parseISO(iso) - parseISO(todayISO())) / 864e5);
const weekOf = n => WEEKS.find(w => w.n === n);
const checkDocId = n => (n >= 9 ? 'p9' : 'w' + n);
const reqKeys = w => w.groups.flatMap(g => g[1].map(i => i[0]));
const progressWeek = s => { const d = s.done || {}; for (let n = 1; n <= 15; n++) if (!d['w' + n]) return n; return 16; };
const doneCount = s => Object.values(s.done || {}).filter(Boolean).length;
const nextDue = s => (s.dues || []).filter(d => !d.paidDate).sort((a, b) => a.date.localeCompare(b.date))[0];
const nextClass = s => { const td = todayISO(); return (s.sessions || []).filter(x => x.date >= td).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))[0]; };
const dueTone = d => { if (!d) return ''; const n = daysUntil(d.date); return n < 0 ? 'due-late' : n <= 7 ? 'due-soon' : ''; };
const dueWhen = d => { const n = daysUntil(d.date); return n < 0 ? t('ago', -n) : n === 0 ? t('today') : t('inDays', n); };
const methodLabel = a => (!a || /^(cash|현금)$/i.test(a)) ? t('cash') : a;
const normEmail = e => (e || '').trim().toLowerCase();
const weekTitle = w => w.phase ? (lang === 'ko' ? '9~15주차' : 'Weeks 9–15') : t('weekN', w.n);
function setStatus(msg) { const s = $('#db-status'); s.textContent = msg || ''; s.hidden = !msg; }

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
function nextFee(s) { const ins = instalments(s), n = ins.find(x => !x.paid); if (!n) return null; const ov = (s.dueDates || {})[n.cls]; return Object.assign({ manual: !!ov, date: ov || (n.cls >= curWeekNo(s) ? classDate(s, n.cls) : null), late: n.cls < curWeekNo(s) || (n.cls === curWeekNo(s) && classesDone(s) >= n.cls) }, n); }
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
        hwButton(s),
        el('div', { class: 'dotlbl' }, el('span', { text: t('doneOf', done) }), el('span', { text: t('feeDots') })),
        ta, ok));
    }
    box.append(grid);
  }
}

const hwId = txt => 'h' + Array.from(txt).reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36);
const cleanLines = txt => String(txt || '').split('\n').map(x => x.replace(/^[-•*\d.)\s]+/, '').trim()).filter(Boolean).slice(0, 12);
const linesToItems = (ko, en) => { const a = cleanLines(ko), b = cleanLines(en), n = Math.max(a.length, b.length), out = []; for (let i = 0; i < n; i++) { const text = a[i] || b[i]; out.push({ id: hwId(text), text, textEn: b[i] || '' }); } return out; };
const hwText = it => lang === 'en' ? (it.textEn || it.text) : (it.text || it.textEn);
function currHomework(week) { const w = WEEKS.find(x => x.n === Math.min(week, 9)); if (!w) return [[], []]; const items = w.groups.filter(g => /숙제|homework/i.test(g[0].ko + g[0].en)).flatMap(g => g[1]); return [items.map(i => i[1]), items.map(i => i[2])]; }
function hwButton(s) {
  const items = (s.homework && s.homework.items) || [], dn = hwDoneAll.get(normEmail(s.email)) || {}, k = items.filter(i => dn[i.id]).length;
  const b = el('button', { type: 'button', class: 'hwbtn' }, el('span', { text: '📝 ' + t('hwT') }), el('span', { class: 'muted', text: items.length ? `${t('hwCount', items.length)}${s.email ? ' · ✓ ' + k : ''}` : t('hwAdd') }));
  b.addEventListener('click', () => {
    const ta = el('textarea', { rows: '5', placeholder: t('hwPh') }); ta.value = items.map(i => i.text).join('\n');
    const taEn = el('textarea', { rows: '5', placeholder: t('hwPhEn') }); taEn.value = items.map(i => i.textEn || '').join('\n');
    const fromCurr = el('button', { class: 'linkbtn', type: 'button', text: t('hwFromCurr') }); fromCurr.addEventListener('click', () => { const [k, e] = currHomework(Number(wk.value) || curWeekNo(s)); if (k.length) { ta.value = k.join('\n'); taEn.value = e.join('\n'); } });
    const wk = el('input', { type: 'number', min: '1', max: '12' }); wk.value = (s.homework && s.homework.week) || curWeekNo(s);
    const save = el('button', { class: 'btn primary', type: 'button', text: t('save') }), clear = el('button', { class: 'linkbtn', type: 'button', text: t('hwClear') });
    save.addEventListener('click', async () => { if (await saveStudent(s.id, { homework: { week: Number(wk.value) || curWeekNo(s), items: linesToItems(ta.value, taEn.value), at: Date.now() } })) closeSheet(); });
    clear.addEventListener('click', async () => { if (await saveStudent(s.id, { homework: { items: [], at: Date.now() } })) closeSheet(); });
    const st = items.length && s.email ? el('div', { class: 'small muted', text: items.map(i => (dn[i.id] ? '✓ ' : '○ ') + i.text).join('\n'), style: 'white-space:pre-wrap' }) : null;
    openSheet(`📝 ${s.name}`, el('div', { class: 'stackf' }, field(t('hwWeek'), wk), fromCurr, field(t('hwLines'), ta), field(t('hwLinesEn'), taEn), st, el('div', { class: 'rowbtns', style: 'justify-content:space-between' }, save, clear)));
  });
  return b;
}

// ---------- fees tab ----------
function payList(s, field, withMethod) {
  const wrap = el('div', { class: 'plist' });
  const list = (s[field] || []).slice().sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  if (!list.length) wrap.append(el('div', { class: 'small muted', text: t('noPaid') }));
  for (const p of list) {
    const row = el('button', { type: 'button', class: 'pr tap', 'aria-label': t('tapEdit') }, el('span', { class: 'd', text: (p.date ? fmtDate(p.date) : t('noRecord')) + (p.note ? ' · ' + p.note : '') }), el('span', { class: 'a', text: money(p.amount) }), el('span', { class: 'ed', text: '✎' }));
    row.addEventListener('click', () => {
      const d = el('input', { type: 'date', 'aria-label': t('colDate') }); d.value = p.date || '';
      const a = el('input', { type: 'number', min: '0', step: '1', 'aria-label': t('colAmount') }); a.value = p.amount;
      const n = el('input', { type: 'text', maxlength: '120', placeholder: t('lMemo'), 'aria-label': t('lMemo') }); n.value = p.note || '';
      const ok = el('button', { class: 'btn minibtn primary', type: 'button', text: t('save') }), no = el('button', { class: 'linkbtn', type: 'button', text: t('cancel') });
      const del = delBtn(() => saveStudent(s.id, { [field]: (s[field] || []).filter(x => x.id !== p.id) }), t('del'));
      ok.addEventListener('click', () => saveStudent(s.id, { [field]: (s[field] || []).map(x => x.id === p.id ? Object.assign({}, x, { date: d.value, amount: Number(a.value) || 0, note: n.value.trim() }) : x) }));
      no.addEventListener('click', () => renderMoney());
      row.replaceWith(el('div', { class: 'predit' }, el('div', { class: 'addrow' }, d, a), n, el('div', { class: 'rowbtns' }, ok, no, del)));
      a.focus();
    });
    wrap.append(row);
  }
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
        if (!nf) card.append(el('div', { class: 'nextfee', text: t('feeAllPaid') }));
        else {
          const nb = el('button', { type: 'button', class: 'nextfee tap' + (nf.late && !nf.manual ? ' late' : ''), text: (nf.late && !nf.manual ? t('feeLate', nf.cls, money(nf.amount)) : t(nf.manual ? 'feeNextSet' : 'feeNext', nf.cls, nf.date ? fmtDate(nf.date) : '-', money(nf.amount))) + '  ✎' });
          nb.addEventListener('click', () => {
            const d = el('input', { type: 'date', 'aria-label': t('colDate') }); d.value = nf.date || '';
            const ok = el('button', { class: 'btn minibtn primary', type: 'button', text: t('save') }), auto = el('button', { class: 'linkbtn', type: 'button', text: t('autoDate') }), no = el('button', { class: 'linkbtn', type: 'button', text: t('cancel') });
            ok.addEventListener('click', () => d.value && saveStudent(s.id, { dueDates: Object.assign({}, s.dueDates || {}, { [nf.cls]: d.value }) }));
            auto.addEventListener('click', () => { const dd = Object.assign({}, s.dueDates || {}); delete dd[nf.cls]; saveStudent(s.id, { dueDates: dd }); });
            no.addEventListener('click', () => renderMoney());
            nb.replaceWith(el('div', { class: 'predit' }, el('div', { class: 'sublbl', text: t('dueDateFor', nf.cls) }), d, el('div', { class: 'rowbtns' }, ok, auto, no)));
          });
          card.append(nb);
        }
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
let composeType = 'notice';
document.querySelectorAll('#n-type button').forEach(b => b.addEventListener('click', () => { composeType = b.dataset.k; document.querySelectorAll('#n-type button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); $('#n-text').placeholder = composeType === 'hw' ? t('hwPh') : ''; $('#n-mail').hidden = composeType === 'hw'; $('#n-text-en').hidden = composeType !== 'hw'; }));
$('#n-form').addEventListener('submit', async e => {
  e.preventDefault(); const text = $('#n-text').value.trim(); if (!text) return;
  if (composeType === 'hw') {
    const items = linesToItems(text, $('#n-text-en').value), targets = [...students.values()].filter(s => noticeGroup === 'all' || mentorKey(s) === noticeGroup);
    try { for (const s of targets) await updateDoc(sref(s.id), { homework: { week: curWeekNo(s), items, at: Date.now() } }); $('#n-text').value = ''; $('#n-text-en').value = ''; $('#n-form').hidden = true; setStatus(t('hwSent', targets.length)); setTimeout(() => setStatus(''), 1800); } catch (err) { setStatus(t('saveFail')); }
    return;
  }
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
  const pv = el('button', { class: 'btn', type: 'button', text: '👁 ' + t('previewBtn') }); pv.addEventListener('click', () => previewAs(id));
  form.append(el('div', { class: 'rowbtns', style: 'justify-content:space-between' }, save, pv, del));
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
  unsubs.push(onSnapshot(collection(db, 'hwdone'), q => { hwDoneAll = new Map(q.docs.map(d => [d.id, d.data().done || {}])); renderStudents(); }, () => {}));
  const parts = {};
  ['Muki', 'Arthur', 'all'].forEach(g => unsubs.push(onSnapshot(query(collection(db, 'notices', g, 'items'), orderBy('at', 'desc'), limit(20)), q => { parts[g] = q.docs.map(d => Object.assign({ id: d.id }, d.data(), { group: g })); notices = [].concat(...Object.values(parts)); renderNotices(); }, () => {})));
}
function studentInit() {
  showTab('mine'); setStatus(t('loading')); document.body.classList.add('appr');
  const email = normEmail(me.email); let noticeSubs = [];
  unsubs.push(onSnapshot(doc(db, 'hwdone', email), d => { hwDone = (d.exists() && d.data().done) || {}; if (lastPortal) renderMine(lastPortal); }, () => {}));
  unsubs.push(onSnapshot(doc(db, 'portal', email), d => {
    setStatus(''); lastPortal = d.exists() ? d.data() : null; renderMine(lastPortal);
    if (lastPortal && !noticeSubs.length) {
      const sub = (g, key) => onSnapshot(query(collection(db, 'notices', g, 'items'), orderBy('at', 'desc'), limit(10)), q => { myNotices[key] = q.docs.map(x => x.data()); renderMine(lastPortal); }, () => {});
      noticeSubs = [sub('all', 'all'), sub(lastPortal.mentor === 'Arthur' ? 'Arthur' : 'Muki', 'mine')]; unsubs.push(...noticeSubs);
    }
  }, () => { setStatus(''); lastPortal = null; renderMine(null); }));
}

// ---------- apprentice home ----------
const MILESTONES = { 1: ['이론', 'Theory'], 2: ['라이닝 · 쉐이딩', 'Lining · Shading'], 3: ['패킹', 'Packing'], 4: ['스텐실', 'Stencils'], 5: ['플래시', 'Flash'], 7: ['준비', 'Prep'], 8: ['셀프 타투 ✦', 'Self-tattoo ✦'], 9: ['손님 응대', 'Clients'], 12: ['수료 🎓', 'Graduation 🎓'] };
const esc = x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function journeyMap(done) {
  const cur = Math.min(TOTAL_CLASSES, done + 1), W = 310, rowH = 78, pd = 34, cols = [pd, W / 2, W - pd], pts = [];
  for (let i = 0; i < 12; i++) { const r = Math.floor(i / 3), c = i % 3; pts.push([r % 2 === 0 ? cols[c] : cols[2 - c], 30 + r * rowH]); }
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < 12; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; if (y0 === y1) d += ` L${x1} ${y1}`; else { const sd = x0 > W / 2 ? 1 : -1; d += ` C${x0 + sd * 46} ${y0} ${x1 + sd * 46} ${y1} ${x1} ${y1}`; } }
  const tgt = done >= TOTAL_CLASSES ? pts[11] : pts[cur - 1];
  let o = `<svg viewBox="0 0 ${W} ${30 + 3 * rowH + 40}" role="img" aria-label="${esc(t('ofTotal', done))}"><defs><filter id="jsh" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="3" dy="3" stdDeviation="3" flood-color="#bfc2ca"/><feDropShadow dx="-3" dy="-3" stdDeviation="3" flood-color="#ffffff"/></filter><linearGradient id="jlv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c3bde6"/><stop offset="1" stop-color="#9f98cd"/></linearGradient></defs>`;
  o += `<path d="${d}" fill="none" stroke="#d2d4da" stroke-width="10" stroke-linecap="round"/><path class="jprog" d="${d}" fill="none" stroke="url(#jlv)" stroke-width="4" stroke-linecap="round" stroke-dasharray="0 9999" data-tx="${tgt[0]}" data-ty="${tgt[1]}"/>`;
  pts.forEach(([x, y], i) => {
    const n = i + 1, isDone = n <= done, isCur = n === cur && done < TOTAL_CLASSES;
    if (isCur) o += `<circle cx="${x}" cy="${y}" r="21" fill="none" stroke="#a7a1cc" stroke-opacity=".35" stroke-width="6"/>`;
    o += `<circle cx="${x}" cy="${y}" r="${isCur ? 15 : 12}" fill="${isDone || isCur ? 'url(#jlv)' : '#e3e4e8'}"${isDone || isCur ? '' : ' filter="url(#jsh)"'}/>`;
    o += `<text class="jnum" x="${x}" y="${y}" fill="${isDone || isCur ? '#fff' : '#8f929b'}">${isDone ? '✓' : n}</text>`;
    if (FEE_AT.includes(n)) o += `<circle cx="${x + 10}" cy="${y - 10}" r="4" fill="#b48a45"/>`;
    const m = MILESTONES[n];
    if (m) { const anc = x < 60 ? 'start' : x > W - 60 ? 'end' : 'middle', lx = anc === 'start' ? x - 14 : anc === 'end' ? x + 14 : x; o += `<text class="jlbl${isCur ? ' cur' : ''}" x="${lx}" y="${y + (isCur ? 32 : 28)}" text-anchor="${anc}">${isCur ? '● ' : ''}${esc(m[lang === 'ko' ? 0 : 1])}</text>`; }
  });
  return o + '</svg>';
}
function fitProgress(root) {
  root.querySelectorAll('.jprog').forEach(p => {
    if (!p.getTotalLength) return; const tx = +p.dataset.tx, ty = +p.dataset.ty, full = p.getTotalLength(); let best = 0, bd = 1e9;
    for (let L = 0; L <= full; L += 2) { const q = p.getPointAtLength(L), dd = (q.x - tx) ** 2 + (q.y - ty) ** 2; if (dd < bd) { bd = dd; best = L; } }
    p.setAttribute('stroke-dasharray', `${best} 9999`);
  });
}
function gauge(pct, wk) {
  const N = 40, R = 52, C = 59; let o = '<svg viewBox="0 0 118 118" aria-hidden="true">';
  for (let i = 0; i < N; i++) { const a = -Math.PI / 2 + i / N * 2 * Math.PI, on = i < Math.round(pct / 100 * N); o += `<circle cx="${(C + R * Math.cos(a)).toFixed(1)}" cy="${(C + R * Math.sin(a)).toFixed(1)}" r="${on ? 3.1 : 2.4}" fill="${on ? '#2a2b30' : '#cfd1d7'}"/>`; }
  return o + `</svg><div class="c"><span>${lang === 'ko' ? wk + '주차' : 'WEEK ' + wk}</span><b>${pct}%</b></div>`;
}
let hwDone = {}, hwDoneAll = new Map();
function renderMine(p, target, preview) {
  const box = target || $('#mine'); box.textContent = '';
  if (!p) { box.append(el('div', { class: 'card' }, el('h2', { text: t('notLinked') }), el('p', { text: t('notLinkedBody', me ? me.email : '') }))); return; }
  const done = Math.min(TOTAL_CLASSES, Number(p.classesDone) || 0), wk = Math.min(TOTAL_CLASSES, done + 1), pct = Math.round(done / TOTAL_CLASSES * 100);
  // notice (left half) + progress gauge (right half)
  const ns = [...myNotices.all, ...myNotices.mine].sort((a, b) => b.at - a.at), n0 = ns[0];
  const ncard = el('div', { class: 'card halfcard ncard2' }, el('div', { class: 'k' }, el('span', { class: 'dotnew' + (n0 ? '' : ' off') }), document.createTextNode(n0 ? `${t('noticeK')} · ${fmtDate(localISO(new Date(n0.at)))}` : t('noticeK'))), el('div', { class: 'ntext', text: n0 ? n0.text : t('noNotices') }));
  if (ns.length) { const more = el('button', { class: 'linkbtn', type: 'button', text: t('allNotices') }); more.addEventListener('click', () => openSheet('📢 ' + t('noticeT'), el('div', { class: 'nlist' }, ...ns.map(n => noticeItem(n, false))))); ncard.append(more); }
  const gcard = el('div', { class: 'card halfcard gcard' }, el('div', { class: 'gauge', html: gauge(pct, wk) }), el('div', { class: 'gl', html: t('youThere', pct) }));
  box.append(el('div', { class: 'duo' }, ncard, gcard));
  // journey map
  const first = String(p.name || '').split(' ')[0];
  box.append(el('div', { class: 'card jcard' }, el('div', { class: 'jtitle', html: t('journeyT', esc(first)) }), el('div', { class: 'disc', text: t('journeyDisc') }),
    el('div', { class: 'wkrow' }, el('div', { class: 'big', html: `${pad(wk)}<small>/ ${TOTAL_CLASSES}</small>` }), p.nextClass && done < TOTAL_CLASSES ? el('span', { class: 'chip', text: `${t('nextShort')} · ${fmtDate(p.nextClass)}${p.time ? ' ' + ampm(p.time) : ''}` }) : null),
    el('div', { class: 'jmap', html: journeyMap(done) })));
  // homework
  const hw = p.homework || { items: [] }, items = hw.items || [];
  const hc = el('div', { class: 'card hwcard' }, el('div', { class: 'hwh' }, el('h3', { text: t('hwT') }), hw.week && items.length ? el('span', { class: 'due', text: t('hwFor', hw.week) }) : null));
  if (!items.length) hc.append(el('p', { class: 'small muted', style: 'margin:8px 0 0', text: t('hwNone') }));
  for (const it of items) {
    const on = !!hwDone[it.id], b = el('button', { type: 'button', class: 'task' + (on ? ' done' : ''), 'aria-pressed': String(on) }, el('span', { class: 'box', text: on ? '✓' : '' }), el('span', { class: 'tx', text: hwText(it) }));
    if (!preview) b.addEventListener('click', async () => { hwDone = Object.assign({}, hwDone, { [it.id]: !on }); renderMine(p); try { await setDoc(doc(db, 'hwdone', normEmail(me.email)), { done: hwDone, at: Date.now() }); } catch (e) {} });
    hc.append(b);
  }
  box.append(hc);
  // next fee + regular class
  const nf = (p.fees || []).find(f => !f.paid);
  box.append(el('div', { class: 'duo' },
    el('div', { class: 'card halfcard' }, el('div', { class: 'k', text: '💰 ' + t('nextFee') }), el('div', { class: 'v', text: nf ? money(nf.amount) : '✓' }), el('small', { class: 'vs', text: nf ? `${t('classN', nf.cls)}${nf.date ? ' · ' + fmtDate(nf.date) : ''}` : t('feeAllPaid') })),
    el('div', { class: 'card halfcard' }, el('div', { class: 'k', text: t('regular') }), el('div', { class: 'v', text: hasDay(p) ? dayName(p.dayIdx) : '-' }), el('small', { class: 'vs', text: p.time ? ampm(p.time) : '' }))));
  requestAnimationFrame(() => fitProgress(box));
}
function previewAs(id) {
  const s = students.get(id), wrap = el('div', { class: 'apprview' }), inner = el('div');
  const keepN = myNotices, keepH = hwDone;
  myNotices = { all: notices.filter(n => n.group === 'all'), mine: notices.filter(n => n.group === mentorKey(s)) }; hwDone = hwDoneAll.get(normEmail(s.email)) || {};
  renderMine(portalPayload(s), inner, true); myNotices = keepN; hwDone = keepH;
  wrap.append(el('p', { class: 'small muted', style: 'margin:0 0 14px', text: t('previewHelp') }), inner);
  openSheet(t('previewT', s.name), wrap); requestAnimationFrame(() => fitProgress(wrap));
}

// ---------- apprentice portal sync (owner writes a safe copy keyed by email) ----------
function portalPayload(s) {
  const ins = instalments(s);
  return { name: s.name || '', mentor: mentorKey(s), dayIdx: hasDay(s) ? Number(s.dayIdx) : null, time: s.time || '', classesDone: classesDone(s), nextClass: classDate(s, curWeekNo(s)),
    homework: s.homework || { items: [] },
    fees: ins.map(x => ({ cls: x.cls, amount: x.amount, paid: x.paid, date: x.paid ? null : ((s.dueDates || {})[x.cls] || (x.cls >= curWeekNo(s) ? classDate(s, x.cls) : null)) })) };
}
let syncing = false;
async function syncPortals() {
  if (!owner || syncing) return; syncing = true;
  try { for (const s of students.values()) { const em = normEmail(s.email); if (!em) continue; const want = portalPayload(s); if (JSON.stringify(portals.get(em)) !== JSON.stringify(want)) { await setDoc(doc(db, 'portal', em), want); portals.set(em, want); } } }
  catch (e) { setStatus(t('saveFail')); }
  syncing = false;
}

// interactive editing demo + feed demo (in the editing guide)
const MOTIFS = [
  '<path d="M100 78v92M100 92c-30-40-70-35-60 5 5 25 40 25 60 13M100 115c-25 10-45 35-30 50 15 10 25-15 30-35M100 92c30-40 70-35 60 5-5 25-40 25-60 13M100 115c25 10 45 35 30 50-15 10-25-15-30-35M100 78c-4-12-9-18-15-23M100 78c4-12 9-18 15-23M100 170c10 18-10 30 0 52"/><circle cx="62" cy="96" r="4"/><circle cx="138" cy="96" r="4"/>',
  '<path d="M100 215V120M100 170c-18-6-28-18-30-32M100 185c16-4 26-16 28-30"/><ellipse cx="100" cy="92" rx="12" ry="26"/><ellipse cx="100" cy="92" rx="12" ry="26" transform="rotate(60 100 110)"/><ellipse cx="100" cy="92" rx="12" ry="26" transform="rotate(-60 100 110)"/><circle cx="100" cy="110" r="6"/>',
  '<path d="M100 50l9 58 55 12-55 12-9 58-9-58-55-12 55-12z"/><path d="M150 60l3 14 14 3-14 3-3 14-3-14-14-3 14-3zM55 175l2 9 9 2-9 2-2 9-2-9-9-2 9-2z"/>',
  '<path d="M100 175c-40-28-58-52-48-74 8-17 33-18 48 2 15-20 40-19 48-2 10 22-8 46-48 74z"/><path d="M100 40v170M92 64h16M96 200l4 12 4-12"/>'
];
function tattooSVG(i, fid, bg) {
  return `<svg viewBox="0 0 200 240" class="tsvg" role="img" aria-label="tattoo"><defs><radialGradient id="sk${fid}" cx="45%" cy="40%" r="75%"><stop offset="0" stop-color="#efcdb4"/><stop offset="1" stop-color="#d9a98a"/></radialGradient></defs><g filter="url(#${fid})"><rect width="200" height="240" fill="${bg || '#f4efe9'}"/><rect x="${bg ? 22 : 0}" y="0" width="${bg ? 156 : 200}" height="240" rx="${bg ? 70 : 0}" fill="url(#sk${fid})"/><g fill="none" stroke="#26262b" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${MOTIFS[i % MOTIFS.length]}</g></g>
  <filter id="${fid}" color-interpolation-filters="sRGB"><feColorMatrix class="m1" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0"/><feColorMatrix class="m2" type="saturate" values="1"/><feColorMatrix class="m3" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0"/></filter></svg>`;
}
function applyEdit(svg, v) {
  const k = v.temp / 100 * 0.2, m = v.tint / 100 * 0.15, b = v.bri / 100 * 0.45, c = 1 + v.con / 100, o = 0.5 * (1 - c) + b;
  svg.querySelector('.m1').setAttribute('values', `${1 + k} 0 0 0 0 0 ${1 - m} 0 0 0 0 0 ${1 - k} 0 0 0 0 0 1 0`);
  svg.querySelector('.m2').setAttribute('values', String(v.sat / 100));
  svg.querySelector('.m3').setAttribute('values', `${c} 0 0 0 ${o} 0 ${c} 0 0 ${o} 0 0 ${c} 0 ${o} 0 0 0 1 0`);
}
let demoN = 0;
function initDemos() {
  document.querySelectorAll('.editdemo').forEach(box => {
    const fid = 'ed' + (demoN++); box.querySelector('.ed-view').innerHTML = tattooSVG(0, fid);
    const svg = box.querySelector('svg'), get = () => Object.fromEntries([...box.querySelectorAll('input[type=range]')].map(r => [r.dataset.k, Number(r.value)]));
    box.querySelectorAll('input[type=range]').forEach(r => r.addEventListener('input', () => applyEdit(svg, get())));
    box.querySelector('.ed-reset').addEventListener('click', () => { box.querySelectorAll('input[type=range]').forEach(r => { r.value = r.dataset.k === 'sat' ? 100 : 0; }); applyEdit(svg, get()); });
  });
  const BAD = [{ temp: 60, tint: 0, sat: 140, bri: 10, con: 20, bg: '#c9d6ea' }, { temp: -70, tint: 20, sat: 90, bri: -20, con: -10, bg: '#222' }, { temp: 10, tint: -40, sat: 60, bri: 25, con: -30, bg: '#f4efe9' }, { temp: -20, tint: 40, sat: 170, bri: -5, con: 40, bg: '#7a5b45' }, { temp: 80, tint: 10, sat: 110, bri: -25, con: 10, bg: '#e9e2ff' }, { temp: -40, tint: -10, sat: 40, bri: 15, con: 35, bg: '#333' }, { temp: 30, tint: 30, sat: 150, bri: 30, con: -20, bg: '#dfe9d8' }, { temp: -90, tint: 0, sat: 80, bri: 0, con: 0, bg: '#fff' }, { temp: 50, tint: -20, sat: 120, bri: -30, con: 30, bg: '#a3b1c6' }];
  document.querySelectorAll('.feeddemo').forEach(box => {
    const grid = box.querySelector('.feedgrid'), cap = box.querySelector('.feedcap'), ko = box.closest('[data-lang]').dataset.lang === 'ko';
    const draw = mode => {
      grid.innerHTML = Array.from({ length: 9 }, (_, i) => `<div class="ft">${tattooSVG(i, 'fd' + (demoN++), mode === 'bad' ? BAD[i].bg : '#ece6df')}</div>`).join('');
      grid.querySelectorAll('svg').forEach((svg, i) => applyEdit(svg, mode === 'bad' ? BAD[i] : { temp: 8, tint: 0, sat: 95, bri: 3, con: 8 }));
      box.querySelectorAll('[data-feed]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.feed === mode)));
      cap.textContent = mode === 'bad' ? (ko ? '색온도 · 밝기 · 배경이 제각각이라 타투보다 사진 차이가 먼저 보여요.' : 'Temperature, brightness and backgrounds all differ, so you notice the photos before the tattoos.') : (ko ? '같은 색온도, 비슷한 밝기, 같은 배경, 타투가 화면 가운데.' : 'Same temperature, similar brightness, same background, tattoo centred.');
    };
    box.querySelectorAll('[data-feed]').forEach(b => b.addEventListener('click', () => draw(b.dataset.feed)));
    draw('good');
  });
}

function weekCard(w) {
  const card = el('div', { class: 'cw' });
  card.append(el('h3', {}, el('span', { class: 'n', text: weekTitle(w) }), el('span', { text: L(w.title) })), el('div', { class: 'small muted', text: L(w.time) }));
  const cols = el('div', { class: 'cols' });
  for (const [label, items] of w.groups) { const c = el('div', {}, el('div', { class: 'group', text: L(label) })); const ul = el('ul'); items.forEach(i => ul.append(el('li', { text: lang === 'ko' ? i[1] : i[2] }))); c.append(ul); cols.append(c); }
  card.append(cols); return card;
}
function renderCurriculum() { const box = $('#curr'); box.textContent = ''; WEEKS.filter(w => w.n <= 9).forEach(w => box.append(weekCard(w))); }


// ---------- start ----------
const cfg = window.FIREBASE_CONFIG;
renderScripts();
initDemos();
applyLang();
if (!cfg) {
  $('#signin').hidden = false; $('#signin-btn').disabled = true;
  $('#signin-err').textContent = 'Firebase is not configured yet (config.js).';
} else {
  const app = initializeApp(cfg);
  auth = getAuth(app); db = getFirestore(app);
  getRedirectResult(auth).catch(() => {});
  onAuthStateChanged(auth, u => { unsubs.forEach(f => f()); unsubs = []; u ? start(u) : showSignIn(); });
}
$('#signin-btn').addEventListener('click', async () => {
  const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
  try { await signInWithPopup(auth, p); }
  catch (e) { if (/popup/.test(e.code || '')) { try { await signInWithRedirect(auth, p); } catch (e2) { $('#signin-err').textContent = t('errOther', e2.code || e2.message); } } else $('#signin-err').textContent = t('errOther', e.code || e.message); }
});
const authErr = e => { const c = (e && e.code) || ''; return /invalid-credential|wrong-password|user-not-found|invalid-login/.test(c) ? t('errWrong') : /email-already-in-use/.test(c) ? t('errExists') : /weak-password/.test(c) ? t('errWeak') : t('errOther', c || (e && e.message)); };
const creds = () => ({ email: $('#si-email').value.trim(), pw: $('#si-pw').value });
$('#pw-form').addEventListener('submit', async e => {
  e.preventDefault(); const { email, pw } = creds(); $('#signin-err').textContent = '';
  try { await signInWithEmailAndPassword(auth, email, pw); } catch (err) { $('#signin-err').textContent = authErr(err); }
});
$('#si-new').addEventListener('click', async () => {
  const { email, pw } = creds(); if (!email) { $('#signin-err').textContent = t('needEmail'); return; } if (pw.length < 6) { $('#signin-err').textContent = t('needPw'); return; }
  try { const r = await createUserWithEmailAndPassword(auth, email, pw); await sendEmailVerification(r.user); } catch (err) { $('#signin-err').textContent = authErr(err); }
});
$('#si-reset').addEventListener('click', async () => {
  const { email } = creds(); if (!email) { $('#signin-err').textContent = t('needEmail'); return; }
  try { await sendPasswordResetEmail(auth, email); $('#signin-err').textContent = t('resetSent', email); } catch (err) { $('#signin-err').textContent = authErr(err); }
});
$('#verify-done').addEventListener('click', async () => {
  if (!auth.currentUser) return; await auth.currentUser.reload();
  if (auth.currentUser.emailVerified) { await auth.currentUser.getIdToken(true); $('#verify').hidden = true; start(auth.currentUser); } else $('#verify-msg').textContent = t('verifyNot');
});
$('#verify-again').addEventListener('click', async () => { try { await sendEmailVerification(auth.currentUser); $('#verify-msg').textContent = t('verifySent'); } catch (err) { $('#verify-msg').textContent = authErr(err); } });
$('#signout').addEventListener('click', () => signOut(auth));

const ALL_TABS = ['mine', 'students', 'money', 'curriculum', 'materials'];
function showSignIn() {
  me = null; owner = false; $('#signin').hidden = false; $('#verify').hidden = true; $('#tabs').hidden = true; $('#signout').hidden = true; $('#me').textContent = '';
  ALL_TABS.forEach(x => { $('#tab-' + x).hidden = true; });
  setStatus('');
}
function start(u) {
  me = u; owner = false;
  $('#signin').hidden = true; $('#signout').hidden = false; $('#me').textContent = u.email;
  if (!u.emailVerified) { $('#verify').hidden = false; $('#verify-body').textContent = t('verifyBody', u.email); $('#tabs').hidden = true; ALL_TABS.forEach(x => { $('#tab-' + x).hidden = true; }); return; }
  $('#verify').hidden = true; $('#tabs').hidden = false;
  setStatus(t('loading'));
  // Owner = whoever the Firestore rules let read students/. Everyone else gets the apprentice view.
  let decided = false;
  const off = onSnapshot(collection(db, 'students'), snap => {
    if (!decided) { decided = true; setMode(true); }
    setStatus('');
    students = new Map(snap.docs.map(d => [d.id, Object.assign({ id: d.id }, d.data())]));
    rerender();
    syncPortals();
  }, e => { if (!decided) { decided = true; setMode(false); } else setStatus(t('loadFail') + ' (' + e.code + ')'); });
  unsubs.push(off);
}

// ---------- file library (PDFs stored in Firestore in chunks, readable by the mentor and registered apprentices) ----------
function subFiles() {
  unsubs.push(onSnapshot(query(collection(db, 'files'), orderBy('order')), q => { files = q.docs.map(d => Object.assign({ id: d.id }, d.data())); renderFiles(); }, () => { files = []; renderFiles(); }));
}
function renderFiles() {
  const box = $('#files-list'); if (!box) return; box.textContent = '';
  if (!files.length) box.append(el('p', { class: 'small muted', text: t('filesEmpty') }));
  for (const f of files) {
    const title = (lang === 'en' && f.titleEn) || f.title || f.name;
    const row = el('div', { class: 'filerow' }, el('span', { class: 'ic', text: /pdf/.test(f.type || '') ? '📕' : '🖼️' }), el('div', { class: 'fn' }, el('b', { text: title }), el('small', { text: `${f.name} · ${(f.size / 1048576).toFixed(1)}MB` })));
    const btn = el('button', { class: 'btn primary minibtn', type: 'button', text: t('fileOpen') });
    btn.addEventListener('click', e => { e.preventDefault(); openViewer(f); });
    row.append(btn);
    if (owner) row.append(delBtn(async () => { try { const q = await getDocs(collection(db, 'files', f.id, 'c')); for (const d of q.docs) await deleteDoc(d.ref); await deleteDoc(doc(db, 'files', f.id)); } catch (err) { setStatus(t('saveFail')); } }));
    box.append(row);
  }
}
$('#up-form').addEventListener('submit', async e => {
  e.preventDefault(); const f = $('#up-file').files[0]; if (!f) return; const msg = $('#up-msg');
  if (f.size > 10 * 1048576) { msg.textContent = t('upTooBig'); return; }
  const btn = e.submitter || $('#up-go'); btn.disabled = true; msg.textContent = t('upBusy');
  try {
    const b64 = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(f); });
    const id = 'f' + Date.now().toString(36), SZ = 900000, n = Math.ceil(b64.length / SZ);
    for (let i = 0; i < n; i++) await setDoc(doc(db, 'files', id, 'c', String(i)), { i, d: b64.slice(i * SZ, (i + 1) * SZ) });
    await setDoc(doc(db, 'files', id), { title: $('#up-title').value.trim() || f.name, name: f.name, type: f.type, size: f.size, n, order: Date.now(), at: Date.now() });
    $('#up-form').reset(); msg.textContent = t('upDone');
  } catch (err) { msg.textContent = t('saveFail') + ' ' + (err.code || ''); }
  btn.disabled = false;
});

// In-page PDF viewer (pdf.js). Works on iPhone, where opening blob tabs is blocked.
let pdfjsP = null;
const getPdfjs = () => pdfjsP || (pdfjsP = import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs').then(m => { m.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs'; return m; }));
async function fileBytes(f) {
  if (fileUrls[f.id]) return fileUrls[f.id];
  const q = await getDocs(collection(db, 'files', f.id, 'c')); const b64 = q.docs.map(d => d.data()).sort((a, b) => a.i - b.i).map(x => x.d).join('');
  const bin = atob(b64), arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return (fileUrls[f.id] = arr);
}
async function openViewer(f) {
  const title = (lang === 'en' && f.titleEn) || f.title || f.name;
  const pages = el('div', { class: 'pv-pages' }, el('p', { class: 'muted small', style: 'text-align:center;padding:30px 0', text: t('fileLoading') }));
  const close = el('button', { class: 'iconbtn', type: 'button', text: '×', 'aria-label': t('cancel') });
  const bar = el('div', { class: 'pv-bar' }, el('b', { text: title }), close);
  const ov = el('div', { class: 'pviewer', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, bar, pages);
  const done = () => { ov.remove(); document.body.style.overflow = ''; };
  close.addEventListener('click', done); document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { done(); document.removeEventListener('keydown', esc); } });
  document.body.append(ov); document.body.style.overflow = 'hidden';
  try {
    const data = await fileBytes(f);
    if (!/pdf/.test(f.type || 'application/pdf')) { pages.textContent = ''; pages.append(el('img', { src: URL.createObjectURL(new Blob([data], { type: f.type })), alt: title, style: 'width:100%' })); return; }
    const pdfjs = await getPdfjs(); const pdf = await pdfjs.getDocument({ data: data.slice() }).promise;
    pages.textContent = '';
    if (owner) { const dl = el('a', { class: 'linkbtn', href: URL.createObjectURL(new Blob([data], { type: 'application/pdf' })), download: f.name || 'file.pdf', text: t('fileDl') }); bar.insertBefore(dl, close); }
    const width = Math.min(pages.clientWidth || window.innerWidth, 900), dpr = Math.min(2, window.devicePixelRatio || 1);
    for (let n = 1; n <= pdf.numPages; n++) {
      if (!ov.isConnected) return;
      const page = await pdf.getPage(n), v1 = page.getViewport({ scale: 1 }), scale = width / v1.width, vp = page.getViewport({ scale: scale * dpr });
      const c = el('canvas', { class: 'pv-page', width: String(Math.floor(vp.width)), height: String(Math.floor(vp.height)) }); c.style.width = width + 'px';
      c.addEventListener('contextmenu', e => e.preventDefault());
      pages.append(c); await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    }
  } catch (err) { pages.textContent = ''; pages.append(el('p', { class: 'small', style: 'color:var(--bad);padding:20px', text: t('fileFail') + ' ' + (err.code || err.message || '') })); }
}
