// "What's wrong?": plain-English reasons for Python errors and failed checks.
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const c = t => `<code>${esc(t)}</code>`;

function syntax(msg, lineText) {
  const m = msg.toLowerCase();
  if (m.includes("expected ':'")) return `A line that starts a block (${c('if')}, ${c('elif')}, ${c('else')}, ${c('for')}, ${c('while')}, ${c('def')}, ${c('try')}, ${c('except')}, ${c('with')}) must end with a colon ${c(':')}.`;
  if (m.includes('unterminated string')) return `A string was opened with a quote but never closed. Add the matching ${c("'")} or ${c('"')}.`;
  if (m.includes('was never closed')) return `A bracket ${c('(')}, ${c('[')} or ${c('{')} was opened but not closed. Count the brackets on that line.`;
  if (m.includes("unmatched")) return `There is a closing bracket with no opening bracket before it.`;
  if (m.includes('invalid syntax. maybe you meant')) return `Python is suggesting the fix in the message: read the part after "Maybe you meant".`;
  if (m.includes("cannot assign to")) return `The left side of ${c('=')} must be a variable name. To compare two values use ${c('==')}.`;
  if (m.includes("'return' outside function")) return `${c('return')} can only be used inside a ${c('def')} block. Check its indentation.`;
  if (m.includes("'break' outside loop") || m.includes("'continue' not properly in loop")) return `${c('break')} and ${c('continue')} only work inside a ${c('for')} or ${c('while')} loop.`;
  if (m.includes('invalid decimal literal')) return `A name cannot start with a digit, and a number cannot have letters in it.`;
  if (m.includes('positional argument follows keyword argument')) return `In a call, plain values must come before ${c('name=value')} values.`;
  if (m.includes('non-default argument follows default argument') || m.includes('parameter without a default follows parameter with a default')) return `In ${c('def')}, parameters with a default (${c('b=2')}) must come after the ones without.`;
  if (m.includes('f-string')) return `Something inside the ${c('{ }')} of an f-string is wrong. Check the brackets and quotes inside it.`;
  return `Python could not read this line, so nothing ran. Look at the ${c('^')} mark: the mistake is at or just before it.`;
}

const RULES = {
  IndentationError: (msg) => msg.includes('expected an indented block') ? `The line after a colon ${c(':')} must be indented (4 spaces) to form the block.`
    : msg.includes('unexpected indent') ? `This line is indented but nothing above it opens a block. Remove the extra spaces.`
    : msg.includes('unindent does not match') ? `This line's indentation doesn't line up with any block above. Use the same number of spaces as the lines in the same block.`
    : `The spaces at the start of the lines don't line up. Use 4 spaces per level.`,
  TabError: () => `The code mixes tabs and spaces for indentation. Use spaces only.`,
  NameError: (msg) => { const n = /name '(\w+)'/.exec(msg); return `Python doesn't know ${c(n ? n[1] : 'that name')}. Either it is misspelt (names are case-sensitive: ${c('Print')} ≠ ${c('print')}), it is used before it is assigned, or a string is missing its quotes.`; },
  UnboundLocalError: () => `Inside a function, the variable is assigned somewhere, so Python treats it as local, but it is read before that assignment. Pass it in as a parameter or assign it first.`,
  TypeError: (msg) => msg.includes('can only concatenate str') || msg.includes('unsupported operand type(s) for +') ? `You joined text and a number with ${c('+')}. Convert first: ${c('str(n)')} to join as text, or ${c('int(s)')} to add as numbers.`
    : msg.includes('not supported between instances') ? `You compared two values of different types (for example a ${c('str')} with an ${c('int')}). Convert one of them first.`
    : msg.includes('missing') && msg.includes('required positional argument') ? `The function was called with fewer values than its ${c('def')} line needs.`
    : msg.includes('takes') && msg.includes('positional argument') ? `The function was called with more values than its ${c('def')} line accepts.`
    : msg.includes('object is not callable') ? `You put ${c('( )')} after something that is not a function. Maybe a variable has the same name as a function (like ${c('list = [...]')} then ${c('list(...)')}).`
    : msg.includes('object is not subscriptable') ? `You used ${c('[ ]')} on a value that can't be indexed (like a number or ${c('None')}).`
    : msg.includes('object is not iterable') ? `A ${c('for')} loop or function needed a sequence, but got a single value (like a number). Use ${c('range(n)')} to loop n times.`
    : msg.includes('does not support item assignment') ? `Strings and tuples can't be changed in place. Build a new one instead.`
    : msg.includes('unhashable type') ? `Lists (and dicts, sets) can't be dictionary keys or set items. Use a tuple instead.`
    : msg.includes("'NoneType'") ? `A value is ${c('None')}. Usually a function is missing ${c('return')}, or you stored the result of a method like ${c('list.sort()')} that changes the list and returns ${c('None')}.`
    : msg.includes('must be str, not') || msg.includes('argument must be') ? `A function got the wrong type of value. Check what you pass into it.`
    : `An operation got a value of the wrong type. Read the message: it names the types involved.`,
  ValueError: (msg) => msg.includes('invalid literal for int()') ? `${c('int()')} can only convert text that looks like a whole number. Text such as ${c("'3.5'")} or ${c("'abc'")} fails; use ${c('float()')} for decimals.`
    : msg.includes('could not convert string to float') ? `${c('float()')} got text that isn't a number.`
    : msg.includes('too many values to unpack') || msg.includes('not enough values to unpack') ? `The number of names on the left of ${c('=')} doesn't match the number of values on the right.`
    : msg.includes('is not in list') ? `${c('list.index()')} or ${c('list.remove()')} was asked for a value the list doesn't contain. Check with ${c('in')} first.`
    : msg.includes('substring not found') ? `${c('str.index()')} didn't find the text. ${c('str.find()')} returns -1 instead of failing.`
    : `A function got the right type but an unusable value. Read the message after ValueError.`,
  IndexError: () => `You asked for a position that doesn't exist. Positions run from 0 to ${c('len(x) - 1')}; check loop ranges like ${c('range(len(x) + 1)')}.`,
  KeyError: (msg) => `That key is not in the dictionary (${c(msg)}). Keys are case-sensitive. Use ${c('d.get(key, default)')} or check ${c('key in d')} first.`,
  ZeroDivisionError: () => `Something was divided by 0 (with ${c('/')}, ${c('//')} or ${c('%')}). Check the value before dividing.`,
  AttributeError: (msg) => { const m = /'(\w+)' object has no attribute '(\w+)'/.exec(msg); return m ? `A ${c(m[1])} has no ${c('.' + m[2])}. Check the spelling, or that the variable holds the type you think it does${m[1] === 'NoneType' ? ' (it is None: a function or method returned nothing)' : ''}.` : `That name after the dot doesn't exist on this object.`; },
  FileNotFoundError: () => `The file doesn't exist. Check the file name (and its spelling) or open it with mode ${c("'w'")} or ${c("'a'")} to create it.`,
  EOFError: () => `${c('input()')} was called but there is no more input. Type the input values in the Input box, one per line.`,
  RecursionError: () => `The function keeps calling itself and never reaches a stopping case. Add a base case that returns without calling again.`,
  ModuleNotFoundError: () => `That module isn't available here. The lab has the standard library, pandas, numpy and pyarrow.`,
  ImportError: () => `The name you're importing doesn't exist in that module. Check the spelling.`,
};

export function explainError(err, code) {
  if (!err) return null;
  const lineText = err.line ? (code.split('\n')[err.line - 1] || '').trim() : '';
  const why = err.type === 'SyntaxError' ? syntax(err.msg, lineText) : (RULES[err.type] || (() => `The code raised ${c(err.type)}. This is either your own ${c('raise')} or an error from a function you called.`))(err.msg);
  return { title: `${err.type}${err.line ? ` on line ${err.line}` : ''}`, html: `${lineText ? `<p>${c(lineText)}</p>` : ''}<p>${why}</p>` };
}

export function explainChecks(checks, code, step) {
  const out = [];
  for (const k of checks.filter(x => !x.ok)) {
    let why = '';
    const d = k.detail || '';
    if (/^Defines a function/.test(k.label)) why = `The checker calls your function by its name. Use exactly ${c(`def ${step.check.fn}(...)`)}.`;
    else if (/returned None/.test(d)) why = `Your function finished without ${c('return')}. ${c('print()')} only shows a value; the checker needs it returned.`;
    else if (/^Test \d/.test(k.label)) why = `For this input your function gives a different value. Run it yourself: add ${c(`print(${k.label.replace(/^Test \d+: /, '')})`)} at the bottom.`;
    else if (/^Output matches/.test(k.label)) {
      const [, exp = '', got = ''] = /Expected output:\n([\s\S]*?)\n\nYour output:\n([\s\S]*)$/.exec(d) || [];
      const el = exp.split('\n'), gl = got.split('\n');
      const i = el.findIndex((l, j) => l !== gl[j]);
      if (i < 0 && gl.length > el.length) why = `Your output has extra lines at the end, from line ${el.length + 1}.`;
      else if (i >= 0) {
        const a = el[i] ?? '', b = gl[i] ?? '(nothing)';
        const small = a.toLowerCase() === b.toLowerCase() ? ' Only upper/lower case differs.' : a.replace(/\s+/g, '') === b.replace(/\s+/g, '') ? ' Only spaces differ.' : '';
        why = `Line ${i + 1} is different. Expected ${c(a)} but yours is ${c(b)}.${small}`;
      }
    } else if (/^Creates /.test(k.label)) why = `The checker looks for this exact file name after your code runs. Open it with mode ${c("'w'")}.`;
    else if (/content/.test(k.label)) why = `The file was written, but its text differs from what was expected. Check line breaks (${c('\\n')}) and the order of the values.`;
    else if (/^Code runs/.test(k.label)) continue;
    else why = k.why || (d ? esc(d) : '');
    out.push({ title: k.label, html: `${why ? `<p>${why}</p>` : ''}` });
  }
  return out;
}

// line diff between the user's code and the model answer (shown on the second click)
export function diffHtml(a, b) {
  const A = a.replace(/\s+$/, '').split('\n'), B = b.replace(/\s+$/, '').split('\n');
  const n = A.length, m = B.length, L = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  const norm = s => s.trim();
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = norm(A[i]) === norm(B[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  let i = 0, j = 0; const rows = [];
  while (i < n || j < m) {
    if (i < n && j < m && norm(A[i]) === norm(B[j])) { rows.push(['same', B[j]]); i++; j++; }
    else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) rows.push(['add', B[j++]]);
    else rows.push(['del', A[i++]]);
  }
  return rows.map(([k, t]) => `<div class="d-${k}"><span>${k === 'add' ? '+' : k === 'del' ? '−' : ' '}</span>${esc(t) || ' '}</div>`).join('');
}
