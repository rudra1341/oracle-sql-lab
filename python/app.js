import { boot, run, check, setStateListener } from './engine.js';
import { explainError, explainChecks, diffHtml } from './diagnose.js';
import { askBox, wireAsk, buildContext, pyHi } from './ask.js';
import { TOPICS } from './lessons.js';

const $ = s => document.querySelector(s);
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- saved progress ----------
const KEY = 'pylab-v1';
let S = { topic: 0, at: {}, solved: {}, seen: {}, drafts: {} };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

// give every step a stable id
TOPICS.forEach(t => { let l = 0, p = 0; t.steps.forEach(st => { st.kind ||= 'q'; st.id ||= `${t.id}.${st.kind === 'concept' ? 'L' + (++l) : 'P' + (++p)}`; st.n = st.kind === 'concept' ? l : p; }); });
const practice = t => t.steps.filter(s => s.kind === 'q');
const done = st => st.kind === 'q' ? !!S.solved[st.id] : !!S.seen[st.id];

// ---------- engine status ----------
setStateListener((state, text) => { $('#dot').className = 'dot' + (state === 'on' ? ' on' : state === 'err' ? ' err' : ''); $('#eng').textContent = text; });
boot();

// ---------- topic rail ----------
function rail() {
  $('#rail').innerHTML = TOPICS.map((t, i) => {
    const q = practice(t), s = q.filter(done).length;
    return `<button class="tp${i === S.topic ? ' act' : ''}${q.length && s === q.length ? ' full' : ''}" data-t="${i}"><b>${i + 1}</b>${esc(t.short || t.title)} <small>${s}/${q.length}</small></button>`;
  }).join('');
  const all = TOPICS.flatMap(practice), s = all.filter(done).length;
  $('#prog').innerHTML = `<b>${s}</b> of ${all.length} solved`;
  $('#rail').querySelectorAll('.tp').forEach(b => b.onclick = () => { S.topic = +b.dataset.t; save(); render(); scrollTo({ top: 0 }); });
  $('#rail .act')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

// ---------- rendering a step ----------
let cur = null;           // { st, res, checkRes, whyClicks, hintN }
function render() {
  rail();
  const t = TOPICS[S.topic];
  let i = Math.min(S.at[t.id] ?? 0, t.steps.length - 1);
  const st = t.steps[i];
  cur = { st, i, t, res: null, checkRes: null, whyClicks: 0, hintN: 0 };
  const learn = t.steps.map((s, j) => [s, j]).filter(([s]) => s.kind === 'concept');
  const prac = t.steps.map((s, j) => [s, j]).filter(([s]) => s.kind === 'q');
  const btn = ([s, j]) => `<button class="${done(s) ? 'done' : ''}${j === i ? ' cur' : ''}" data-j="${j}" title="${esc(s.title)}" aria-label="${esc(s.title)}">${s.kind === 'concept' ? 'L' : ''}${s.n}</button>`;
  const q = practice(t);
  $('#main').innerHTML = `
    <div class="thead"><h2>${esc(t.title)}</h2><span class="score">${q.filter(done).length} of ${q.length} practice tasks solved</span></div>
    ${t.covers ? `<p class="covers">${esc(t.covers)}</p>` : ''}
    <div class="steps">
      ${learn.length ? `<div class="grp learn"><span>Learn</span>${learn.map(btn).join('')}</div>` : ''}
      ${prac.length ? `<div class="grp"><span>Practice</span>${prac.map(btn).join('')}</div>` : ''}
    </div>
    <section class="card">${st.kind === 'concept' ? conceptHtml(st) : taskHtml(st)}</section>
    <div class="nav">
      <button class="b" id="prev" ${i === 0 && S.topic === 0 ? 'disabled' : ''}>← Back</button>
      <button class="b pri" id="next" ${i === t.steps.length - 1 && S.topic === TOPICS.length - 1 ? 'disabled' : ''}>Next →</button>
    </div>`;
  $('#main').querySelectorAll('.grp button').forEach(b => b.onclick = () => go(+b.dataset.j));
  $('#prev').onclick = () => step(-1); $('#next').onclick = () => step(1);
  wire(st);
}
function go(j) { S.at[TOPICS[S.topic].id] = j; save(); render(); }
function step(d) {
  const t = TOPICS[S.topic]; let i = (S.at[t.id] ?? 0) + d;
  if (i < 0) { if (S.topic === 0) return; S.topic--; i = TOPICS[S.topic].steps.length - 1; }
  else if (i >= t.steps.length) { if (S.topic === TOPICS.length - 1) return; S.topic++; i = 0; }
  S.at[TOPICS[S.topic].id] = i; save(); render(); $('.card').scrollIntoView({ block: 'start', behavior: 'smooth' });
}

const src = st => st.src ? ` · ${esc(st.src)}` : '';
function conceptHtml(st) {
  return `<div class="kind">Learn ${st.n}${src(st)}</div>
    <h3>${esc(st.title)}</h3>
    <div class="say">${st.say}</div>
    ${st.syntax ? `<div class="syn">${esc(st.syntax)}</div>` : ''}
    ${editorHtml(st, st.code)}
    ${st.stdin != null ? stdinHtml(st.stdin) : ''}
    <div class="bar"><button class="b pri" id="run">▶ Run</button><button class="b" id="reset">Reset</button><span class="kbd">Ctrl+Enter runs · Ctrl+/ comments a line</span></div>
    <div class="out" id="out"></div>
    ${st.try ? `<div class="try"><b>Try:</b> ${st.try}</div>` : ''}
    ${st.trap ? `<div class="trap"><b>Trap:</b> ${st.trap}</div>` : ''}`;
}
function taskHtml(st) {
  const k = st.check || {};
  const meta = [];
  if (k.kind === 'func') meta.push(`<div><b>Write:</b> a function <code>${esc(k.fn)}()</code>. The checker calls it with test values and compares what it <b>returns</b>.</div>`);
  if (k.kind === 'out') meta.push(`<div><b>Checked:</b> what your program <b>prints</b>${k.stdin && k.stdin.some(Boolean) ? ', run with each test input' : ''}.</div>`);
  if (k.kind === 'file') meta.push(`<div><b>Checked:</b> the file${k.outfiles.length > 1 ? 's' : ''} your program writes: ${k.outfiles.map(f => `<code>${esc(f)}</code>`).join(', ')}${k.compare_out ? ', and what it prints' : ''}.</div>`);
  const files = Object.entries(k.files || {});
  return `<div class="kind">Practice ${st.n}${src(st)}<span class="lvl ${esc(st.lvl || '')}">${esc(st.lvl || 'Easy')}</span></div>
    <h3>${esc(st.title)}</h3>
    <div class="task">${st.task}</div>
    ${st.example ? `<pre class="example">${esc(st.example)}</pre>` : ''}
    <div class="meta">${meta.join('')}</div>
    ${files.length ? `<div class="files">${files.map(([n, c]) => `<details><summary>📄 ${esc(n)} <span>input file, click to view</span></summary><pre>${esc(c)}</pre></details>`).join('')}</div>` : ''}
    ${editorHtml(st, S.drafts[st.id] ?? st.starter ?? '')}
    ${k.stdin && k.stdin.some(Boolean) ? stdinHtml(k.stdin[0]) : ''}
    <div class="bar">
      <button class="b" id="run">▶ Run</button>
      <button class="b go" id="chk">✓ Run and check</button>
      <button class="b why" id="why">What's wrong?</button>
      <button class="b" id="hint">Hint</button>
      <button class="b" id="exp">Expected result</button>
      <button class="b" id="ans">Show answer</button>
      <button class="b" id="reset">Reset</button>
    </div>
    <div class="kbd">Ctrl+Enter checks · Tab indents · Ctrl+/ comments a line</div>
    <div class="out" id="out"></div>`;
}
const editorHtml = (st, code) => `<textarea class="ed" id="ed" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Python code" rows="${Math.max(7, Math.min(22, String(code).split('\n').length + 3))}">${esc(code)}</textarea>`;
const stdinHtml = v => `<label class="stdin">Input (one value per line, read by input())<textarea id="stdin" rows="2" spellcheck="false">${esc(v)}</textarea></label>`;

// ---------- output ----------
function outHtml(res, { label = 'Output' } = {}) {
  let h = '';
  if (res.out) h += `<div class="olbl">${label}</div><pre class="stdout">${esc(res.out)}</pre>`;
  if (res.err) h += `<pre class="pyerr">${esc(res.err.text.trimEnd())}</pre>`;
  if (!res.out && !res.err) h += `<div class="msg">Ran with no output. (Nothing was printed${cur.st.kind === 'q' && cur.st.check?.kind === 'func' ? ': that is fine for a function task, the checker calls it' : ''}.)</div>`;
  const files = Object.entries(res.files || {}).filter(([n, f]) => !(cur.st.check?.files || {})[n] || (cur.st.check.files[n] !== f.text));
  if (files.length) h += `<div class="fileout">${files.map(([n, f]) => `<details${f.kind === 'text' ? ' open' : ''}><summary>📄 ${esc(n)} (${f.size} bytes)</summary>${f.kind === 'text' ? `<pre>${esc(f.text)}</pre>` : `<pre>${f.kind === 'parquet' ? 'Parquet file (binary). Read it back with pd.read_parquet().' : 'binary file'}</pre>`}</details>`).join('')}</div>`;
  return h;
}
const timeoutHtml = () => `<pre class="pyerr">Stopped: the program ran for more than 6 seconds.</pre>`;
const stripComments = code => code.split('\n').map(l => l.replace(/(^|\s)#.*$/, '$1')).join('\n');

function mustChecks(st, code) {
  const c = stripComments(code), out = [];
  for (const [re, label] of st.must || []) out.push({ ok: new RegExp(re, 'm').test(c), label, why: `This task asks you to practise this. Your code doesn't use it yet.` });
  for (const [re, label] of st.mustNot || []) out.push({ ok: !new RegExp(re, 'm').test(c), label, why: `This task asks you not to use this shortcut.` });
  return out;
}

// ---------- wiring ----------
function wire(st) {
  const ed = $('#ed'), out = $('#out');
  editorKeys(ed, () => (st.kind === 'q' ? doCheck : doRun)());
  ed.oninput = () => { if (st.kind === 'q') { S.drafts[st.id] = ed.value; save(); } };
  const busy = on => document.querySelectorAll('.bar .b').forEach(b => b.disabled = on);
  const stdin = () => $('#stdin')?.value ?? '';

  async function doRun() {
    busy(true); out.innerHTML = '<div class="msg">Running…</div>';
    try {
      cur.res = await run(ed.value, stdin(), st.check?.files || st.files || {});
      out.innerHTML = outHtml(cur.res);
      if (st.kind === 'concept' && !S.seen[st.id]) { S.seen[st.id] = 1; save(); rail(); markStep(st); }
    } catch (e) { cur.res = { out: '', err: { type: 'Timeout', text: 'Stopped: the program ran for more than 6 seconds.' } }; out.innerHTML = e.timeout ? timeoutHtml() : `<pre class="pyerr">${esc(e.message)}</pre>`; }
    busy(false);
  }
  async function doCheck() {
    busy(true); out.innerHTML = '<div class="msg">Running your code against the tests…</div>'; cur.whyClicks = 0;
    try {
      const r = await check(ed.value, st.answer, st.check);
      r.checks.push(...(r.err ? [] : mustChecks(st, ed.value)));
      cur.checkRes = r; cur.res = { out: r.out, err: r.err, files: r.files };
      const pass = r.checks.every(c => c.ok);
      out.innerHTML = `${outHtml(cur.res)}
        <ul class="checks">${r.checks.map(c => `<li class="${c.ok ? 'ok' : 'no'}"><i>${c.ok ? '✓' : '✗'}</i><span>${esc(c.label)}</span>${!c.ok && c.detail && !/^Code runs/.test(c.label) ? `<pre>${esc(c.detail)}</pre>` : ''}</li>`).join('')}</ul>
        ${pass ? `<div class="win"><span><b>Correct!</b> All checks passed.</span><button class="b pri" id="winnext">Next task →</button></div>` : `<div class="msg">Not yet. Press <b>What's wrong?</b> for the reason.</div>`}`;
      if (pass) { S.solved[st.id] = 1; save(); rail(); markStep(st); $('#winnext').onclick = () => step(1); }
    } catch (e) {
      cur.checkRes = { checks: [{ ok: false, label: 'Finishes within 6 seconds', detail: 'Your program never ended: look for a while loop whose condition never becomes False.' }], err: null };
      out.innerHTML = e.timeout ? timeoutHtml() : `<pre class="pyerr">${esc(e.message)}</pre>`;
    }
    busy(false);
  }
  $('#run').onclick = doRun;
  $('#reset').onclick = () => { ed.value = st.kind === 'q' ? (st.starter ?? '') : st.code; delete S.drafts[st.id]; save(); out.innerHTML = ''; ed.focus(); };
  if (st.kind !== 'q') return;
  $('#chk').onclick = doCheck;
  $('#hint').onclick = () => {
    const hs = st.hints || []; if (!hs.length) return;
    cur.hintN = Math.min(cur.hintN + 1, hs.length);
    document.querySelector('#hints')?.remove();
    out.insertAdjacentHTML('afterbegin', `<div class="hint" id="hints">${hs.slice(0, cur.hintN).map((h, i) => `<div><b>Hint ${i + 1}${hs.length > 1 ? ` of ${hs.length}` : ''}:</b> ${h}</div>`).join('')}</div>`);
    $('#hint').textContent = cur.hintN < hs.length ? 'Next hint' : 'Hint';
  };
  $('#ans').onclick = () => {
    document.querySelector('#ansbox')?.remove();
    out.insertAdjacentHTML('beforeend', `<div id="ansbox"><div class="olbl">Model answer</div><pre class="ans">${pyHi(st.answer)}</pre><div class="bar"><button class="b" id="useans">Put in editor</button></div>${st.explain ? `<div class="hint">${st.explain}</div>` : ''}</div>`);
    $('#useans').onclick = () => { ed.value = st.answer; ed.dispatchEvent(new Event('input')); ed.focus(); };
  };
  $('#exp').onclick = async () => {
    document.querySelector('#expbox')?.remove();
    const k = st.check; let code = st.answer, sin = (k.stdin || [''])[0];
    if (k.kind === 'func') code += '\n\n' + k.cases.slice(0, 4).map(a => `try:\n    print(${JSON.stringify(k.fn + '(' + a + ')')}, '->', repr(${k.fn}(${a})))\nexcept Exception as __e:\n    print(${JSON.stringify(k.fn + '(' + a + ')')}, '->', type(__e).__name__ + ':', __e)`).join('\n');
    try {
      const r = await run(code, sin, k.files || {});
      const files = Object.entries(r.files || {}).filter(([n]) => (k.outfiles || []).includes(n));
      out.insertAdjacentHTML('beforeend', `<div id="expbox"><div class="olbl">Expected ${k.kind === 'func' ? 'return values' : 'output'}${sin ? ` (input: ${esc(sin.replace(/\n/g, ', '))})` : ''}</div><pre class="stdout">${esc(r.out || '(prints nothing)')}</pre>
        ${files.map(([n, f]) => `<div class="olbl">Expected ${esc(n)}</div><pre class="stdout">${esc(f.text ?? '(binary)')}</pre>`).join('')}
        ${k.kind === 'func' && k.cases.length > 4 ? `<div class="msg">+ ${k.cases.length - 4} more test cases when you check.</div>` : ''}</div>`);
    } catch { }
  };
  $('#why').onclick = async () => {
    cur.whyClicks++;
    if (!cur.checkRes || cur.checkCode !== ed.value) { await doCheck(); cur.checkCode = ed.value; cur.whyClicks = 1; }
    const r = cur.checkRes; if (!r) return;
    const findings = [];
    if (r.err) { const e = explainError(r.err, ed.value); if (e) findings.push(e); }
    else findings.push(...explainChecks(r.checks, ed.value, st), ...r.checks.filter(c => !c.ok && c.why && !explainChecks([c], ed.value, st).length).map(c => ({ title: c.label, html: `<p>${c.why}</p>` })));
    document.querySelector('#whybox')?.remove();
    const pass = r.checks.every(c => c.ok);
    const html = pass ? `<p>Nothing is wrong: all checks pass. ✓</p>` : findings.length ? `<ol>${findings.map(f => `<li><b>${esc(f.title)}</b>${f.html}</li>`).join('')}</ol>` : `<p>Compare your output with <b>Expected result</b>.</p>`;
    const diff = !pass && cur.whyClicks >= 2 ? `<h4 style="margin-top:12px">Exactly what to change</h4><p class="msg">Lines with − are in your code but not in the model answer; lines with + are missing from yours. Your code can differ and still be right.</p><div class="diff">${diffHtml(ed.value, st.answer)}</div>` : !pass ? `<p class="msg" style="margin-top:8px">Still stuck? Click <b>What's wrong?</b> again to see exactly what to change.</p>` : '';
    out.insertAdjacentHTML('beforeend', `<div class="whyb" id="whybox"><h4>What's wrong?</h4>${html}${diff}</div>${askBox(st.id)}`);
    cur.findings = findings.map(f => ({ title: f.title, text: f.html.replace(/<[^>]+>/g, '') }));
    wireAsk(out, st.id, async () => buildContext({ st, code: ed.value, res: cur.res, findings: cur.findings }));
    $('#whybox').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
}
function markStep(st) {
  const b = document.querySelector(`.grp button.cur`); if (b) b.classList.add('done');
  const t = TOPICS[S.topic], q = practice(t);
  const sc = document.querySelector('.score'); if (sc) sc.textContent = `${q.filter(done).length} of ${q.length} practice tasks solved`;
}

// ---------- editor keys: Tab indent, Enter auto-indent, Ctrl+/ comment, Ctrl+Enter run ----------
function editorKeys(ed, onRun) {
  ed.addEventListener('keydown', e => {
    const v = ed.value, a = ed.selectionStart, b = ed.selectionEnd;
    const ls = v.lastIndexOf('\n', a - 1) + 1;
    const set = (text, s0, s1 = s0) => { ed.setRangeText(text, s0, s1, 'end'); ed.dispatchEvent(new Event('input')); };
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); onRun(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key === '/') {
      e.preventDefault();
      const le = v.indexOf('\n', b - (b > a && v[b - 1] === '\n' ? 1 : 0)); const end = le < 0 ? v.length : le;
      const lines = v.slice(ls, end).split('\n');
      const allC = lines.filter(l => l.trim()).every(l => /^\s*#/.test(l));
      const nl = lines.map(l => !l.trim() ? l : allC ? l.replace(/^(\s*)# ?/, '$1') : l.replace(/^(\s*)/, '$1# ')).join('\n');
      ed.setRangeText(nl, ls, end, 'select'); ed.dispatchEvent(new Event('input')); return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      if (a === b && !e.shiftKey) { set('    ', a); return; }
      const le = v.indexOf('\n', b - 1); const end = le < 0 ? v.length : le;
      const lines = v.slice(ls, end).split('\n');
      const nl = lines.map(l => e.shiftKey ? l.replace(/^ {1,4}/, '') : '    ' + l).join('\n');
      ed.setRangeText(nl, ls, end, 'select'); ed.dispatchEvent(new Event('input')); return;
    }
    if (e.key === 'Enter' && !e.shiftKey && a === b) {
      e.preventDefault();
      const line = v.slice(ls, a); const ind = /^\s*/.exec(line)[0];
      const extra = /:\s*(#.*)?$/.test(line) ? '    ' : '';
      const dedent = /^\s*(return|break|continue|pass|raise)\b/.test(line) ? ind.slice(4) : null;
      set('\n' + (dedent ?? ind + extra), a); return;
    }
    if (e.key === 'Backspace' && a === b && a > ls && /^ +$/.test(v.slice(ls, a)) ) {
      const n = (a - ls) % 4 || 4; if (n > 1) { e.preventDefault(); set('', a - n, a); }
    }
  });
}

render();
