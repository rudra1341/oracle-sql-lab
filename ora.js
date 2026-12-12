// Oracle SQL -> PostgreSQL rewriter and runner for the practice sandbox.
export class OraError extends Error {
  constructor(ora, detail) { super(ora); this.ora = ora; this.detail = detail || ''; }
}

// ---------- masking string literals, quoted identifiers and comments ----------
function mask(sql) {
  const lits = []; let out = ''; let i = 0;
  while (i < sql.length) {
    const c = sql[i], n = sql[i + 1];
    if (c === '-' && n === '-') { while (i < sql.length && sql[i] !== '\n') i++; out += ' '; continue; }
    if (c === '/' && n === '*') { const e = sql.indexOf('*/', i + 2); i = e < 0 ? sql.length : e + 2; out += ' '; continue; }
    if (c === "'" || c === '"') {
      let j = i + 1;
      while (j < sql.length) { if (sql[j] === c) { if (sql[j + 1] === c) { j += 2; continue; } break; } j++; }
      if (j >= sql.length) throw new OraError('ORA-01756: quoted string not properly terminated');
      lits.push(sql.slice(i, j + 1)); out += '\u0001' + (lits.length - 1) + '\u0001'; i = j + 1; continue;
    }
    out += c; i++;
  }
  return { text: out, lits };
}
const unmask = (t, lits) => t.replace(/\u0001(\d+)\u0001/g, (_, k) => lits[+k]);

function matchParen(t, open) {
  let d = 0;
  for (let i = open; i < t.length; i++) {
    if (t[i] === '(') d++;
    else if (t[i] === ')') { d--; if (d === 0) return i; }
  }
  throw new OraError('ORA-00907: missing right parenthesis');
}
function splitArgs(s) {
  const out = []; let d = 0, start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(') d++; else if (c === ')') d--;
    else if (c === ',' && d === 0) { out.push(s.slice(start, i).trim()); start = i + 1; }
  }
  out.push(s.slice(start).trim());
  return out.filter((a, i, arr) => !(arr.length === 1 && a === ''));
}
// replace calls NAME(args) innermost-first using fn(args, text, start, end) -> replacement
function replaceCalls(t, name, fn) {
  const re = new RegExp('\\b' + name + '\\s*\\(', 'gi');
  for (let guard = 0; guard < 200; guard++) {
    let m, last = null; re.lastIndex = 0;
    while ((m = re.exec(t))) { if (!/[\w.]/.test(t[m.index - 1] || '')) last = m; }
    if (!last) return t;
    const open = last.index + last[0].length - 1, close = matchParen(t, open);
    const rep = fn(splitArgs(t.slice(open + 1, close)), t, last.index, close + 1);
    t = t.slice(0, last.index) + rep.text + t.slice(rep.end ?? close + 1);
  }
  return t;
}

const AGG = 'MAX|MIN|SUM|AVG|COUNT';
// Oracle allows MAX(COUNT(*)) ... GROUP BY: wrap it in a derived table
function rewriteNestedAgg(t) {
  const re = new RegExp('\\bSELECT\\s+(' + AGG + ')\\s*\\(\\s*(' + AGG + ')\\s*\\(', 'i');
  for (let guard = 0; guard < 20; guard++) {
    const m = re.exec(t); if (!m) return t;
    const selStart = m.index, afterSel = selStart + m[0].indexOf(m[1]);
    // end of this query block: first unmatched ')' or end
    let d = 0, end = t.length;
    for (let i = selStart; i < t.length; i++) { if (t[i] === '(') d++; else if (t[i] === ')') { if (d === 0) { end = i; break; } d--; } }
    const block = t.slice(afterSel, end);
    const outerOpen = block.indexOf('('), outerClose = matchParen(block, outerOpen);
    const inner = block.slice(outerOpen + 1, outerClose).trim();
    const rest = block.slice(outerClose + 1);
    const fm = /^\s*((?:AS\s+)?(?!FROM\b)\w+)?\s*\bFROM\b/i.exec(rest);
    if (!fm) return t;
    const alias = fm[1] ? ' ' + fm[1] : '';
    const tail = rest.slice(fm[0].length - 4);
    const rep = `${m[1]}(__x)${alias} FROM (SELECT ${inner} AS __x ${tail}) __n`;
    t = t.slice(0, afterSel) + rep + t.slice(end);
  }
  return t;
}

// ROWNUM: Oracle numbers rows as they are fetched, before ORDER BY
function rewriteRownum(t, notes) {
  if (!/\bROWNUM\b/i.test(t)) return t;
  // depth-0 view of the statement
  const depth = []; let d = 0;
  for (let i = 0; i < t.length; i++) { if (t[i] === '(') d++; depth[i] = d; if (t[i] === ')') d--; }
  const re = /(\bWHERE\s+|\bAND\s+)ROWNUM\s*(<=|<|=|>=|>)\s*(\d+)(\s+AND\b)?/gi;
  let m, hit = null;
  while ((m = re.exec(t))) if (depth[m.index] === 0) hit = m;
  if (!hit) return t;     // ROWNUM only in the SELECT list: numbered later with ROW_NUMBER()
  const op = hit[2], n = +hit[3];
  let lim = op === '<=' ? n : op === '<' ? n - 1 : op === '=' ? (n === 1 ? 1 : 0) : op === '>=' ? (n <= 1 ? null : 0) : 0;
  if (lim === 0) {   // e.g. ROWNUM = 2 or ROWNUM > 1: no row can ever qualify
    return t.slice(0, hit.index) + hit[1] + '1 = 0' + (hit[4] || '') + t.slice(hit.index + hit[0].length);
  }
  let rep;
  if (/^WHERE/i.test(hit[1])) rep = hit[4] ? 'WHERE ' : '';
  else rep = hit[4] ? 'AND ' : '';
  let q = t.slice(0, hit.index) + rep + t.slice(hit.index + hit[0].length);
  q = q.replace(/\bWHERE\s*$/i, '');
  if (lim === null) return q;
  // ORDER BY at depth 0 in the same block runs AFTER rownum in Oracle
  const d2 = []; d = 0;
  for (let i = 0; i < q.length; i++) { if (q[i] === '(') d++; d2[i] = d; if (q[i] === ')') d--; }
  const ob = /\bORDER\s+BY\b/gi; let om, obAt = -1;
  while ((om = ob.exec(q))) if (d2[om.index] === 0) obAt = om.index;
  if (obAt >= 0) {
    notes.push('ROWNUM is applied before ORDER BY at the same level: Oracle picks the rows first, then sorts only those rows.');
    const order = q.slice(obAt).replace(/\b\w+\./g, '');
    notes.__fallback = [`SELECT * FROM (${q.slice(0, obAt)} LIMIT ${lim}) __r ${order}`, `${q} LIMIT ${lim}`];
    return `SELECT * FROM (${q.slice(0, obAt)} LIMIT ${lim}) __r ${order}`;
  }
  return `${q} LIMIT ${lim}`;
}

// Oracle 11g rejects a SELECT alias inside GROUP BY
function checkGroupByAlias(t) {
  let d = 0, sel = -1, from = -1, gb = -1, end = t.length;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === '(') { d++; continue; } if (c === ')') { d--; continue; }
    if (d !== 0 || /\w/.test(t[i - 1] || '')) continue;
    const rest = t.slice(i, i + 12);
    if (sel < 0 && /^SELECT\b/i.test(rest)) sel = i + 6;
    else if (sel >= 0 && from < 0 && /^FROM\b/i.test(rest)) from = i;
    else if (from >= 0 && gb < 0 && /^GROUP\s+BY\b/i.test(t.slice(i, i + 20))) gb = i + /^GROUP\s+BY/i.exec(t.slice(i))[0].length;
    else if (gb >= 0 && /^(HAVING|ORDER|UNION|INTERSECT|EXCEPT|MINUS|FETCH)\b/i.test(rest)) { end = i; break; }
  }
  if (sel < 0 || from < 0 || gb < 0) return;
  const aliases = {};
  for (const it of splitArgs(t.slice(sel, from).replace(/^\s*(DISTINCT|ALL)\b/i, ''))) {
    const a = /^(.*?)\s+(?:AS\s+)?([A-Za-z_]\w*)\s*$/is.exec(it.trim());
    if (a && !/[|+\-*\/,(=<>]$/.test(a[1].trim()) && !/^(END|AND|OR)$/i.test(a[2])) aliases[a[2].toLowerCase()] = a[1].trim().replace(/^\w+\./, '').toLowerCase();
  }
  for (const g of splitArgs(t.slice(gb, end))) {
    const x = g.trim().toLowerCase();
    if (/^\w+$/.test(x) && aliases[x] !== undefined && aliases[x] !== x)
      throw new OraError(`ORA-00904: "${x.toUpperCase()}": invalid identifier`, 'Oracle runs GROUP BY before SELECT, so a SELECT alias does not exist yet there. Repeat the expression in GROUP BY.');
  }
}

// apply the ROWNUM filter rewrite inside every (SELECT …) block, innermost first, then at the top level
function rownumAll(t, notes) {
  if (!/\bROWNUM\b/i.test(t)) return t;
  let out = '', i = 0;
  while (i < t.length) {
    if (t[i] === '(' && /^\(\s*(SELECT|WITH)\b/i.test(t.slice(i, i + 12))) {
      const close = matchParen(t, i);
      out += '(' + rownumAll(t.slice(i + 1, close), notes) + ')'; i = close + 1;
    } else { out += t[i]; i++; }
  }
  return rewriteRownum(out, notes);
}

// Functions people bring from other databases, with the Oracle 11g way (also used by the engine to reject them)
export const ORA_FUNCS = ['SUBSTR','INSTR','LENGTH','UPPER','LOWER','INITCAP','TRIM','LTRIM','RTRIM','LPAD','RPAD','REPLACE','CONCAT','NVL','NVL2','NULLIF','COALESCE','DECODE',
  'ROUND','TRUNC','CEIL','FLOOR','MOD','ABS','POWER','SQRT','SIGN','ADD_MONTHS','MONTHS_BETWEEN','LAST_DAY','NEXT_DAY','TO_CHAR','TO_DATE','TO_NUMBER','EXTRACT','COUNT','SUM','AVG',
  'MIN','MAX','LISTAGG','RANK','DENSE_RANK','ROW_NUMBER','LAG','LEAD','REGEXP_LIKE','REGEXP_SUBSTR','REGEXP_REPLACE','REGEXP_INSTR','REGEXP_COUNT','GREATEST','LEAST','CAST','ASCII','CHR','TRANSLATE','NTILE','STDDEV','VARIANCE'];
export const NOT_ORACLE = {
  NOW: 'SYSDATE', GETDATE: 'SYSDATE', CURDATE: 'SYSDATE', CURRENT_DATE_TIME: 'SYSDATE',
  SUBSTRING: 'SUBSTR(text, start, length)', LEN: 'LENGTH(text)', CHAR_LENGTH: 'LENGTH(text)',
  IFNULL: 'NVL(value, replacement)', ISNULL: 'NVL(value, replacement)',
  STRING_AGG: "LISTAGG(col, ', ') WITHIN GROUP (ORDER BY col)", GROUP_CONCAT: "LISTAGG(col, ', ') WITHIN GROUP (ORDER BY col)", ARRAY_AGG: "LISTAGG(col, ', ') WITHIN GROUP (ORDER BY col)",
  DATEDIFF: 'date1 - date2 (days) or MONTHS_BETWEEN(date1, date2)', DATEADD: 'date + n (days) or ADD_MONTHS(date, n)', DATE_ADD: 'date + n (days) or ADD_MONTHS(date, n)', DATE_SUB: 'date - n (days) or ADD_MONTHS(date, -n)',
  DATE_FORMAT: "TO_CHAR(date, 'DD-MM-YYYY')", FORMAT: "TO_CHAR(value, 'format')", STR_TO_DATE: "TO_DATE(text, 'DD-MM-YYYY')",
  CHARINDEX: 'INSTR(text, search)', STRPOS: 'INSTR(text, search)', POSITION: 'INSTR(text, search)', LOCATE: 'INSTR(text, search)',
  IIF: 'CASE WHEN … THEN … ELSE … END', IF: 'CASE WHEN … THEN … ELSE … END',
  YEAR: "EXTRACT(YEAR FROM date) or TO_CHAR(date, 'YYYY')", MONTH: "EXTRACT(MONTH FROM date) or TO_CHAR(date, 'MM')", DAY: "EXTRACT(DAY FROM date) or TO_CHAR(date, 'DD')",
  DATEPART: 'EXTRACT(YEAR FROM date)', DATE_PART: 'EXTRACT(YEAR FROM date)', DATE_TRUNC: "TRUNC(date, 'MM')", DATE: 'TRUNC(date) or TO_DATE(text, format)',
  CEILING: 'CEIL(n)', LEFT: 'SUBSTR(text, 1, n)', RIGHT: 'SUBSTR(text, -n)', CONCAT_WS: 'a || \', \' || b', SPLIT_PART: 'SUBSTR with INSTR', BTRIM: 'TRIM(text)',
  RAND: 'DBMS_RANDOM.VALUE', RANDOM: 'DBMS_RANDOM.VALUE', TRUNCATE: 'TRUNC(n, d)',
};

function guard11g(t) {
  if (/^\s*SELECT\s+(DISTINCT\s+)?FROM\b/i.test(t)) throw new OraError('ORA-00936: missing expression');
  if (/^\s*SELECT\b/i.test(t) && !/\bFROM\b/i.test(blank(t))) throw new OraError('ORA-00923: FROM keyword not found where expected');
  if (/\bLIMIT\s+\d/i.test(t)) throw new OraError('ORA-00933: SQL command not properly ended', 'LIMIT is not Oracle. In 11g use ROWNUM: WHERE ROWNUM <= 3 (sort in a subquery first if you need the top rows).');
  if (/^\s*SELECT\s+(DISTINCT\s+)?TOP\s+\d/i.test(t)) throw new OraError('ORA-00923: FROM keyword not found where expected', 'TOP n is not Oracle. Use WHERE ROWNUM <= n (sort in a subquery first).');
  if (/\bILIKE\b/i.test(t)) throw new OraError('ORA-00920: invalid relational operator', "ILIKE is not Oracle. For a match that ignores capitals use UPPER(col) LIKE 'A%'.");
  if (/::/.test(t)) throw new OraError('ORA-00911: invalid character', ':: is not Oracle. Convert with CAST(x AS NUMBER), TO_NUMBER(x), TO_CHAR(x) or TO_DATE(x, format).');
  const b = /\b(TRUE|FALSE)\b/i.exec(t);
  if (b) throw new OraError(`ORA-00904: "${b[1].toUpperCase()}": invalid identifier`, "Oracle SQL 11g has no TRUE / FALSE values. Use 1 / 0 or 'Y' / 'N', and write real conditions like salary > 0.");
  const ddl = /^\s*(CREATE|ALTER)\b/i.test(t);
  for (const m of t.matchAll(/(^|[^.\w])([A-Za-z_]+)\s*\(/g)) {
    const f = m[2].toUpperCase();
    if (!NOT_ORACLE[f] || (ddl && f === 'DATE')) continue;
    if ((f === 'LEFT' || f === 'RIGHT') && /\bJOIN\s*$/i.test(t.slice(0, m.index + m[1].length + m[2].length + 6))) continue;
    throw new OraError(`ORA-00904: "${f}": invalid identifier`, `${f}( ) is not an Oracle function. In Oracle 11g use ${NOT_ORACLE[f]}.`);
  }
}

// ---------- old-style outer joins:  FROM a x, b y WHERE x.id = y.id(+)  ->  FROM a x LEFT JOIN b y ON x.id = y.id ----------
function blank(t) { let d = 0, o = ''; for (const c of t) { if (c === '(') { o += d ? ' ' : c; d++; } else if (c === ')') { d = Math.max(0, d - 1); o += d ? ' ' : c; } else o += d ? ' ' : c; } return o; }
function splitTopBy(s, re) { // split at top-level matches of re (global), keeping BETWEEN … AND together
  const f = blank(s), out = []; let st = 0, m, skip = false;
  re.lastIndex = 0;
  while ((m = re.exec(f))) {
    if (/\bBETWEEN\b/i.test(f.slice(st, m.index)) && !skip) { skip = true; continue; }
    skip = false; out.push(s.slice(st, m.index).trim()); st = m.index + m[0].length;
  }
  out.push(s.slice(st).trim()); return out.filter(Boolean);
}
function plusJoins(t) {
  t = t.replace(/\(\s*\+\s*\)/g, '\u0002');
  const f = blank(t);
  if ((f.match(/\u0002/g) || []).length !== (t.match(/\u0002/g) || []).length) return t.replace(/\u0002/g, '(+)');
  const mF = /\bFROM\b/i.exec(f), mW = /\bWHERE\b/i.exec(f);
  if (!mF || !mW || mW.index < mF.index) throw new OraError('ORA-00933: SQL command not properly ended');
  const after = /\b(GROUP\s+BY|HAVING|ORDER\s+BY|UNION|MINUS|INTERSECT|CONNECT\s+BY|START\s+WITH)\b/i.exec(f.slice(mW.index + 5));
  const wEnd = after ? mW.index + 5 + after.index : t.length;
  const fromTxt = t.slice(mF.index + 4, mW.index), whereTxt = t.slice(mW.index + 5, wEnd);
  if (/\bJOIN\b/i.test(blank(fromTxt))) throw new OraError('ORA-25156: old style outer join (+) cannot be used with ANSI joins');
  if (/\bOR\b/i.test(blank(whereTxt)) || /\bIN\s*\([^)]*\u0002|\u0002[^,()]*\bIN\s*\(/i.test(whereTxt)) throw new OraError('ORA-01719: outer join operator (+) not allowed in operand of OR or IN');
  const items = splitTopBy(fromTxt, /,/g).map(x => { const w = x.trim().split(/\s+/); return { text: x.trim(), alias: w[w.length - 1].toLowerCase() }; });
  const groups = {}, rest = [];
  for (const c of splitTopBy(whereTxt, /\bAND\b/gi)) {
    if (!c.includes('\u0002')) { rest.push(c); continue; }
    const outs = new Set([...c.matchAll(/(\w+)\.\w+\s*\u0002/g)].map(x => x[1].toLowerCase()));
    if (outs.size !== 1) throw new OraError(outs.size ? 'ORA-01468: a predicate may reference only one outer-joined table' : 'ORA-00904: invalid identifier');
    const a = [...outs][0];
    if (!items.some(i => i.alias === a)) throw new OraError(`ORA-00904: "${a.toUpperCase()}": invalid identifier`);
    (groups[a] ||= []).push(c.replace(/\s*\u0002/g, ''));
  }
  const keep = items.filter(i => !groups[i.alias]), outer = items.filter(i => groups[i.alias]);
  if (!keep.length) throw new OraError('ORA-01416: two tables cannot be outer-joined to each other');
  const from = keep.map(i => i.text).join(' CROSS JOIN ') + outer.map(o => ` LEFT JOIN ${o.text} ON ${groups[o.alias].join(' AND ')}`).join('');
  return t.slice(0, mF.index) + 'FROM ' + from + ' ' + (rest.length ? 'WHERE ' + rest.join(' AND ') + ' ' : '') + t.slice(wEnd);
}

// 11g default NLS_DATE_FORMAT is DD-MON-RR: a date column compared with other text fails with ORA-01861
const MONS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
function dateLiterals(t, lits, dateCols) {
  if (!dateCols || !dateCols.size) return;
  const re = /(?:\b\w+\.)?(\w+)\s*(?:=|<>|!=|<=|>=|<|>|\bBETWEEN\b|\bIN\s*\()\s*((?:\u0001\d+\u0001(?:\s*(?:,|\bAND\b)\s*)?)+)/gi; let m;
  while ((m = re.exec(t))) {
    if (!dateCols.has(m[1].toLowerCase())) continue;
    const before = t.slice(0, m.index);
    if (/\bDATE\s*$/i.test(before)) continue;
    for (const k of m[2].matchAll(/\u0001(\d+)\u0001/g)) {
      const q = lits[+k[1]]; if (q[0] !== "'") continue;
      const v = q.slice(1, -1).trim();
      const d = /^(\d{1,2})-([A-Za-z]{3})-(\d{2}|\d{4})$/.exec(v);
      if (!d) throw new OraError('ORA-01861: literal does not match format string', `With the 11g default date format (DD-MON-RR), compare dates with TO_DATE('${v}', 'format') or a value like '15-JAN-2010'.`);
      const mi = MONS.indexOf(d[2].toUpperCase());
      if (mi < 0) throw new OraError('ORA-01843: not a valid month');
      let y = +d[3]; if (d[3].length === 2) y += y < 50 ? 2000 : 1900;   // RR rule
      lits[+k[1]] = `'${y}-${String(mi + 1).padStart(2, '0')}-${d[1].padStart(2, '0')}'`;
    }
  }
}

// PostgreSQL reports every syntax slip the same way; Oracle 11g uses a more specific code depending on what it expected
function oraSyntax(stmt, err) {
  let m; try { m = mask(stmt); } catch (_) { return err; }
  const t = m.text.replace(/;\s*$/, ''), up = t.toUpperCase();
  const near = ((/syntax error at or near "([^"]*)"/i.exec(err.detail || '') || [])[1] || '').toUpperCase();
  const o = (t.match(/\(/g) || []).length, c = (t.match(/\)/g) || []).length;
  const set = code => ({ ...err, ora: code });
  if (o > c) return set('ORA-00907: missing right parenthesis');
  if (/\b(ORDER|GROUP)\s+(?!BY\b)\w/i.test(t)) return set('ORA-00924: missing BY keyword');
  if ((up.match(/\bCASE\b/g) || []).length > (up.match(/\bEND\b/g) || []).length) return set('ORA-00905: missing keyword');
  const j = /\b(CROSS\s+|NATURAL\s+)?JOIN\s+\w+(?:\s+(?!ON\b|USING\b)\w+)?\s*(WHERE\b|JOIN\b|INNER\b|LEFT\b|RIGHT\b|FULL\b|GROUP\b|ORDER\b|$)/i.exec(t);
  if (j && !j[1]) return set('ORA-00905: missing keyword');
  if (/\b(BY|WHERE|AND|OR|SELECT|HAVING|ON|WHEN|THEN|ELSE|BETWEEN|LIKE|IN|NOT)\s*(,|\)|\bASC\b|\bDESC\b|\bFROM\b|\bWHERE\b|\bAND\b|\bOR\b|\bORDER\b|\bGROUP\b|\bHAVING\b|\bTHEN\b|\bEND\b|$)/i.test(t)
    || /(=|<>|!=|<=|>=|<|>|\+|-|\/|\|\||,)\s*(\bASC\b|\bDESC\b|\bFROM\b|\bWHERE\b|\bAND\b|\bOR\b|\bORDER\b|\bGROUP\b|\bHAVING\b|\)|$)/i.test(t)
    || /\b(IN|VALUES)\s*\(\s*\)/i.test(t)) return set('ORA-00936: missing expression');
  if (/^\s*SELECT\b/i.test(t) && near && near !== 'FROM') {
    const f = blank(t), from = f.search(/\bFROM\b/i);
    const at = f.search(new RegExp('\\b' + near.replace(/[^\w]/g, '\\$&') + '\\b', 'i'));
    if (from < 0 || (at >= 0 && at < from)) return set('ORA-00923: FROM keyword not found where expected');
  }
  if (c > o) return set('ORA-00933: SQL command not properly ended');
  return err;
}
export function rewrite(sql, notes = []) {
  const { text, lits } = mask(sql);
  let t = text;
  // Oracle stores unquoted names in CAPITALS, so a quoted name must match that exactly:
  // "EMPLOYEES" works, "employees" does not (the sandbox stores names in lowercase, so swap them)
  for (let i = 0; i < lits.length; i++) {
    const q = lits[i];
    if (q[0] !== '"') continue;
    const name = q.slice(1, -1);
    const pos = t.indexOf('\u0001' + i + '\u0001');
    const isAlias = /\bAS\s*$/i.test(t.slice(0, pos)) || /[)\w]\s+$/.test(t.slice(0, pos)) && !/\b(FROM|JOIN|INTO|UPDATE|TABLE|ON|BY|SELECT|WHERE|AND|OR|SET|,)\s*$/i.test(t.slice(0, pos));
    if (isAlias) continue;                                   // column aliases keep their exact text
    if (/^[A-Z][A-Z0-9_$#]*$/.test(name)) lits[i] = name.toLowerCase();
    else if (/[a-z]/.test(name)) lits[i] = '"' + name.replace(/"/g, '') + '__case"';   // no such object in Oracle either
  }
  checkGroupByAlias(t);
  guard11g(t);
  if (!/^\s*(CREATE|ALTER)\b/i.test(t)) dateLiterals(t, lits, notes.__dateCols);
  // not valid in Oracle 11g
  if (/\bFETCH\s+(FIRST|NEXT)\b|\bOFFSET\s+\d+\s+ROWS?\b/i.test(t))
    throw new OraError('ORA-00933: SQL command not properly ended', 'FETCH FIRST / OFFSET … ROWS is not valid in Oracle 11g. Sort in a subquery and filter with ROWNUM, or use ROW_NUMBER() / RANK() in a subquery.');
  if (/\bGENERATED\s+(ALWAYS|BY\s+DEFAULT)\b[\s\S]*\bIDENTITY\b/i.test(t))
    throw new OraError('ORA-00907: missing right parenthesis', 'GENERATED … AS IDENTITY is not valid in Oracle 11g. Use a plain NUMBER key filled from a sequence: INSERT … VALUES (my_seq.NEXTVAL, …).');
  if (/^\s*CREATE\s+TABLE\b/i.test(t) && /\bDEFAULT\s+\w+\.NEXTVAL\b/i.test(t))
    throw new OraError('ORA-00984: column not allowed here', 'DEFAULT sequence.NEXTVAL is not valid in Oracle 11g. Call NEXTVAL in the INSERT itself.');
  { const v = /\bVALUES\s*\(/i.exec(t);
    if (v && /^\s*INSERT\b/i.test(t)) { const close = matchParen(t, v.index + v[0].length - 1);
      if (/^\s*,\s*\(/.test(t.slice(close + 1))) throw new OraError('ORA-00933: SQL command not properly ended', 'Oracle 11g inserts one row per VALUES list. Write one INSERT statement per row (or use INSERT ALL).'); } }
  // Oracle never accepts AS before a table alias
  if (/\b(FROM|JOIN)\s+\w+\s+AS\s+\w+/i.test(t)) throw new OraError('ORA-00933: SQL command not properly ended', 'Oracle does not allow AS before a table alias: write FROM employees e, not FROM employees AS e.');
  { const re = /\b(FROM|JOIN)\s*\(/gi; let m;
    while ((m = re.exec(t))) { const close = matchParen(t, m.index + m[0].length - 1);
      if (/^\s+AS\s+\w/i.test(t.slice(close + 1))) throw new OraError('ORA-00933: SQL command not properly ended', 'Oracle does not allow AS before an inline-view alias: write FROM (…) x, not FROM (…) AS x.'); } }
  if (/\(\s*\+\s*\)/.test(t)) t = plusJoins(t);
  t = t.replace(/\bSYSDATE\b/gi, 'CURRENT_DATE').replace(/\bSYSTIMESTAMP\b/gi, 'CURRENT_TIMESTAMP');
  t = t.replace(/\bMINUS\b/gi, 'EXCEPT');
  // identity column -> a sequence default, so foreign keys of type NUMBER can still point at it
  let pre = '';
  const ct = /^\s*CREATE\s+TABLE\s+(\w+)/i.exec(t);
  if (ct) t = t.replace(/(\w+)\s+(?:NUMBER|INTEGER|INT)(?:\s*\(\s*\d+\s*\))?\s+GENERATED\s+(?:ALWAYS|BY\s+DEFAULT(?:\s+ON\s+NULL)?)\s+AS\s+IDENTITY(?:\s*\([^)]*\))?/gi,
    (x, col) => { const seq = `${ct[1]}_${col}_seq`.toLowerCase(); pre += `CREATE SEQUENCE IF NOT EXISTS ${seq}; `; return `${col} NUMBER DEFAULT nextval('${seq}')`; });
  t = t.replace(/\bVARCHAR2\b/gi, 'VARCHAR').replace(/\bNVARCHAR2\b/gi, 'VARCHAR');
  t = t.replace(/\bNUMBER\b/gi, 'NUMERIC');
  if (/^\s*(CREATE|ALTER)\b/i.test(t)) t = t.replace(/\bINT(EGER)?\b/gi, 'NUMERIC');
  if (/^\s*(CREATE\s+TABLE|ALTER\s+TABLE)\b/i.test(t) && !/\bAS\s+SELECT\b/i.test(t)) t = t.replace(/\bDATE\b(?!\s*\u0001)/gi, 'TIMESTAMP(0)');
  t = t.replace(/\b(\w+)\.NEXTVAL\b/gi, "nextval('$1')").replace(/\b(\w+)\.CURRVAL\b/gi, "currval('$1')");
  t = t.replace(/^\s*DELETE\s+(?!FROM\b)/i, 'DELETE FROM ');
  t = t.replace(/\bPURGE\b/gi, '').replace(/\bCASCADE\s+CONSTRAINTS\b/gi, 'CASCADE');
  t = t.replace(/\bNOCACHE\b/gi, '').replace(/\bNOORDER\b/gi, '').replace(/\bNOCYCLE\b/gi, 'NO CYCLE')
       .replace(/\bNOMAXVALUE\b/gi, 'NO MAXVALUE').replace(/\bNOMINVALUE\b/gi, 'NO MINVALUE');
  t = t.replace(/^\s*CREATE\s+(OR\s+REPLACE\s+)?(PUBLIC\s+)?SYNONYM\s+(\w+)\s+FOR\s+([\w.]+)/i, 'CREATE OR REPLACE VIEW $3 AS SELECT * FROM $4');
  t = t.replace(/^\s*DROP\s+(PUBLIC\s+)?SYNONYM\s+/i, 'DROP VIEW ');
  if (/\bWITH\s+READ\s+ONLY\b/i.test(t)) { t = t.replace(/\bWITH\s+READ\s+ONLY\b/gi, ''); notes.push('WITH READ ONLY is accepted but not enforced in this sandbox.'); }

  // ALTER TABLE t ADD (a type, b type)  /  MODIFY (a type [NOT NULL])  /  RENAME t1 TO t2
  let am = /^\s*ALTER\s+TABLE\s+(\S+)\s+(ADD|MODIFY)\s*\(([\s\S]*)\)\s*$/i.exec(t)
        || /^\s*ALTER\s+TABLE\s+(\S+)\s+(MODIFY)\s+([\s\S]*)$/i.exec(t);
  if (am && !/^\s*(CONSTRAINT|PRIMARY|UNIQUE|FOREIGN|CHECK)\b/i.test(am[3])) {
    const parts = splitArgs(am[3]);
    t = `ALTER TABLE ${am[1]} ` + parts.map(p => {
      if (/^ADD$/i.test(am[2])) return `ADD COLUMN ${p}`;
      const m2 = /^(\w+)\s*(.*)$/s.exec(p); let rest = m2[2].trim(), out = [];
      if (/\bNOT\s+NULL\b/i.test(rest)) { out.push(`ALTER COLUMN ${m2[1]} SET NOT NULL`); rest = rest.replace(/\bNOT\s+NULL\b/i, '').trim(); }
      else if (/^NULL$/i.test(rest)) { out.push(`ALTER COLUMN ${m2[1]} DROP NOT NULL`); rest = ''; }
      const dm = /\bDEFAULT\s+(.+)$/i.exec(rest); if (dm) { out.push(`ALTER COLUMN ${m2[1]} SET DEFAULT ${dm[1]}`); rest = rest.slice(0, dm.index).trim(); }
      if (rest) out.unshift(`ALTER COLUMN ${m2[1]} TYPE ${rest}`);
      return out.join(', ');
    }).join(', ');
  }
  t = t.replace(/^\s*RENAME\s+(\w+)\s+TO\s+(\w+)\s*$/i, 'ALTER TABLE $1 RENAME TO $2');
  // INSERT ALL INTO … VALUES (…) INTO … VALUES (…) SELECT * FROM dual  ->  one INSERT per INTO
  const ia = /^\s*INSERT\s+ALL\s+([\s\S]*?)\s+SELECT\s+\*\s+FROM\s+dual\s*$/i.exec(t);
  if (ia) {
    const parts = ia[1].split(/\bINTO\b/i).map(x => x.trim()).filter(Boolean);
    return '/*MULTI*/' + unmask(parts.map(x => 'INSERT INTO ' + x).join('; '), lits);
  }
  if (/^\s*MERGE\b/i.test(t)) {
    t = t.replace(/(\bSET\s+|,\s*)\w+\.(\w+)(\s*=)/gi, '$1$2$3');
    t = t.replace(/\bINSERT\s*\(([^)]*)\)/i, (x, cols) => 'INSERT (' + cols.replace(/\b\w+\./g, '') + ')');
  }

  t = replaceCalls(t, 'CONCAT', a => {
    if (a.length !== 2) throw new OraError('ORA-00909: invalid number of arguments', 'Oracle CONCAT takes exactly 2 arguments. Use || to join more.');
    return { text: `ora_cat((${a[0]})::text, (${a[1]})::text)` };
  });
  t = replaceCalls(t, 'NVL', a => {
    if (a.length !== 2) throw new OraError('ORA-00909: invalid number of arguments');
    return { text: `COALESCE(${a[0]}, ${a[1]})` };
  });
  // Oracle: GREATEST / LEAST give NULL if any argument is NULL
  for (const fn of ['GREATEST', 'LEAST']) t = replaceCalls(t, fn, a => ({ text: `(CASE WHEN ${a.map(x => `(${x}) IS NULL`).join(' OR ')} THEN NULL ELSE ${fn}\u0004(${a.join(', ')}) END)` }));
  t = t.replace(/\u0004\(/g, '(');
  t = replaceCalls(t, 'NVL2', a => {
    if (a.length !== 3) throw new OraError('ORA-00909: invalid number of arguments');
    return { text: `(CASE WHEN (${a[0]}) IS NOT NULL THEN (${a[1]}) ELSE (${a[2]}) END)` };
  });
  t = replaceCalls(t, 'DECODE', a => {
    if (a.length < 3) throw new OraError('ORA-00938: not enough arguments for function');
    let s = '(CASE';
    for (let i = 1; i + 1 < a.length; i += 2) s += ` WHEN (${a[0]}) IS NOT DISTINCT FROM (${a[i]}) THEN (${a[i + 1]})`;
    if (a.length % 2 === 0) s += ` ELSE (${a[a.length - 1]})`;
    return { text: s + ' END)' };
  });
  t = replaceCalls(t, 'LISTAGG', (a, whole, start, end) => {
    const after = whole.slice(end);
    const wg = /^\s*WITHIN\s+GROUP\s*\(/i.exec(after);
    const sep = a[1] ?? "''";
    if (!wg) return { text: `string_agg((${a[0]})::text, ${sep})` };
    const open = end + wg[0].length - 1, close = matchParen(whole, open);
    const order = whole.slice(open + 1, close).trim();
    return { text: `string_agg((${a[0]})::text, ${sep} ${order})`, end: close + 1 };
  });
  t = rewriteNestedAgg(t);
  t = rownumAll(t, notes);
  if (/\bROWNUM\b/i.test(t)) t = t.replace(/\bROWNUM\b/gi, 'ROW_NUMBER() OVER ()');
  if (notes.__fallback) notes.__fallback = notes.__fallback.map(x => unmask(x, lits));
  return pre + unmask(t, lits);
}

export function splitStatements(sql) {
  const { text, lits } = mask(sql);
  return text.split(';').map(s => unmask(s, lits).trim()).filter(s => s && !/^\/$/.test(s));
}

// ---------- Oracle-style column headings from the SELECT list ----------
const NOT_ALIAS = /^(END|AND|OR|NULL|FROM|DESC|ASC)$/i;
export function headers(raw, n) {
  let m; try { m = mask(raw); } catch (_) { return null; }
  const t = m.text; let d = 0, sel = -1, from = -1;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === '(') d++; else if (c === ')') d--;
    else if (d === 0 && /[sS]/.test(c) && /^SELECT\b/i.test(t.slice(i)) && !/\w/.test(t[i - 1] || '')) { if (sel < 0) sel = i + 6; }
    else if (d === 0 && sel >= 0 && /[fF]/.test(c) && /^FROM\b/i.test(t.slice(i)) && !/\w/.test(t[i - 1] || '')) { from = i; break; }
  }
  if (sel < 0) return null;
  const list = t.slice(sel, from < 0 ? t.length : from).replace(/^\s*(DISTINCT|ALL|UNIQUE)\b/i, '');
  const items = splitArgs(list);
  if (items.length !== n || items.some(x => /(^|\.)\*$/.test(x.trim()))) return null;
  return items.map(it => {
    it = it.trim();
    const a = /\s+(?:AS\s+)?(\u0001\d+\u0001|[A-Za-z_][\w$#]*)\s*$/i.exec(it);
    if (a) {
      const pre = it.slice(0, a.index).trim();
      const isAs = /\sAS\s+\S+\s*$/i.test(it);
      const lit = /^\u0001(\d+)\u0001$/.exec(a[1]);
      if (lit && m.lits[+lit[1]][0] === '"') return m.lits[+lit[1]].slice(1, -1).replace(/""/g, '"');
      if (!lit && (isAs || (!/[|+\-*\/,(=<>]$/.test(pre) && !NOT_ALIAS.test(a[1]))) && pre) return a[1].toUpperCase();
    }
    const col = /^(?:\w+\.)?(\w+)$/.exec(it);
    if (col) return col[1].toUpperCase();
    return unmask(it.toUpperCase().replace(/\s+/g, ''), m.lits);
  });
}

// ---------- error mapping ----------
export function mapError(e) {
  if (e instanceof OraError) return { ora: e.ora, detail: e.detail };
  const m = String(e.message || e);
  let qc = /column "([^"]+)__case" does not exist/i.exec(m);
  if (qc) return { ora: `ORA-00904: "${qc[1]}": invalid identifier`, detail: `A name in double quotes must match exactly, and Oracle stores names in CAPITALS. Write it without quotes (${qc[1]}) or as "${qc[1].toUpperCase()}". If "${qc[1]}" is a text value, use single quotes: '${qc[1]}'.` };
  qc = /relation "([^"]+)__case" does not exist/i.exec(m);
  if (qc) return { ora: 'ORA-00942: table or view does not exist', detail: `A name in double quotes must match exactly, and Oracle stores table names in CAPITALS. Write it without quotes (${qc[1]}) or as "${qc[1].toUpperCase()}".` };
  // the exact message Oracle 11g prints; the engine's own text stays in detail for the "What's wrong?" helper
  const OWNER = 'SYSTEM';
  const cons = n => { n = String(n || '');
    if (/_(pkey|fkey|key|check|not_null)$/i.test(n)) { let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) % 9000; return `${OWNER}.SYS_C00${11000 + h}`; }
    return `${OWNER}.${n.toUpperCase()}`; };
  const ty = x => /char|text|unknown/i.test(x) ? 'CHAR' : /time|date/i.test(x) ? 'DATE' : /bool/i.test(x) ? 'BOOLEAN' : 'NUMBER';
  const ident = x => x.split('.').map(p => `"${p.toUpperCase()}"`).join('.');
  const map = [
    [/must appear in the GROUP BY clause or be used in an aggregate/i, () => 'ORA-00979: not a GROUP BY expression'],
    [/aggregate functions are not allowed in WHERE|aggregate functions are not allowed in (JOIN conditions|GROUP BY)/i, () => 'ORA-00934: group function is not allowed here'],
    [/aggregate function calls cannot be nested/i, () => 'ORA-00935: group function is nested too deeply'],
    [/window functions are not allowed/i, () => 'ORA-30483: window  functions are not allowed here'],
    [/more than one row returned by a subquery/i, () => 'ORA-01427: single-row subquery returns more than one row'],
    [/currval of sequence "?(\w+)"? is not yet defined/i, x => `ORA-08002: sequence ${x[1].toUpperCase()}.CURRVAL is not yet defined in this session`],
    [/relation "([^"]+)" does not exist/i, () => 'ORA-00942: table or view does not exist'],
    [/column "?([\w.]+)"? does not exist/i, x => `ORA-00904: ${ident(x[1])}: invalid identifier`],
    [/column (\w+\.\w+) does not exist/i, x => `ORA-00904: ${ident(x[1])}: invalid identifier`],
    [/missing FROM-clause entry for table "(\w+)"/i, x => `ORA-00904: ${ident(x[1])}: invalid identifier`],
    [/column reference "(\w+)" is ambiguous/i, () => 'ORA-00918: column ambiguously defined'],
    [/function (\w+)\((.*)\) does not exist/i, x => !ORA_FUNCS.includes(x[1].toUpperCase()) ? `ORA-00904: "${x[1].toUpperCase()}": invalid identifier`
      : /char|text|unknown/.test(x[2]) && !/^(TO_DATE|TO_NUMBER|LENGTH|UPPER|LOWER|INITCAP|TRIM|LTRIM|RTRIM|LPAD|RPAD|SUBSTR|INSTR|REPLACE|CONCAT)$/i.test(x[1]) ? 'ORA-00932: inconsistent datatypes: expected NUMBER got CHAR' : 'ORA-00909: invalid number of arguments'],
    [/invalid input syntax for type (numeric|integer|bigint|double|real|smallint)/i, () => 'ORA-01722: invalid number'],
    [/invalid value .* for "(MON|MONTH|MM)"|month.*out of range/i, () => 'ORA-01843: not a valid month'],
    [/date\/time field value out of range|day.*out of range/i, () => 'ORA-01847: day of month must be between 1 and last day of month'],
    [/invalid input syntax for type (date|timestamp)|invalid value .* for "|is not a number|source string too short/i, () => 'ORA-01861: literal does not match format string'],
    [/division by zero/i, () => 'ORA-01476: divisor is equal to zero'],
    [/duplicate key value violates unique constraint "([^"]+)"/i, x => `ORA-00001: unique constraint (${cons(x[1])}) violated`],
    [/insert or update on table .* violates foreign key constraint "([^"]+)"/i, x => `ORA-02291: integrity constraint (${cons(x[1])}) violated - parent key not found`],
    [/update or delete on table .* violates foreign key constraint "([^"]+)"/i, x => `ORA-02292: integrity constraint (${cons(x[1])}) violated - child record found`],
    [/null value in column "(\w+)"(?: of relation "(\w+)")?/i, x => `ORA-01400: cannot insert NULL into ("${OWNER}"."${(x[2] || '').toUpperCase()}"."${x[1].toUpperCase()}")`],
    [/violates check constraint "([^"]+)"/i, x => `ORA-02290: check constraint (${cons(x[1])}) violated`],
    [/value too long for type character varying\((\d+)\)/i, x => `ORA-12899: value too large for column (maximum: ${x[1]})`],
    [/each (UNION|INTERSECT|EXCEPT) query must have the same number of columns/i, () => 'ORA-01789: query block has incorrect number of result columns'],
    [/(UNION|INTERSECT|EXCEPT) types .* cannot be matched/i, () => 'ORA-01790: expression must have same datatype as corresponding expression'],
    [/operator does not exist: (text|character varying|unknown) [=<>]+ (numeric|integer)/i, () => 'ORA-01722: invalid number'],
    [/operator does not exist: ([\w ]+?) \S+ ([\w ]+?)$/im, x => `ORA-00932: inconsistent datatypes: expected ${ty(x[1])} got ${ty(x[2])}`],
    [/argument of (WHERE|AND|OR|HAVING|JOIN\/ON) must be type boolean/i, () => 'ORA-00920: invalid relational operator'],
    [/cannot cast|could not convert|is of type .* but expression is of type/i, () => 'ORA-00932: inconsistent datatypes'],
    [/relation "(\w+)" already exists|already exists/i, () => 'ORA-00955: name is already used by an existing object'],
    [/operator is not unique: (date|timestamp)[\w ]* [+-] unknown/i, () => 'ORA-01722: invalid number'],
    [/operator is not unique/i, () => 'ORA-00932: inconsistent datatypes'],
    [/INSERT has more expressions than target columns/i, () => 'ORA-00913: too many values'],
    [/INSERT has more target columns than expressions/i, () => 'ORA-00947: not enough values'],
    [/syntax error at end of input/i, () => 'ORA-00936: missing expression'],
    [/syntax error at or near "'/i, () => 'ORA-00923: FROM keyword not found where expected'],
    [/syntax error at or near "(FROM)"/i, () => 'ORA-00936: missing expression'],
    [/syntax error at or near "\)"/i, () => 'ORA-00936: missing expression'],
    [/syntax error/i, () => 'ORA-00933: SQL command not properly ended'],
    [/violates check option for view/i, () => 'ORA-01402: view WITH CHECK OPTION where-clause violation'],
    [/cannot (insert into|update|delete from) view/i, () => 'ORA-01732: data manipulation operation not legal on this view'],
    [/permission denied/i, () => 'ORA-01031: insufficient privileges'],
  ];
  for (const [re, f] of map) { const x = re.exec(m); if (x) return { ora: f(x), detail: m }; }
  return { ora: 'ORA-00933: SQL command not properly ended', detail: m };
}

// ---------- plan lines -> Oracle operation names ----------
const OPS = [
  [/^Seq Scan on (\w+)/, m => ['TABLE ACCESS FULL', m[1]]],
  [/^Index Only Scan using (\w+)/, m => ['INDEX RANGE SCAN', m[1]]],
  [/^Index Scan using (\w+) on (\w+)/, m => ['TABLE ACCESS BY INDEX ROWID  →  INDEX RANGE SCAN', m[2] + ' / ' + m[1]]],
  [/^Bitmap Heap Scan on (\w+)/, m => ['TABLE ACCESS BY INDEX ROWID', m[1]]],
  [/^Bitmap Index Scan on (\w+)/, m => ['INDEX RANGE SCAN', m[1]]],
  [/^Hash Join/, () => ['HASH JOIN', '']], [/^Merge Join/, () => ['MERGE JOIN', '']], [/^Nested Loop/, () => ['NESTED LOOPS', '']],
  [/^HashAggregate/, () => ['HASH GROUP BY', '']], [/^GroupAggregate/, () => ['SORT GROUP BY', '']], [/^Aggregate/, () => ['SORT AGGREGATE', '']],
  [/^Sort/, () => ['SORT ORDER BY', '']], [/^Unique/, () => ['SORT UNIQUE', '']], [/^Append/, () => ['UNION-ALL', '']],
  [/^Limit/, () => ['COUNT STOPKEY', '']], [/^Hash$|^Hash /, () => ['(build hash table)', '']], [/^WindowAgg/, () => ['WINDOW SORT', '']],
  [/^Subquery Scan on (\w+)/, m => ['VIEW', m[1]]], [/^CTE Scan on (\w+)/, m => ['VIEW', m[1]]], [/^SetOp|^HashSetOp/, () => ['MINUS / INTERSECT', '']],
];
function planRows(lines) {
  let id = 0; const out = [];
  for (const raw of lines) {
    const body = raw.replace(/^\s*(->\s*)?/, ''); const depth = raw.search(/\S/);
    const isNode = id === 0 || /->/.test(raw);
    if (!isNode) { if (out.length) out[out.length - 1][4] += '  ·  ' + body; continue; }
    const cost = (/cost=[\d.]+\.\.([\d.]+)/.exec(body) || [, ''])[1];
    let op = body.replace(/\s*\(cost=.*$/, ''), obj = '';
    for (const [re, f] of OPS) { const m = re.exec(body); if (m) { [op, obj] = f(m); break; } }
    out.push([String(id++), '\u00a0\u00a0'.repeat(Math.max(0, Math.round(depth / 3))) + op, obj, cost ? String(Math.round(+cost)) : '', body.replace(/\s*\(cost=.*$/, '')]);
  }
  return out;
}

// ---------- running a script inside a transaction that is always rolled back ----------
const verb = s => (/^\s*(\w+)/.exec(s) || [, ''])[1].toUpperCase();
function feedback(cmd, n, stmt) {
  const rows = n === 1 ? '1 row' : `${n} rows`;
  const obj = (/^\s*\w+\s+(?:OR\s+REPLACE\s+)?(?:UNIQUE\s+|PUBLIC\s+)?(\w+)/i.exec(stmt) || [, ''])[1];
  switch (cmd) {
    case 'INSERT': return `${rows} inserted.`;
    case 'UPDATE': return `${rows} updated.`;
    case 'DELETE': return `${rows} deleted.`;
    case 'MERGE': return `${rows} merged.`;
    case 'CREATE': return `${obj[0].toUpperCase() + obj.slice(1).toLowerCase()} created.`;
    case 'ALTER': return `${obj[0].toUpperCase() + obj.slice(1).toLowerCase()} altered.`;
    case 'DROP': return `${obj[0].toUpperCase() + obj.slice(1).toLowerCase()} dropped.`;
    case 'TRUNCATE': return 'Table truncated.';
    case 'RENAME': return 'Table renamed.';
    case 'SAVEPOINT': return 'Savepoint created.';
    case 'ROLLBACK': return 'Rollback complete.';
    case 'GRANT': return 'Grant succeeded.';
    case 'REVOKE': return 'Revoke succeeded.';
    default: return `${cmd} done.`;
  }
}

// one run at a time: the lab's own runs and the tutor's test runs share one sandbox
let runLock = Promise.resolve();
export function runScript(db, sql, opts = {}) {
  const p = runLock.then(() => runScriptInner(db, sql, opts));
  runLock = p.catch(() => {});
  return p;
}
async function runScriptInner(db, sql, opts = {}) {
  const persist = !!opts.persist;
  const notes = [], outputs = [];
  let stmts;
  try { stmts = splitStatements(sql); } catch (e) { return { error: mapError(e), outputs, notes }; }
  if (!stmts.length) return { error: { ora: 'ORA-00900: invalid SQL statement', detail: 'Nothing to run.' }, outputs, notes };
  let lastPlan = db.__lastPlan || null;
  await db.exec('BEGIN; SAVEPOINT __start;');
  let failed = false, cur = '';
  try {
    const dateCols = async () => new Set((await db.query(`SELECT DISTINCT column_name FROM information_schema.columns WHERE table_schema = 'public' AND (data_type LIKE 'timestamp%' OR data_type = 'date')`)).rows.map(r => r.column_name));
    notes.__dateCols = await dateCols();
    for (const raw of stmts) {
      cur = raw;
      if (/^\s*(CREATE|ALTER)\b/i.test(cur) && cur !== stmts[0]) notes.__dateCols = await dateCols();
      const v = verb(raw);
      if (v === 'COMMIT') { outputs.push({ msg: persist ? 'Commit complete.' : 'Commit complete.' }); continue; }
      if (v === 'ROLLBACK' && !/\bTO\b/i.test(raw)) { await db.exec('ROLLBACK TO SAVEPOINT __start'); outputs.push({ msg: 'Rollback complete.' }); continue; }
      if (v === 'SET' || (v === 'ALTER' && /^\s*ALTER\s+SESSION/i.test(raw))) { outputs.push({ msg: 'Session setting accepted.' }); continue; }
      if (v === 'GRANT' || v === 'REVOKE') { outputs.push({ msg: feedback(v, 0, raw) }); continue; }
      if (v === 'EXPLAIN') {
        const q = raw.replace(/^\s*EXPLAIN\s+PLAN\s+(SET\s+STATEMENT_ID\s*=\s*'[^']*'\s+)?FOR\s+/i, '');
        const r = await db.query('EXPLAIN ' + rewrite(q, notes));
        lastPlan = db.__lastPlan = r.rows.map(x => Object.values(x)[0]);
        outputs.push({ msg: 'Explained.' }); continue;
      }
      const dm = /^\s*DESC(?:RIBE)?\s+(\w+)\s*$/i.exec(raw);
      if (dm) {
        const r = await db.query(`SELECT column_name, is_nullable, data_type, character_maximum_length, numeric_precision, numeric_scale
          FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 ORDER BY ordinal_position`, [dm[1].toLowerCase()]);
        if (!r.rows.length) throw new OraError('ORA-04043: object ' + dm[1].toUpperCase() + ' does not exist');
        outputs.push({ columns: ['Name', 'Null?', 'Type'], rows: r.rows.map(c => [c.column_name.toUpperCase(), c.is_nullable === 'NO' ? 'NOT NULL' : '',
          c.data_type === 'character varying' ? `VARCHAR2(${c.character_maximum_length})` : c.data_type === 'numeric' ? (c.numeric_precision ? `NUMBER(${c.numeric_precision},${c.numeric_scale})` : 'NUMBER') : c.data_type.toUpperCase()]) });
        continue;
      }
      if (/DBMS_XPLAN\.DISPLAY/i.test(raw)) {
        if (!lastPlan) outputs.push({ columns: ['PLAN_TABLE_OUTPUT'], rows: [['Run EXPLAIN PLAN FOR <query> first.']] });
        else outputs.push({ columns: ['ID', 'OPERATION (Oracle name)', 'OBJECT', 'COST', 'ENGINE DETAIL'], rows: planRows(lastPlan) });
        notes.push('The sandbox translates its plan into Oracle operation names. The costs are the sandbox engine’s own numbers, but the shape (full scan vs index scan, join type) reads the same way.');
        continue;
      }
      { const im = /^\s*INSERT\s+INTO\s+(\w+)\s+VALUES\s*\(/i.exec(raw);
        if (im) { const mm = mask(raw); const open = mm.text.search(/\bVALUES\s*\(/i) + mm.text.slice(mm.text.search(/\bVALUES\s*\(/i)).indexOf('(');
          const n = splitArgs(mm.text.slice(open + 1, matchParen(mm.text, open))).length;
          const cols = (await db.query(`SELECT COUNT(*)::int AS n FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1`, [im[1].toLowerCase()])).rows[0].n;
          if (cols && n < cols) throw new OraError('ORA-00947: not enough values');
          if (cols && n > cols) throw new OraError('ORA-00913: too many values'); } }
      const pg = rewrite(raw, notes);
      await db.exec('SAVEPOINT __stmt');
      let r;
      try {
        if (notes.__fallback && pg.includes(notes.__fallback[0])) {
          // sorting outside needs the ORDER BY columns in the SELECT list; if not, cut after sorting and say so
          try { r = await db.query(pg, [], { rowMode: 'array' }); }
          catch (_) { await db.exec('ROLLBACK TO SAVEPOINT __stmt');
            notes.push('Sandbox limit: this shows the rows sorted first. Real Oracle would take the first rows it reads, then sort only those.');
            r = await db.query(pg.replace(notes.__fallback[0], notes.__fallback[1]), [], { rowMode: 'array' }); }
          notes.__fallback = null;
        }
        else if (pg.startsWith('/*MULTI*/')) { const rs = await db.exec(pg.slice(9)); r = { fields: [], affectedRows: rs.reduce((n, x) => n + (x.affectedRows || 0), 0) }; }
        else r = /;\s*CREATE\s+TABLE/i.test(pg) ? (await db.exec(pg)).slice(-1)[0] : await db.query(pg, [], { rowMode: 'array' });
      }
      catch (e) {
        if (persist) { await db.exec('ROLLBACK TO SAVEPOINT __stmt'); notes.push('Like Oracle, only the failing statement was undone. The statements before it are kept.'); }
        throw e;
      }
      if (r.fields && r.fields.length) {
        const heads = headers(raw, r.fields.length);
        outputs.push({ columns: r.fields.map((f, i) => heads ? heads[i] : (/^[a-z_][a-z0-9_]*$/.test(f.name) ? f.name.toUpperCase() : f.name)), rows: r.rows });
      }
      else outputs.push({ msg: feedback(v, r.affectedRows ?? 0, raw) });
    }
    return { outputs, notes };
  } catch (e) {
    failed = true;
    let err = mapError(e); err.stmt = cur;
    if (/syntax error/i.test(err.detail || '') && !(e instanceof OraError)) err = oraSyntax(cur, err);
    if (err.ora.startsWith('ORA-00979') && !/\bGROUP\s+BY\b/i.test(cur)) err.ora = 'ORA-00937: not a single-group group function';
    if (err.ora.startsWith('ORA-01400') && /^\s*UPDATE\b/i.test(cur)) err.ora = err.ora.replace('ORA-01400: cannot insert NULL into', 'ORA-01407: cannot update') + ' to NULL';
    if (err.ora.startsWith('ORA-01400') && err.ora.includes('"".')) { const tb = (/INTO\s+(\w+)/i.exec(cur) || [])[1]; if (tb) err.ora = err.ora.replace('"".', '"' + tb.toUpperCase() + '".'); }
    return { error: err, outputs, notes };
  } finally {
    try { await db.exec(persist ? 'COMMIT' : 'ROLLBACK'); } catch (_) { try { await db.exec('ROLLBACK'); } catch (__) {} }
  }
}

// ---------- result comparison ----------
export function norm(v) {
  if (v === null || v === undefined) return '∅';
  if (typeof v === 'number') return String(Math.round(v * 100) / 100);
  const s = String(v).replace(/^(\d{4}-\d\d-\d\d) 00:00:00$/, '$1');
  if (/^-?\d+(\.\d+)?$/.test(s)) return String(Math.round(parseFloat(s) * 100) / 100);
  return s;
}
export function display(v) {
  if (v === null || v === undefined) return null;
  const s = String(v).replace(/^(\d{4}-\d\d-\d\d) 00:00:00$/, '$1');
  if (/^-?\d+\.\d+$/.test(s)) return s.replace(/0+$/, '').replace(/\.$/, '');
  return s;
}
export function lastResult(run) {
  for (let i = run.outputs.length - 1; i >= 0; i--) if (run.outputs[i].columns) return run.outputs[i];
  return null;
}
