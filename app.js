{
/* ---------- data ---------- */
// name, short sign, window columns, building colour
const AREAS = {
  EN: ['Entrepreneurship', 'Entrepreneurship', 2, '#2b6b6e'], CR: ['Customer Relations', 'Customer Relations', 3, '#17414b'],
  EC: ['Economics', 'Economics', 5, '#205a62'], CO: ['Communications', 'Communications', 4, '#2b6b6e'],
  BL: ['Business Law', 'Business Law', 5, '#17414b'], PD: ['Professional Development', 'Professional Dev.', 4, '#326f66'],
  FI: ['Financial Analysis', 'Financial Analysis', 10, '#1f5560'], FM: ['Financial-Information Management', 'Financial Info', 4, '#2b6b6e'],
  RM: ['Risk Management', 'Risk Management', 4, '#17414b'], EI: ['Emotional Intelligence', 'Emotional Intelligence', 5, '#205a62'],
  OP: ['Operations', 'Operations', 4, '#326f66'], NF: ['Information Management', 'Information', 4, '#1f5560'],
  MK: ['Marketing', 'Marketing', 3, '#2b6b6e'], SM: ['Strategic Management', 'Strategy', 3, '#17414b'], HR: ['Human Resources Management', 'Human Resources', 2, '#326f66'],
};
// Questions per 100 on DECA's 2026-2027 exams: [district, association, ICDC]
const BLUE = {
  cluster: { BL: [7, 8, 7], CO: [5, 4, 3], CR: [5, 5, 4], EC: [6, 5, 4], EI: [9, 8, 6], EN: [1, 0, 0], FI: [24, 28, 30], FM: [9, 10, 12], HR: [1, 0, 0], NF: [6, 5, 5], MK: [1, 1, 1], OP: [6, 5, 4], PD: [13, 14, 15], RM: [6, 7, 9], SM: [1, 0, 0] },
  core: { BL: [1, 1, 4], CO: [15, 15, 11], CR: [5, 5, 4], EC: [7, 7, 12], EI: [22, 22, 19], EN: [0, 0, 1], FI: [16, 16, 13], HR: [1, 1, 1], NF: [10, 10, 11], MK: [1, 1, 1], OP: [11, 11, 13], PD: [11, 11, 9], SM: [0, 0, 1] },
};
const EVENTS = { ACT: 'Accounting Applications Series', BFS: 'Business Finance Series', FTDM: 'Financial Services Team Decision Making', FCE: 'Financial Consulting', PFN: 'Principles of Finance' };
const LEVELS = ['District', 'Association (state)', 'ICDC'];
const BY = {}; const TERMS = [];
for (const chunk of window.BANK) { let area, tier;
  for (const line of chunk.split('\n')) {
    const g = line.match(/^# (\w\w) (\d)/); if (g) { area = g[1]; tier = +g[2]; continue; }
    const p = line.split(' | '); if (p.length < 5) continue;
    const t = { code: p[0], name: p[1], def: p[2], sit: p[3], wrong: p[4].split(';').map(s => s.trim()), tip: p[5] || '', area, tier };
    t.id = t.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); BY[t.name] = t; TERMS.push(t);
  } }
const WHY = {}; for (const chunk of window.WHYS) for (const line of chunk.split('\n')) { const i = line.indexOf(' | '); if (i > 0) WHY[line.slice(0, i)] = line.slice(i + 3); }

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuf = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const dayOf = d => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5), today = () => dayOf(new Date());
const iso = n => new Date(n * 864e5).toISOString().slice(0, 10), fromIso = s => Math.floor(Date.parse(s + 'T00:00:00Z') / 864e5);
const nice = (n, o = { month: 'short', day: 'numeric' }) => new Date(n * 864e5).toLocaleDateString('en-US', { ...o, timeZone: 'UTC' });
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const app = $('#app');

/* ---------- saved progress ---------- */
// cards[id] = [box 0-5, due day, right, wrong, changed at, id of the last wrong pick or 0]; days[n] = [answered, right, new terms]
// nums[calculation] = [right, wrong, right in a row, changed at]
const KEY = 'finance-district', blank = () => ({ v: 1, z: 0, set: { u: 0, date: iso(today() + 35), event: 'BFS', level: 0, extra: false, dated: false }, cards: {}, days: {}, best: {}, nums: {}, exams: [] });
const merge = (a, b) => { // the newest change to each card wins, so two devices never erase each other
  if (!b || !b.cards) return a; const z = Math.max(a.z || 0, b.z || 0), o = blank(); o.z = z;
  o.set = { ...o.set, ...((b.set?.u || 0) > (a.set.u || 0) ? b.set : a.set) };
  for (const s of [a, b]) {
    for (const k in s.cards) if (s.cards[k][4] > z && (!o.cards[k] || s.cards[k][4] > o.cards[k][4])) o.cards[k] = [...s.cards[k]];
    if ((s.z || 0) < z) continue;
    for (const k in s.days || {}) o.days[k] = [0, 1, 2].map(i => Math.max(o.days[k]?.[i] || 0, s.days[k][i] || 0));
    for (const k in s.best || {}) o.best[k] = o.best[k] === undefined ? s.best[k] : k === 'match' ? Math.min(o.best[k], s.best[k]) : Math.max(o.best[k], s.best[k]);
    for (const k in s.nums || {}) { const x = s.nums[k], y = o.nums[k], d = y ? (x[3] || 0) - (y[3] || 0) : 1; if (d > 0 || (!d && x[0] + x[1] > y[0] + y[1])) o.nums[k] = [...x]; }
    for (const e of s.exams || []) if (!o.exams.some(x => x.t === e.t)) o.exams.push(JSON.parse(JSON.stringify(e)));
  }
  o.exams.sort((x, y) => x.t - y.t); return o;
};
let S = blank(), doc = null, synced = false, timer = 0, busy = false, again = false;
try { const l = JSON.parse(localStorage.getItem(KEY)); if (l) S = merge(S, l); } catch {}
const note = t => { $('#saved').textContent = t; };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} if (doc) { clearTimeout(timer); timer = setTimeout(push, 2500); } };
const push = async () => {
  if (!doc) return; if (busy) { again = true; return; } busy = true; clearTimeout(timer);
  try { const s = await doc.get(); if (s.exists) S = merge(S, s.data()); await doc.set(JSON.parse(JSON.stringify(S))); synced = true; note('Progress is saved to your account, so you can pick up on any device.'); }
  catch { if (synced) note('Could not reach your account just now. Progress is safe in this browser and will sync later.'); else { doc = null; note('Progress is kept in this browser.'); } } // some guests may not save to the shared page
  busy = false; if (again) { again = false; push(); }
};
const connect = async () => {
  try {
    const [db, user] = await Promise.all([window.claude?.use('db'), window.claude?.use('user')]); const id = db && user && await user.id(); if (!id) return;
    const d = db.doc('data/users/' + id + '/progress'); let s = await d.get();
    if (!s.exists && s.metadata?.fromCache) { await new Promise(r => setTimeout(r, 4000)); s = await d.get(); if (!s.exists && s.metadata?.fromCache) return; }
    doc = d; if (s.exists) S = merge(S, s.data()); save();
    if (!playing) route(true);
  } catch {}
};
addEventListener('visibilitychange', () => { if (document.hidden && doc) push(); });

/* ---------- study plan ---------- */
const track = () => S.set.event === 'PFN' ? 'core' : 'cluster';
const pool = () => TERMS.filter(t => t.tier === 1 || (track() === 'cluster' && (t.tier === 2 || (t.tier === 3 && S.set.extra))));
const weight = a => (BLUE[track()][a] || [0, 0, 0])[S.set.level];
const card = t => S.cards[t.id], box = t => card(t)?.[0] || 0;
const lvl = t => { const b = box(t); return !card(t) ? 0 : b >= 3 ? 2 : 1; };
const left = () => fromIso(S.set.date) - today();
const GAPS = [1, 1, 3, 7, 14, 30];
const hash = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const due = (t, b) => { const L = left(), k = L > 0 ? clamp(L / 42, .45, 1) : 1, n = today(); let d = n + Math.max(1, Math.round(GAPS[b] * k));
  const last = fromIso(S.set.date) - 2 - hash(t.id) % 6; if (L > 0 && b < 5 && d > last) d = Math.max(n + 1, last); return d; };
const day = () => S.days[today()] ||= [0, 0, 0];
const grade = (t, ok, o = {}) => { const c = S.cards[t.id], fresh = !c, was = c?.[0] || 0, d = day();
  const b = o.box ?? (ok ? (fresh ? 2 : Math.min(5, was + 1)) : 1);
  S.cards[t.id] = [b, due(t, b), (c?.[2] || 0) + (ok ? 1 : 0), (c?.[3] || 0) + (ok ? 0 : 1), Date.now(), (!ok && o.pick) || c?.[5] || 0];
  d[0]++; if (ok) d[1]++; if (fresh) d[2]++; save(); };
const gradeNum = (key, ok) => { const n = S.nums[key] || [0, 0]; S.nums[key] = [n[0] + (ok ? 1 : 0), n[1] + (ok ? 0 : 1), ok ? (n[2] || 0) + 1 : 0, Date.now()]; };
const calcs = () => CALC.filter(c => c.tier === 1 || track() === 'cluster');
// Everything ever missed. A term is fixed once it is lit again, and a calculation after two right in a row. Either way, that is two right answers in a row.
const everMissed = () => [...pool().filter(t => card(t)?.[3]).map(t => ({ t, area: t.area, name: t.name, n: card(t)[3], fixed: box(t) >= 3 })),
  ...calcs().filter(c => S.nums[c.key]?.[1]).map(c => ({ c, area: c.area, name: c.name + ' (calculation)', n: S.nums[c.key][1], fixed: (S.nums[c.key][2] || 0) >= 2 }))];
const missed = () => everMissed().filter(m => !m.fixed);
// New terms arrive in the same proportions as the exam's questions.
const fresh = () => { const by = {}, out = []; for (const t of pool()) if (!card(t)) (by[t.area] ||= []).push(t);
  const got = {}; for (const t of pool()) if (card(t)) got[t.area] = (got[t.area] || 0) + 1;
  for (;;) { let pick = null, low = Infinity; for (const a in by) if (by[a].length) { const s = ((got[a] || 0) + .5) / Math.max(weight(a), .3); if (s < low) { low = s; pick = a; } }
    if (!pick) return out; out.push(by[pick].shift()); got[pick] = (got[pick] || 0) + 1; } };
const reviews = () => pool().filter(t => card(t) && card(t)[1] <= today()).sort((a, b) => box(a) - box(b) || card(a)[1] - card(b)[1]);
const plan = () => { const f = fresh(), did = day()[2], L = Math.max(1, left()), buf = clamp(Math.round(L * .2), 0, 7), learn = Math.max(1, L - buf);
  const pace = Math.min(40, Math.ceil((f.length + did) / learn)), todo = Math.max(0, Math.min(f.length, pace - did)), r = reviews();
  return { fresh: f, pace, todo, rev: r, revNow: Math.min(r.length, 40), buf, learn, did, capped: Math.ceil((f.length + did) / learn) > 40 }; };
const streak = () => { let n = 0, d = today(); if (!S.days[d]?.[0]) d--; while (S.days[d]?.[0]) { n++; d--; } return n; };

/* ---------- questions ---------- */
const ask = (t, kind) => { const w = t.wrong.map(n => BY[n]);
  kind ||= [['def', 'sit'], ['name', 'def', 'sit'], ['sit', 'name', 'sit'], ['sit']][Math.min(3, box(t))][Math.floor(Math.random() * 3)] || 'sit';
  const o = shuf([t, ...w]);
  return { t, area: t.area, code: t.code, kind, opts: o.map(x => kind === 'name' ? x.def : x.name), of: o, ans: o.indexOf(t),
    ask: kind === 'def' ? t.def : kind === 'name' ? `Which is the best description of “${t.name}”?` : t.sit, lead: kind === 'def' ? 'Which term fits this definition?' : '' }; };
const askHtml = (q, extra = '') => `<p class="muted small" style="margin:0">${esc(AREAS[q.area][0])}${q.lead ? ' · ' + q.lead : ''}</p><h2 class="ask" id="ask" tabindex="-1">${esc(q.ask)}</h2>${extra}
  <div class="opts">${q.opts.map((o, i) => `<button class="opt" data-i="${i}"><b>${'ABCD'[i]}</b><span>${esc(o)}</span></button>`).join('')}</div>`;
// The formula, what its answer tells you, and what each part means.
const fxHtml = name => { const f = FORMULAS[name]; return f ? `<div class="fx"><p class="small muted">Formula</p><p class="eq">${esc(f[0])}</p><p><b>What it tells you:</b> ${esc(f[1])}</p><ul>${f[2].map(([a, b]) => `<li><b>${esc(a)}:</b> ${esc(b)}</li>`).join('')}</ul></div>` : ''; };
const meansHtml = q => { const name = q.calc ? CALC_TERM[q.calc] : q.t.name, def = BY[name]?.def || FORMULAS[name]?.[3] || '';
  return `<p><b>What “${esc(name)}” means:</b> ${esc(def)}</p>${fxHtml(name) || (q.t?.tip ? `<p><b>Remember:</b> ${esc(q.t.tip)}</p>` : '')}`; };
const becauseHtml = q => { const w = q.calc ? CALC_WHY[q.calc]?.[0] : WHY[q.t.name]; if (!w) return '';
  return `<div class="because"><p><b>${q.calc ? `Why ${esc(q.opts[q.ans])} is right` : q.kind === 'name' ? 'Why this is the right description' : `Why “${esc(q.t.name)}” is right`}</b></p><p>${esc(w)}</p>${q.calc ? `<p><b>Worked out:</b> ${esc(q.how)}</p>` : ''}</div>`; };
// A miss (or a test review) gets the full meaning. A right answer mid-round gets the short version.
const whyHtml = (q, i, full = i !== q.ans) => { const ok = i === q.ans, bad = !ok && i >= 0 && q.of?.[i], worse = bad && FORMULAS[bad.name], slip = q.calc && !ok && i >= 0 && CALC_WHY[q.calc]?.[1][q.slip?.[i]];
  return `<p class="verdict">${ok ? 'Correct' : i < 0 ? 'No answer' : 'Not quite'}</p>` + (full
    ? becauseHtml(q) + (slip ? `<p><b>Why ${esc(q.opts[i])} is wrong:</b> ${esc(slip)}</p>` : '') + (bad ? `<p><b>Why not “${esc(bad.name)}”?</b> It means something different: ${esc(bad.def)}${worse ? ` Its formula is ${esc(worse[0])}.` : ''}</p>` : '') + meansHtml(q) + (q.t && q.kind !== 'sit' ? `<p><b>Example:</b> ${esc(q.t.sit)} <b>${esc(q.t.name)}.</b></p>` : '')
    : q.calc
    ? `<p><b>${esc(q.name)}:</b> ${esc(q.how)}</p>`
    : `<p><b>${esc(q.t.name)}${q.kind === 'def' ? ' in action' : ''}:</b> ${esc(q.kind === 'def' ? q.t.sit : q.t.def)}</p>${q.t.tip ? `<p>${esc(q.t.tip)}</p>` : ''}`)
    + `<p class="muted small" style="margin:0">DECA indicator ${q.code}</p>`; };
const mark = (q, i, root) => $$('.opt', root).forEach((b, k) => { b.disabled = true; if (k === q.ans) { b.classList.add('ok'); b.insertAdjacentHTML('beforeend', '<em>Answer</em>'); } else if (k === i) { b.classList.add('no'); b.insertAdjacentHTML('beforeend', '<em>Your choice</em>'); } });

/* ---------- running a round ---------- */
let playing = null, keys = null;
const stop = () => { playing?.end?.(); playing = null; keys = null; };
const leave = () => { stop(); route(); };
const to = h => { if ((location.hash || '#city') === '#' + h) leave(); else location.hash = h; };
const show = (html, p) => { app.innerHTML = html; scrollTo(0, 0); if (p) playing = p; };
addEventListener('keydown', e => { if (!keys || e.metaKey || e.ctrlKey || e.altKey || /INPUT|SELECT/.test(e.target.tagName)) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const f = e.key === 'ArrowLeft' ? keys.back : keys.fwd; if (f) { e.preventDefault(); f(); } return; }
  const i = '1234'.indexOf(e.key) >= 0 && e.key ? '1234'.indexOf(e.key) : 'abcd'.indexOf(e.key.toLowerCase());
  if (e.key.length === 1 && i >= 0) keys.pick?.(i); else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'A') keys.next?.(); });

// A list of questions with feedback after each one. Missed ones come back later in the round.
const round = (title, items, make, onAnswer, finish) => {
  const queue = [...items], total = items.length; let done = 0, right = 0, first = new Set(); const missed = [];
  const next = () => {
    if (!queue.length) { stop(); return finish({ total, right, missed }); }
    const it = queue.shift(), q = make(it), retry = first.has(it); let over = false;
    show(`<div class="play"><div class="ptop"><button class="x" id="quit">Exit</button><div class="bar" role="img" aria-label="${done} of ${total} done"><i style="width:${done / total * 100}%"></i></div><span class="small">${done} / ${total}</span></div>
      <h1 hidden>${esc(title)}</h1>${retry ? '<p class="small" style="margin:0;color:var(--acc);font-weight:700">Second try</p>' : ''}${askHtml(q)}<div aria-live="polite" id="fb"></div></div>`, { end() {} });
    const pick = i => { if (over) return; over = true; const ok = i === q.ans; mark(q, i, app); const isNew = q.t && !card(q.t);
      if (!retry) { first.add(it); if (ok) right++; else missed.push(q); onAnswer(q, ok, i); } if (ok) done++; else queue.splice(Math.min(3, queue.length), 0, it);
      $('#fb').innerHTML = `<div class="why">${whyHtml(q, i)}<div class="row"><button class="btn" id="go">Continue</button>${ok && isNew && !retry ? '<button class="btn alt" id="guess">That was a guess</button>' : ''}</div></div>`;
      $('#go').onclick = next; $('#go').focus({ preventScroll: true }); $('#fb').scrollIntoView({ block: 'nearest' });
      if ($('#guess')) $('#guess').onclick = () => { const c = S.cards[q.t.id]; c[0] = 1; c[1] = today() + 1; c[4] = Date.now(); save(); next(); };
      keys = { next }; };
    $$('.opt').forEach(b => b.onclick = () => pick(+b.dataset.i)); $('#quit').onclick = leave; keys = { pick }; $('#ask').focus({ preventScroll: true });
  };
  next();
};
const ending = (title, big, lines, btns, missed = []) => { show(`<div class="play"><h1>${title}</h1><p class="score">${big}</p><p style="margin-top:12px">${lines}</p><div class="row">${btns.map((b, i) => `<button class="btn ${i ? 'alt' : ''}" id="e${i}">${b[0]}</button>`).join('')}</div>
  ${missed.length ? `<h2 style="margin-top:36px">Worth another look</h2>${missed.map(q => `<details class="t"><summary><i class="w1"></i>${esc(q.t ? q.t.name : q.name)}<span>${esc(AREAS[q.area][1])}</span></summary><div>${q.t ? '' : `<p>${esc(q.ask)}</p>`}${becauseHtml(q)}${meansHtml(q)}</div></details>`).join('')}` : ''}</div>`); btns.forEach((b, i) => $('#e' + i).onclick = b[1]); };

const daily = () => { const p = plan(), n = Math.min(p.todo, 12), r = p.rev.slice(0, 20 - n); let list = [...p.fresh.slice(0, n), ...r];
  if (!list.length) list = pool().filter(card).sort((a, b) => box(a) - box(b)).slice(0, 15); if (!list.length) list = p.fresh.slice(0, 12); study('Today’s session', shuf(list)); };
const study = (title, list) => round(title, list, t => ask(t), (q, ok, i) => grade(q.t, ok, { pick: q.of[i].id }), r => { const p = plan(), more = p.todo + p.revNow;
  ending('Round complete', `${r.right}/${r.total}`, more ? `First-try answers right. ${pl(more, 'term')} left in today’s goal.` : 'First-try answers right. Today’s goal is done.', more ? [['Keep going', daily], ['Back to the city', () => to('city')]] : [['Back to the city', () => to('city')], ['Study more', daily]], r.missed); });
const areaStudy = a => { const ts = pool().filter(t => t.area === a), rev = ts.filter(t => card(t) && card(t)[1] <= today()), nw = ts.filter(t => !card(t)), rest = ts.filter(t => card(t) && card(t)[1] > today()).sort((x, y) => box(x) - box(y));
  study(AREAS[a][0], shuf([...rev.slice(0, 10), ...nw, ...rest].slice(0, 15))); };
const numbers = () => { const cs = calcs(), w = c => { const n = S.nums[c.key] || [0, 0]; return Math.random() * (1 + 2 * n[1]) / (1 + n[0]); };
  round('Number crunch', cs.map(c => [w(c), c]).sort((a, b) => b[0] - a[0]).slice(0, 10).map(x => x[1]), calcQ, (q, ok) => { gradeNum(q.calc, ok); const d = day(); d[0]++; if (ok) d[1]++; save(); },
    r => { S.best.nums = Math.max(S.best.nums || 0, r.right); save(); ending('Numbers crunched', `${r.right}/${r.total}`, 'First-try answers right. Formulas you miss come up more often next time.', [['Play again', numbers], ['Back to the city', () => to('city')]], r.missed); }); };

/* ---------- outrun the bear ---------- */
const climb = () => { const seen = pool().filter(card), from = seen.length >= 24 ? seen : [...seen, ...fresh().slice(0, 40)]; let deck = shuf(from), gap = 7, floor = 0, streakN = 0, count = 0, paused = false, last = 0, raf = 0, q, off = 0;
  show(`<div class="climb"><div><div class="shaft"><output id="fl">Floor 0</output><div class="wall" id="wall"></div><svg class="who" id="b1" role="img" aria-label="Your bull"><use href="#bull"/></svg><svg class="who" id="b2" role="img" aria-label="The bear"><use href="#bear"/></svg></div></div>
    <div><div class="ptop" style="margin-bottom:12px"><button class="x" id="quit">Exit</button><span class="small" id="st" style="margin-left:auto">Right answers climb. Don’t let the bear catch you.</span></div><h1 hidden>Outrun the bear</h1><div id="cq"></div></div></div>`, { end() { cancelAnimationFrame(raf); } });
  $('#quit').onclick = leave; const H = () => $('.shaft').clientHeight;
  const draw = () => { const h = H(), top = h > 300 ? 60 : 8; $('#b1').style.top = top + 'px'; $('#b2').style.top = top + 46 + gap * (h - top - 100) / 9 + 'px'; $('#wall').style.transform = `translateY(${off % 60}px)`; $('#fl').textContent = 'Floor ' + Math.round(floor); };
  const tick = t => { const dt = Math.min(.1, (t - last) / 1000 || 0); last = t; if (!paused && !document.hidden) { gap -= dt * (.2 + count * .011); if (off < floor * 60) off = Math.min(floor * 60, off + dt * 240); if (gap <= 0) return over(); } draw(); raf = requestAnimationFrame(tick); };
  const over = () => { const f = Math.round(floor), rec = f > (S.best.climb || 0); if (rec) S.best.climb = f; save(); stop(); ending(rec ? 'New record' : 'The bear caught you', `Floor ${f}`, `You answered ${pl(count, 'question')}. Your record is floor ${S.best.climb || 0}.`, [['Climb again', climb], ['Back to the city', () => to('city')]]); };
  const next = () => { paused = false; if (!deck.length) deck = shuf(from); q = ask(deck.pop(), 'def'); $('#cq').innerHTML = askHtml(q) + '<div id="fb" aria-live="polite"></div>'; $$('.opt', $('#cq')).forEach(b => b.onclick = () => pick(+b.dataset.i)); keys = { pick }; };
  const pick = i => { keys = null; count++; const ok = i === q.ans, d = day(); mark(q, i, $('#cq'));
    if (ok) { d[0]++; d[1]++; streakN++; const up = streakN >= 5 ? 3 : 2; floor += up; gap = Math.min(9, gap + up * .85); $('#st').textContent = streakN >= 5 ? `${streakN} in a row: 3 floors each` : `${streakN} in a row`; save(); paused = false; setTimeout(() => { if (playing) next(); }, 450); }
    else { streakN = 0; floor = Math.max(0, floor - 1); gap -= 1.2; paused = true; $('#st').textContent = 'Paused while you read'; grade(q.t, false, { pick: q.of[i].id }); $('#fb').innerHTML = `<div class="why">${whyHtml(q, i)}<div class="row"><button class="btn" id="go">Keep climbing</button></div></div>`; $('#go').onclick = next; $('#go').focus({ preventScroll: true }); keys = { next }; } };
  next(); raf = requestAnimationFrame(tick); };

/* ---------- matching ---------- */
const match = () => { const seen = pool().filter(card), from = shuf(seen.length >= 20 ? seen : fresh().slice(0, 40)).sort((a, b) => a.def.length - b.def.length).slice(0, Math.max(20, Math.floor(seen.length * .7))), all = shuf(from).slice(0, 15), t0 = Date.now(); let r = 0, slips = 0, iv;
  const time = () => (Date.now() - t0) / 1000 + slips * 5;
  const board = () => { const set = all.slice(r * 5, r * 5 + 5), A = shuf(set), B = shuf(set); let sel = null, found = 0;
    show(`<div class="play"><div class="ptop"><button class="x" id="quit">Exit</button><span class="small">Board ${r + 1} of 3</span><b id="tm" style="margin-left:auto">${clock(time())}</b></div><h1 style="font-size:26px">Match each term to its definition</h1><p class="muted small">Tap a term, then its definition. A wrong pair adds 5 seconds.</p>
      <div class="pairs"><div>${A.map(t => `<button class="opt" data-a="${t.id}">${esc(t.name)}</button>`).join('')}</div><div>${B.map(t => `<button class="opt" data-b="${t.id}">${esc(t.def)}</button>`).join('')}</div></div><p id="mm" aria-live="polite" class="small" style="margin-top:14px;font-weight:700;min-height:1.6em"></p></div>`, { end() { clearInterval(iv); } });
    clearInterval(iv); iv = setInterval(() => { if ($('#tm')) $('#tm').textContent = clock(time()); }, 500); $('#quit').onclick = leave;
    $$('[data-a],[data-b]').forEach(b => { b.setAttribute('aria-pressed', 'false'); b.onclick = () => { const side = b.dataset.a ? 'a' : 'b';
      if (!sel || sel.dataset[side]) { sel?.setAttribute('aria-pressed', 'false'); sel = sel === b ? null : b; sel?.setAttribute('aria-pressed', 'true'); return; }
      const x = side === 'a' ? b : sel, y = side === 'a' ? sel : b, ok = x.dataset.a === y.dataset.b; sel.setAttribute('aria-pressed', 'false'); sel = null; const d = day(); d[0]++;
      if (ok) { d[1]++; x.classList.add('done'); y.classList.add('done'); $('#mm').textContent = ''; if (++found === set.length) { r++; if (r < 3) board(); else fin(); } }
      else { slips++; $('#mm').textContent = `“${x.textContent}” doesn’t go with that one. Try again.`; } save(); }; }); };
  const fin = () => { const t = Math.round(time()); clearInterval(iv); const rec = S.best.match === undefined || t < S.best.match; if (rec) S.best.match = t; save(); stop(); ending(rec ? 'New best time' : 'All matched', clock(t), `${pl(slips, 'wrong pair')}. Your best time is ${clock(S.best.match)}.`, [['Play again', match], ['Back to the city', () => to('city')]]); };
  board(); };

/* ---------- practice exam ---------- */
const EK = KEY + '-exam';
// Each kind of test in progress is kept apart, so starting one never replaces another: '' is a practice exam, '-10' the quick test, '-missed' the missed-questions test.
const QUICK = 10, slotOf = x => x.k ? '-' + x.k : x.q.length === QUICK ? '-10' : '';
const getExam = (slot = '') => { try { return JSON.parse(localStorage.getItem(EK + slot)); } catch { return null; } };
const putExam = x => { try { localStorage.setItem(EK + slotOf(x), JSON.stringify(x)); } catch {} };
const dropExam = (slot = '') => { try { localStorage.removeItem(EK + slot); } catch {} };
// The last 10 graded tests, question by question, for this browser only: [{ t, q, a }]
const RK = KEY + '-reviews', reviewsKept = () => { try { return JSON.parse(localStorage.getItem(RK)) || []; } catch { return []; } };
const keepReview = r => { try { localStorage.setItem(RK, JSON.stringify([...reviewsKept(), r].slice(-10))); } catch {} };
const newExam = (q, secs, k) => exam({ q, a: Array(q.length).fill(-1), f: [], i: 0, s: secs * q.length, used: 0, lvl: S.set.level, tr: track(), ...(k ? { k } : {}) });
const quick = () => { const old = getExam('-10'); old ? exam(old) : newExam(buildExam(QUICK), 0); };
const freeze = (t, kind) => { const q = ask(t, kind); return { t: t.name, k: q.kind, o: q.of.map(x => x.name) }; };
// One question for each missed item, asked a new way or with new numbers so the answer can't just be memorized.
const missedTest = items => newExam(shuf(items).map(m => m.t ? freeze(m.t, ['sit', 'sit', 'def', 'name'][Math.floor(Math.random() * 4)]) : { c: calcQ(m.c) }), 0, 'missed');
// The exam's 100 questions are laid out area by area, then every 100/n-th one is taken. Even a 10-question test follows the blueprint, and small areas take turns.
const buildExam = n => { const slots = shuf(Object.keys(BLUE[track()])).flatMap(a => Array(weight(a)).fill(a)), step = slots.length / n, from = Math.floor(Math.random() * step), want = {};
  for (let i = 0; i < n; i++) { const a = slots[Math.floor(from + i * step)]; want[a] = (want[a] || 0) + 1; }
  const out = []; for (const w of Object.entries(want).map(([a, n]) => ({ a, n }))) { let k = w.n; const cs = shuf(calcs().filter(c => c.area === w.a)); if (w.a === 'FI' || w.a === 'FM') for (let i = 0, m = Math.round(k * .25); i < m && cs[i]; i++, k--) { const q = calcQ(cs[i]); out.push({ c: q }); }
    const ts = shuf(TERMS.filter(t => t.area === w.a && (t.tier === 1 || (t.tier === 2 && track() === 'cluster')))); for (let i = 0; i < k; i++) out.push(freeze(ts[i % ts.length], i >= ts.length ? 'name' : Math.random() < .75 ? 'sit' : 'def')); }
  return shuf(out); };
const thaw = e => { if (e.c) return e.c; const t = BY[e.t], of = e.o.map(n => BY[n]); return { t, area: t.area, code: t.code, kind: e.k, of, opts: of.map(x => e.k === 'name' ? x.def : x.name), ans: of.indexOf(t), ask: e.k === 'def' ? t.def : e.k === 'name' ? `Which is the best description of “${t.name}”?` : t.sit, lead: e.k === 'def' ? 'Which term fits this definition?' : '' }; };
const examSetup = () => { const old = getExam(); show(`<div class="play"><button class="x" id="quit">Back</button><h1>Practice exam</h1><p>Questions are mixed the way DECA mixes them: ${weight('FI')} of every 100 come from Financial Analysis at the ${LEVELS[S.set.level].toLowerCase().replace('icdc', 'ICDC')} level. You see answers and explanations at the end.</p>
  ${old ? `<div class="why" style="margin-bottom:24px"><p><b>You have an unfinished exam</b> with ${old.a.filter(x => x >= 0).length} of ${old.q.length} answered.</p><div class="row"><button class="btn" id="res">Resume it</button></div></div>` : ''}
  <div class="stackf" style="max-width:420px"><label><span>Length</span><select id="exlen"><option value="10">10 questions (quick test)</option><option value="25" selected>25 questions</option><option value="50">50 questions</option><option value="100">100 questions (full exam)</option></select></label>
  <label><span>Pace</span><select id="expace"><option value="54">90 minutes per 100</option><option value="36">60 minutes per 100</option><option value="0">Untimed</option></select></label><p class="muted small" style="margin:0">DECA’s guidelines don’t publish one time limit, and conferences differ. Ask your advisor which applies to you.</p><button class="btn" id="go">Start exam</button></div></div>`, {});
  $('#quit').onclick = leave; if (old) $('#res').onclick = () => exam(old); $('#go').onclick = () => newExam(buildExam(+$('#exlen').value), +$('#expace').value); };
const exam = x => { const qs = x.q.map(thaw); let mt = Date.now(), iv;
  const sync = () => { const now = Date.now(); x.used += Math.min(5, (now - mt) / 1000); mt = now; putExam(x); };
  const tick = () => { if (!document.hidden) sync(); else mt = Date.now(); const L = x.s - x.used; if ($('#tm')) $('#tm').textContent = x.s ? clock(Math.max(0, L)) + ' left' : clock(x.used); if (x.s && L <= 0) finish(); };
  const draw = () => { const q = qs[x.i], n = qs.length, un = x.a.filter(v => v < 0).length;
    show(`<div class="play"><div class="ptop"><button class="x" id="quit">Save and exit</button><span class="small">Question ${x.i + 1} of ${n}</span><b id="tm" style="margin-left:auto"></b></div>${askHtml(q).replace(/^<p.*?<\/p>/, q.lead ? `<p class="muted small" style="margin:0">${q.lead}</p>` : '')}
      <div class="row" style="margin-top:20px"><button class="btn alt" id="pv" ${x.i ? '' : 'disabled'}>Previous</button><button class="btn" id="nx" ${x.i < n - 1 ? '' : 'disabled'}>Next</button><button class="btn alt" id="fg" aria-pressed="${x.f.includes(x.i)}">${x.f.includes(x.i) ? 'Remove flag' : 'Flag for later'}</button></div>
      <h3 style="margin-top:32px">All questions</h3><div class="grid">${qs.map((_, i) => `<button data-q="${i}" class="${x.a[i] >= 0 ? 'a' : ''} ${x.f.includes(i) ? 'f' : ''}" ${i === x.i ? 'aria-current="true"' : ''} aria-label="Question ${i + 1}${x.a[i] >= 0 ? ', answered' : ''}${x.f.includes(i) ? ', flagged' : ''}">${i + 1}</button>`).join('')}</div>
      <div class="row" style="margin-top:20px" id="fin"><button class="btn" id="sub">Finish and grade</button><span class="muted small">${un ? pl(un, 'question') + ' unanswered' : 'All answered'}</span></div></div>`, { end() { clearInterval(iv); sync(); } });
    $$('.opt').forEach((b, i) => { b.setAttribute('aria-pressed', x.a[x.i] === i); b.onclick = () => pick(i); }); $('#quit').onclick = leave; $('#pv').onclick = () => go(x.i - 1); $('#nx').onclick = () => go(x.i + 1);
    $('#fg').onclick = () => { x.f = x.f.includes(x.i) ? x.f.filter(v => v !== x.i) : [...x.f, x.i]; sync(); draw(); }; $$('[data-q]').forEach(b => b.onclick = () => go(+b.dataset.q));
    $('#sub').onclick = () => { if (!un) return finish(); $('#fin').innerHTML = `<b>Grade now with ${pl(un, 'blank answer')}?</b><button class="btn" id="yes">Yes, grade it</button><button class="btn alt" id="no">Keep working</button>`; $('#yes').onclick = finish; $('#no').onclick = draw; }; keys = { pick, next: () => go(x.i + 1) }; tick(); };
  const go = i => { if (i >= 0 && i < qs.length) { x.i = i; sync(); draw(); } }, pick = i => { x.a[x.i] = i; sync(); const y = scrollY; draw(); scrollTo(0, y); $$('.opt')[i].focus({ preventScroll: true }); };
  const finish = () => { clearInterval(iv); playing = null; const ar = {}, before = missed(); let sc = 0; qs.forEach((q, i) => { const ok = x.a[i] === q.ans; (ar[q.area] ||= [0, 0])[1]++; if (ok) { sc++; ar[q.area][0]++; } if (q.t) grade(q.t, ok, { pick: q.of[x.a[i]]?.id }); else gradeNum(q.calc, ok); });
    const t = Date.now(), slot = slotOf(x), mine = x.k === 'missed', left = missed(), off = before.filter(m => !left.some(l => l.name === m.name)).length;
    S.exams.push({ t, n: qs.length, r: sc, lvl: x.lvl, tr: x.tr, ar, ...(x.k ? { k: x.k } : {}) }); keepReview({ t, q: x.q, a: x.a }); dropExam(slot); save(); stop();
    show(`<div class="play"><h1>${mine ? 'Missed test' : slot ? 'Test' : 'Exam'} results</h1><p class="score">${Math.round(sc / qs.length * 100)}%</p><p style="margin-top:12px">${sc} of ${qs.length} right in ${clock(x.used)}, about ${Math.round(x.used / qs.length)} seconds a question. ${mine ? (off ? `${off} came off your missed list. ` : '') + (left.length ? `${left.length} still to fix. Each one comes off after two right answers in a row.` : 'Your missed list is empty now.') : left.length ? `Your missed list now has ${pl(left.length, 'question')} to fix.` : 'You have nothing on your missed list.'}</p>
      <div class="row">${left.length ? `<button class="btn" id="ms">${mine ? 'Back to my missed list' : 'Work on what I missed'}</button>` : ''}<button class="btn ${left.length ? 'alt' : ''}" id="bk">Back to the city</button>${mine ? '' : '<button class="btn alt" id="ag">Take another</button>'}</div>
      <div id="rv" style="margin-top:36px"></div>
      <h2 style="margin-top:36px">Score by area</h2><ul class="areas">${Object.entries(ar).sort((a, b) => b[1][1] - a[1][1]).map(([a, [r, n]]) => `<li><b>${AREAS[a][0]}</b><div class="bar"><i style="width:${r / n * 100}%"></i></div><span>${r} of ${n}</span></li>`).join('')}</ul></div>`, {}); answers($('#rv'), qs, x.a); $('#bk').onclick = () => to('city'); if (left.length) $('#ms').onclick = () => to('missed'); if (!mine) $('#ag').onclick = slot ? quick : examSetup; };
  iv = setInterval(tick, 1000); draw(); };

/* ---------- going back through a graded test ---------- */
const answers = (el, qs, a) => { const n = qs.length, st = qs.map((q, i) => a[i] === q.ans ? 'right' : a[i] < 0 ? 'blank' : 'wrong'), many = k => st.filter(s => s === k).length, missed = n - many('right'); let at = 0;
  el.innerHTML = `<h2>Go through your answers</h2><p>${many('right')} right, ${many('wrong')} wrong${many('blank') ? `, ${many('blank')} blank` : ''}. Pick a number to see that question.</p>
    <div class="grid">${st.map((s, i) => `<button data-r="${i}" class="${s}" aria-label="Question ${i + 1}, ${s}">${i + 1}<i aria-hidden="true">${{ right: '✓', wrong: '✕', blank: '–' }[s]}</i></button>`).join('')}</div>
    <div class="rcard" id="rc"><div class="rnav"><button class="btn alt" id="rp">Previous</button><b id="rn" aria-live="polite"></b><button class="btn" id="rx">Next</button></div><div id="rq"></div>${missed ? '<p style="margin:18px 0 0"><button class="btn alt" id="rm">Next one I missed</button></p>' : ''}</div>`;
  const go = (i, jump) => { if (i < 0 || i >= n) return; at = i; const q = qs[i]; $('#rn').innerHTML = `Question ${i + 1} of ${n}<span class="${st[i]}">${{ right: 'Right', wrong: 'Wrong', blank: 'Left blank' }[st[i]]}</span>`;
    $('#rq').innerHTML = askHtml(q) + `<div class="why">${whyHtml(q, a[i], true)}</div>`; mark(q, a[i], $('#rq')); $('#rp').disabled = !i; $('#rx').disabled = i === n - 1;
    $$('[data-r]', el).forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); if (jump) $('#rc').scrollIntoView({ block: 'start' }); };
  $$('[data-r]', el).forEach(b => b.onclick = () => go(+b.dataset.r, true)); $('#rp').onclick = () => go(at - 1, true); $('#rx').onclick = () => go(at + 1, true);
  if (missed) $('#rm').onclick = () => { for (let k = 1; k <= n; k++) if (st[(at + k) % n] !== 'right') return go((at + k) % n, true); };
  keys = { back: () => go(at - 1), fwd: () => go(at + 1) }; go(0); };
const pastTest = r => { let qs; try { qs = r.q.map(thaw); } catch { return; } const sc = qs.filter((q, i) => r.a[i] === q.ans).length;
  show(`<div class="play"><button class="x" id="quit">Back</button><h1>${new Date(r.t).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}: ${sc} of ${qs.length} right</h1><div id="rv"></div></div>`, {}); $('#quit').onclick = leave; answers($('#rv'), qs, r.a); };

/* ---------- pages ---------- */
const lot = a => { const ts = pool().filter(t => t.area === a); if (!ts.length) return ''; const c = AREAS[a][2], col = AREAS[a][3], rows = Math.max(3, Math.ceil(ts.length / c)), w = c * 10 + 9, h = rows * 14 + 16, i = Object.keys(AREAS).indexOf(a), rf = 26, on = ts.filter(t => lvl(t) === 2).length;
  const roof = [`<path d="M${w / 2 - 1} 4h2v22h-2z" fill="${col}"/><circle cx="${w / 2}" cy="4" r="3" fill="#ff9b78"/>`, `<path d="M0 26L${w} 12v14z" fill="${col}"/>`, `<path d="M${w * .25} 14h${w * .5}v12H${w * .25}z" fill="${col}"/>`, `<path d="M4 26a${w / 2 - 4} 14 0 0 1 ${w - 8} 0z" fill="${col}"/>`][a === 'FI' ? 0 : i % 4];
  return `<button class="lot" data-area="${a}" aria-label="${AREAS[a][0]}: ${pl(weight(a), 'question')} per 100 on the exam, ${on} of ${ts.length} terms lit"><svg width="${w}" height="${h + rf}" aria-hidden="true">${roof}<path d="M0 ${rf}h${w}v${h}H0z" fill="${col}"/><path d="M${w - 4} ${rf}h4v${h}h-4z" fill="#0b242a" opacity=".35"/>${ts.map((t, k) => `<rect class="w${lvl(t)}" x="${6 + (k % c) * 10}" y="${rf + h - 24 - Math.floor(k / c) * 14}" width="7" height="10"/>`).join('')}<path d="M${w / 2 - 5} ${rf + h - 9}h10v9h-10z" fill="#071417"/></svg><span class="sign">${AREAS[a][1]}</span><small>${weight(a)}</small></button>`; };
const city = () => { const p = plan(), L = left(), ts = pool(), on = ts.filter(t => lvl(t) === 2).length, todo = p.todo + p.revNow, goal = Math.max(1, todo + day()[2]), st = streak(), ex = S.exams.filter(e => !e.k && e.n !== QUICK).at(-1), qk = S.exams.filter(e => !e.k && e.n === QUICK).at(-1), ms = missed().length, pct = e => `Last: ${Math.round(e.r / e.n * 100)}%`;
  const G = [['Quick test', 'Ten questions, mixed like the real exam and untimed. Then go through every answer to see what you got right and wrong.', getExam('-10') ? 'One in progress' : qk ? pct(qk) : 'About 5 minutes', quick],
    ['Missed questions', 'Every question you get wrong is saved here. Combine them into one test and work on just the subjects you missed.', ms ? `${ms} to fix` : 'Nothing missed yet', () => to('missed'), 'Open'],
    ['Outrun the bear', 'Name the term from its definition. Right answers send your bull up the tower while the bear climbs after you.', S.best.climb ? `Record: floor ${S.best.climb}` : 'Fast recall', climb], ['Match', 'Pair 15 terms with their definitions over three boards, as fast as you can.', S.best.match ? `Best: ${clock(S.best.match)}` : 'About 2 minutes', match],
    ['Number crunch', 'Ten calculations with fresh numbers: ratios, time value of money, break-even, pay, and more. Each one shows the work.', S.best.nums ? `Best: ${S.best.nums} of 10` : `${calcs().length} formulas`, numbers], ['Practice exam', `25, 50, or 100 questions, split across areas like the real ${LEVELS[S.set.level].replace(' (state)', '').replace('District', 'district').replace('Association', 'association')} exam.`, ex ? pct(ex) : getExam() ? 'One in progress' : 'Timed or untimed', examSetup]];
  show(`<section class="sky"><div class="sun"></div><div class="wrap"><div class="hero"><div><h1>${L > 0 ? `${pl(L, 'day')} to light up the city` : L === 0 ? 'Test day. Good luck!' : 'Set your next test date'}</h1><p>${!S.set.dated ? 'This plan assumes a test in five weeks. <a href="#plan">Set your real test date</a> to fix the pace.' : L > 0 ? `Every window is a DECA finance term. Learn ${p.pace} new ones a day and you will finish with ${pl(p.buf, 'day')} left for review.` : 'Pick a new date on the <a href="#plan">Plan page</a>, or keep reviewing.'}</p></div>
    <div class="goal"><b>${todo ? `${p.todo} new, ${p.revNow} to review` : 'Today’s goal is done'}</b><div class="bar" role="img" aria-label="Today's goal"><i style="width:${todo ? Math.round((1 - todo / goal) * 100) : 100}%"></i></div><div class="row" style="justify-content:space-between"><button class="btn" id="daily">${todo ? 'Start today’s session' : 'Study more'}</button><p>${st ? pl(st, 'day') + ' in a row · ' : ''}${on} of ${ts.length} lit</p></div></div></div>
    <div class="city">${Object.keys(AREAS).map(a => lot(a) + (a === 'FM' ? '<i class="brk"></i>' : '')).join('')}</div></div></section>
    <div class="key"><div class="wrap row"><span><i class="w0"></i>New</span><span><i class="w1"></i>Learning</span><span><i class="w2"></i>Lit: you know it</span><span>Number under each building: its questions per 100 on your exam. Tap a building to study it.</span></div></div>
    <section class="band"><div class="wrap"><h2>Play</h2><ul class="games">${G.map((g, i) => `<li><h3>${g[0]}</h3><p>${g[1]}</p><p class="muted small best">${g[2]}</p><button class="btn" id="g${i}" aria-label="${g[4] || 'Play'} ${g[0]}">${g[4] || 'Play'}</button></li>`).join('')}</ul></div></section>`);
  $('#daily').onclick = daily; G.forEach((g, i) => $('#g' + i).onclick = g[3]); $$('.lot').forEach(b => b.onclick = () => { filt = { q: '', a: b.dataset.area, s: '' }; location.hash = 'terms'; }); };

let filt = { q: '', a: '', s: '' }, shown = 50;
const termsPage = () => { const L = ['New', 'Learning', 'Lit']; show(`<section class="band"><div class="wrap"><h1>Terms</h1><div class="filters"><label><span>Search</span><input type="search" id="tq" value="${esc(filt.q)}" placeholder="Try “ratio” or “tax”"></label><label><span>Area</span><select id="ta"><option value="">All areas</option>${Object.keys(AREAS).filter(a => pool().some(t => t.area === a)).sort((a, b) => weight(b) - weight(a)).map(a => `<option value="${a}">${AREAS[a][0]}</option>`).join('')}</select></label><label><span>Status</span><select id="ts"><option value="">Any</option><option value="0">New</option><option value="1">Learning</option><option value="2">Lit</option></select></label></div><div id="tl"></div></div></section>`);
  $('#ta').value = filt.a; $('#ts').value = filt.s;
  const list = () => { const q = filt.q.trim(), re = new RegExp('(^|[^a-z0-9])' + q.replace(/[^a-z0-9 ]/gi, '\\$&'), 'i'), r = pool().filter(t => (!filt.a || t.area === filt.a) && (filt.s === '' || lvl(t) === +filt.s) && (!q || re.test(t.name + ' ' + t.def))).sort((a, b) => q ? re.test(b.name) - re.test(a.name) : 0);
    $('#tl').innerHTML = `<div class="row" style="margin-bottom:12px"><b>${pl(r.length, 'term')}</b>${filt.a ? `<span class="muted">${weight(filt.a)} questions per 100 on your exam</span><button class="btn" id="sa" style="margin-left:auto">Study this area</button>` : ''}</div>${r.slice(0, shown).map(t => `<details class="t" data-id="${t.id}"><summary><i class="w${lvl(t)}" title="${L[lvl(t)]}"></i>${esc(t.name)}<span>${filt.a ? L[lvl(t)] : esc(AREAS[t.area][1])}</span></summary><div></div></details>`).join('') || '<p>No terms match. Try a shorter word or clear the filters.</p>'}${r.length > shown ? '<p style="margin-top:18px"><button class="btn alt" id="more">Show more</button></p>' : ''}`;
    if ($('#sa')) $('#sa').onclick = () => areaStudy(filt.a); if ($('#more')) $('#more').onclick = () => { shown += 100; list(); };
    $$('details.t').forEach(d => d.ontoggle = () => { if (!d.open || d.dataset.on) return; d.dataset.on = 1; const t = TERMS.find(x => x.id === d.dataset.id), c = card(t); d.lastChild.innerHTML = `<p>${esc(t.def)}</p>${fxHtml(t.name) || (t.tip ? `<p><b>Remember:</b> ${esc(t.tip)}</p>` : '')}<p class="muted">${esc(t.sit)} <b>${esc(t.name)}.</b></p><p class="muted small">DECA indicator ${t.code}${t.tier === 3 ? ', role-play only' : ''}${c ? ` · ${c[2]} right, ${c[3]} missed · next review ${c[1] <= today() ? 'today' : nice(c[1])}` : ''}</p><div class="row"><button class="btn alt" data-k="4">I know this</button><button class="btn alt" data-k="1">Study this again</button></div>`;
      $$('[data-k]', d).forEach(b => b.onclick = () => { const k = +b.dataset.k, o = card(t); S.cards[t.id] = [k, k === 1 ? today() : due(t, k), o?.[2] || 0, o?.[3] || 0, Date.now(), o?.[5] || 0]; save(); $('summary i', d).className = 'w' + lvl(t); b.textContent = k === 1 ? 'Added to today’s review' : 'Marked as known'; b.disabled = true; }); }); };
  $('#tq').oninput = e => { filt.q = e.target.value; shown = 50; list(); }; $('#ta').onchange = e => { filt.a = e.target.value; shown = 50; list(); }; $('#ts').onchange = e => { filt.s = e.target.value; shown = 50; list(); }; list(); };

const missedPage = () => { const every = everMissed(), all = every.filter(m => !m.fixed), done = every.filter(m => m.fixed), by = {}, old = getExam('-missed'); for (const m of all) (by[m.area] ||= []).push(m);
  const areas = Object.keys(by).sort((a, b) => by[b].length - by[a].length), often = (a, b) => b.n - a.n;
  show(`<section class="band"><div class="wrap"><h1>Missed questions</h1>${all.length ? `<p>You have ${pl(all.length, 'question')} to fix in ${pl(areas.length, 'subject')}. Get one right twice in a row and it comes off this list.</p>
      ${old ? `<div class="why" style="margin:0 0 24px"><p><b>You have an unfinished test</b> with ${old.a.filter(x => x >= 0).length} of ${old.q.length} answered.</p><div class="row"><button class="btn" id="mres">Resume it</button></div></div>` : ''}
      <div class="mset"><label><span>Subjects</span><select id="ma"><option value="">All subjects (${all.length})</option>${areas.map(a => `<option value="${a}">${AREAS[a][0]} (${by[a].length})</option>`).join('')}</select></label><label><span>Length</span><select id="mn"></select></label><button class="btn" id="mgo">Start test</button></div>
      ${areas.map(a => `<h2 style="margin-top:36px">${AREAS[a][0]} <span class="muted" style="font-weight:400">${by[a].length}</span></h2>${by[a].sort(often).map(m => `<details class="t" data-m="${all.indexOf(m)}"><summary><i class="w1"></i>${esc(m.name)}<span>missed ${m.n === 1 ? 'once' : m.n === 2 ? 'twice' : m.n + ' times'}</span></summary><div></div></details>`).join('')}`).join('')}`
    : `<p>${done.length ? 'Everything you missed is fixed. Nice work.' : 'Nothing here yet.'} When you get a question wrong in a daily session, a test, Number crunch, or Outrun the bear, it is saved here so you can practice it.</p><p><button class="btn" id="mq">Take a quick test</button></p>`}
    ${done.length ? `<h2 style="margin-top:36px">Fixed <span class="muted" style="font-weight:400">${done.length}</span></h2><p>${done.map(m => esc(m.name)).join(', ')}</p>` : ''}</div></section>`);
  if (!all.length) { $('#mq').onclick = quick; return; }
  const chosen = () => all.filter(m => !$('#ma').value || m.area === $('#ma').value).sort(often);
  const lengths = () => { const n = chosen().length; $('#mn').innerHTML = `<option value="${n}">${n === 1 ? '1 question' : `All ${n} questions`}</option>${[10, 25, 50].filter(k => k < n).map(k => `<option value="${k}">The ${k} I miss most</option>`).join('')}`; };
  $('#ma').onchange = lengths; lengths(); $('#mgo').onclick = () => missedTest(chosen().slice(0, +$('#mn').value)); if (old) $('#mres').onclick = () => exam(old);
  $$('details[data-m]').forEach(d => d.ontoggle = () => { if (!d.open || d.dataset.on) return; d.dataset.on = 1; const m = all[+d.dataset.m], c = m.t && card(m.t), pick = c && TERMS.find(t => t.id === c[5]), why = m.t ? WHY[m.t.name] : CALC_WHY[m.c.key][0];
    d.lastChild.innerHTML = `${meansHtml(m.t ? { t: m.t } : { calc: m.c.key })}<p><b>${m.t ? 'How to spot it' : 'Why it works'}:</b> ${esc(why)}</p>${m.t ? `<p><b>Example:</b> ${esc(m.t.sit)} <b>${esc(m.t.name)}.</b></p>` : ''}${pick ? `<p><b>Last time you picked “${esc(pick.name)}”:</b> ${esc(pick.def)}</p>` : ''}<button class="btn alt">I know this now</button>`;
    $('.btn', d).onclick = e => { if (m.t) S.cards[m.t.id] = [4, due(m.t, 4), c[2], c[3], Date.now(), c[5] || 0]; else { const n = S.nums[m.c.key]; S.nums[m.c.key] = [n[0], n[1], 2, Date.now()]; } save(); const y = scrollY; missedPage(); scrollTo(0, y); }; }); };

const planPage = () => { const p = plan(), L = left(), ts = pool(), wk = []; let n = p.fresh.length, d = 0, at = today();
  for (let w = 0; d < L && w < 20; w++) { const len = Math.min(7, L - d); let nw = 0; for (let k = 0; k < len; k++) { const x = d + k < p.learn ? Math.min(n, w || k ? p.pace : p.todo) : 0; nw += x; n -= x; } const lastW = d + len >= L, ex = L < 10 ? 50 : lastW ? 100 : w === 0 ? 25 : d + len >= L - 14 ? 100 : 50;
    wk.push([at + d, at + d + len - 1, nw, lastW ? `Finish weak areas, then take a ${ex}-question exam at least two days before the test.` : `Take a ${ex}-question practice exam at the end of the week.`]); d += len; } const mx = Math.max(1, ...wk.map(w => w[2]));
  const cov = Object.keys(BLUE[track()]).reduce((s, a) => { const x = ts.filter(t => t.area === a); return s + (x.length ? weight(a) * x.filter(t => lvl(t) === 2).length / x.length : 0); }, 0);
  const kept = Object.fromEntries(reviewsKept().map(r => [r.t, r]));
  show(`<section class="band"><div class="wrap"><h1>Your plan</h1><div class="two"><form class="stackf" id="pf" style="align-content:start"><label><span>Test date</span><input type="date" id="pd" value="${S.set.date}" min="${iso(today())}"></label><label><span>Your event</span><select id="pe">${Object.entries(EVENTS).map(([k, v]) => `<option value="${k}">${v} (${k})</option>`).join('')}</select></label><label><span>Next competition</span><select id="pl">${LEVELS.map((l, i) => `<option value="${i}">${l}</option>`).join('')}</select></label>
    ${track() === 'cluster' ? '<label class="check"><input type="checkbox" id="px"><span>Also study 31 role-play terms, such as net present value and IPO. They are not on the exam.</span></label>' : ''}<p class="muted small" style="margin:0">${track() === 'core' ? 'Principles of Finance takes the Business Administration Core exam, so finance-only topics are left out.' : 'Your event takes the Finance Cluster exam: business core topics plus finance topics.'}</p></form>
    <div><h2>${L > 0 ? `${pl(p.pace, 'new term')} a day until ${nice(today() + p.learn - 1)}` : 'Pick a test date to see your weeks'}</h2>${p.capped ? '<p>There are more terms than days allow, so the areas with the most exam questions come first.</p>' : ''}<ol class="weeks">${wk.map((w, i) => `<li class="${i ? '' : 'now'}"><span>${nice(w[0])}${w[1] > w[0] ? ' to ' + nice(w[1]) : ''}</span><div>${w[2] ? `Learn ${pl(w[2], 'new term')}. ` : 'Review only. '}${w[3]}<div class="bar"><i style="width:${w[2] / mx * 100}%"></i></div></div></li>`).join('')}</ol></div></div></div></section>
    <section class="band tint"><div class="wrap"><h2>${Math.round(cov)}% of your exam is lit</h2><p>This weighs each area by its share of the exam. The dark bar is terms you know, and the light bar is terms you are learning.</p><ul class="areas">${Object.keys(AREAS).filter(a => ts.some(t => t.area === a)).sort((a, b) => weight(b) - weight(a)).map(a => { const x = ts.filter(t => t.area === a), k = v => x.filter(t => lvl(t) === v).length / x.length * 100; return `<li><b>${AREAS[a][0]}</b><div class="bar"><i style="width:${k(2)}%"></i><i class="mid" style="width:${k(1)}%"></i></div><span>${pl(weight(a), 'question')}</span></li>`; }).join('')}</ul></div></section>
    <section class="band"><div class="wrap"><h2>Practice tests</h2>${S.exams.length ? `${S.exams.slice(-12).some(e => kept[e.t]) ? '<p>Tap an underlined test to go through its answers again. They are kept on this device only.</p>' : ''}<ul class="areas">${S.exams.slice(-12).reverse().map(e => [e, `${new Date(e.t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${e.n} ${e.k === 'missed' ? 'missed ' : ''}questions`]).map(([e, l]) => `<li>${kept[e.t] ? `<button class="x" data-past="${e.t}">${l}</button>` : `<b>${l}</b>`}<div class="bar"><i style="width:${e.r / e.n * 100}%"></i></div><span>${Math.round(e.r / e.n * 100)}%</span></li>`).join('')}</ul>` : '<p>Your scores will show up here after your first practice exam. Take a short one early to find weak areas.</p>'}<p style="margin-top:20px"><button class="btn" id="px1">Take a practice exam</button></p><div class="row" id="rz" style="margin-top:36px"><button class="x">Erase all progress</button></div></div></section>`);
  $('#pe').value = S.set.event; $('#pl').value = S.set.level; if ($('#px')) $('#px').checked = S.set.extra; $('#pf').onsubmit = e => e.preventDefault(); const put = o => { S.set = { ...S.set, ...o, u: Date.now() }; save(); const y = scrollY; planPage(); scrollTo(0, y); };
  $('#pd').onchange = e => { if (e.target.value && fromIso(e.target.value) >= today()) put({ date: e.target.value, dated: true }); }; $('#pe').onchange = e => put({ event: e.target.value }); $('#pl').onchange = e => put({ level: +e.target.value }); if ($('#px')) $('#px').onchange = e => put({ extra: e.target.checked });
  $$('[data-past]').forEach(b => b.onclick = () => pastTest(kept[b.dataset.past])); $('#px1').onclick = examSetup; const z = () => $('#rz button').onclick = () => { $('#rz').innerHTML = '<b>Erase every score and term you have learned? This can’t be undone.</b><button class="btn" id="zy">Erase it</button><button class="btn alt" id="zn">Keep it</button>'; $('#zn').onclick = planPage; $('#zy').onclick = () => { const set = S.set; S = blank(); S.set = { ...set, u: Date.now() }; S.z = Date.now(); for (const k of ['', '-10', '-missed']) dropExam(k); try { localStorage.removeItem(RK); } catch {} save(); planPage(); }; }; z(); };

const route = keep => { const h = location.hash.slice(1), v = ['missed', 'terms', 'plan'].includes(h) ? h : 'city', y = scrollY; $$('nav a').forEach(a => a.hash === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); ({ city, missed: missedPage, terms: termsPage, plan: planPage })[v](); if (keep === true) scrollTo(0, y); };
addEventListener('hashchange', () => { stop(); route(); }); $$('nav a,.brand').forEach(a => a.addEventListener('click', () => { if (playing && a.hash === (location.hash || '#city')) leave(); }));
window.FD = { missed, whyHtml, calcs, grade, gradeNum, merge, TERMS, BY, ask, buildExam, thaw, plan, due, get S() { return S; } };
route(); connect();
}
