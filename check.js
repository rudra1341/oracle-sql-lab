import { runScript, lastResult, norm } from './ora.js';

const key = row => row.map(norm).join('␟');

// q.alts: other wordings of the task that are also accepted (e.g. name with or without a space)
export async function check(db, q, userSql) {
  const first = await checkOne(db, q, q.answer, userSql);
  if (first.pass || !q.alts) return first;
  for (const alt of q.alts) { const r = await checkOne(db, q, alt, userSql); if (r.pass) { r.altUsed = true; return r; } }
  return first;
}
async function checkOne(db, q, answer, userSql) {
  const exp = await runScript(db, answer);
  const expRes = lastResult(exp);
  if (exp.error || !expRes) return { pass: false, checks: [{ ok: false, label: 'Could not build the expected answer', fix: q.needs || (exp.error ? exp.error.ora : 'no result') }] };
  const run = await runScript(db, userSql);
  const res = lastResult(run);
  const checks = [];
  if (run.error) {
    checks.push({ ok: false, label: 'Query runs without error', fix: `${run.error.ora}. Fix that first, then check again.` });
    return { pass: false, checks, run };
  }
  checks.push({ ok: true, label: 'Query runs without error' });
  if (!res) { checks.push({ ok: false, label: 'Returns a result table', fix: 'End with a SELECT statement.' }); return { pass: false, checks, run }; }

  for (const [re, msg] of (q.must || [])) if (!re.test(userSql)) checks.push({ ok: false, label: 'Uses the required technique', fix: msg });
  for (const [re, msg] of (q.mustNot || [])) if (re.test(userSql)) checks.push({ ok: false, label: 'Follows the question’s rule', fix: msg });

  const nc = expRes.columns.length;
  const colOk = res.columns.length === nc;
  checks.push({ ok: colOk, label: `Shows ${nc} column${nc > 1 ? 's' : ''}`, fix: colOk ? '' : `You show ${res.columns.length}. Expected: ${q.cols || expRes.columns.join(', ')}.` });

  if (q.alias) for (const a of q.alias) {
    const ok = res.columns.includes(a);
    checks.push({ ok, label: `Column named ${a}`, fix: ok ? '' : (/\s/.test(a) ? `Use AS "${a}" (double quotes, exact spelling).` : `Add AS ${a.toLowerCase()} after that expression.`) });
  }

  const er = expRes.rows.length, ur = res.rows.length;
  const rowsOk = er === ur;
  checks.push({ ok: rowsOk, label: `Returns ${er} row${er === 1 ? '' : 's'}`, fix: rowsOk ? '' : (ur > er ? `You return ${ur}. A filter is missing or too loose (check AND/OR brackets, DISTINCT).` : `You return ${ur}. A filter is too strict (check =, LIKE pattern, BETWEEN order, case of text).`) });

  let valsOk = false;
  if (colOk && ur > 0) {
    const a = expRes.rows.map(key), b = res.rows.map(key);
    const bag = new Map(); a.forEach(k => bag.set(k, (bag.get(k) || 0) + 1));
    let match = 0; b.forEach(k => { const c = bag.get(k); if (c) { bag.set(k, c - 1); match++; } });
    valsOk = rowsOk && match === a.length;
    checks.push({ ok: valsOk, label: 'Row values match', fix: valsOk ? '' : `${match} of your ${ur} rows match. Check the column order (${q.cols || expRes.columns.join(', ')}) and which rows the WHERE keeps.` });
    if (q.ordered && valsOk) {
      let ordOk;
      if (q.sortKeys) {   // ties allowed: only check the rows are sorted by these columns
        const cmp = (x, y) => { const nx = Number(x), ny = Number(y); return (!isNaN(nx) && !isNaN(ny) && x !== null && y !== null) ? nx - ny : String(x).localeCompare(String(y)); };
        ordOk = res.rows.every((r, i) => {
          if (i === 0) return true; const p = res.rows[i - 1];
          for (const [c, dir] of q.sortKeys) { const d = cmp(p[c], r[c]) * (dir === 'desc' ? -1 : 1); if (d < 0) return true; if (d > 0) return false; }
          return true;
        });
      } else ordOk = a.every((k, i) => k === b[i]);
      checks.push({ ok: ordOk, label: 'Rows are in the right order', fix: ordOk ? '' : 'The rows are right, but the order isn’t. Check the ORDER BY columns and ASC/DESC.' });
    }
  }
  return { pass: checks.every(c => c.ok), checks, run, expRes };
}
