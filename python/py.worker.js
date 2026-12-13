// Python engine (Pyodide) in a worker, so a runaway loop never freezes the page.
// Binary files (.zip, .whl) are stored as base64 .txt beside the page; fetch() is wrapped to decode them.
const realFetch = self.fetch.bind(self);
self.fetch = async (url, opts) => {
  const u = String(url);
  if (/\.(whl|zip)(\?|$)/.test(u)) {
    const r = await realFetch(u.replace(/\?.*$/, '') + '.txt');
    if (!r.ok) return r;
    const bin = atob((await r.text()).trim());
    const a = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return new Response(a, { status: 200, headers: { 'Content-Type': 'application/octet-stream' } });
  }
  return realFetch(url, opts);
};
importScripts('pyodide/pyodide.js');

const HARNESS = String.raw`
import sys, io, os, json, traceback, contextlib, shutil, linecache, math, copy

WORK = '/home/pyodide/work'
SRC = '<your code>'

def _reset(files):
    os.chdir('/home/pyodide')
    shutil.rmtree(WORK, ignore_errors=True)
    os.makedirs(WORK)
    os.chdir(WORK)
    for name, content in (files or {}).items():
        with open(name, 'w', encoding='utf-8', newline='') as f:
            f.write(content)

def _snapshot():
    out = {}
    for n in sorted(os.listdir(WORK)):
        p = os.path.join(WORK, n)
        if not os.path.isfile(p):
            continue
        size = os.path.getsize(p)
        if n.endswith('.parquet'):
            out[n] = {'kind': 'parquet', 'size': size}
            continue
        try:
            with open(p, encoding='utf-8') as f:
                out[n] = {'kind': 'text', 'text': f.read()[:20000], 'size': size}
        except Exception:
            out[n] = {'kind': 'binary', 'size': size}
    return out

def _fmt(e):
    if isinstance(e, SyntaxError):
        text = ''.join(traceback.format_exception_only(type(e), e))
        return {'type': type(e).__name__, 'msg': str(e.msg), 'line': e.lineno, 'text': text}
    frames = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == SRC]
    lines = ['Traceback (most recent call last):\n']
    for f in frames:
        lines.append(f'  File "{SRC}", line {f.lineno}, in {f.name}\n')
        if f.line:
            lines.append(f'    {f.line.strip()}\n')
    lines += traceback.format_exception_only(type(e), e)
    return {'type': type(e).__name__, 'msg': str(e), 'line': frames[-1].lineno if frames else None, 'text': ''.join(lines)}

def _exec(code, stdin='', files=None, keep_dir=False, echo=True):
    if not keep_dir:
        _reset(files)
    linecache.cache[SRC] = (len(code), None, code.splitlines(True), SRC)
    ns = {'__name__': '__main__', '__builtins__': __builtins__}
    buf = io.StringIO()
    feed = iter(stdin.split('\n')) if stdin else iter(())
    def _input(prompt=''):
        if echo:
            buf.write(str(prompt))
        try:
            v = next(feed)
        except StopIteration:
            raise EOFError('EOF when reading a line')
        if echo:
            buf.write(v + '\n')
        return v
    ns['input'] = _input
    err = None
    with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf):
        try:
            exec(compile(code, SRC, 'exec'), ns)
        except SystemExit:
            pass
        except BaseException as e:
            err = _fmt(e)
    if err:
        err = {k: (v.replace('[Errno 44]', '[Errno 2]') if isinstance(v, str) else v) for k, v in err.items()}
    return ns, buf.getvalue().replace('[Errno 44]', '[Errno 2]'), err

def run(code, stdin='', files=None):
    ns, out, err = _exec(code, stdin, files)
    return json.dumps({'out': out, 'err': err, 'files': _snapshot()})

# ---------- checking ----------
def _same(a, b):
    if isinstance(a, bool) or isinstance(b, bool):
        return type(a) is type(b) and a == b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return math.isclose(a, b, rel_tol=1e-9, abs_tol=1e-9)
    if type(a) is not type(b):
        return False
    if isinstance(a, (list, tuple)):
        return len(a) == len(b) and all(_same(x, y) for x, y in zip(a, b))
    if isinstance(a, dict):
        return a.keys() == b.keys() and all(_same(a[k], b[k]) for k in a)
    try:
        import pandas as pd
        if isinstance(a, (pd.DataFrame, pd.Series)):
            return a.equals(b)
    except Exception:
        pass
    return a == b

def _r(v, n=300):
    s = repr(v)
    return s if len(s) <= n else s[:n] + '…'

def _norm_out(s):
    return '\n'.join(l.rstrip() for l in s.replace('\r\n', '\n').strip('\n').split('\n'))

def _call(ns, fn, args):
    f = ns.get(fn)
    if f is None:
        return None, {'type': 'NameError', 'msg': f"name '{fn}' is not defined", 'text': f"NameError: name '{fn}' is not defined"}
    buf = io.StringIO()
    try:
        with contextlib.redirect_stdout(buf):
            v = eval(f'__f({args})', {'__f': f})
        return v, None
    except BaseException as e:
        return None, _fmt(e)

def check(code, answer, spec_json):
    spec = json.loads(spec_json)
    kind = spec.get('kind', 'out')
    checks = []
    files = spec.get('files') or {}
    stdins = spec.get('stdin') or ['']
    # 1. does it run?
    uns, uout, uerr = _exec(code, stdins[0], files, echo=False)
    first_files = _snapshot()
    if uerr:
        checks.append({'ok': False, 'label': 'Code runs without an error', 'detail': uerr['text'].strip()})
        return json.dumps({'checks': checks, 'out': uout, 'err': uerr, 'files': first_files})
    checks.append({'ok': True, 'label': 'Code runs without an error'})

    if kind == 'func':
        fn = spec['fn']
        ans_ns, _, aerr = _exec(answer, stdins[0], files, echo=False)
        if aerr:
            checks.append({'ok': False, 'label': 'Model answer failed', 'detail': aerr['text']})
        elif fn not in uns or not callable(uns[fn]):
            checks.append({'ok': False, 'label': f'Defines a function called {fn}()', 'detail': f"No function named {fn} was found. Check the spelling after def."})
        else:
            checks.append({'ok': True, 'label': f'Defines a function called {fn}()'})
            bad = None
            for i, args in enumerate(spec['cases']):
                exp, xerr = _call(ans_ns, fn, args)
                got, gerr = _call(uns, fn, args)
                label = f'{fn}({args})'
                if xerr:
                    if not gerr or gerr['type'] != xerr['type']:
                        bad = {'ok': False, 'label': f'Test {i+1}: {label}', 'detail': f"Expected it to raise {xerr['type']}: {xerr['msg']}\nYours: " + (f"raised {gerr['type']}: {gerr['msg']}" if gerr else f"returned {_r(got)}")}
                        break
                    continue
                if gerr:
                    bad = {'ok': False, 'label': f'Test {i+1}: {label}', 'detail': f"Your function raised {gerr['type']}: {gerr['msg']}\nExpected it to return {_r(exp)}"}
                    break
                if not _same(got, exp):
                    bad = {'ok': False, 'label': f'Test {i+1}: {label}', 'detail': f'Expected: {_r(exp)}\nYours:    {_r(got)}' + ('\n(Your function returned None: did you forget return?)' if got is None else '')}
                    break
            if bad:
                checks.append(bad)
            else:
                checks.append({'ok': True, 'label': f"Passes all {len(spec['cases'])} test cases"})

    if kind in ('out', 'file'):
        bad = None
        for i, sin in enumerate(stdins):
            _, aout, aerr = _exec(answer, sin, files, echo=False)
            afiles = _snapshot()
            _, gout, gerr = _exec(code, sin, files, echo=False)
            gfiles = _snapshot()
            tag = (' (input: ' + ', '.join(sin.split(chr(10))) + ')') if sin else ''
            if aerr or gerr:
                if spec.get('allow_error') and aerr and gerr and aerr['type'] == gerr['type'] and _norm_out(aout) == _norm_out(gout):
                    continue
                if spec.get('allow_error') and aerr:
                    bad = {'ok': False, 'label': f'Stops with {aerr["type"]}{tag}', 'detail': f'Expected the program to raise {aerr["type"]}: {aerr["msg"]}\nYours: ' + (f'raised {gerr["type"]}: {gerr["msg"]}' if gerr else 'did not raise an error') + (f'\n\nExpected output before the error:\n{_norm_out(aout)}\n\nYour output:\n{_norm_out(gout)}' if _norm_out(aout) != _norm_out(gout) else '')}
                    break
                bad = {'ok': False, 'label': f'Run {i+1}{tag}', 'detail': gerr['text'].strip() if gerr else 'Model answer failed: ' + aerr['text']}
                break
            if spec.get('compare_out', kind == 'out') and _norm_out(gout) != _norm_out(aout):
                bad = {'ok': False, 'label': f'Output matches{tag}', 'detail': f'Expected output:\n{_norm_out(aout)}\n\nYour output:\n{_norm_out(gout)}'}
                break
            for fname in spec.get('outfiles', []):
                a, g = afiles.get(fname), gfiles.get(fname)
                if g is None:
                    bad = {'ok': False, 'label': f'Creates {fname}', 'detail': f'{fname} was not created.'}
                    break
                if a and a.get('kind') == 'text' and _norm_out(a['text']) != _norm_out(g.get('text', '')):
                    bad = {'ok': False, 'label': f'{fname} has the right content{tag}', 'detail': f"Expected {fname}:\n{_norm_out(a['text'])}\n\nYour {fname}:\n{_norm_out(g.get('text', ''))}"}
                    break
            if bad:
                break
        if bad:
            checks.append(bad)
        else:
            what = []
            if spec.get('compare_out', kind == 'out'): what.append('output')
            if spec.get('outfiles'): what.append(', '.join(spec['outfiles']))
            checks.append({'ok': True, 'label': ('Matches the expected ' + ' and '.join(what)) + (f' for all {len(stdins)} inputs' if len(stdins) > 1 else '')})

    if spec.get('extra'):
        # extra Python assertions run in the user's namespace: list of [label, expression]
        for label, expr in spec['extra']:
            try:
                ok = bool(eval(expr, dict(uns)))
            except BaseException as e:
                ok = False
            checks.append({'ok': ok, 'label': label})
    return json.dumps({'checks': checks, 'out': uout, 'err': None, 'files': first_files})
`;

let py = null;
async function init() {
  py = await loadPyodide({ indexURL: 'pyodide/' });
  py.runPython(HARNESS);
  return { version: py.version };
}
const call = (name, ...args) => py.globals.get(name)(...args);

self.onmessage = async ({ data }) => {
  const { id, op } = data;
  try {
    let res;
    if (op === 'init') res = await init();
    else if (op === 'load') {               // packages needed by this code (pandas, pyarrow…)
      const needed = [];
      if (/\bimport\s+pandas|\bfrom\s+pandas/.test(data.code)) needed.push('pandas');
      if (/parquet/i.test(data.code) || /pyarrow/.test(data.code)) needed.push('pyarrow');
      if (/\bimport\s+numpy|\bfrom\s+numpy/.test(data.code)) needed.push('numpy');
      if (needed.length) await py.loadPackage(needed, { checkIntegrity: false });
      res = { loaded: needed };
    }
    else if (op === 'run') res = JSON.parse(call('run', data.code, data.stdin || '', py.toPy(data.files || {})));
    else if (op === 'check') res = JSON.parse(call('check', data.code, data.answer, JSON.stringify(data.spec)));
    self.postMessage({ id, ok: true, res });
  } catch (e) {
    self.postMessage({ id, ok: false, error: String(e && e.message || e) });
  }
};
