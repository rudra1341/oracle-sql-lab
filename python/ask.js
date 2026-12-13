// "Ask about this": questions answered by Claude (smallest model) with the step's context.
import { run } from './engine.js';

const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KW = new Set('False None True and as assert break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(' '));
const STR = String.raw`[rbfRBF]{0,2}(?:'''[\s\S]*?'''|"""[\s\S]*?"""|'(?:\\.|[^'\\\n])*'?|"(?:\\.|[^"\\\n])*"?)`;
const TOK = new RegExp(String.raw`(#[^\n]*)|(${STR})|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)(\s*\()?|([^#'"\w]+|['"])`, 'g');
export function pyHi(code) {
  return code.replace(TOK, (m, com, str, num, word, paren, other) => {
    if (com) return `<span class="c">${esc(com)}</span>`;
    if (str) return `<span class="s">${esc(str)}</span>`;
    if (num) return `<span class="n">${esc(num)}</span>`;
    if (word) {
      if (KW.has(word)) return `<span class="k">${esc(word)}</span>${paren ? esc(paren) : ''}`;
      if (paren) return `<span class="f">${esc(word)}</span>${esc(paren)}`;
      return esc(word);
    }
    return esc(other || m);
  });
}
function inline(t) {
  const codes = [];
  t = t.replace(/`([^`\n]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  t = esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  return t.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code class="sq">${pyHi(codes[+i])}</code>`);
}
function blocks(text) {
  const lines = text.split('\n'); let h = '', list = null, para = [];
  const flushP = () => { if (para.length) { h += `<p>${para.map(inline).join('<br>')}</p>`; para = []; } };
  const flushL = () => { if (list) { h += `<${list.tag}>${list.items.map(x => `<li>${inline(x)}</li>`).join('')}</${list.tag}>`; list = null; } };
  for (const raw of lines) {
    const line = raw.trimEnd(); let m;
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
    ? `<div class="codeb"><pre><code>${pyHi(part.replace(/\n$/, ''))}</code></pre><button class="usecode" type="button">Put in editor</button></div>`
    : blocks(part)).join('');
}

let sampleP = null;
const getSample = () => sampleP ||= (window.claude && typeof window.claude.use === 'function' ? window.claude.use('sample').catch(() => null) : Promise.resolve(null));
const threads = new Map();
const CHIPS = ['Why is this wrong?', 'What does this error mean?', 'Explain my code step by step', 'What if I write it another way?'];

export function askBox(id) {
  if (!(window.claude && typeof window.claude.use === 'function')) return '';
  const msgs = threads.get(id) || [];
  return `<div class="ask" data-ask="${esc(id)}">
    <h4>Ask about this</h4>
    <div class="thread">${msgs.map(m => bubble(m.role, m.content)).join('')}</div>
    <div class="chips">${CHIPS.map(c => `<button class="chip" type="button">${esc(c)}</button>`).join('')}</div>
    <form class="askf"><textarea rows="2" placeholder="Ask anything: why…? what is…? what if I write…?" aria-label="Your question"></textarea><button class="b pri" type="submit">Ask</button></form>
  </div>`;
}
const bubble = (role, text) => role === 'user' ? `<div class="msg-u">${esc(text.replace(/^[\s\S]*\nStudent asks: /, ''))}</div>` : `<div class="msg-a">${fmt(text)}</div>`;

export function wireAsk(root, id, ctx) {
  const box = root.querySelector(`[data-ask="${CSS.escape(id)}"]`); if (!box) return;
  const ta = box.querySelector('textarea'), thread = box.querySelector('.thread'), btn = box.querySelector('button[type=submit]');
  let ctl = null;
  const send = async q => {
    q = q.trim(); if (!q || ctl) return;
    const sample = await getSample();
    if (!sample) { thread.insertAdjacentHTML('beforeend', '<div class="msg-a muted">Asking Claude isn\'t available in this view.</div>'); return; }
    const msgs = threads.get(id) || [];
    thread.insertAdjacentHTML('beforeend', bubble('user', q) + '<div class="msg-a live">Thinking…</div>');
    const live = thread.lastElementChild; ta.value = ''; btn.disabled = true; ctl = new AbortController();
    const c = await ctx();
    const ask = [...msgs.map((m, i) => i === 0 && m.role === 'user' ? { role: 'user', content: `${c}\nStudent asks: ${m.content}` } : m),
      { role: 'user', content: msgs.length ? q : `${c}\nStudent asks: ${q}` }];
    try {
      const r = await sample(ask, {
        cache: false, model: 'claude-haiku-5-5', modelTier: 'quick', signal: ctl.signal,
        onText: ({ text }) => { live.innerHTML = fmt(text); },
        tools: [{
          name: 'run_python',
          description: 'Run Python 3.12 code in the student\'s sandbox and get its printed output or the exact traceback. Use it to test a "what if" or to trace values before you answer.',
          inputSchema: { type: 'object', properties: { code: { type: 'string' }, stdin: { type: 'string', description: 'lines for input(), separated by \\n' } }, required: ['code'] },
          execute: async ({ code, stdin }) => {
            try {
              const r = await run(String(code).slice(0, 6000), String(stdin || ''));
              return { output: r.out.slice(0, 3000), error: r.err ? r.err.text : null };
            } catch (e) { return { error: e.timeout ? 'Stopped: ran longer than 6 seconds (infinite loop?)' : String(e.message) }; }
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
    const ed = document.querySelector('#ed'); if (!ed) return;
    ed.value = b.parentElement.querySelector('code').textContent; ed.dispatchEvent(new Event('input'));
    b.textContent = 'Put in editor ✓'; ed.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
}

export function buildContext({ st, code, res, findings }) {
  const task = [st.title, st.task || st.say].filter(Boolean).join('\n').replace(/<[^>]+>/g, '');
  return `You are a friendly Python tutor inside a practice lab. The student is preparing for a Python Foundation exam (Python 3).
Rules:
- Simple English, brief. No long theory. Use the student's own code in examples.
- In any code you show, comment the important lines.
- When you name an error, use Python's exact text, e.g. TypeError: can only concatenate str (not "int") to str.
- Don't paste the model answer or the whole corrected program unless the student asks for the answer or the fixed code. Point to the exact line instead.
- For a "what if", run it first with the run_python tool and say what Python printed.
- Reply in the language the student writes in.
- ALWAYS explain by walking through the code in the order Python runs it, even when the code is correct: Step 0 Parse (Python reads the whole file first; a SyntaxError or IndentationError stops everything and nothing runs) → then top to bottom, one statement at a time. A def line only creates the function; its body runs when it is called, so trace the call there. For a loop, show each pass with the variable values (at most 5 passes, then "…"). Show what each print outputs.
- Format: a numbered list, one short line per step: the line in single backticks, what it does, the values it produces, then ✅, or ❌ with the exact error at the step where it breaks. After the steps, one line: **Fix:** … (if something is wrong) or **Result:** … (if it is right). Then answer anything else the student asked in 1–3 short lines. Put code in \`\`\`python blocks.

Lab step: ${task}
Student's code:
${code || '(empty)'}
${res ? `What Python printed:\n${(res.out || '').slice(0, 1500) || '(nothing)'}\n${res.err ? 'Error:\n' + res.err.text : ''}` : 'Not run yet.'}
${findings && findings.length ? 'What the checker noticed:\n' + findings.map(f => '- ' + f.title + ': ' + f.text).join('\n') + '\n' : ''}${st.answer ? 'Model answer (hidden from the student unless they ask for it):\n' + st.answer + '\n' : ''}`;
}
