// "Ask about this": follow-up questions inside the What's wrong? panel, answered by Claude with the step's context.
import { runScript, lastResult, display } from './ora.js';
import { traceSelect, traceText } from './diagnose.js';

const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// ---------- formatting Claude's answer (always plain text in, escaped before any markup is added) ----------
const KW = new Set(('SELECT FROM WHERE AND OR NOT IN IS NULL LIKE BETWEEN ORDER GROUP BY HAVING JOIN LEFT RIGHT FULL OUTER INNER CROSS NATURAL ON USING AS DISTINCT ASC DESC ' +
  'CASE WHEN THEN ELSE END UNION ALL MINUS INTERSECT INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE ALTER DROP VIEW SEQUENCE INDEX EXISTS ANY SOME WITH ROWNUM ' +
  'PRIMARY KEY FOREIGN REFERENCES CONSTRAINT CHECK DEFAULT UNIQUE COMMIT ROLLBACK SAVEPOINT GRANT REVOKE TRUNCATE MERGE MATCHED OVER PARTITION SYSDATE DUAL ' +
  'NEXTVAL CURRVAL REPLACE MODIFY ADD RENAME TO CASCADE PRIOR CONNECT START NULLS FIRST LAST ROLLUP CUBE GROUPING').split(' '));
function sqlHi(code) {
  return code.replace(/(--[^\n]*)|('(?:[^']|'')*'?)|("[^"\n]*"?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][\w$#]*(?:\.[A-Za-z_][\w$#]*)?)(\s*\()?|([^-'"\w]+|-)/g,
    (m, com, str, qid, num, word, paren, other) => {
      if (com) return `<span class="c">${esc(com)}</span>`;
      if (str) return `<span class="s">${esc(str)}</span>`;
      if (qid) return `<span class="q">${esc(qid)}</span>`;
      if (num) return `<span class="n">${esc(num)}</span>`;
      if (word) {
        const w = word.toUpperCase();
        if (paren && !KW.has(w)) return `<span class="f">${esc(word)}</span>${esc(paren)}`;
        return (KW.has(w) ? `<span class="k">${esc(word)}</span>` : esc(word)) + (paren ? esc(paren) : '');
      }
      return esc(other || m);
    });
}
function inline(t) {
  const codes = [];
  t = t.replace(/`([^`\n]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  t = esc(t)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\bORA-\d{5}(?::\s+[a-z][a-z0-9 ,\-]*[a-z])?/g, '<span class="ora">$&</span>');
  return t.replace(/\u0000(\d+)\u0000/g, (_, i) => /\bORA-\d{5}/.test(codes[+i]) ? `<span class="ora">${esc(codes[+i])}</span>` : `<code class="sq">${sqlHi(codes[+i])}</code>`);
}
function blocks(text) {
  const lines = text.split('\n'); let h = '', list = null, para = [];
  const flushP = () => { if (para.length) { h += `<p>${para.map(inline).join('<br>')}</p>`; para = []; } };
  const flushL = () => { if (list) { h += `<${list.tag}>${list.items.map(x => `<li>${inline(x)}</li>`).join('')}</${list.tag}>`; list = null; } };
  for (const raw of lines) {
    const line = raw.trimEnd();
    let m;
    if (!line.trim()) { flushP(); flushL(); continue; }
    if ((m = /^\s*#{1,4}\s+(.*)$/.exec(line))) { flushP(); flushL(); h += `<h5>${inline(m[1])}</h5>`; continue; }
    if ((m = /^\s*[-*•]\s+(.*)$/.exec(line)) || (m = /^\s*\d+[.)]\s+(.*)$/.exec(line))) {
      const tag = /^\s*\d/.test(line) ? 'ol' : 'ul';
      flushP(); if (list && list.tag !== tag) flushL();
      (list ||= { tag, items: [] }).items.push(m[1]); continue;
    }
    if (list && /^\s{2,}\S/.test(raw)) { list.items[list.items.length - 1] += ' ' + line.trim(); continue; }
    flushL(); para.push(line);
  }
  flushP(); flushL(); return h;
}
function fmt(t) {
  return String(t).split(/```[a-zA-Z]*\n?/).map((part, i) => i % 2
    ? `<div class="codeb"><pre><code>${sqlHi(part.replace(/\n$/, ''))}</code></pre><button class="usecode" type="button">Put in editor</button></div>`
    : blocks(part)).join('');
}

let sampleP = null;
const getSample = () => sampleP ||= (window.claude && typeof window.claude.use === 'function' ? window.claude.use('sample').catch(() => null) : Promise.resolve(null));

const threads = new Map();   // step id -> [{ role, content }]
const CHIPS = ['Why is this wrong?', 'What does this error mean?', 'Explain the fix step by step', 'What if I write it another way?'];

export function askBox(id) {
  if (!(window.claude && typeof window.claude.use === 'function')) return '';   // outside Claude (e.g. GitHub Pages) there is no one to ask
  const msgs = threads.get(id) || [];
  return `<div class="ask" data-ask="${esc(id)}">
    <h4>Ask about this</h4>
    <div class="thread">${msgs.map(m => bubble(m.role, m.content)).join('')}</div>
    <div class="chips">${CHIPS.map(c => `<button class="chip" type="button">${esc(c)}</button>`).join('')}</div>
    <form class="askf"><textarea rows="2" placeholder="Ask anything: why…? what is…? what if I write…?" aria-label="Your question"></textarea><button class="b pri" type="submit">Ask</button></form>
  </div>`;
}
const bubble = (role, text) => role === 'user'
  ? `<div class="msg-u">${esc(text.replace(/^[\s\S]*\nStudent asks: /, ''))}</div>`
  : `<div class="msg-a">${fmt(text)}</div>`;

// ctx(): returns the context text for the current step (built by app.js at the time of asking)
export function wireAsk(root, id, ctx, getDb) {
  const box = root.querySelector(`[data-ask="${CSS.escape(id)}"]`); if (!box) return;
  const ta = box.querySelector('textarea'), thread = box.querySelector('.thread'), btn = box.querySelector('button[type=submit]');
  let ctl = null;
  const send = async q => {
    q = q.trim(); if (!q || ctl) return;
    const sample = await getSample();
    if (!sample) { thread.insertAdjacentHTML('beforeend', '<div class="msg-a muted">Asking Claude isn\'t available in this view.</div>'); return; }
    const msgs = threads.get(id) || [];
    thread.insertAdjacentHTML('beforeend', bubble('user', q) + '<div class="msg-a live">Running your query step by step…</div>');
    const live = thread.lastElementChild; ta.value = ''; btn.disabled = true; ctl = new AbortController();
    const c = await ctx();
    live.textContent = 'Thinking…';
    const ask = [...msgs.map((m, i) => i === 0 && m.role === 'user' ? { role: 'user', content: `${c}\nStudent asks: ${m.content}` } : m),
      { role: 'user', content: msgs.length ? q : `${c}\nStudent asks: ${q}` }];

    try {
      const r = await sample(ask, {
        cache: false, model: 'claude-haiku-5-5', modelTier: 'quick', signal: ctl.signal,
        onText: ({ text }) => { live.innerHTML = fmt(text); },
        tools: [{
          name: 'run_sql',
          description: 'Run Oracle 11g SQL in the student\'s practice sandbox (every change is undone afterwards). Returns the exact Oracle error, or the column names, row count and first rows. Use it to test a "what if" before you answer.',
          inputSchema: { type: 'object', properties: { sql: { type: 'string' } }, required: ['sql'] },
          execute: async ({ sql }) => {
            const db = getDb(); if (!db) throw new Error('The sandbox is still loading.');
            const run = await runScript(db, String(sql).slice(0, 4000));
            if (run.error) return { error: run.error.ora };
            const res = lastResult(run);
            if (!res) return { messages: run.outputs.map(o => o.msg) };
            return { columns: res.columns, rowCount: res.rows.length, firstRows: res.rows.slice(0, 8).map(r => r.map(display)) };
          },
        }],
      });
      live.classList.remove('live'); live.innerHTML = fmt(r.text);
      threads.set(id, [...msgs, { role: 'user', content: q }, { role: 'assistant', content: r.text }]);
    } catch (e) {
      live.classList.remove('live');
      live.innerHTML = e && e.code === 'not_granted' ? 'Asking Claude was not allowed, so I can\'t answer here.'
        : e && e.code === 'rate_limited' ? 'Too many questions right now. Wait a minute, then ask again.'
        : esc((e && e.text) || 'Something went wrong. Try asking again.');
    } finally { ctl = null; btn.disabled = false; }
  };
  box.querySelector('form').onsubmit = e => { e.preventDefault(); send(ta.value); };
  ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(ta.value); } };
  box.querySelectorAll('.chip').forEach(c => c.onclick = () => send(c.textContent));
  thread.onclick = e => {
    const b = e.target.closest('.usecode'); if (!b) return;
    const ed = document.querySelector('#ed'); if (!ed || ed.readOnly) return;
    ed.value = b.parentElement.querySelector('code').textContent; ed.dispatchEvent(new Event('input'));
    b.textContent = 'Put in editor ✓'; ed.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
}

// The tutor's instructions plus everything about this step
export function buildContext({ st, sql, run, res, exp, findings, schema, trace }) {
  const tbls = new Set();
  for (const m of `${sql} ${st.answer || st.sample || st.code || ''}`.matchAll(/\b(?:FROM|JOIN|INTO|UPDATE)\s+(\w+)/gi)) tbls.add(m[1].toLowerCase());
  (st.tables || []).forEach(t => tbls.add(t.toLowerCase()));
  const ty = { text: 'VARCHAR2', num: 'NUMBER', date: 'DATE' };
  const tableText = [...tbls].filter(t => schema[t]).map(t => `${t.toUpperCase()}(${schema[t].map(c => `${c.c.toUpperCase()} ${ty[c.t]}`).join(', ')})`).join('\n');
  const rows = r => r ? `${r.rows.length} row(s); columns ${r.columns.join(', ')}; first rows:\n${r.rows.slice(0, 6).map(x => x.map(display).join(' | ')).join('\n')}` : '';
  const task = [st.title, st.prompt, st.say].filter(Boolean).join('\n').replace(/\*\*/g, '');
  return `You are a friendly Oracle SQL tutor inside a practice lab. The student is preparing for an exam that uses Oracle 11g.
Rules:
- Oracle 11g only. Never suggest FETCH FIRST, OFFSET, LIMIT, TOP, identity columns or any other database's syntax, and don't mention other databases.
- Simple English, brief: 2 to 6 short sentences or a few bullets. No long theory. Use the student's own query and these tables in examples.
- In any SQL you show, comment the important lines.
- When you name an error, use the exact Oracle 11g text, e.g. ORA-00936: missing expression.
- Don't paste the model answer or the whole corrected query unless the student asks for the answer or the fixed query. Point to the exact word or clause instead.
- For a "what if", run it first with the run_sql tool and say what Oracle returned.
- Reply in the language the student writes in.
- ALWAYS explain by walking through the query in the order Oracle 11g processes it, using the "Oracle execution trace" below (the lab really ran each stage on the data). Order: Step 0 Parse (grammar check, then names check, of the whole statement; if it fails nothing runs) → FROM / JOINs → WHERE (a subquery that doesn't use the outer query is computed first, once; a correlated one runs for every outer row; ROWNUM is numbered here) → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY. Skip clauses the query doesn't have. Do this even when the query is correct and the student only asks for an explanation.
- Format: a numbered list, one line per step: the clause in single backticks, what it does in plain words, then what it gives (row count / values) and ✅, or ❌ with the exact ORA error at the step where it breaks. A subquery gets its own step just before the clause that uses it. After the steps, one line: **Fix:** … (if something is wrong) or **Result:** … (if it is right). Then answer anything else the student asked in 1–3 short lines. Put any SQL in \`\`\`sql blocks; wrap column names and keywords in single backticks.

Lab step: ${task}
${st.cols ? 'Columns the question wants: ' + st.cols + '\n' : ''}Tables:
${tableText || '(none found)'}
Student's current query:
${sql || '(empty)'}
What Oracle returned: ${run && run.error ? run.error.ora : res ? rows(res) : 'not run yet'}
${trace ? 'Oracle execution trace (each stage run by the lab):\n' + trace + '\n' : 'Oracle execution trace: not available for this kind of statement; explain its steps in order anyway.\n'}
${exp ? 'Expected result: ' + rows(exp) + '\n' : ''}${findings && findings.length ? 'What the lab\'s checker noticed:\n' + findings.map(f => '- ' + f.title + ': ' + f.text).join('\n') + '\n' : ''}${st.answer ? 'Model answer (hidden from the student unless they ask for it):\n' + st.answer + '\n' : st.sample ? 'Sample answer (hidden unless asked):\n' + st.sample + '\n' : ''}`;
}
