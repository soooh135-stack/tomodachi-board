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

// ---------- static translation ----------
function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-t]').forEach(n => { const v = t(n.dataset.t); if (/<b>/.test(v)) n.innerHTML = v; else n.textContent = v; });
  document.querySelectorAll('.langsw button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  document.title = t('appTitle');
  showDoc(curDoc);
  renderCurriculum();
  fillDaySelects();
  const ws = $('#sched-week'); const keep = ws.value; ws.textContent = ''; for (let n = 1; n <= 15; n++) ws.append(el('option', { value: String(n), text: t('weekN', n) })); ws.value = keep || '1';
  const dw = $('#due-week'); const kw = dw.value; dw.textContent = ''; dw.append(el('option', { value: '', text: t('noWeek') })); for (let n = 1; n <= 15; n++) dw.append(el('option', { value: String(n), text: t('weekN', n) })); dw.value = kw || '';
  renderFiles();
  rerender();
}
document.querySelectorAll('.langsw button').forEach(b => b.addEventListener('click', () => { lang = b.dataset.lang; try { localStorage.setItem('tmb-lang', lang); } catch (e) {} applyLang(); }));
function fillDaySelects() { for (const sel of ['#add-day', '#d-day']) { const s = $(sel); const keep = s.value; s.textContent = ''; s.append(el('option', { value: '', text: t('slotUnset') })); [1, 2, 3, 4, 5, 6, 0].forEach(i => s.append(el('option', { value: String(i), text: dayName(i) }))); s.value = keep; } }

// ---------- tabs + materials ----------
function showTab(name) {
  document.querySelectorAll('nav.tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
  ['mine', 'students', 'money', 'curriculum', 'materials'].forEach(x => { const sec = $('#tab-' + x); if (sec) sec.hidden = x !== name; });
  try { localStorage.setItem('tmb-tab3', name); } catch (e) {}
}
document.querySelectorAll('nav.tabs button').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
let curDoc = null;
function showDoc(name) {
  curDoc = name;
  $('#mat-home').hidden = !!name; $('#mat-doc').hidden = !name;
  document.querySelectorAll('article.doc').forEach(a => { a.hidden = !(a.dataset.docid === name && a.dataset.lang === lang); });
}
document.querySelectorAll('.matcard').forEach(b => b.addEventListener('click', () => { showDoc(b.dataset.doc); window.scrollTo(0, 0); }));
$('#mat-back').addEventListener('click', () => showDoc(null));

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

// ---------- Firebase ----------
const cfg = window.FIREBASE_CONFIG;
let auth = null, db = null, me = null, owner = false;
let students = new Map(), portals = new Map(), current = null, curWeek = 1;
let mentorFilter = 'all'; try { mentorFilter = localStorage.getItem('tmb-mentor') || 'all'; } catch (e) {}
let files = [], lastPortal;
const fileUrls = {};
let unsubs = [], unsubChecks = null, unsubEntries = null, checksData = {}, entriesList = [];

function rerender() {
  if (owner) { renderSummary(); renderGroups(); renderMoney(); if (current && students.has(current)) { renderDetail(); renderChecks(); renderWeekFooter(); renderEntries(); } }
  else if (lastPortal !== undefined) renderMine(lastPortal);
}

renderScripts();
initDemos();
applyLang();

if (!cfg) {
  $('#signin').hidden = false; $('#signin-btn').disabled = true;
  $('#signin-err').textContent = 'Firebase 설정이 아직 없어요 (config.js). / Firebase is not configured yet (config.js).';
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
    rerender(); if (current && !students.has(current)) closeDetail();
    syncPortals();
  }, e => { if (!decided) { decided = true; setMode(false); } else setStatus(t('loadFail') + ' (' + e.code + ')'); });
  unsubs.push(off);
}
function setMode(isOwner) {
  owner = isOwner;
  document.querySelectorAll('.owner-only').forEach(x => { x.hidden = !owner; });
  document.querySelector('nav.tabs [data-tab="mine"]').hidden = owner;
  $('#brand-sub').textContent = owner ? 'TOMODACHI · Muki' : 'TOMODACHI · Apprentice';
  subFiles();
  if (owner) ownerInit(); else studentInit();
}

// ---------- apprentice view ----------
function studentInit() {
  showTab('mine'); setStatus(t('loading'));
  const email = normEmail(me.email);
  unsubs.push(onSnapshot(doc(db, 'portal', email), d => { setStatus(''); lastPortal = d.exists() ? d.data() : null; renderMine(lastPortal); }, () => { setStatus(''); lastPortal = null; renderMine(null); }));
}
function renderMine(p) {
  const box = $('#mine'); box.textContent = '';
  if (!p) { box.append(el('div', { class: 'panel' }, el('h2', { text: t('notLinked') }), el('p', { text: t('notLinkedBody', me ? me.email : '') }))); return; }
  const td = todayISO(), sessions = (p.sessions || []).slice().sort((a, b) => a.date.localeCompare(b.date)), dues = p.dues || [];
  const nc = sessions.find(x => x.date >= td);
  box.append(el('div', { class: 'mine-head' }, el('div', { class: 'hello', text: t('hello', p.name) }), el('div', { class: 'slot', text: slotText(p) })));
  const fact = (k, v, cls) => el('div', { class: 'fact' }, el('div', { class: 'k', text: k }), el('div', { class: 'v ' + (cls || ''), text: v }));
  const nd = dues.filter(d => !d.paid).sort((a, b) => a.date.localeCompare(b.date))[0];
  box.append(el('div', { class: 'facts' },
    fact(t('progress'), p.progress > 15 ? t('allDone') : t('mineProg', p.progress)),
    fact(t('nextClass'), nc ? `${fmtDate(nc.date)} ${ampm(nc.time)} · ${t('weekN', nc.week)}` : '-'),
    fact(t('nextFee'), nd ? `${nd.week ? t('weekN', nd.week) + ' · ' : ''}${fmtDate(nd.date)} · ${money(nd.amount)}` : t('noneDue'), nd ? dueTone(nd) : '')));
  if (dues.length) {
    const fb = el('div', { class: 'panel feebox', style: 'margin-top:14px' }, el('h3', { text: '💰 ' + t('feeNotice') }));
    dues.slice().sort((a, b) => a.date.localeCompare(b.date)).forEach(d => fb.append(el('div', { class: 'feerow' + (d.paid ? ' paid' : '') },
      el('b', { text: d.week ? t('feeAtWeek', d.week) : t('fee') }), el('span', { text: `${fmtDate(d.date)} · ${money(d.amount)}` }), el('span', { class: 'pill ' + (d.paid ? 'good' : 'warn'), text: d.paid ? t('feePaid') : t('feeDue') }))));
    box.append(fb);
  }
  const st = el('div', { class: 'panel', style: 'margin-top:14px' }, el('h3', { text: t('mineSched') }));
  if (!sessions.length) st.append(el('p', { class: 'muted', text: t('mineNone') }));
  else { const ul = el('div', { class: 'mlist' }); sessions.forEach(x => { const fee = dues.find(d => d.week && d.week === x.week);
    ul.append(el('div', { class: 'mrow' + (x.date < td ? ' past' : x.date === td ? ' today' : '') }, el('span', { class: 'wk', text: t('weekN', x.week) }), el('span', { class: 'dt', text: `${fmtDate(x.date)} · ${ampm(x.time)}` }), fee ? el('span', { class: 'pill ' + (fee.paid ? 'good' : 'warn'), text: t('feeBadge') }) : null)); });
    st.append(ul); }
  box.append(st);
}

// ---------- owner ----------
function ownerInit() {
  let tab = 'students'; try { const x = localStorage.getItem('tmb-tab3'); if (x && x !== 'mine') tab = x; } catch (e) {}
  showTab(tab);
  unsubs.push(onSnapshot(collection(db, 'portal'), snap => { portals = new Map(snap.docs.map(d => [d.id, d.data()])); syncPortals(); }, () => {}));
}
document.querySelectorAll('#mfilter button').forEach(b => {
  b.setAttribute('aria-pressed', String(b.dataset.m === mentorFilter));
  b.addEventListener('click', () => { mentorFilter = b.dataset.m; try { localStorage.setItem('tmb-mentor', mentorFilter); } catch (e) {} document.querySelectorAll('#mfilter button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); rerender(); });
});

function renderSummary() {
  const box = $('#summary'); box.textContent = '';
  const list = [...students.values()].filter(s => matchMentor(s, mentorFilter));
  const active = list.filter(s => (s.state || 'active') === 'active');
  const dues = list.flatMap(s => (s.dues || []).filter(d => !d.paidDate));
  const soon = dues.filter(d => daysUntil(d.date) <= 30), late = dues.filter(d => daysUntil(d.date) < 0);
  const pays = list.flatMap(s => (s.payments || []).map(p => Object.assign({ s }, p)));
  box.append(stat(t('sActive'), t('people', active.length), list.length > active.length ? t('sActiveSub', list.length - active.length) : null));
  box.append(stat(t('s30'), money(sumBy(soon, 'amount')), late.length ? t('sLate', late.length) : t('nItems', soon.length), late.length ? 'due-late' : ''));
  box.append(stat(t('sReceived'), money(sumBy(pays, 'amount'))));
  if (mentorFilter !== 'Muki') { const art = pays.filter(p => isArthur(p.s)); const ct = sumBy(art, 'commission'), cg = sumBy(art.filter(p => p.commissionDate), 'commission'); box.append(stat(t('sArthurComm'), money(ct), ct ? (ct - cg > 0 ? t('commLeft', money(ct - cg)) : t('commAll')) : t('commNone'))); }
}
function renderGroups() {
  const box = $('#groups'); box.textContent = '';
  const list = [...students.values()].filter(s => matchMentor(s, mentorFilter)).sort((a, b) => slotSort(a) - slotSort(b) || (a.name || '').localeCompare(b.name || ''));
  if (!list.length) { box.append(el('div', { class: 'notice', text: t('noStudents') })); return; }
  const groups = new Map();
  for (const s of list) { const k = s.state === 'waiting' ? t('notStarted') : hasDay(s) ? t('every', dayName(s.dayIdx)) : t('slotUnset'); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(s); }
  for (const [k, arr] of groups) {
    box.append(el('div', { class: 'group-h' }, el('h2', { text: k }), el('span', { text: t('people', arr.length) })));
    const rows = el('div', { class: 'rows' }); arr.forEach(s => rows.append(studentRow(s))); box.append(rows);
  }
}
function studentRow(s) {
  const p = progressWeek(s), nc = nextClass(s), nd = nextDue(s);
  const r = el('button', { class: 'srow', type: 'button' }); r.addEventListener('click', () => openDetail(s.id));
  const sub = s.state === 'waiting' ? t('notStarted') : s.state === 'paused' ? t('paused') : s.state === 'graduated' ? t('graduated') : (s.email ? t('linked') : '');
  r.append(
    el('div', { class: 'c1' }, el('div', { class: 'tm', text: s.time ? ampm(s.time) : t('timeUnset') }), el('div', { class: 'nm' }, document.createTextNode(s.name || ''), el('span', { class: 'badge' + (isArthur(s) ? ' arthur' : ''), text: mentorKey(s) })), el('div', { class: 'mt', text: sub })),
    el('div', {}, el('span', { class: 'lab', text: t('progress') }), el('span', { class: 'val', text: s.state === 'waiting' ? '-' : p > 15 ? t('allDone') : t('weekN', p) }), el('div', { class: 'bar' }, el('i', { style: `width:${Math.round(doneCount(s) / 15 * 100)}%` }))),
    el('div', {}, el('span', { class: 'lab', text: t('nextClass') }), el('span', { class: 'val', text: nc ? `${fmtDate(nc.date)} · ${t('weekN', nc.week)}` : '-' })),
    el('div', {}, el('span', { class: 'lab', text: t('nextFee') }), el('span', { class: 'val ' + dueTone(nd), text: nd ? `${fmtDate(nd.date)} · ${money(nd.amount)}` : t('noneDue') })));
  return r;
}

// add / import / export
$('#show-add').addEventListener('click', () => { $('#add-form').hidden = false; $('#add-mentor').value = mentorFilter === 'Arthur' ? 'Arthur' : 'Muki'; $('#add-name').focus(); });
$('#add-cancel').addEventListener('click', () => { $('#add-form').hidden = true; });
$('#add-form').addEventListener('submit', async e => {
  e.preventDefault(); const name = $('#add-name').value.trim(); if (!name) return; const dv = $('#add-day').value;
  try { await addDoc(collection(db, 'students'), { name, dayIdx: dv === '' ? null : Number(dv), time: $('#add-time').value, start: $('#add-start').value, mentor: $('#add-mentor').value.trim() || 'Muki', state: $('#add-start').value ? 'active' : 'waiting', done: {}, payments: [], dues: [], sessions: [], total: 0, createdAt: Date.now() }); $('#add-form').reset(); $('#add-form').hidden = true; }
  catch (err) { setStatus(t('saveFail')); }
});
$('#import-file').addEventListener('change', async () => {
  const f = $('#import-file').files[0]; if (!f) return;
  try {
    const data = JSON.parse(await f.text()); const st = data.students || {}; const ids = Object.keys(st);
    if (!ids.length) throw new Error('empty');
    const zone = $('#db-status'); zone.hidden = false; zone.textContent = t('importConfirm', ids.length) + ' ';
    const yes = el('button', { class: 'btn primary minibtn', type: 'button', text: t('yes') }), no = el('button', { class: 'btn minibtn', type: 'button', text: t('cancel') });
    yes.addEventListener('click', async () => { const b = writeBatch(db); ids.forEach(id => b.set(doc(db, 'students', id), st[id])); await b.commit(); setStatus(t('importDone', ids.length)); });
    no.addEventListener('click', () => setStatus('')); zone.append(yes, ' ', no);
  } catch (e) { setStatus(t('importFail')); }
  $('#import-file').value = '';
});
$('#export-btn').addEventListener('click', () => {
  const data = { app: 'tomodachi-board', version: 1, savedAt: new Date().toISOString(), students: Object.fromEntries([...students].map(([id, s]) => { const c = Object.assign({}, s); delete c.id; return [id, c]; })) };
  const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' })), download: `tomodachi-board-${todayISO()}.json` });
  document.body.append(a); a.click(); a.remove();
});

// ---------- detail ----------
const sref = () => doc(db, 'students', current);
async function saveStudent(fields) { try { await updateDoc(sref(), fields); return true; } catch (e) { setStatus(t('saveFail')); return false; } }
function openDetail(id) { current = id; $('#list-view').hidden = true; $('#detail-view').hidden = false; curWeek = Math.min(progressWeek(students.get(id)), 15); renderDetail(); selectWeek(curWeek); window.scrollTo(0, 0); }
function closeDetail() { current = null; unsubChecks && unsubChecks(); unsubEntries && unsubEntries(); unsubChecks = unsubEntries = null; $('#detail-view').hidden = true; $('#list-view').hidden = false; }
$('#back').addEventListener('click', closeDetail);
const fact = (k, v, cls) => el('div', { class: 'fact' }, el('div', { class: 'k', text: k }), el('div', { class: 'v ' + (cls || ''), text: v }));
function renderDetail() {
  const s = students.get(current); if (!s) return;
  $('#d-name').textContent = s.name; $('#d-slot').textContent = slotText(s);
  const st = $('#d-status'); st.textContent = ''; st.append(el('span', { class: 'badge' + (isArthur(s) ? ' arthur' : ''), text: t('studentOf', mentorKey(s)) }));
  const nc = nextClass(s), nd = nextDue(s), p = progressWeek(s); const f = $('#d-facts'); f.textContent = '';
  f.append(fact(t('progress'), s.state === 'waiting' ? t('notStarted') : p > 15 ? t('allDone') : t('inProgress', p)), fact(t('nextClass'), nc ? `${fmtDate(nc.date)} · ${t('weekN', nc.week)}` : '-'),
    fact(t('nextFee'), nd ? `${fmtDate(nd.date)} · ${money(nd.amount)} (${dueWhen(nd)})` : t('noneDue'), dueTone(nd)), fact(t('paidTotal'), `${money(sumBy(s.payments || [], 'amount'))} / ${money(s.total || 0)}`));
  for (const [sel, key] of [['#d-time', 'time'], ['#d-start', 'start'], ['#d-mentor', 'mentor'], ['#d-contact', 'contact'], ['#d-note', 'note'], ['#d-state', 'state'], ['#d-email', 'email']]) if (document.activeElement !== $(sel)) $(sel).value = s[key] || (key === 'state' ? 'active' : '');
  if (document.activeElement !== $('#d-day')) $('#d-day').value = hasDay(s) ? String(s.dayIdx) : '';
  const bar = $('#weekbar'); bar.textContent = '';
  for (let n = 1; n <= 15; n++) { const b = el('button', { type: 'button', class: (s.done || {})['w' + n] ? 'done' : '', 'aria-pressed': String(n === curWeek), text: lang === 'ko' ? n + '주' : 'W' + n }); b.addEventListener('click', () => selectWeek(n)); bar.append(b); }
  $('#access-state').textContent = s.email ? t('accessOn', s.email) : t('accessOff');
  renderDues(); renderPayments(); renderSessions(); bindDel();
}
for (const [sel, key] of [['#d-time', 'time'], ['#d-start', 'start'], ['#d-mentor', 'mentor'], ['#d-contact', 'contact'], ['#d-note', 'note'], ['#d-state', 'state']]) $(sel).addEventListener('change', () => saveStudent({ [key]: $(sel).value.trim() }));
$('#d-day').addEventListener('change', () => { const v = $('#d-day').value; saveStudent({ dayIdx: v === '' ? null : Number(v) }); });
$('#access-form').addEventListener('submit', async e => {
  e.preventDefault(); const s = students.get(current); const old = normEmail(s.email), nu = normEmail($('#d-email').value);
  if (old && old !== nu) { try { await deleteDoc(doc(db, 'portal', old)); } catch (err) {} }
  await saveStudent({ email: nu });
});

function dueWeek(s, d) { if (d.week) return Number(d.week); const m = /(\d+)\s*주차|week\s*(\d+)/i.exec(d.label || ''); if (m) return Number(m[1] || m[2]); const ses = (s.sessions || []).find(x => x.date === d.date); return ses ? Number(ses.week) : null; }
function renderDues() {
  const s = students.get(current); const list = (s.dues || []).slice().sort((a, b) => a.date.localeCompare(b.date));
  const tbl = $('#due-table'); tbl.textContent = '';
  tbl.append(el('tr', {}, el('th', { text: t('colDue') }), el('th', { text: t('colWeek') }), el('th', { text: t('colMemo') }), el('th', { class: 'num', text: t('colAmount') }), el('th', { text: t('colStatus') }), el('th')));
  if (!list.length) tbl.append(el('tr', {}, el('td', { colspan: '6', class: 'muted', text: t('noDues') })));
  for (const d of list) {
    const stCell = el('td');
    if (d.paidDate) stCell.append(el('span', { class: 'pill good', text: t('received', fmtDate(d.paidDate)) }));
    else { const b = el('button', { class: 'btn minibtn', type: 'button', text: t('markPaid') }); b.addEventListener('click', () => markDuePaid(d)); stCell.append(el('span', { class: 'pill ' + (daysUntil(d.date) < 0 ? 'bad' : daysUntil(d.date) <= 7 ? 'warn' : 'neutral'), text: dueWhen(d), style: 'margin-right:6px' }), b); }
    const dw = dueWeek(s, d); tbl.append(el('tr', { class: d.paidDate ? 'past' : '' }, el('td', { text: fmtDate(d.date) }), el('td', { text: dw ? t('weekN', dw) : '-' }), el('td', { text: d.label || '' }), el('td', { class: 'num', text: money(d.amount) }), stCell, el('td', {}, delBtn(() => saveStudent({ dues: (s.dues || []).filter(x => x.id !== d.id) })))));
  }
}
function delBtn(fn) { const b = el('button', { class: 'linkbtn', type: 'button', text: t('del') }); b.addEventListener('click', () => { if (b.dataset.armed) fn(); else { b.dataset.armed = '1'; b.textContent = t('reallyDel'); } }); return b; }
async function markDuePaid(d) {
  const s = students.get(current); const td = todayISO();
  const pay = { id: uid(), date: td, amount: Number(d.amount) || 0, account: 'Cash', note: d.label || '', dueId: d.id };
  if (isArthur(s)) { pay.commission = 0; pay.commissionDate = ''; }
  await saveStudent({ payments: [...(s.payments || []), pay], dues: (s.dues || []).map(x => x.id === d.id ? Object.assign({}, x, { paidDate: td }) : x) });
}
$('#due-form').addEventListener('submit', async e => { e.preventDefault(); const s = students.get(current); const item = { id: uid(), date: $('#due-date').value, amount: Number($('#due-amount').value) || 0, label: $('#due-label').value.trim() }; if ($('#due-week').value) item.week = Number($('#due-week').value); if (item.date && await saveStudent({ dues: [...(s.dues || []), item] })) $('#due-form').reset(); });

const updatePay = (s, id, patch) => saveStudent({ payments: (s.payments || []).map(y => y.id === id ? Object.assign({}, y, patch) : y) });
function renderPayments() {
  const s = students.get(current); const art = isArthur(s);
  document.querySelectorAll('.arthur-only').forEach(x => { x.hidden = !art; });
  if (!$('#pay-date').value) $('#pay-date').value = todayISO();
  const list = (s.payments || []).slice().sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  const tbl = $('#pay-table'); tbl.textContent = '';
  const heads = [t('colPaidDate'), t('colAmount'), t('colMethod')].concat(art ? [t('colComm'), t('colCommDate')] : [], [t('colNote'), '']);
  tbl.append(el('tr', {}, ...heads.map((h, i) => el('th', { class: (i === 1 || (art && i === 3)) ? 'num' : '', text: h }))));
  if (!list.length) tbl.append(el('tr', {}, el('td', { colspan: String(heads.length), class: 'muted', text: t('noPaid') })));
  for (const p of list) {
    const dc = el('td');
    if (p.date) dc.textContent = fmtDate(p.date); else { const di = el('input', { type: 'date', 'aria-label': t('colPaidDate') }); di.addEventListener('change', () => di.value && updatePay(s, p.id, { date: di.value })); dc.append(el('span', { class: 'pill warn', text: t('enterDate'), style: 'margin-right:6px' }), di); }
    const cells = [dc, el('td', { class: 'num', text: money(p.amount) }), el('td', { text: methodLabel(p.account) })];
    if (art) {
      const cc = el('td', { class: 'num' }); if (p.commission) cc.textContent = money(p.commission); else { const ci = el('input', { type: 'number', min: '0', step: '0.01', placeholder: '$', style: 'width:80px', 'aria-label': t('colComm') }); ci.addEventListener('change', () => ci.value !== '' && updatePay(s, p.id, { commission: Number(ci.value) })); cc.append(ci); }
      const cd = el('td'); if (p.commissionDate) cd.textContent = fmtDate(p.commissionDate); else { const ci = el('input', { type: 'date', 'aria-label': t('colCommDate') }); ci.addEventListener('change', () => ci.value && updatePay(s, p.id, { commissionDate: ci.value })); cd.append(ci); }
      cells.push(cc, cd);
    }
    cells.push(el('td', { text: p.note || '' }), el('td', {}, delBtn(() => saveStudent({ payments: (s.payments || []).filter(y => y.id !== p.id) }))));
    tbl.append(el('tr', {}, ...cells));
  }
  const paid = sumBy(list, 'amount'), total = Number(s.total) || 0;
  $('#pay-total').textContent = t('payTotal', money(paid), total ? money(total) : '', money(Math.max(0, total - paid))) + (art ? t('commTotal', money(sumBy(list, 'commission'))) : '');
}
$('#pay-form').addEventListener('submit', async e => {
  e.preventDefault(); const s = students.get(current);
  const item = { id: uid(), date: $('#pay-date').value, amount: Number($('#pay-amount').value) || 0, account: $('#pay-account').value.trim() || 'Cash', note: $('#pay-note').value.trim() };
  if (isArthur(s)) { item.commission = Number($('#pay-comm').value) || 0; item.commissionDate = $('#pay-comm-date').value || ''; }
  if (await saveStudent({ payments: [...(s.payments || []), item] })) ['#pay-amount', '#pay-comm', '#pay-comm-date', '#pay-note'].forEach(x => { $(x).value = ''; });
});

function renderSessions() {
  const s = students.get(current); const td = todayISO();
  const list = (s.sessions || []).slice().sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
  const tbl = $('#sched-table'); tbl.textContent = '';
  tbl.append(el('tr', {}, ...[t('colWeek'), t('colDate'), t('colTime'), t('colMemo'), ''].map(h => el('th', { text: h }))));
  if (!list.length) tbl.append(el('tr', {}, el('td', { colspan: '5', class: 'muted', text: t('noSessions') })));
  const feeWeeks = new Set((s.dues || []).map(d => dueWeek(s, d)).filter(Boolean));
  for (const x of list) tbl.append(el('tr', { class: x.date < td ? 'past' : x.date === td ? 'today' : '' }, el('td', {}, document.createTextNode(t('weekN', x.week) + ' '), feeWeeks.has(Number(x.week)) ? el('span', { class: 'pill warn', text: t('feeBadge') }) : null), el('td', { text: fmtDate(x.date) }), el('td', { text: ampm(x.time) }), el('td', { text: x.note || '' }), el('td', {}, delBtn(() => saveStudent({ sessions: (s.sessions || []).filter(y => y.id !== x.id) })))));
  $('#sched-hint').textContent = s.scheduleNote || '';
  if (document.activeElement !== $('#sched-week')) $('#sched-week').value = String(Math.min(15, progressWeek(s)));
  if (!$('#sched-time').value && s.time) $('#sched-time').value = s.time;
}
$('#sched-form').addEventListener('submit', async e => { e.preventDefault(); const s = students.get(current); const item = { id: uid(), week: Number($('#sched-week').value), date: $('#sched-date').value, time: $('#sched-time').value, note: $('#sched-note').value.trim() }; if (item.date && await saveStudent({ sessions: [...(s.sessions || []), item] })) { $('#sched-date').value = ''; $('#sched-note').value = ''; } });

// weekly checklist + notes
function selectWeek(n) {
  curWeek = n; document.querySelectorAll('#weekbar button').forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === n)));
  unsubChecks && unsubChecks(); unsubEntries && unsubEntries(); checksData = {}; entriesList = [];
  renderChecks(); renderEntries();
  unsubChecks = onSnapshot(doc(db, 'students', current, 'checks', checkDocId(n)), d => { checksData = (d.exists() && d.data().items) || {}; renderChecks(); renderWeekFooter(); }, () => {});
  unsubEntries = onSnapshot(query(collection(db, 'students', current, 'weeks', 'w' + n, 'entries'), orderBy('at', 'desc'), limit(100)), q => { entriesList = q.docs.map(d => Object.assign({ id: d.id }, d.data())); renderEntries(); }, () => {});
  renderWeekFooter();
}
function renderChecks() {
  const w = weekOf(curWeek); $('#w-title').textContent = `${t('weekN', curWeek)} · ${L(w.title)}`; $('#w-time').textContent = L(w.time);
  const box = $('#w-checks'); box.textContent = '';
  for (const [label, items, req] of w.groups) {
    box.append(el('div', { class: 'group', text: L(label) }));
    for (const it of items) {
      const k = it[0], on = !!checksData[k], id = `c-${curWeek}-${k}`;
      const row = el('label', { class: 'check' + (on ? ' ok' : ''), for: id });
      const cb = el('input', { type: 'checkbox', id, checked: on }); cb.addEventListener('change', () => toggleCheck(k, cb.checked));
      const span = el('span', {}, el('span', { class: 't', text: lang === 'ko' ? it[1] : it[2] })); if (req) span.append(el('span', { class: 'req', text: t('required') }));
      row.append(cb, span); box.append(row);
    }
  }
}
let checkBusy = Promise.resolve();
function toggleCheck(k, val) { const ref = doc(db, 'students', current, 'checks', checkDocId(curWeek)); const next = Object.assign({}, checksData, { [k]: val }); checkBusy = checkBusy.then(() => setDoc(ref, { items: next, at: Date.now() })).catch(() => setStatus(t('saveFail'))); }
function renderWeekFooter() {
  const s = students.get(current); if (!s) return; const done = !!(s.done || {})['w' + curWeek];
  const b = $('#w-done'); b.textContent = done ? t('undoDone') : t('markDone', curWeek); b.className = done ? 'btn' : 'btn primary';
  const w = weekOf(curWeek); $('#w-done-hint').textContent = t('checks', reqKeys(w).filter(k => checksData[k]).length, reqKeys(w).length);
}
$('#w-done').addEventListener('click', () => { const s = students.get(current); const done = !!(s.done || {})['w' + curWeek]; saveStudent({ done: Object.assign({}, s.done || {}, { ['w' + curWeek]: !done }) }); });
function renderEntries() {
  const box = $('#entries'); box.textContent = '';
  if (!entriesList.length) { box.append(el('div', { class: 'small muted', text: t('noEntries') })); return; }
  for (const e of entriesList) {
    const card = el('div', { class: 'entry' }, el('div', { class: 'by' }, el('span', { text: fmtStamp(e.at) }), delBtn(() => deleteDoc(doc(db, 'students', current, 'weeks', 'w' + curWeek, 'entries', e.id)).catch(() => setStatus(t('saveFail'))))));
    if (e.text) card.append(el('p', { text: e.text }));
    if (Array.isArray(e.photos) && e.photos.length) { const th = el('div', { class: 'thumbs' }); e.photos.forEach(src => { if (typeof src === 'string' && src.startsWith('data:image/')) th.append(el('img', { src, alt: '' })); }); card.append(th); }
    box.append(card);
  }
}
function shrink(file) {
  return new Promise((res, rej) => { const img = new Image(); img.onload = () => { const m = 900, sc = Math.min(1, m / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src); res(c.toDataURL('image/jpeg', 0.72)); }; img.onerror = rej; img.src = URL.createObjectURL(file); });
}
$('#entry-photos').addEventListener('change', () => { const n = $('#entry-photos').files.length; $('#photo-count').textContent = n ? t('photos', Math.min(n, 3)) : ''; });
$('#entry-form').addEventListener('submit', async e => {
  e.preventDefault(); const text = $('#entry-text').value.trim(); const files = [...($('#entry-photos').files || [])].slice(0, 3);
  if (!text && !files.length) return;
  const btn = e.submitter || e.target.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = t('uploading');
  try { const photos = []; for (const f of files) { try { photos.push(await shrink(f)); } catch (err) {} }
    await addDoc(collection(db, 'students', current, 'weeks', 'w' + curWeek, 'entries'), { text, photos, at: Date.now() });
    await updateDoc(sref(), { lastAt: Date.now() }); $('#entry-form').reset(); $('#photo-count').textContent = ''; }
  catch (err) { setStatus(t('saveFail')); }
  btn.disabled = false; btn.textContent = t('postEntry');
});
function bindDel() {
  const z = $('#del-zone'); z.textContent = ''; const b = el('button', { class: 'btn danger', type: 'button', text: t('delStudent') });
  b.addEventListener('click', () => { z.textContent = ''; const yes = el('button', { class: 'btn danger', type: 'button', text: t('del') }), no = el('button', { class: 'btn', type: 'button', text: t('cancel') });
    yes.addEventListener('click', async () => { const s = students.get(current), id = current; closeDetail(); try { if (s && s.email) await deleteDoc(doc(db, 'portal', normEmail(s.email))); await deleteDoc(doc(db, 'students', id)); } catch (e) { setStatus(t('saveFail')); } });
    no.addEventListener('click', bindDel); z.append(el('span', { class: 'confirm' }, el('span', { text: t('delConfirm') }), yes, no)); });
  z.append(b);
}

// ---------- apprentice portal sync (owner writes a safe copy keyed by email) ----------
function portalPayload(s) {
  return { name: s.name || '', dayIdx: hasDay(s) ? Number(s.dayIdx) : null, time: s.time || '', progress: progressWeek(s),
    sessions: (s.sessions || []).map(x => ({ week: Number(x.week) || 0, date: x.date, time: x.time || '' })).sort((a, b) => a.date.localeCompare(b.date)),
    dues: (s.dues || []).map(d => ({ week: dueWeek(s, d), date: d.date, amount: Number(d.amount) || 0, paid: !!d.paidDate })).sort((a, b) => a.date.localeCompare(b.date)) };
}
let syncing = false;
async function syncPortals() {
  if (!owner || syncing) return; syncing = true;
  try { for (const s of students.values()) { const em = normEmail(s.email); if (!em) continue; const want = portalPayload(s); if (JSON.stringify(portals.get(em)) !== JSON.stringify(want)) { await setDoc(doc(db, 'portal', em), want); portals.set(em, want); } } }
  catch (e) { setStatus(t('saveFail')); }
  syncing = false;
}

// ---------- fees tab ----------
function renderMoney() {
  const msel = $('#money-month'); const keep = msel.value;
  const all = [...students.values()].flatMap(s => (s.payments || []).map(p => Object.assign({ s }, p)));
  const months = [...new Set(all.map(p => (p.date || '').slice(0, 7)).filter(Boolean))].sort().reverse();
  msel.textContent = ''; msel.append(el('option', { value: 'all', text: t('allPeriod') })); months.forEach(m => msel.append(el('option', { value: m, text: t('monthLabel', m) }))); msel.value = months.includes(keep) ? keep : 'all';
  const mf = $('#money-mentor').value, mo = msel.value;
  const rows = all.filter(p => matchMentor(p.s, mf) && (mo === 'all' || (p.date || '').startsWith(mo))).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  const art = rows.filter(p => isArthur(p.s));
  const dues = [...students.values()].filter(s => matchMentor(s, mf)).flatMap(s => (s.dues || []).filter(d => !d.paidDate).map(d => Object.assign({ s }, d))).sort((a, b) => a.date.localeCompare(b.date));
  const sum = $('#money-sum'); sum.textContent = '';
  sum.append(stat(t('sReceived'), money(sumBy(rows, 'amount')), t('nItems', rows.length)), stat(t('subDue'), money(sumBy(dues, 'amount')), t('nItems', dues.length)));
  const ct = sumBy(art, 'commission'), cg = sumBy(art.filter(p => p.commissionDate), 'commission');
  if (mf !== 'Muki') sum.append(stat(t('sArthurComm'), money(ct), ct ? (ct - cg > 0 ? t('commLeft', money(ct - cg)) : t('commAll')) : t('commNone')));
  const dt = $('#money-due'); dt.textContent = '';
  dt.append(el('tr', {}, ...[t('colDue'), t('colStudent'), t('colMemo'), t('colAmount'), ''].map((h, i) => el('th', { class: i === 3 ? 'num' : '', text: h }))));
  if (!dues.length) dt.append(el('tr', {}, el('td', { colspan: '5', class: 'muted', text: t('noDues') })));
  dues.forEach(d => dt.append(el('tr', {}, el('td', { class: dueTone(d), text: fmtDate(d.date) }), el('td', { text: d.s.name }), el('td', { text: d.label || '' }), el('td', { class: 'num', text: money(d.amount) }), el('td', { class: 'small ' + dueTone(d), text: dueWhen(d) }))));
  const tbl = $('#money-table'); tbl.textContent = '';
  tbl.append(el('tr', {}, ...[t('colPaidDate'), t('colStudent'), t('colMentor'), t('colAmount'), t('colMethod'), t('colComm'), t('colCommDate'), t('colNote')].map((h, i) => el('th', { class: [3, 5].includes(i) ? 'num' : '', text: h }))));
  if (!rows.length) tbl.append(el('tr', {}, el('td', { colspan: '8', class: 'muted', text: t('noPaid') })));
  rows.forEach(p => tbl.append(el('tr', {}, el('td', { text: p.date ? fmtDate(p.date) : t('noRecord') }), el('td', { text: p.s.name }), el('td', { text: mentorKey(p.s) }), el('td', { class: 'num', text: money(p.amount) }), el('td', { text: methodLabel(p.account) }),
    el('td', { class: 'num', text: isArthur(p.s) ? money(p.commission) : '-' }), el('td', { text: isArthur(p.s) ? (p.commissionDate ? fmtDate(p.commissionDate) : t('notYet')) : '-' }), el('td', { text: p.note || '' }))));
}
$('#money-mentor').addEventListener('change', renderMoney);
$('#money-month').addEventListener('change', renderMoney);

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
