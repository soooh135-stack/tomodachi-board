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
  (p.fees || []).forEach(f => fee.append(el('div', { class: 'kv' }, el('span', { text: t('feeAtClass', f.cls) + (f.date ? ' · ' + fmtDate(f.date) : '') }), el('span', {}, el('b', { text: money(f.amount) + ' ' }), el('span', { class: 'pill ' + (f.paid ? 'good' : 'warn'), text: f.paid ? t('feePaid') : t('feeDue') })))));
  grid.append(fee);
  const ns = [...myNotices.all, ...myNotices.mine].sort((a, b) => b.at - a.at);
  const nb = el('div', { class: 'card ncard' }, el('h2', { text: '📢 ' + t('noticeT') }));
  const nl = el('div', { class: 'nlist' }); if (!ns.length) nl.append(el('div', { class: 'small muted', text: t('noNotices') })); ns.slice(0, 8).forEach(n => nl.append(noticeItem(n, false))); nb.append(nl);
  grid.append(nb);
  box.append(grid);
}

function previewAs(id) {
  const s = students.get(id), holder = el('div'), real = $('#mine');
  real.id = 'mine-real'; holder.id = 'mine'; document.body.append(holder);
  const keep = myNotices; myNotices = { all: notices.filter(n => n.group === 'all'), mine: notices.filter(n => n.group === mentorKey(s)) };
  renderMine(portalPayload(s)); myNotices = keep; holder.remove(); holder.removeAttribute('id'); real.id = 'mine';
  openSheet(t('previewT', s.name), el('div', {}, el('p', { class: 'small muted', style: 'margin:0 0 14px', text: t('previewHelp') }), ...holder.childNodes));
}

// ---------- apprentice portal sync (owner writes a safe copy keyed by email) ----------
function portalPayload(s) {
  const ins = instalments(s);
  return { name: s.name || '', mentor: mentorKey(s), dayIdx: hasDay(s) ? Number(s.dayIdx) : null, time: s.time || '', classesDone: classesDone(s), nextClass: classDate(s, curWeekNo(s)),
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
    const btn = el('a', { class: 'btn primary minibtn', href: fileUrls[f.id] || '#', target: '_blank', rel: 'noopener', text: fileUrls[f.id] ? t('fileReady') : t('fileOpen') });
    if (!fileUrls[f.id]) btn.addEventListener('click', async e => {
      e.preventDefault(); btn.textContent = t('fileLoading');
      try {
        const q = await getDocs(collection(db, 'files', f.id, 'c')); const parts = q.docs.map(d => d.data()).sort((a, b) => a.i - b.i).map(x => x.d).join('');
        const bin = atob(parts), arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        fileUrls[f.id] = URL.createObjectURL(new Blob([arr], { type: f.type || 'application/pdf' }));
        btn.href = fileUrls[f.id]; btn.textContent = t('fileReady');
        const w = window.open(fileUrls[f.id], '_blank'); if (!w) btn.focus();
      } catch (err) { btn.textContent = t('fileFail'); }
    });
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
