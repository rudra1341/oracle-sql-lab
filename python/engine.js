// Talks to the Python worker. Restarts it when code runs too long (an infinite loop cannot be stopped any other way).
const LIMIT = 6000;
let w = null, ready = null, n = 0;
const pending = new Map();
let onState = () => {};
export const setStateListener = f => { onState = f; };

function start() {
  w = new Worker('py.worker.js');
  w.onmessage = ({ data }) => { const p = pending.get(data.id); if (p) { pending.delete(data.id); clearTimeout(p.t); data.ok ? p.res(data.res) : p.rej(new Error(data.error)); } };
  w.onerror = e => { onState('err', 'Python failed to start'); };
  ready = send('init', {}, 120000).then(r => { onState('on', 'Python 3.12 ready'); return r; },
    e => { onState('err', 'Python failed to load. Reload the page.'); throw e; });
}
function send(op, data, limit = LIMIT) {
  return new Promise((res, rej) => {
    const id = ++n;
    const t = setTimeout(() => {
      pending.delete(id);
      // runaway code: throw the worker away and start a fresh one
      w.terminate(); pending.forEach(p => { clearTimeout(p.t); p.rej(new Error('restart')); }); pending.clear();
      onState('wait', 'Restarting Python…'); start();
      rej(Object.assign(new Error('timeout'), { timeout: true }));
    }, limit);
    pending.set(id, { res, rej, t });
    w.postMessage({ id, op, ...data });
  });
}
export function boot() { if (!w) start(); return ready; }

async function prep(code) {
  await ready;
  if (/\b(pandas|numpy|parquet|pyarrow)\b/.test(code)) {
    onState('wait', 'Loading pandas (first time takes a few seconds)…');
    await send('load', { code }, 90000);
    onState('on', 'Python 3.12 ready');
  }
}
export async function run(code, stdin = '', files = {}) {
  await prep(code);
  return send('run', { code, stdin, files });
}
export async function check(code, answer, spec) {
  await prep(code + '\n' + answer);
  const many = (spec.stdin || ['']).length + (spec.cases || []).length;
  return send('check', { code, answer, spec }, LIMIT + many * 1500);
}
