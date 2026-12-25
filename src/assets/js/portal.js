/* Gifted Minds Scholars · Family Portal
   - /teacher/  Mrs. Bonnick logs sessions (Supabase Auth, email + password)
   - /parents/  families view their child's notes & progress with a private family code
   Demo mode (no database needed): add ?demo=1 to either page, or it turns on by itself until Supabase is configured. */
(() => {
  'use strict';
  const app = document.getElementById('pt-app');
  if (!app) return;
  const ROLE = app.dataset.role; // 'teacher' | 'parent'
  const CFG = (window.GMS || {}).sb || {};
  const DEMO = /[?&]demo=1/.test(location.search) || !CFG.url || !CFG.key;

  // ---------- helpers ----------
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nl = (s) => esc(s).replace(/\n/g, '<br>');
  const $ = (sel, el = app) => el.querySelector(sel);
  const $$ = (sel, el = app) => [...el.querySelectorAll(sel)];
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseD = (s) => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
  const fmtD = (s, o = { weekday: 'short', month: 'short', day: 'numeric' }) => parseD(s).toLocaleDateString(undefined, o);
  const monthKey = (s) => String(s).slice(0, 7);
  const monthName = (k) => parseD(k + '-01').toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const hours = (min) => { const h = min / 60; return (Math.round(h * 10) / 10).toString().replace(/\.0$/, ''); };
  const store = { get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* blocked */ } }, del: (k) => { try { localStorage.removeItem(k); } catch (e) { /* blocked */ } } };
  const SAFE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const rnd4 = () => Array.from({ length: 4 }, () => SAFE[Math.floor(Math.random() * SAFE.length)]).join('');
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const GRADES = { prek: 'Pre-K', k: 'Kindergarten', 1: '1st grade', 2: '2nd grade', 3: '3rd grade', 4: '4th grade', 5: '5th grade' };
  const AVATARS = ['🦉', '🦊', '🐻', '🐼', '🦁', '🐯', '🐸', '🐙', '🦄', '🐢', '🐝', '🚀'];
  const LEVELS = { 1: { e: '🌱', t: 'Learning' }, 2: { e: '👍', t: 'Getting there' }, 3: { e: '⭐', t: 'Mastered' } };
  const MOODS = [['😄', 'Great day'], ['🙂', 'Good'], ['😐', 'Okay'], ['😓', 'Tough day']];
  const TIPS = ['Read together for 15 minutes', 'Play Word Balloons in Scholar Zone', 'Practice math facts with flashcards', 'Ask them to retell a story', 'Write 3 sentences about their day', 'Count coins or items at the store'];

  // skills by grade band
  const SK = {
    Reading: {
      prek: ['Letter names', 'Letter sounds', 'Rhyming', 'Listening to stories', 'Holding a book & print'],
      k: ['Letter sounds', 'Blending sounds', 'CVC words', 'Sight words', 'Rhyming', 'Retelling a story'],
      1: ['Short vowels', 'Blends & digraphs', 'Silent e', 'Sight words', 'Reading fluency', 'Comprehension'],
      2: ['Vowel teams', 'Multi-syllable words', 'Sight words', 'Reading fluency', 'Comprehension', 'Vocabulary'],
      3: ['Reading fluency', 'Main idea & details', 'Vocabulary', 'Making inferences', 'Text evidence', 'Summarizing'],
      4: ['Making inferences', 'Theme', 'Text structure', 'Vocabulary in context', 'Summarizing', 'Comparing texts'],
      5: ['Making inferences', 'Theme', 'Text structure', 'Vocabulary in context', 'Summarizing', 'Comparing texts'],
    },
    Math: {
      prek: ['Counting to 10', 'Counting to 20', 'Number recognition', 'Shapes', 'More & less', 'Patterns'],
      k: ['Counting to 100', 'Numbers to 20', 'Adding within 10', 'Subtracting within 10', 'Comparing numbers', 'Shapes'],
      1: ['Adding within 20', 'Subtracting within 20', 'Place value (tens & ones)', 'Word problems', 'Telling time', 'Measurement'],
      2: ['Adding within 100', 'Subtracting within 100', 'Place value to 1,000', 'Money', 'Telling time', 'Word problems'],
      3: ['Multiplication facts', 'Division facts', 'Fractions', 'Area & perimeter', 'Rounding', 'Word problems'],
      4: ['Multi-digit multiplication', 'Long division', 'Equivalent fractions', 'Decimals', 'Angles', 'Word problems'],
      5: ['Adding & subtracting fractions', 'Multiplying fractions', 'Decimals', 'Volume', 'Order of operations', 'Coordinate plane'],
    },
    Writing: {
      prek: ['Holding a pencil', 'Tracing letters', 'Writing their name', 'Drawing & labeling'],
      k: ['Letter formation', 'Writing their name', 'Drawing & labeling', 'Writing a sentence'],
      1: ['Complete sentences', 'Capitals & periods', 'Spelling patterns', 'Handwriting', 'Story writing'],
      2: ['Complete sentences', 'Capitals & punctuation', 'Spelling patterns', 'Handwriting', 'Story writing'],
      3: ['Paragraphs', 'Opinion writing', 'Informative writing', 'Grammar', 'Editing & revising'],
      4: ['Paragraphs', 'Opinion writing', 'Informative writing', 'Grammar', 'Editing & revising'],
      5: ['Essays', 'Opinion writing', 'Informative writing', 'Grammar', 'Editing & revising'],
    },
    Growth: { all: ['Focus', 'Confidence', 'Following directions', 'Homework help', 'Test prep'] },
  };
  const skillsFor = (subj, g) => (SK[subj][g] || SK[subj].all || []);
  const SUBJ_ICON = { Reading: '📖', Math: '🧮', Writing: '✏️', Growth: '🌟' };

  // progress summary: latest level for each skill across sessions (sessions newest first)
  const progress = (sessions) => {
    const m = {};
    [...sessions].reverse().forEach((x) => (x.skills || []).forEach((k) => { m[`${k.s}|${k.k}`] = { s: k.s, k: k.k, l: k.l, d: x.date || x.session_date }; }));
    return Object.values(m);
  };
  const report = (sessions, mk) => {
    const inM = sessions.filter((x) => monthKey(x.date || x.session_date) === mk);
    const all = progress(sessions.filter((x) => monthKey(x.date || x.session_date) <= mk));
    const mastered = new Set();
    inM.forEach((x) => (x.skills || []).forEach((k) => { if (k.l === 3) mastered.add(`${SUBJ_ICON[k.s] || ''} ${k.k}`); }));
    const practiced = {};
    inM.forEach((x) => (x.skills || []).forEach((k) => { practiced[k.s] = practiced[k.s] || new Set(); practiced[k.s].add(k.k); }));
    return { inM, count: inM.length, minutes: inM.reduce((a, x) => a + (x.minutes || 0), 0), mastered: [...mastered], practiced, all, tips: [...new Set(inM.map((x) => x.home_tip).filter(Boolean))].slice(0, 4), notes: inM.filter((x) => x.notes).slice(0, 3) };
  };

  const toast = (html) => {
    const t = document.createElement('div'); t.className = 'pt-toast'; t.setAttribute('role', 'status'); t.innerHTML = html;
    document.body.appendChild(t); requestAnimationFrame(() => t.classList.add('is-in'));
    setTimeout(() => { t.classList.remove('is-in'); setTimeout(() => t.remove(), 350); }, 2800);
  };
  const busy = (btn, on, label) => { if (!btn) return; if (on) { btn.dataset.l = btn.innerHTML; btn.disabled = true; btn.innerHTML = label || 'Saving…'; } else { btn.disabled = false; btn.innerHTML = btn.dataset.l || btn.innerHTML; } };
  const fail = (e) => { console.error(e); toast(`⚠️ ${esc(e && e.message ? e.message : 'Something went wrong. Please try again.')}`); };

  // ---------- data layer ----------
  const DEMO_KEY = 'gms-portal-demo-v1';
  const demoSeed = () => {
    const f1 = uid(); const f2 = uid(); const s1 = uid(); const s2 = uid(); const s3 = uid();
    const ago = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
    return {
      families: [
        { id: f1, name: 'The Sample Family', code: 'DEMO-KIDS-2026', code_hint: 'DEMO', phone: '', email: '', active: true, last_seen: null, created_at: ago(40) },
        { id: f2, name: 'The Johnson Family', code: 'JOHN-7K3Q-X9PD', code_hint: 'JOHN', phone: '', email: '', active: true, last_seen: null, created_at: ago(20) },
      ],
      students: [
        { id: s1, family_id: f1, first_name: 'Maya', grade: '2', avatar: '🦊', goals: 'Read more fluently and feel confident with word problems.', active: true },
        { id: s2, family_id: f1, first_name: 'Jordan', grade: 'k', avatar: '🦁', goals: 'Learn all letter sounds and start blending words.', active: true },
        { id: s3, family_id: f2, first_name: 'Ava', grade: '4', avatar: '🦄', goals: 'Multiplication facts and long division.', active: true },
      ],
      sessions: [
        { id: uid(), student_id: s1, session_date: ago(1), minutes: 60, format: 'in-person', mood: '😄', skills: [{ s: 'Reading', k: 'Vowel teams', l: 2 }, { s: 'Reading', k: 'Reading fluency', l: 2 }, { s: 'Math', k: 'Word problems', l: 1 }], notes: 'Maya read “The Snail and the Whale” with great expression today! We practiced ai/ay and ee/ea words. Word problems are still tricky, so we drew pictures to help.', home_tip: 'Read together for 15 minutes', shared: true, created_at: ago(1) },
        { id: uid(), student_id: s1, session_date: ago(4), minutes: 60, format: 'in-person', mood: '🙂', skills: [{ s: 'Reading', k: 'Sight words', l: 3 }, { s: 'Math', k: 'Adding within 100', l: 2 }], notes: 'She knew every 2nd-grade sight word on the list. So proud of her!', home_tip: 'Play Word Balloons in Scholar Zone', shared: true, created_at: ago(4) },
        { id: uid(), student_id: s1, session_date: ago(8), minutes: 45, format: 'online', mood: '🙂', skills: [{ s: 'Math', k: 'Money', l: 3 }, { s: 'Writing', k: 'Complete sentences', l: 2 }], notes: 'Counting coins is a strength now. We started writing complete sentences about her weekend.', home_tip: 'Count coins or items at the store', shared: true, created_at: ago(8) },
        { id: uid(), student_id: s2, session_date: ago(2), minutes: 30, format: 'in-person', mood: '😄', skills: [{ s: 'Reading', k: 'Letter sounds', l: 2 }, { s: 'Writing', k: 'Writing their name', l: 3 }], notes: 'Jordan wrote his whole name by himself today! He knows 18 letter sounds now.', home_tip: 'Point out letters on signs and say their sounds', shared: true, created_at: ago(2) },
        { id: uid(), student_id: s3, session_date: ago(3), minutes: 60, format: 'online', mood: '😐', skills: [{ s: 'Math', k: 'Long division', l: 1 }, { s: 'Math', k: 'Multi-digit multiplication', l: 2 }], notes: 'Long division is new, so we went slowly with the “divide, multiply, subtract, bring down” steps.', home_tip: 'Practice math facts with flashcards', shared: true, created_at: ago(3) },
      ],
    };
  };
  const demoDB = () => store.get(DEMO_KEY) || (() => { const d = demoSeed(); store.set(DEMO_KEY, d); return d; })();
  const demoSave = (d) => store.set(DEMO_KEY, d);

  let sb = null;
  if (!DEMO && window.supabase) sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'gms-portal-auth' } });
  const chk = ({ data, error }) => { if (error) throw error; return data; };

  const api = DEMO ? {
    async me() { return store.get('gms-portal-demo-auth') ? { email: 'demo@giftedmindsscholars.com', teacher: true } : null; },
    async signIn() { store.set('gms-portal-demo-auth', 1); return true; },
    async signOut() { store.del('gms-portal-demo-auth'); },
    async families() { const d = demoDB(); return d.families.map((f) => ({ ...f, students: d.students.filter((s) => s.family_id === f.id) })).sort((a, b) => a.name.localeCompare(b.name)); },
    async createFamily(name, phone, email) { const d = demoDB(); const code = `${(name.replace(/^the\s+/i, '').replace(/[^A-Za-z]/g, '').toUpperCase() + 'GMS').slice(0, 4)}-${rnd4()}-${rnd4()}`; const f = { id: uid(), name, code, code_hint: code.split('-')[0], phone, email, active: true, last_seen: null, created_at: iso() }; d.families.push(f); demoSave(d); return { id: f.id, code }; },
    async resetCode(id) { const d = demoDB(); const f = d.families.find((x) => x.id === id); f.code = `${f.code_hint}-${rnd4()}-${rnd4()}`; demoSave(d); return f.code; },
    async updateFamily(id, patch) { const d = demoDB(); Object.assign(d.families.find((x) => x.id === id), patch); demoSave(d); },
    async saveStudent(st) { const d = demoDB(); if (st.id) Object.assign(d.students.find((x) => x.id === st.id), st); else d.students.push({ ...st, id: uid(), active: true }); demoSave(d); },
    async sessions(studentId) { return demoDB().sessions.filter((x) => x.student_id === studentId).sort((a, b) => b.session_date.localeCompare(a.session_date) || b.created_at.localeCompare(a.created_at)); },
    async recent() { const d = demoDB(); return d.sessions.map((x) => ({ ...x, students: d.students.find((s) => s.id === x.student_id) })).sort((a, b) => b.session_date.localeCompare(a.session_date)).slice(0, 12); },
    async sinceDate(date) { return demoDB().sessions.filter((x) => x.session_date >= date); },
    async saveSession(x) { const d = demoDB(); if (x.id) Object.assign(d.sessions.find((y) => y.id === x.id), x); else d.sessions.push({ ...x, id: uid(), created_at: new Date().toISOString() }); demoSave(d); },
    async deleteSession(id) { const d = demoDB(); d.sessions = d.sessions.filter((x) => x.id !== id); demoSave(d); },
    async portal(code) {
      const d = demoDB(); const c = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
      const f = d.families.find((x) => x.active && x.code.replace(/-/g, '') === c); if (!f) return null;
      return { family: f.name, students: d.students.filter((s) => s.family_id === f.id && s.active).map((s) => ({ ...s, sessions: d.sessions.filter((x) => x.student_id === s.id && x.shared).sort((a, b) => b.session_date.localeCompare(a.session_date)).map((x) => ({ ...x, date: x.session_date })) })) };
    },
  } : {
    async me() { const { data } = await sb.auth.getSession(); if (!data.session) return null; const t = chk(await sb.rpc('is_teacher')); return { email: data.session.user.email, teacher: !!t }; },
    async signIn(email, password) { chk(await sb.auth.signInWithPassword({ email, password })); return true; },
    async signOut() { await sb.auth.signOut(); },
    async families() { return chk(await sb.from('families').select('id,name,code_hint,phone,email,active,last_seen,created_at,students(id,family_id,first_name,grade,avatar,goals,active)').order('name')); },
    async createFamily(name, phone, email) { return chk(await sb.rpc('create_family', { p_name: name, p_phone: phone || null, p_email: email || null })); },
    async resetCode(id) { return chk(await sb.rpc('reset_family_code', { p_family: id })); },
    async updateFamily(id, patch) { chk(await sb.from('families').update(patch).eq('id', id)); },
    async saveStudent(st) { const { id, ...rest } = st; if (id) chk(await sb.from('students').update(rest).eq('id', id)); else chk(await sb.from('students').insert(rest)); },
    async sessions(studentId) { return chk(await sb.from('sessions').select('*').eq('student_id', studentId).order('session_date', { ascending: false }).order('created_at', { ascending: false })); },
    async recent() { return chk(await sb.from('sessions').select('*,students(first_name,avatar,grade)').order('session_date', { ascending: false }).order('created_at', { ascending: false }).limit(12)); },
    async sinceDate(date) { return chk(await sb.from('sessions').select('id,minutes,session_date,student_id').gte('session_date', date)); },
    async saveSession(x) { const { id, students, ...rest } = x; if (id) chk(await sb.from('sessions').update(rest).eq('id', id)); else chk(await sb.from('sessions').insert(rest)); },
    async deleteSession(id) { chk(await sb.from('sessions').delete().eq('id', id)); },
    async portal(code) { const r = chk(await sb.rpc('family_portal', { p_code: code })); if (r && r.error === 'busy') throw new Error('Too many tries right now. Please wait a minute and try again.'); return r; },
  };

  const demoBar = DEMO ? `<div class="pt-demo">🧪 <strong>Demo mode.</strong> ${ROLE === 'teacher' ? 'Sample data saved only on this device.' : 'Try the code <b>DEMO-KIDS-2026</b>.'}</div>` : '';
  const sessionCard = (x, opts = {}) => {
    const d = parseD(x.session_date || x.date);
    return `
    <article class="pt-sess${x.shared === false ? ' is-private' : ''}">
      <div class="pt-date" aria-hidden="true"><span>${d.toLocaleDateString(undefined, { month: 'short' })}</span><b>${d.getDate()}</b><em>${d.toLocaleDateString(undefined, { weekday: 'short' })}</em></div>
      <div class="pt-sess-b">
        <p class="pt-meta"><span class="sr-only">${fmtD(x.session_date || x.date, { weekday: 'long', month: 'long', day: 'numeric' })} · </span>${x.minutes} min <i>•</i> ${x.format === 'online' ? '💻 Online' : '🏠 In person'}${x.shared === false ? ' <i>•</i> 🔒 Private' : ''}</p>
        ${x.mood ? `<span class="pt-sticker" title="${esc((MOODS.find((m) => m[0] === x.mood) || [, ''])[1])}">${x.mood}</span>` : ''}
        ${opts.who ? `<p class="pt-who">${opts.who}</p>` : ''}
        ${(x.skills || []).length ? `<ul class="pt-chips">${x.skills.map((k) => `<li class="lv${k.l}"><span>${LEVELS[k.l].e}</span>${esc(k.k)}</li>`).join('')}</ul>` : ''}
        ${x.notes ? `<p class="pt-notes">${nl(x.notes)}</p>` : ''}
        ${x.home_tip ? `<p class="pt-tip"><b>Try at home</b>${esc(x.home_tip)}</p>` : ''}
        ${opts.actions || ''}
      </div>
    </article>`;
  };
  const KIDC = ['#fde3cf', '#d9f0e2', '#e4ddf6', '#fff0c2', '#d8e9fa', '#fbdde4'];
  const kidColor = (id) => KIDC[[...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0) % KIDC.length];
  const ring = (pct, label) => { const c = 2 * Math.PI * 26; return `<svg class="pt-ring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" class="bg"/><circle cx="32" cy="32" r="26" class="fg" stroke-dasharray="${(pct / 100) * c} ${c}"/><text x="32" y="37" text-anchor="middle">${label}</text></svg>`; };
  const legend = `<p class="pt-legend"><span>🌱 Learning</span><span>👍 Getting there</span><span>⭐ Mastered</span></p>`;
  const progressBlock = (sessions) => {
    const p = progress(sessions); if (!p.length) return '<p class="pt-empty">Progress will appear here after the first session.</p>';
    const by = {}; p.forEach((k) => { (by[k.s] = by[k.s] || []).push(k); });
    return `<div class="pt-progs">${Object.entries(by).map(([s, ks]) => {
      const m = ks.filter((k) => k.l === 3).length; const pct = Math.round((ks.reduce((a, k) => a + k.l, 0) / (ks.length * 3)) * 100);
      return `<div class="pt-prog pt-prog-${s.toLowerCase()}"><div class="pt-prog-h">${ring(pct, `${pct}%`)}<div><strong>${SUBJ_ICON[s] || ''} ${esc(s)}</strong><span>${m} of ${ks.length} skill${ks.length === 1 ? '' : 's'} mastered</span></div></div>
        <ul class="pt-chips">${ks.sort((a, b) => b.l - a.l).map((k) => `<li class="lv${k.l}"><span>${LEVELS[k.l].e}</span>${esc(k.k)}</li>`).join('')}</ul></div>`;
    }).join('')}</div>${legend}`;
  };
  const reportHTML = (st, sessions, mk, familyName) => {
    const r = report(sessions, mk);
    return `<div class="pt-report" id="pt-print">
      <header class="pt-rep-h"><p class="pt-rep-brand">Gifted Minds Scholars</p><p class="pt-kicker">Monthly progress report</p><h2>${esc(st.first_name)}</h2><p class="pt-rep-sub">${monthName(mk)} · ${GRADES[st.grade] || ''}${familyName ? ` · ${esc(familyName)}` : ''}</p><span class="pt-seal" aria-hidden="true"><span>${st.avatar}</span></span></header>
      <div class="pt-stats"><div><b>${r.count}</b><span>Sessions</span></div><div><b>${hours(r.minutes)}</b><span>Hours</span></div><div><b>${r.mastered.length}</b><span>Skills mastered</span></div></div>
      ${r.mastered.length ? `<h3>⭐ Mastered this month</h3><ul class="pt-chips">${r.mastered.map((m) => `<li class="lv3">${esc(m)}</li>`).join('')}</ul>` : ''}
      ${Object.keys(r.practiced).length ? `<h3>What we worked on</h3><div class="pt-rep-grid">${Object.entries(r.practiced).map(([s, set]) => `<div><strong>${SUBJ_ICON[s] || ''} ${esc(s)}</strong><p>${[...set].map(esc).join(', ')}</p></div>`).join('')}</div>` : '<p class="pt-empty">No sessions logged this month yet.</p>'}
      ${r.notes.length ? `<h3>Notes from Mrs. Bonnick</h3>${r.notes.map((x) => `<blockquote><span>${fmtD(x.session_date || x.date)}</span>${nl(x.notes)}</blockquote>`).join('')}` : ''}
      ${r.tips.length ? `<h3>🏡 Keep practicing at home</h3><ul class="pt-list">${r.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
      ${r.all.length ? `<h3>Overall progress</h3>${progressBlock(sessions.filter((x) => monthKey(x.session_date || x.date) <= mk))}` : ''}
      <footer class="pt-rep-f"><div class="pt-sig"><span>Mrs. Wendy Bonnick</span><em>Founder &amp; Educator</em></div><p><em>“Every scholar is valued. Every achievement counts.”</em><br>Gifted Minds Scholars · Loganville, GA · giftedmindsscholars.com</p></footer>
    </div>`;
  };
  const monthsOf = (sessions) => { const s = new Set(sessions.map((x) => monthKey(x.session_date || x.date))); s.add(monthKey(iso())); return [...s].sort().reverse(); };

  // =====================================================================
  // PARENT PORTAL
  // =====================================================================
  if (ROLE === 'parent') {
    const CODE_KEY = 'gms-family-code';
    let data = null; let code = null; let active = 0;
    const fmtCode = (v) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12).replace(/(.{4})(?=.)/g, '$1-');
    const login = (err) => {
      app.innerHTML = `${demoBar}
        <form class="pt-login" novalidate>
          <div class="pt-login-top"><span class="pt-login-ico">🔑</span><p class="pt-kicker">Gifted Minds Scholars</p><h2>Family Portal</h2><p>Session notes, progress and monthly reports for your scholar.</p></div>
          <div class="pt-login-b">
          <p class="pt-sub">Enter the private family code Mrs. Bonnick sent you.</p>
          <label class="pt-label" for="pt-code">Family code</label>
          <input class="pt-input pt-code" id="pt-code" autocomplete="off" autocapitalize="characters" spellcheck="false" inputmode="text" placeholder="XXXX-XXXX-XXXX" maxlength="14" required>
          <label class="pt-check"><input type="checkbox" id="pt-remember" checked> Remember on this device</label>
          <p class="pt-error" ${err ? '' : 'hidden'} role="alert">${esc(err || '')}</p>
          <button class="btn btn-gold pt-full" type="submit">Open my portal</button>
          <p class="pt-help">Don’t have a code? <a href="/contact/">Contact Mrs. Bonnick</a> and she’ll send one.</p>
          </div>
        </form>`;
      const inp = $('#pt-code'); inp.focus();
      inp.addEventListener('input', () => { const p = inp.selectionStart; const before = inp.value.length; inp.value = fmtCode(inp.value); inp.setSelectionRange(p + inp.value.length - before, p + inp.value.length - before); });
      $('form').addEventListener('submit', async (e) => {
        e.preventDefault(); const c = inp.value.replace(/-/g, '');
        if (c.length < 10) { $('.pt-error').hidden = false; $('.pt-error').textContent = 'Please enter the full code (12 letters and numbers).'; return; }
        const b = $('button[type=submit]'); busy(b, true, 'Opening…');
        try { const r = await api.portal(inp.value); if (!r) { busy(b, false); $('.pt-error').hidden = false; $('.pt-error').textContent = 'That code didn’t work. Please check it and try again.'; return; }
          data = r; code = inp.value; if ($('#pt-remember').checked) store.set(CODE_KEY, code); render();
        } catch (er) { busy(b, false); $('.pt-error').hidden = false; $('.pt-error').textContent = er.message || 'Please try again.'; }
      });
    };
    const render = (view = 'home', mk) => {
      if (!data.students.length) { app.innerHTML = `${demoBar}<div class="pt-card pt-center"><h2>Welcome, ${esc(data.family)}!</h2><p class="pt-sub">Your portal is ready. Session notes will appear here after your child’s first session.</p><button class="pt-link" data-out>Sign out</button></div>`; return; }
      const st = data.students[active]; const ss = st.sessions || [];
      const thisM = report(ss, monthKey(iso()));
      const tabs = data.students.length > 1 ? `<div class="pt-tabs" role="tablist" aria-label="Choose a child">${data.students.map((s, i) => `<button role="tab" aria-selected="${i === active}" class="${i === active ? 'on' : ''}" data-kid="${i}" style="--kc:${kidColor(s.id)}"><span>${s.avatar}</span>${esc(s.first_name)}</button>`).join('')}</div>` : '';
      if (view === 'report') {
        const months = monthsOf(ss); mk = mk || months[0];
        app.innerHTML = `${demoBar}<div class="pt-top"><button class="pt-back" data-v="home" aria-label="Back">←</button><h2>Monthly report</h2><button class="btn btn-navy btn-sm" data-print>🖨️ Print / Save PDF</button></div>
          <label class="pt-label" for="pt-month">Month</label><select id="pt-month" class="pt-input pt-select">${months.map((m) => `<option value="${m}" ${m === mk ? 'selected' : ''}>${monthName(m)}</option>`).join('')}</select>
          ${reportHTML(st, ss, mk, data.family)}`;
        $('#pt-month').addEventListener('change', (e) => render('report', e.target.value)); return;
      }
      const latest = ss[0];
      app.innerHTML = `${demoBar}
        <header class="pt-hero"><div class="pt-hero-row"><div><p class="pt-kicker">Family Portal</p><h2>Welcome, ${esc(data.family)}!</h2></div><button class="pt-out" data-out>Sign out</button></div>${tabs}</header>
        <section class="pt-kid" style="--kc:${kidColor(st.id)}">
          <div class="pt-kid-h"><span class="pt-ava">${st.avatar}</span><div><h3>${esc(st.first_name)}</h3><p>${GRADES[st.grade] || ''}</p></div></div>
          <div class="pt-stats"><div><b>${thisM.count}</b><span>Sessions this month</span></div><div><b>${hours(thisM.minutes)}</b><span>Hours this month</span></div><div><b>${progress(ss).filter((k) => k.l === 3).length}</b><span>Skills mastered</span></div></div>
          ${st.goals ? `<p class="pt-goals"><b>🎯 Goals:</b> ${esc(st.goals)}</p>` : ''}
        </section>
        <h3 class="pt-h3">Latest session</h3>
        ${latest ? sessionCard(latest) : '<p class="pt-empty pt-card">Notes from Mrs. Bonnick will appear here after the first session.</p>'}
        <div class="pt-actions2"><button class="btn btn-gold" data-v="report">📄 Monthly report</button><a class="btn btn-ghost" href="/scholar-zone/">🎈 Practice in Scholar Zone</a></div>
        <h3 class="pt-h3">Progress</h3><div class="pt-card">${progressBlock(ss)}</div>
        ${ss.length > 1 ? `<h3 class="pt-h3">All sessions</h3>${ss.slice(1).map((x) => sessionCard(x)).join('')}` : ''}
        <p class="pt-foot">Questions? Call <a href="tel:+17706483356">(770) 648-3356</a> · This page is private to your family.</p>`;
    };
    app.addEventListener('click', (e) => {
      const k = e.target.closest('[data-kid]'); if (k) { active = Number(k.dataset.kid); render(); return; }
      const v = e.target.closest('[data-v]'); if (v) { render(v.dataset.v); window.scrollTo({ top: app.getBoundingClientRect().top + scrollY - 90 }); return; }
      if (e.target.closest('[data-print]')) { window.print(); return; }
      if (e.target.closest('[data-out]')) { store.del(CODE_KEY); data = null; code = null; active = 0; login(); }
    });
    (async () => {
      const saved = store.get(CODE_KEY) || (location.hash.length > 5 ? decodeURIComponent(location.hash.slice(1)) : null);
      if (saved) { app.innerHTML = '<p class="pt-loading">Opening your portal…</p>'; try { const r = await api.portal(saved); if (r) { data = r; code = saved; return render(); } store.del(CODE_KEY); } catch (e) { /* fall through */ } }
      login();
    })();
    return;
  }

  // =====================================================================
  // TEACHER APP
  // =====================================================================
  let FAM = []; // families with students
  const allStudents = () => FAM.flatMap((f) => (f.students || []).filter((s) => s.active !== false).map((s) => ({ ...s, family: f })));
  const findStudent = (id) => allStudents().find((s) => s.id === id);
  const reload = async () => { FAM = await api.families(); };
  const go = (h) => { if (location.hash === h) route(); else location.hash = h; };
  const top = (title, back = '#/home', extra = '') => `${demoBar}<div class="pt-top"><a class="pt-back" href="${back}" aria-label="Back">←</a><h2>${title}</h2>${extra}</div>`;

  const loginView = (msg) => {
    app.innerHTML = `${demoBar}
      <form class="pt-login" novalidate>
        <div class="pt-login-top"><span class="pt-login-ico">🍎</span><p class="pt-kicker">Gifted Minds Scholars</p><h2>Teacher sign in</h2><p>For Mrs. Bonnick only.</p></div>
        <div class="pt-login-b">
        <p class="pt-sub">Families use the <a href="/parents/">Family Portal</a> instead.</p>
        ${DEMO ? '<p class="pt-sub"><b>Demo:</b> any email and password will work.</p>' : ''}
        <label class="pt-label" for="pt-email">Email</label><input class="pt-input" id="pt-email" type="email" autocomplete="username" required>
        <label class="pt-label" for="pt-pw">Password</label><div class="pt-pw"><input class="pt-input" id="pt-pw" type="password" autocomplete="current-password" required><button type="button" class="pt-eye" data-eye aria-label="Show password">👁️</button></div>
        <p class="pt-error" ${msg ? '' : 'hidden'} role="alert">${esc(msg || '')}</p>
        <button class="btn btn-gold pt-full" type="submit">Sign in</button>
        <p class="pt-help">Forgot your password? Ask your web designer to reset it.</p>
        </div>
      </form>`;
    $('[data-eye]').addEventListener('click', () => { const p = $('#pt-pw'); p.type = p.type === 'password' ? 'text' : 'password'; });
    $('form').addEventListener('submit', async (e) => {
      e.preventDefault(); const b = $('button[type=submit]'); busy(b, true, 'Signing in…');
      try { await api.signIn($('#pt-email').value.trim(), $('#pt-pw').value); boot(); }
      catch (er) { busy(b, false); const m = $('.pt-error'); m.hidden = false; m.textContent = /invalid/i.test(er.message) ? 'That email or password isn’t right.' : er.message; }
    });
  };

  const homeView = async () => {
    const now = new Date(); const monthStart = iso(new Date(now.getFullYear(), now.getMonth(), 1));
    const wk = new Date(now); wk.setDate(now.getDate() - ((now.getDay() + 6) % 7)); const weekStart = iso(wk);
    const [recent, sinceM] = await Promise.all([api.recent(), api.sinceDate(monthStart < weekStart ? monthStart : weekStart)]);
    const kids = allStudents();
    const hr = now.getHours(); const hi = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    const mm = sinceM.filter((x) => x.session_date >= monthStart);
    app.innerHTML = `${demoBar}
      <header class="pt-hero"><div class="pt-hero-row"><div><p class="pt-kicker">${now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p><h2>${hi}, Mrs. Bonnick!</h2></div><button class="pt-out" data-out>Sign out</button></div>
      <div class="pt-stats pt-stats-hero"><div><b>${kids.length}</b><span>Scholars</span></div><div><b>${sinceM.filter((x) => x.session_date >= weekStart).length}</b><span>Sessions this week</span></div><div><b>${hours(mm.reduce((a, x) => a + x.minutes, 0))}</b><span>Hours this month</span></div></div></header>
      <h3 class="pt-h3">Log a session</h3>
      ${kids.length ? `<div class="pt-kids">${kids.map((s) => `<a class="pt-kidbtn" href="#/log/${s.id}" style="--kc:${kidColor(s.id)}"><span>${s.avatar}</span><strong>${esc(s.first_name)}</strong><em>${GRADES[s.grade]}</em><i>＋ Log</i></a>`).join('')}</div>` : `<div class="pt-card pt-center"><p class="pt-sub">Add your first family to start logging sessions.</p><a class="btn btn-gold" href="#/family/new">＋ Add a family</a></div>`}
      <div class="pt-actions2"><a class="btn btn-navy" href="#/families">👨‍👩‍👧 Families &amp; codes</a><a class="btn btn-ghost" href="#/family/new">＋ New family</a></div>
      <h3 class="pt-h3">Recent sessions</h3>
      ${recent.length ? recent.map((x) => sessionCard(x, { who: x.students ? `<a href="#/student/${x.student_id}">${x.students.avatar} ${esc(x.students.first_name)}</a>` : '' })).join('') : '<p class="pt-empty pt-card">Sessions you log will show up here.</p>'}`;
  };

  // ---- log / edit session ----
  const logView = async (studentId, sessionId) => {
    const st = findStudent(studentId); if (!st) return go('#/home');
    let x = { student_id: st.id, session_date: iso(), minutes: 60, format: 'in-person', skills: [], mood: '', notes: '', home_tip: '', shared: true };
    if (sessionId) { const list = await api.sessions(st.id); const found = list.find((y) => y.id === sessionId); if (found) x = { ...found, skills: [...(found.skills || [])] }; }
    else { const draft = store.get(`gms-draft-${st.id}`); if (draft) x = { ...x, ...draft, _draft: true }; }
    let subj = 'Reading';
    const lvOf = (s, k) => (x.skills.find((y) => y.s === s && y.k === k) || {}).l || 0;
    const chips = () => skillsFor(subj, st.grade).map((k) => { const l = lvOf(subj, k); return `<button type="button" class="pt-skill lv${l}" data-skill="${esc(k)}" aria-pressed="${l > 0}"><span>${l ? LEVELS[l].e : '＋'}</span>${esc(k)}</button>`; }).join('');
    const saveDraft = () => { if (!sessionId) { const { _draft, ...d } = x; store.set(`gms-draft-${st.id}`, d); } };
    app.innerHTML = `${top(`${sessionId ? 'Edit' : 'Log'} session`, `#/student/${st.id}`)}
      <form class="pt-form" novalidate>
        <div class="pt-kid-h pt-card pt-kid-mini" style="--kc:${kidColor(st.id)}"><span class="pt-ava">${st.avatar}</span><div><h3>${esc(st.first_name)}</h3><p>${GRADES[st.grade]} · ${esc(st.family.name)}</p></div></div>
        ${x._draft ? '<p class="pt-note">📝 We kept your unsaved notes from last time.</p>' : ''}
        <div class="pt-row">
          <label class="pt-fld"><span class="pt-label">Date</span><input class="pt-input" type="date" name="date" value="${x.session_date}" max="${iso()}"></label>
          <div class="pt-fld"><span class="pt-label">Where</span><div class="pt-seg" data-group="format"><button type="button" data-val="in-person" class="${x.format === 'in-person' ? 'on' : ''}">🏠 In person</button><button type="button" data-val="online" class="${x.format === 'online' ? 'on' : ''}">💻 Online</button></div></div>
        </div>
        <div class="pt-fld"><span class="pt-label">How long</span><div class="pt-seg" data-group="minutes">${[30, 45, 60, 90].map((m) => `<button type="button" data-val="${m}" class="${x.minutes === m ? 'on' : ''}">${m} min</button>`).join('')}</div></div>
        <div class="pt-fld"><span class="pt-label">What did you work on? <em>Tap once 🌱, twice 👍, three times ⭐</em></span>
          <div class="pt-subj" role="tablist">${Object.keys(SK).map((s) => `<button type="button" role="tab" data-subj="${s}" class="${s === subj ? 'on' : ''}">${SUBJ_ICON[s]} ${s}<i data-count="${s}"></i></button>`).join('')}</div>
          <div class="pt-skills" data-skills>${chips()}</div>
          <div class="pt-addskill"><input class="pt-input" data-custom placeholder="Add another skill…" maxlength="40"><button type="button" class="btn btn-ghost btn-sm" data-addcustom>Add</button></div>
          <ul class="pt-chips pt-picked" data-picked></ul>
        </div>
        <div class="pt-fld"><span class="pt-label">How did it go?</span><div class="pt-moods" data-group="mood">${MOODS.map(([e, t]) => `<button type="button" data-val="${e}" class="${x.mood === e ? 'on' : ''}" aria-label="${t}"><span>${e}</span>${t}</button>`).join('')}</div></div>
        <label class="pt-fld"><span class="pt-label">Notes for the family ${'webkitSpeechRecognition' in window || 'SpeechRecognition' in window ? '<button type="button" class="pt-mic" data-mic>🎤 Speak</button>' : ''}</span>
          <textarea class="pt-input" name="notes" rows="5" placeholder="What went well? What are you working on next?">${esc(x.notes || '')}</textarea></label>
        <label class="pt-fld"><span class="pt-label">🏡 Try at home</span><input class="pt-input" name="tip" value="${esc(x.home_tip || '')}" placeholder="One small thing to practice at home"></label>
        <div class="pt-tipchips">${TIPS.map((t) => `<button type="button" data-tip="${esc(t)}">${esc(t)}</button>`).join('')}</div>
        <label class="pt-check pt-private"><input type="checkbox" name="private" ${x.shared === false ? 'checked' : ''}> 🔒 Private note (hide from the family)</label>
        <div class="pt-sticky"><button class="btn btn-gold pt-full" type="submit">${sessionId ? 'Save changes' : 'Save session'}</button></div>
      </form>`;
    const form = $('form');
    const refreshPicked = () => {
      $('[data-picked]').innerHTML = x.skills.map((k) => `<li class="lv${k.l}"><span>${LEVELS[k.l].e}</span>${esc(k.k)}</li>`).join('');
      Object.keys(SK).forEach((s) => { const n = x.skills.filter((k) => k.s === s).length; $(`[data-count="${s}"]`).textContent = n ? n : ''; });
    };
    refreshPicked();
    form.addEventListener('click', (e) => {
      const sb2 = e.target.closest('[data-subj]'); if (sb2) { subj = sb2.dataset.subj; $$('[data-subj]').forEach((b) => b.classList.toggle('on', b === sb2)); $('[data-skills]').innerHTML = chips(); return; }
      const sk = e.target.closest('[data-skill]');
      if (sk) { const k = sk.dataset.skill; const l = (lvOf(subj, k) + 1) % 4; x.skills = x.skills.filter((y) => !(y.s === subj && y.k === k)); if (l) x.skills.push({ s: subj, k, l }); sk.className = `pt-skill lv${l}`; sk.setAttribute('aria-pressed', l > 0); sk.querySelector('span').textContent = l ? LEVELS[l].e : '＋'; refreshPicked(); saveDraft(); return; }
      if (e.target.closest('[data-addcustom]')) { const inp = $('[data-custom]'); const v = inp.value.trim(); if (!v) return; x.skills = x.skills.filter((y) => !(y.s === subj && y.k === v)); x.skills.push({ s: subj, k: v, l: 1 }); inp.value = ''; refreshPicked(); saveDraft(); toast(`Added “${esc(v)}” as 🌱. Tap it in the list above if you add it again to change the level.`); return; }
      const g = e.target.closest('[data-group] [data-val]');
      if (g) { const grp = g.parentElement.dataset.group; $$('[data-val]', g.parentElement).forEach((b) => b.classList.toggle('on', b === g)); x[grp] = grp === 'minutes' ? Number(g.dataset.val) : g.dataset.val; saveDraft(); return; }
      const t = e.target.closest('[data-tip]'); if (t) { form.tip.value = t.dataset.tip; x.home_tip = t.dataset.tip; saveDraft(); return; }
      const mic = e.target.closest('[data-mic]');
      if (mic) {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition; const r = new SR(); r.lang = 'en-US'; r.interimResults = false; r.continuous = true;
        if (mic.classList.contains('on')) { mic._r && mic._r.stop(); return; }
        mic.classList.add('on'); mic.textContent = '⏹ Stop'; mic._r = r;
        r.onresult = (ev) => { const txt = [...ev.results].slice(ev.resultIndex).map((res) => res[0].transcript).join(' ').trim(); if (txt) { const ta = form.notes; ta.value = (ta.value ? ta.value.trimEnd() + ' ' : '') + txt.charAt(0).toUpperCase() + txt.slice(1) + (/[.!?]$/.test(txt) ? '' : '.'); x.notes = ta.value; saveDraft(); } };
        r.onend = () => { mic.classList.remove('on'); mic.textContent = '🎤 Speak'; };
        r.onerror = () => { mic.classList.remove('on'); mic.textContent = '🎤 Speak'; toast('The microphone isn’t available. You can type instead.'); };
        r.start(); return;
      }
    });
    form.addEventListener('input', (e) => { if (e.target.name === 'notes') x.notes = e.target.value; if (e.target.name === 'tip') x.home_tip = e.target.value; if (e.target.name === 'date') x.session_date = e.target.value; saveDraft(); });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!x.skills.length && !form.notes.value.trim()) { toast('Add at least one skill or a note before saving.'); return; }
      const b = $('button[type=submit]'); busy(b, true);
      const { _draft, ...row } = x;
      row.session_date = form.date.value || iso(); row.notes = form.notes.value.trim() || null; row.home_tip = form.tip.value.trim() || null; row.shared = !form.private.checked; row.mood = row.mood || null;
      try { await api.saveSession(row); store.del(`gms-draft-${st.id}`); toast(row.shared ? `✅ Saved! ${esc(st.family.name)} can see it in their portal.` : '✅ Saved as a private note.'); go(`#/student/${st.id}`); }
      catch (er) { busy(b, false); fail(er); }
    });
  };

  // ---- student page ----
  const studentView = async (id) => {
    const st = findStudent(id); if (!st) return go('#/home');
    const ss = await api.sessions(st.id);
    app.innerHTML = `${top(esc(st.first_name), '#/home', `<a class="btn btn-gold btn-sm" href="#/log/${st.id}">＋ Log</a>`)}
      <section class="pt-kid" style="--kc:${kidColor(st.id)}">
        <div class="pt-kid-h"><span class="pt-ava">${st.avatar}</span><div><h3>${esc(st.first_name)}</h3><p>${GRADES[st.grade]} · <a href="#/family/${st.family.id}">${esc(st.family.name)}</a></p></div></div>
        <div class="pt-stats"><div><b>${ss.length}</b><span>Sessions</span></div><div><b>${hours(ss.reduce((a, x) => a + x.minutes, 0))}</b><span>Total hours</span></div><div><b>${progress(ss).filter((k) => k.l === 3).length}</b><span>Mastered</span></div></div>
        ${st.goals ? `<p class="pt-goals"><b>🎯 Goals:</b> ${esc(st.goals)}</p>` : ''}
      </section>
      <div class="pt-actions2"><a class="btn btn-navy" href="#/report/${st.id}">📄 Monthly report</a><a class="btn btn-ghost" href="#/kid/${st.id}">✏️ Edit details</a></div>
      <h3 class="pt-h3">Progress</h3><div class="pt-card">${progressBlock(ss)}</div>
      <h3 class="pt-h3">Sessions</h3>
      ${ss.length ? ss.map((x) => sessionCard(x, { actions: `<div class="pt-sess-a"><a href="#/log/${st.id}/${x.id}">Edit</a><button type="button" data-del="${x.id}">Delete</button></div>` })).join('') : `<div class="pt-card pt-center"><p class="pt-sub">No sessions yet.</p><a class="btn btn-gold" href="#/log/${st.id}">Log the first session</a></div>`}`;
    app.onclick = async (e) => {
      const d = e.target.closest('[data-del]'); if (!d) return;
      if (d.dataset.armed !== '1') { d.dataset.armed = '1'; d.textContent = 'Tap again to delete'; setTimeout(() => { if (d.isConnected) { d.dataset.armed = ''; d.textContent = 'Delete'; } }, 4000); return; }
      try { await api.deleteSession(d.dataset.del); toast('Session deleted.'); studentView(id); } catch (er) { fail(er); }
    };
  };

  const reportView = async (id, mk) => {
    const st = findStudent(id); if (!st) return go('#/home');
    const ss = await api.sessions(st.id); const months = monthsOf(ss); mk = mk || months[0];
    app.innerHTML = `${top('Monthly report', `#/student/${st.id}`, '<button class="btn btn-navy btn-sm" data-print>🖨️ Print / PDF</button>')}
      <label class="pt-label" for="pt-month">Month</label><select id="pt-month" class="pt-input pt-select">${months.map((m) => `<option value="${m}" ${m === mk ? 'selected' : ''}>${monthName(m)}</option>`).join('')}</select>
      <p class="pt-note">Families see this same report in their portal. Private notes are left out for them.</p>
      ${reportHTML(st, ss, mk, st.family.name)}`;
    $('#pt-month').addEventListener('change', (e) => reportView(id, e.target.value));
  };

  // ---- families ----
  const familiesView = async () => {
    app.innerHTML = `${top('Families &amp; codes', '#/home', '<a class="btn btn-gold btn-sm" href="#/family/new">＋ New</a>')}
      <p class="pt-note">Each family has a private code for the <a href="/parents/">Family Portal</a>. Codes are stored scrambled for safety, so if a family loses theirs, make a new one.</p>
      ${FAM.length ? FAM.map((f) => `<a class="pt-fam${f.active === false ? ' off' : ''}" href="#/family/${f.id}">
        <div><strong>${esc(f.name)}</strong><span>${(f.students || []).filter((s) => s.active !== false).map((s) => `${s.avatar} ${esc(s.first_name)}`).join(' · ') || 'No children added'}</span></div>
        <em>${f.active === false ? 'Turned off' : `Code ${esc(f.code_hint)}-••••<br>${f.last_seen ? `Opened ${fmtD(f.last_seen, { month: 'short', day: 'numeric' })}` : 'Not opened yet'}`}</em></a>`).join('') : '<p class="pt-empty pt-card">No families yet.</p>'}`;
  };
  const shareMsg = (f, code) => `Hi! Here is your private Gifted Minds Scholars Family Portal code:\n\n${code}\n\nVisit giftedmindsscholars.com/parents/ and enter it to see ${(f.students || []).filter((s) => s.active !== false).map((s) => s.first_name).join(' & ') || 'your child'}'s session notes, progress and monthly reports. Please keep it private. - Mrs. Bonnick`;
  const codeCard = (f, code) => `<div class="pt-codecard"><p class="pt-kicker">Family code · shown once</p><p class="pt-bigcode">${esc(code)}</p>
      <p class="pt-sub">Send it to the family now. For their privacy it can’t be shown again (you can always make a new one).</p>
      <div class="pt-actions2"><button class="btn btn-gold" data-copy>📋 Copy message</button><a class="btn btn-ghost" href="sms:${f.phone ? esc(f.phone) : ''}?&body=${encodeURIComponent(shareMsg(f, code))}">💬 Text it</a>${f.email ? `<a class="btn btn-ghost" href="mailto:${esc(f.email)}?subject=${encodeURIComponent('Your Family Portal code')}&body=${encodeURIComponent(shareMsg(f, code))}">✉️ Email it</a>` : ''}</div></div>`;
  const kidRow = (s = {}) => `<div class="pt-kidrow" data-kid-row data-id="${s.id || ''}">
      <input class="pt-input" data-k="first_name" placeholder="Child’s first name" maxlength="40" value="${esc(s.first_name || '')}">
      <select class="pt-input pt-select" data-k="grade">${Object.entries(GRADES).map(([g, n]) => `<option value="${g}" ${s.grade === g ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <select class="pt-input pt-select pt-avasel" data-k="avatar" aria-label="Buddy">${AVATARS.map((a) => `<option ${s.avatar === a ? 'selected' : ''}>${a}</option>`).join('')}</select></div>`;
  const familyNew = () => {
    app.innerHTML = `${top('New family', '#/families')}
      <form class="pt-form pt-card" novalidate>
        <label class="pt-fld"><span class="pt-label">Family name</span><input class="pt-input" name="name" placeholder="e.g. The Johnson Family" maxlength="80" required></label>
        <div class="pt-row"><label class="pt-fld"><span class="pt-label">Parent phone <em>(optional)</em></span><input class="pt-input" name="phone" type="tel" placeholder="For texting the code"></label>
        <label class="pt-fld"><span class="pt-label">Parent email <em>(optional)</em></span><input class="pt-input" name="email" type="email"></label></div>
        <span class="pt-label">Children</span><div data-kids>${kidRow({ grade: '1', avatar: '🦉' })}</div>
        <button type="button" class="pt-link" data-addkid>＋ Add another child</button>
        <label class="pt-fld"><span class="pt-label">Goals <em>(optional, shown to the family)</em></span><textarea class="pt-input" name="goals" rows="2" placeholder="e.g. Build reading fluency and confidence"></textarea></label>
        <p class="pt-error" hidden role="alert"></p>
        <button class="btn btn-gold pt-full" type="submit">Create family &amp; code</button>
      </form>`;
    const form = $('form');
    $('[data-addkid]').addEventListener('click', () => $('[data-kids]').insertAdjacentHTML('beforeend', kidRow({ grade: '1', avatar: AVATARS[$$('[data-kid-row]').length % AVATARS.length] })));
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); const name = form.name.value.trim();
      const kids = $$('[data-kid-row]').map((r) => ({ first_name: $('[data-k=first_name]', r).value.trim(), grade: $('[data-k=grade]', r).value, avatar: $('[data-k=avatar]', r).value })).filter((k) => k.first_name);
      const err = $('.pt-error');
      if (!name || !kids.length) { err.hidden = false; err.textContent = 'Please add a family name and at least one child.'; return; }
      const b = $('button[type=submit]'); busy(b, true, 'Creating…');
      try {
        const r = await api.createFamily(name, form.phone.value.trim(), form.email.value.trim());
        for (const k of kids) await api.saveStudent({ ...k, family_id: r.id, goals: form.goals.value.trim() || null });
        await reload(); const f = FAM.find((x) => x.id === r.id) || { name, students: kids, phone: form.phone.value, email: form.email.value };
        app.innerHTML = `${top('Family created', '#/families')}<div class="pt-card pt-center"><h3>🎉 ${esc(name)} is all set!</h3>${codeCard(f, r.code)}<a class="pt-link" href="#/family/${r.id}">Go to family</a></div>`;
        bindCopy(f, r.code);
      } catch (er) { busy(b, false); fail(er); }
    });
  };
  const bindCopy = (f, code) => { const c = $('[data-copy]'); if (c) c.addEventListener('click', async () => { try { await navigator.clipboard.writeText(shareMsg(f, code)); toast('📋 Message copied. Paste it into a text or email.'); } catch (e) { prompt('Copy this message:', shareMsg(f, code)); } }); };
  const familyView = (id) => {
    const f = FAM.find((x) => x.id === id); if (!f) return go('#/families');
    const kids = (f.students || []);
    app.innerHTML = `${top(esc(f.name), '#/families')}
      <div class="pt-card">
        <div class="pt-codeline"><div><span class="pt-label">Family code</span><strong>${esc(f.code_hint)}-••••-••••</strong><em>${f.last_seen ? `Last opened ${fmtD(f.last_seen, { month: 'short', day: 'numeric', year: 'numeric' })}` : 'Not opened yet'}</em></div><button class="btn btn-ghost btn-sm" data-reset>🔄 New code</button></div>
        <div data-newcode></div>
      </div>
      <h3 class="pt-h3">Children</h3>
      ${kids.map((s) => `<a class="pt-fam${s.active === false ? ' off' : ''}" href="#/student/${s.id}"><div><strong>${s.avatar} ${esc(s.first_name)}</strong><span>${GRADES[s.grade]}${s.active === false ? ' · hidden' : ''}</span></div><em>View →</em></a>`).join('')}
      <form class="pt-card pt-form" data-addkidform novalidate><span class="pt-label">Add a child</span>${kidRow({ grade: '1', avatar: '🐻' })}<button class="btn btn-navy btn-sm" type="submit">＋ Add child</button></form>
      <h3 class="pt-h3">Family details</h3>
      <form class="pt-card pt-form" data-famform novalidate>
        <label class="pt-fld"><span class="pt-label">Family name</span><input class="pt-input" name="name" value="${esc(f.name)}" maxlength="80"></label>
        <div class="pt-row"><label class="pt-fld"><span class="pt-label">Phone</span><input class="pt-input" name="phone" type="tel" value="${esc(f.phone || '')}"></label><label class="pt-fld"><span class="pt-label">Email</span><input class="pt-input" name="email" type="email" value="${esc(f.email || '')}"></label></div>
        <label class="pt-check"><input type="checkbox" name="active" ${f.active !== false ? 'checked' : ''}> Portal access on (turn off when a family stops tutoring)</label>
        <button class="btn btn-gold btn-sm" type="submit">Save details</button>
      </form>`;
    $('[data-reset]').addEventListener('click', async (e) => {
      const b = e.currentTarget; if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'Tap again: old code stops working'; return; }
      try { const c = await api.resetCode(f.id); await reload(); const nf = FAM.find((x) => x.id === f.id); $('[data-newcode]').innerHTML = codeCard(nf, c); bindCopy(nf, c); b.remove(); } catch (er) { fail(er); }
    });
    $('[data-addkidform]').addEventListener('submit', async (e) => {
      e.preventDefault(); const r = $('[data-kid-row]', e.currentTarget); const k = { first_name: $('[data-k=first_name]', r).value.trim(), grade: $('[data-k=grade]', r).value, avatar: $('[data-k=avatar]', r).value, family_id: f.id };
      if (!k.first_name) return toast('Type the child’s first name.');
      try { await api.saveStudent(k); await reload(); toast(`Added ${esc(k.first_name)}!`); familyView(f.id); } catch (er) { fail(er); }
    });
    $('[data-famform]').addEventListener('submit', async (e) => {
      e.preventDefault(); const fm = e.currentTarget;
      try { await api.updateFamily(f.id, { name: fm.name.value.trim() || f.name, phone: fm.phone.value.trim() || null, email: fm.email.value.trim() || null, active: fm.active.checked }); await reload(); toast('Saved.'); familyView(f.id); } catch (er) { fail(er); }
    });
  };
  const kidEdit = (id) => {
    const st = findStudent(id) || FAM.flatMap((f) => (f.students || []).map((s) => ({ ...s, family: f }))).find((s) => s.id === id); if (!st) return go('#/home');
    app.innerHTML = `${top(`Edit ${esc(st.first_name)}`, `#/student/${st.id}`)}
      <form class="pt-card pt-form" novalidate>
        <div data-kids>${kidRow(st)}</div>
        <label class="pt-fld"><span class="pt-label">Goals <em>(shown to the family)</em></span><textarea class="pt-input" name="goals" rows="3">${esc(st.goals || '')}</textarea></label>
        <label class="pt-check"><input type="checkbox" name="active" ${st.active !== false ? 'checked' : ''}> Show ${esc(st.first_name)} in the app and portal</label>
        <button class="btn btn-gold pt-full" type="submit">Save</button>
      </form>`;
    $('form').addEventListener('submit', async (e) => {
      e.preventDefault(); const r = $('[data-kid-row]'); const fm = e.currentTarget;
      try { await api.saveStudent({ id: st.id, first_name: $('[data-k=first_name]', r).value.trim() || st.first_name, grade: $('[data-k=grade]', r).value, avatar: $('[data-k=avatar]', r).value, goals: fm.goals.value.trim() || null, active: fm.active.checked }); await reload(); toast('Saved.'); go(fm.active.checked ? `#/student/${st.id}` : `#/family/${st.family.id}`); } catch (er) { fail(er); }
    });
  };

  const route = async () => {
    app.onclick = null;
    const [, view, a, b] = (location.hash || '#/home').split('/');
    try {
      if (view === 'log') await logView(a, b);
      else if (view === 'student') await studentView(a);
      else if (view === 'report') await reportView(a);
      else if (view === 'families') await familiesView();
      else if (view === 'family') (a === 'new' ? familyNew() : familyView(a));
      else if (view === 'kid') kidEdit(a);
      else await homeView();
    } catch (er) { fail(er); }
  };
  app.addEventListener('click', async (e) => {
    if (e.target.closest('[data-print]')) { window.print(); return; }
    if (e.target.closest('[data-out]')) { await api.signOut(); FAM = []; location.hash = ''; loginView(); }
  });
  window.addEventListener('hashchange', () => { if (FAM.length || location.hash) { route(); window.scrollTo({ top: Math.max(0, app.getBoundingClientRect().top + scrollY - 90) }); } });
  const boot = async () => {
    app.innerHTML = '<p class="pt-loading">Loading…</p>';
    try {
      const me = await api.me();
      if (!me) return loginView();
      if (!me.teacher) { await api.signOut(); return loginView('This account isn’t set up as a teacher yet.'); }
      await reload(); route();
    } catch (er) { loginView(er.message); }
  };
  boot();
})();
