import { runScript, display, lastResult } from './ora.js';
import { diagnose, renderFindings, renderExpected, exactDiff, getSchema, traceSelect, traceText } from './diagnose.js';
import { askBox, wireAsk, buildContext } from './ask.js';
import { check } from './check.js';
import { ROADMAP, TOPICS } from './lessons.js';
import { ACTS } from './acts.js';

const $ = s => document.querySelector(s);
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const md = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>').replace(/\n/g, '<br>');

const KEY = 'oslab-v1';
let S = { mode: 'topics', topic: 1, step: 0, act: 2, astep: 0, solved: {}, drafts: {}, pos: {}, apos: {} };
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (_) {}
S.pos = S.pos || {}; S.apos = S.apos || {}; S.tries = S.tries || {};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) {} };
let db = null, busy = false, PG = null;
const lastRuns = new Map();   // step id -> { sql, run } of the last Run, for "What's wrong?"

const ALL_TABLES = ['employees', 'departments', 'regions', 'students', 'courses', 'student_enrollment', 'professors', 'teach', 'fruit_imports',
  'empdetails', 'empsales', 'department', 'client', 'athlete_events', 'noc_regions', 'real_estate'];

// ---------- the two modes share one step viewer ----------
const isActs = () => S.mode === 'acts';
const coll = () => isActs() ? ACTS : TOPICS;
const curKey = () => isActs() ? S.act : S.topic;
const curStep = () => isActs() ? S.astep : S.step;
const setStep = i => { if (isActs()) { S.astep = i; S.apos[S.act] = i; } else { S.step = i; S.pos[S.topic] = i; } };
const k = (t, i) => (isActs() ? 'a' : '') + `${t}-${i}`;
const solvedIn = t => Object.keys(S.solved).filter(x => x.startsWith((isActs() ? 'a' : '') + t + '-')).length;
const checkable = s => s.type === 'q';

function renderRail() {
  const C = coll();
  const chips = Object.keys(C).map(n => {
    const T = C[n], qs = T.steps.filter(checkable).length, done = solvedIn(n), cur = +n === curKey();
    const label = isActs() ? (T.short || T.title) : T.title;
    return `<button class="tp${cur ? ' act' : ''}${qs && done === qs ? ' full' : ''}" data-t="${n}" aria-current="${cur}"><b>${isActs() ? (n === '7' ? '✎' : n) : n}</b>${esc(label)}${qs ? ` <small>${done}/${qs}</small>` : ''}</button>`;
  }).join('');
  $('#rail').innerHTML = `<div class="mode" role="tablist">
      <button role="tab" aria-selected="${!isActs()}" data-m="topics">Topics</button>
      <button role="tab" aria-selected="${isActs()}" data-m="acts">Activities playground</button></div>${chips}`;
  const act = $('#rail .act'); if (act) act.scrollIntoView({ block: 'nearest', inline: 'center' });
}
$('#rail').addEventListener('click', e => {
  const m = e.target.closest('[data-m]');
  if (m) { S.mode = m.dataset.m; save(); renderRail(); renderStep(); return; }
  const b = e.target.closest('.tp'); if (!b) return;
  if (isActs()) { S.act = +b.dataset.t; S.astep = S.apos[S.act] || 0; } else { S.topic = +b.dataset.t; S.step = S.pos[S.topic] || 0; }
  save(); renderRail(); renderStep();
});

// '11.2' -> 'Slide 11 · bullet 2 of the PDF', '18b' -> 'Slide 18 · part b'
const slideLabel = t => { let m = /^(\d+)\.(\d+)$/.exec(t); if (m) return `PDF slide ${m[1]} · bullet ${m[2]}`;
  m = /^(\d+)([a-z])$/.exec(t); if (m) return `PDF slide ${m[1]} · part ${m[2]}`; return 'Question'; };

// ---------- step card ----------
function renderStep() {
  const T = coll()[curKey()]; const steps = T.steps;
  if (curStep() >= steps.length) setStep(0);
  const si = curStep(), st = steps[si], id = k(curKey(), si);
  const qs = steps.filter(checkable);
  const solved = solvedIn(curKey());
  const pill = (s, i, label) => `<button class="${S.solved[k(curKey(), i)] ? 'done' : ''}${i === si ? ' cur' : ''}${s.type === 'brief' ? ' info' : ''}" data-i="${i}" title="${esc(s.title)}" aria-label="${esc(s.title)}">${esc(label)}</button>`;
  let dots;
  if (isActs()) {
    dots = `<div class="grp"><span>Steps</span>${steps.map((s, i) => pill(s, i, s.type === 'brief' ? 'Brief' : s.title)).join('')}</div>`;
  } else {
    let ci = 0, qi = 0;
    dots = `<div class="grp learn"><span>Learn</span>${steps.map((s, i) => s.type === 'concept' ? pill(s, i, String(++ci)) : '').join('')}</div>
            <div class="grp"><span>Practice</span>${steps.map((s, i) => s.type === 'q' ? pill(s, i, String(++qi)) : '').join('')}</div>`;
  }
  const type = st.type, isQ = type === 'q';
  let kind;
  if (type === 'q') kind = isActs() ? slideLabel(st.title) : `Practice ${qs.indexOf(st) + 1} of ${qs.length}<span class="lvl ${st.level}">${st.level}</span>`;
  else if (type === 'concept') kind = `Learn ${steps.filter(s => s.type === 'concept').indexOf(st) + 1} of ${steps.length - qs.length}: read it, run it, change it`;
  else if (type === 'free') kind = `Open task ${st.title}: run it and compare it with the sample`;
  else kind = 'Activity brief';
  const persistBar = T.persist ? `<div class="keep"><span><b>Your changes are kept</b> in ${isActs() ? 'this activity' : 'here'} (tables you create, rows you insert).</span><button class="b" id="resetData">Reset data</button></div>` : '';
  const head = isActs() ? `<div class="thead"><h2>${esc(T.title)}</h2>${qs.length ? `<span class="score">${solved} of ${qs.length} checked questions solved</span>` : ''}</div>`
    : `<div class="thead"><h2>${S.topic}. ${esc(T.title)}</h2><span class="score">${solved} of ${qs.length} practice questions solved</span></div>
       <p class="covers">Covers: ${esc(ROADMAP[S.topic - 1].parts.join(' · '))}</p>`;
  const draft = S.drafts[id] ?? (type === 'concept' ? st.code : '');
  const editor = type === 'brief' ? '' : `
      <textarea class="ed" id="ed" wrap="off" spellcheck="false" aria-label="SQL editor" placeholder="Write your Oracle SQL here…" ${st.readonly ? 'readonly' : ''}>${esc(draft)}</textarea>
      ${st.readonly ? `<div class="note">${md(st.readonly)}</div>` : ''}
      <div class="bar" ${st.readonly ? 'hidden' : ''}>
        <button class="b ${isQ ? '' : 'pri'}" id="run" ${db ? '' : 'disabled'}>Run ▸</button>
        ${isQ ? `<button class="b pri" id="chk" ${db ? '' : 'disabled'}>Run and check ✓</button><button class="b why-b" id="why" ${db ? '' : 'disabled'}>What's wrong? 🔍</button>${st.hints ? '<button class="b" id="hint">Hint</button>' : ''}<button class="b" id="ans">Show answer</button>`
          : type === 'free' ? `<button class="b why-b" id="why" ${db ? '' : 'disabled'}>What's wrong? 🔍</button><button class="b" id="ans">Show sample answer</button><button class="b" id="useAns">Copy sample into editor</button>`
          : `<button class="b why-b" id="why" ${db ? '' : 'disabled'}>What's wrong? 🔍</button><button class="b" id="reset">Reset code</button>`}
        <span class="kbd">Ctrl + Enter runs · Ctrl + / comments lines</span>
      </div>`;
  $('#main').innerHTML = `${head}
    <div class="steps" id="dots">${dots}</div>
    ${persistBar}
    <section class="card">
      <div class="kind">${kind}</div>
      <h3>${esc(isActs() && /^\d/.test(st.title) ? 'Question ' + st.title : st.title)}</h3>
      ${st.prompt ? `<p class="say ${isActs() ? 'stmt' : ''}">${md(st.prompt)}</p>` : ''}
      ${st.say ? `<p class="say">${md(st.say)}</p>` : ''}
      ${isQ && st.cols ? `<div class="meta" id="colsBox"><button class="reveal" id="colsBtn" type="button">Decide the columns yourself first · click to check ▸</button></div>` : ''}
      ${st.note ? `<div class="note">${md(st.note)}</div>` : ''}
      ${tablesUsed(st)}
      ${st.loader ? `<div class="bar"><button class="b pri" id="loadSchema" ${db ? '' : 'disabled'}>Load sample schema</button><button class="b" id="viewSchema">See its SQL</button></div><div id="schemaOut"></div>` : ''}
      ${editor}
      <div id="extra"></div>
      <div class="out" id="out"></div>
      ${type === 'concept' ? `${st.try ? `<div class="try"><b>Try:</b> ${md(st.try)}</div>` : ''}<div class="trap"><b>Trap:</b> ${md(st.trap)}</div>` : ''}
      ${type === 'brief' && si < steps.length - 1 ? '<div class="bar"><button class="b go" id="start">Start →</button></div>' : ''}
    </section>
    <div class="nav"><button class="b" id="prev" ${si === 0 ? 'disabled' : ''}>← Back</button>
      <button class="b ${isQ ? '' : 'pri'}" id="next" ${si === steps.length - 1 ? 'disabled' : ''}>Next →</button></div>`;

  $('#prev').onclick = () => go(si - 1);
  $('#next').onclick = () => go(si + 1);
  $('#dots').onclick = e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); };
  $('#main').querySelectorAll('.tchip').forEach(b => b.onclick = () => toggleTable(b));
  if ($('#start')) $('#start').onclick = () => go(si + 1);
  if ($('#resetData')) $('#resetData').onclick = resetData;
  if ($('#loadSchema')) {
    $('#loadSchema').onclick = async () => {
      if (!db || busy) return; busy = true;
      try { $('#schemaOut').innerHTML = renderRun(await runScript(db, st.loader, { persist: true })); } finally { busy = false; }
    };
    $('#viewSchema').onclick = () => { $('#schemaOut').innerHTML = `<pre class="ans"><code>${esc(st.loader)}</code></pre>`; };
  }
  if ($('#colsBtn')) $('#colsBtn').onclick = () => { $('#colsBox').innerHTML = `<span>Expected columns: <code>${esc(st.cols)}</code> <i>(names don't matter unless the question gives one)</i></span>`; };
  if (type === 'brief') return;

  const ed = $('#ed');
  const fit = () => { ed.style.height = 'auto'; ed.style.height = Math.max(150, ed.scrollHeight + 4) + 'px'; };
  fit();
  ed.addEventListener('input', () => { S.drafts[id] = ed.value; save(); fit(); });
  ed.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); isQ && e.shiftKey ? doCheck() : doRun(); }
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); ed.setRangeText('  ', ed.selectionStart, ed.selectionEnd, 'end'); }
    if ((e.ctrlKey || e.metaKey) && (e.key === '/' || e.code === 'Slash')) { e.preventDefault(); if (!ed.readOnly) toggleComment(ed); }
  });
  $('#run').onclick = doRun;
  $('#why').onclick = doWhy;
  if (isQ) {
    $('#chk').onclick = doCheck;
    let h = 0;
    if ($('#hint')) $('#hint').onclick = () => {
      if (h < st.hints.length) $('#extra').insertAdjacentHTML('beforeend', `<div class="hint"><b>Hint ${h + 1}:</b> ${md(st.hints[h])}</div>`);
      h++; if (h >= st.hints.length) $('#hint').disabled = true;
    };
    $('#ans').onclick = () => {
      $('#extra').insertAdjacentHTML('beforeend', `<pre class="ans"><code>${esc(st.answer)}</code></pre>`);
      $('#ans').disabled = true;
    };
    if (S.solved[id]) $('#out').innerHTML = winBox();
  } else if (type === 'free') {
    $('#ans').onclick = () => { $('#extra').insertAdjacentHTML('beforeend', `<pre class="ans"><code>${esc(st.sample)}</code></pre>`); $('#ans').disabled = true; };
    $('#useAns').onclick = () => { ed.value = st.sample; S.drafts[id] = ed.value; save(); fit(); };
  } else {
    $('#reset').onclick = () => { ed.value = st.code; delete S.drafts[id]; save(); fit(); };
  }
}
function go(i) {
  const n = coll()[curKey()].steps.length; if (i < 0 || i >= n) return;
  setStep(i); save(); renderStep(); window.scrollTo({ top: 0, behavior: 'smooth' });
  const ed = $('#ed'); if (ed) ed.focus({ preventScroll: true });
}

// ---------- tables used by a step: click to see columns and sample rows ----------
function tablesUsed(st) {
  // only real table references: names right after FROM / JOIN / INTO / UPDATE (or listed on the step), never column names
  const text = ((st.code || '') + ' ' + (st.answer || '') + ' ' + (st.sample || '')).replace(/--.*$/gm, '');
  const found = new Set((st.tables || []).map(t => t.toLowerCase()));
  for (const m of text.matchAll(/\b(?:FROM|JOIN|INTO|UPDATE)\s+(\w+)((?:\s+\w+)?(?:\s*,\s*\w+(?:\s+\w+)?)*)/gi)) {
    found.add(m[1].toLowerCase());
    for (const extra of (m[2] || '').split(',').slice(1)) found.add(extra.trim().split(/\s+/)[0].toLowerCase());
  }
  const used = ALL_TABLES.filter(t => found.has(t));
  if (!used.length) return '';
  return `<div class="tused">Tables: ${used.map(t => `<button class="tchip" data-t="${t}" aria-expanded="false">${t.toUpperCase()} ▾</button>`).join('')}</div><div id="tview"></div>`;
}
async function toggleTable(b) {
  const open = b.getAttribute('aria-expanded') === 'true';
  $('#main').querySelectorAll('.tchip').forEach(x => x.setAttribute('aria-expanded', 'false'));
  const box = $('#tview'); if (open) { box.innerHTML = ''; return; }
  b.setAttribute('aria-expanded', 'true');
  if (!db) { box.innerHTML = '<div class="tview">The engine is still loading…</div>'; return; }
  const t = b.dataset.t;
  const cols = await db.query(`SELECT column_name, data_type, character_maximum_length FROM information_schema.columns WHERE table_schema='public' AND table_name=$1 ORDER BY ordinal_position`, [t]);
  const n = (await db.query(`SELECT COUNT(*) AS n FROM ${t}`)).rows[0].n;
  const r = await runScript(db, `SELECT * FROM ${t} WHERE ROWNUM <= 6`);
  box.innerHTML = `<div class="tview"><h4>${t.toUpperCase()} · ${n} rows</h4><div class="tcols">${cols.rows.map(c => `<span>${c.column_name.toUpperCase()} <i>${c.data_type === 'character varying' ? 'VARCHAR2(' + c.character_maximum_length + ')' : c.data_type === 'numeric' ? 'NUMBER' : c.data_type.toUpperCase()}</i></span>`).join('')}</div>${renderRun(r)}</div>`;
}

const winBox = () => {
  const last = curStep() >= coll()[curKey()].steps.length - 1;
  return `<div class="win"><span><b>Solved ✓</b> Nice. Ready for the next one.</span>${!last ? '<button class="b go" id="win">Next →</button>' : `<span>${isActs() ? 'Activity' : 'Topic'} done. Pick the next one in the strip above.</span>`}</div>`;
};

// ---------- output ----------
function grid(o) {
  const shown = o.rows.slice(0, 300);
  const body = shown.map(r => '<tr>' + r.map(v => {
    const d = display(v);
    if (d === null) return '<td class="nul">(null)</td>';
    return `<td${/^-?\d+(\.\d+)?$/.test(d) ? ' class="n"' : ''}>${esc(d)}</td>`;
  }).join('') + '</tr>').join('');
  const n = o.rows.length;
  return `<div><div class="grid"><table><thead><tr>${o.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>
    <div class="cnt">${n === 0 ? 'no rows selected' : `${n} row${n === 1 ? '' : 's'} selected${n > 300 ? ' (first 300 shown)' : ''}`}</div></div>`;
}
function renderRun(r) {
  let h = r.outputs.map(o => o.columns ? grid(o) : `<div class="msg">${esc(o.msg)}</div>`).join('');
  if (r.error) h += `<div class="err"><b>${esc(r.error.ora)}</b></div>`;   // exactly what Oracle 11g prints, nothing more
  return h;
}
async function doRun() {
  if (!db || busy) return; busy = true;
  const out = $('#out'); out.innerHTML = '<div class="kbd">Running…</div>';
  const persist = !!coll()[curKey()].persist;
  try {
    const sql = $('#ed').value, run = await runScript(db, sql, { persist });
    lastRuns.set(k(curKey(), curStep()), { sql, run });
    out.innerHTML = renderRun(run);
  } finally { busy = false; }
}
async function doCheck() {
  if (!db || busy) return; busy = true;
  const si = curStep(), st = coll()[curKey()].steps[si], id = k(curKey(), si);
  const out = $('#out'); out.innerHTML = '<div class="kbd">Checking…</div>';
  try {
    const sql = $('#ed').value;
    if (!sql.trim()) { out.innerHTML = '<div class="err"><b>Write a query first.</b></div>'; return; }
    const r = await check(db, st, sql);
    const list = `<ul class="checks">${r.checks.map(c => `<li class="${c.ok ? 'ok' : 'no'}"><i>${c.ok ? '✓' : '✗'}</i><span>${esc(c.label)}</span>${c.ok || !c.fix ? '' : `<small>${esc(c.fix)}</small>`}</li>`).join('')}</ul>`;
    if (r.pass && !S.solved[id]) { S.solved[id] = 1; save(); renderRail(); }
    out.innerHTML = (r.pass ? winBox() : '') + (r.altUsed ? '<div class="note">This matches another accepted reading of the question.</div>' : '') + list
      + (r.pass ? '' : '<div class="nudge">Not sure what to change? Click <b>What\'s wrong? 🔍</b> (click it twice to see exactly which part to change).</div>') + (r.run ? renderRun(r.run) : '');
    if (r.pass) { $('#dots').querySelector(`[data-i="${si}"]`)?.classList.add('done'); }
  } finally { busy = false; }
}
const checklist = r => `<ul class="checks">${r.checks.map(c => `<li class="${c.ok ? 'ok' : 'no'}"><i>${c.ok ? '✓' : '✗'}</i><span>${esc(c.label)}</span>${c.ok || !c.fix ? '' : `<small>${esc(c.fix)}</small>`}</li>`).join('')}</ul>`;
async function hookAsk(out, id, st, sql, run, res, exp, findings) {
  const schema = await getSchema(db);
  let trace;   // worked out once, on the first question
  wireAsk(out, id, async () => {
    if (trace === undefined) { try { trace = traceText(await traceSelect(db, sql)); } catch (_) { trace = ''; } }
    return buildContext({ st, sql, run, res, exp, findings, schema, trace });
  }, () => db);
}
// Ctrl + / : comment or uncomment the selected lines with --, like SQL Developer
function toggleComment(ta) {
  const v = ta.value, s0 = ta.selectionStart;
  let s1 = ta.selectionEnd;
  if (s1 > s0 && v[s1 - 1] === '\n') s1--;                   // a selection ending at a line start leaves that line alone
  const from = v.lastIndexOf('\n', s0 - 1) + 1;
  const nl = v.indexOf('\n', s1), to = nl < 0 ? v.length : nl;
  const lines = v.slice(from, to).split('\n');
  const used = lines.filter(l => l.trim());
  const off = used.length && used.every(l => /^\s*--/.test(l));
  const indent = Math.min(...used.map(l => l.match(/^\s*/)[0].length), Infinity);
  const out = lines.map(l => !l.trim() ? l : off ? l.replace(/^(\s*)-- ?/, '$1') : l.slice(0, indent === Infinity ? 0 : indent) + '-- ' + l.slice(indent === Infinity ? 0 : indent)).join('\n');
  ta.focus(); ta.setSelectionRange(from, to);
  if (!document.execCommand || !document.execCommand('insertText', false, out)) { ta.setRangeText(out, from, to, 'end'); ta.dispatchEvent(new Event('input')); }
  ta.setSelectionRange(from, from + out.length);
}
// "What's wrong?": explains the error or the wrong result in plain words
async function doWhy() {
  if (!db || busy) return; busy = true;
  const si = curStep(), st = coll()[curKey()].steps[si], id = k(curKey(), si);
  const out = $('#out'), sql = $('#ed').value;
  try {
    if (!sql.trim()) { out.innerHTML = '<div class="err"><b>Write a query first.</b></div>'; return; }
    out.innerHTML = '<div class="kbd">Looking at your query…</div>';
    if (st.type === 'q') {
      const r = await check(db, st, sql);
      if (r.pass) {
        if (!S.solved[id]) { S.solved[id] = 1; save(); renderRail(); $('#dots').querySelector(`[data-i="${si}"]`)?.classList.add('done'); }
        out.innerHTML = winBox() + renderFindings([], { heading: "What's wrong", empty: 'Nothing. Your query gives the right result.' }) + askBox(id) + (r.run ? renderRun(r.run) : '');
        await hookAsk(out, id, st, sql, r.run, r.run && !r.run.error ? lastResult(r.run) : null, r.expRes, []);
        return;
      }
      const res = r.run && !r.run.error ? lastResult(r.run) : null;
      const F = await diagnose(db, { sql, run: r.run, res, exp: r.expRes, q: st, checked: r.checks });
      const tries = S.tries[id] = (S.tries[id] || 0) + 1; save();
      out.innerHTML = renderFindings(F, { empty: 'I can\'t point to one exact cause. Compare your rows with the expected result below.' })
        + (tries >= 2 ? exactDiff(sql, [st.answer, ...(st.alts || [])]) : '<div class="nudge">Still stuck? Click <b>What\'s wrong? 🔍</b> again to see exactly which part to change.</div>')
        + askBox(id) + checklist(r) + renderExpected(r.expRes) + (r.run ? renderRun(r.run) : '');
      await hookAsk(out, id, st, sql, r.run, res, r.expRes, F);
    } else {
      const last = lastRuns.get(id);
      const run = last && last.sql === sql ? last.run : await runScript(db, sql);
      const res = run.error ? null : lastResult(run);
      const F = await diagnose(db, { sql, run, res });
      const tries = st.sample ? (S.tries[id] = (S.tries[id] || 0) + 1) : 0; save();
      out.innerHTML = renderFindings(F, { empty: 'It runs without an error and nothing looks suspicious.' + (st.sample ? ' Compare it with the sample answer.' : '') })
        + (st.sample ? (tries >= 2 ? exactDiff(sql, [st.sample]) : '<div class="nudge">Click <b>What\'s wrong? 🔍</b> again to compare it part by part with the sample answer.</div>') : '')
        + askBox(id) + renderRun(run);
      await hookAsk(out, id, st, sql, run, res, null, F);
    }
  } catch (e) { out.innerHTML = `<div class="err"><b>Could not analyse this query.</b></div>`; console.error(e); }
  finally { busy = false; }
}
document.addEventListener('click', e => { if (e.target.id === 'win') go(curStep() + 1); });

// ---------- tables drawer ----------
const drawer = $('#drawer');
// Reset progress: first click arms it, second click (within 4 s) clears every tick, saved draft and attempt count
{ const rb = $('#resetAll'); let armed = null;
  rb.onclick = () => {
    if (!armed) { rb.classList.add('arm'); rb.textContent = 'Click again to reset all'; armed = setTimeout(() => { armed = null; rb.classList.remove('arm'); rb.textContent = 'Reset progress'; }, 4000); return; }
    clearTimeout(armed); armed = null;
    S.solved = {}; S.drafts = {}; S.tries = {}; S.pos = {}; S.apos = {}; S.step = 0; S.astep = 0; save();
    lastRuns.clear(); renderRail(); renderStep();
    rb.classList.remove('arm'); rb.textContent = 'Progress reset ✓'; setTimeout(() => { rb.textContent = 'Reset progress'; }, 2500);
  };
}
$('#tblBtn').onclick = () => { drawer.classList.add('open'); $('#tblBtn').setAttribute('aria-expanded', 'true'); };
$('#tblClose').onclick = () => { drawer.classList.remove('open'); $('#tblBtn').setAttribute('aria-expanded', 'false'); };
async function loadTables() {
  const cols = await db.query(`SELECT table_name, column_name, data_type, character_maximum_length, numeric_precision, numeric_scale
    FROM information_schema.columns WHERE table_schema = 'public' ORDER BY table_name, ordinal_position`);
  let h = '';
  for (const t of ALL_TABLES) {
    const c = (await db.query(`SELECT COUNT(*) AS n FROM ${t}`)).rows[0].n;
    const cs = cols.rows.filter(r => r.table_name === t).map(r => {
      const ty = r.data_type === 'character varying' ? `VARCHAR2(${r.character_maximum_length})` : r.data_type === 'numeric' ? (r.numeric_precision ? `NUMBER(${r.numeric_precision},${r.numeric_scale})` : 'NUMBER') : r.data_type.toUpperCase();
      return `<li>${r.column_name.toUpperCase()} <i>${ty}</i></li>`;
    }).join('');
    h += `<div class="tb"><button data-t="${t}">${t.toUpperCase()}<span>${c} rows</span></button><ul>${cs}</ul></div>`;
  }
  $('#tbls').innerHTML = h;
  $('#tbls').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const ed = $('#ed'); if (!ed) return;
    ed.value = `SELECT *\nFROM   ${b.dataset.t}\nWHERE  ROWNUM <= 10;`; ed.dispatchEvent(new Event('input'));
    drawer.classList.remove('open'); doRun();
  };
}

// ---------- engine ----------
let ENGINE = null;
async function startEngine() {
  if (!ENGINE) {
    $('#eng').textContent = 'Loading the SQL engine (about 20 MB, the first time only)…';
    const [{ PGlite }, { SETUP, SEED }, b64] = await Promise.all([
      import('./pg/index.js'), import('./seed.js'),
      fetch('pg/pglite-data.txt').then(r => { if (!r.ok) throw new Error('engine files ' + r.status); return r.text(); })]);
    const bin = atob(b64.trim()), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    ENGINE = { PGlite, SETUP, SEED, bytes };
  }
  $('#eng').textContent = 'Starting the database…';
  const ident = v => v;
  const d = await ENGINE.PGlite.create({ fsBundle: new Blob([ENGINE.bytes]), parsers: { 1082: ident, 1114: ident, 1184: ident, 1700: ident, 20: v => Number(v) } });
  $('#eng').textContent = 'Loading your practice tables…';
  await d.exec(ENGINE.SETUP);
  await d.exec('SET search_path = public, pg_catalog;');
  await d.exec(ENGINE.SEED);
  await d.exec('ANALYZE;');
  await d.exec('SET search_path = public, pg_catalog;');
  return d;
}
function ready() {
  $('#dot').className = 'dot on'; $('#eng').textContent = 'Oracle sandbox ready · ' + ALL_TABLES.length + ' tables loaded';
  document.querySelectorAll('#run,#chk,#why,#loadSchema').forEach(b => b.disabled = false);
  loadTables();
}
async function resetData() {
  if (busy) return; busy = true;
  const btn = $('#resetData'); if (btn) { btn.disabled = true; btn.textContent = 'Resetting…'; }
  $('#dot').className = 'dot';
  try { const old = db; db = null; if (old) await old.close(); db = await startEngine(); ready(); renderStep(); }
  catch (e) { $('#dot').className = 'dot err'; $('#eng').textContent = 'Reset failed: ' + (e.message || e); }
  finally { busy = false; }
}
async function boot() {
  renderRail(); renderStep();
  try { db = await startEngine(); ready(); }
  catch (e) { $('#dot').className = 'dot err'; $('#eng').textContent = 'The SQL engine could not start: ' + (e.message || e); console.error(e); }
}
boot();
