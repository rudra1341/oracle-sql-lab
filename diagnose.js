// "What's wrong?" — explains an error or a wrong result in plain words, using the user's SQL,
// the tables in the database and (for practice questions) the expected result.
import { norm, display, NOT_ORACLE, ORA_FUNCS, runScript, lastResult } from './ora.js';

const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const md = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>').replace(/\n/g, '<br>');
const U = s => String(s).toUpperCase();
const key = row => row.map(norm).join('␟');

// ---------- reading the SQL ----------
// strings and comments become placeholders: '#3' (text) and "#3" (quoted name)
export function scan(sql) {
  const lits = []; let out = ''; let i = 0;
  while (i < sql.length) {
    const c = sql[i], n = sql[i + 1];
    if (c === '-' && n === '-') { while (i < sql.length && sql[i] !== '\n') i++; out += ' '; continue; }
    if (c === '/' && n === '*') { const e = sql.indexOf('*/', i + 2); i = e < 0 ? sql.length : e + 2; out += ' '; continue; }
    if (c === "'" || c === '"') {
      let j = i + 1;
      while (j < sql.length) { if (sql[j] === c) { if (sql[j + 1] === c) { j += 2; continue; } break; } j++; }
      lits.push(sql.slice(i + 1, j).split(c + c).join(c)); out += c + '#' + (lits.length - 1) + c; i = j + 1; continue;
    }
    out += c; i++;
  }
  return { t: out, lits };
}
// only the outer level: everything inside brackets becomes spaces (same length, so positions line up)
function flat(t) {
  let d = 0, o = '';
  for (const c of t) {
    if (c === '(') { o += d ? ' ' : c; d++; }
    else if (c === ')') { d = Math.max(0, d - 1); o += d ? ' ' : c; }
    else o += d ? ' ' : c;
  }
  return o;
}
function clauses(t) {
  const f = U(flat(t)); const pos = [];
  const re = /\b(SELECT|FROM|WHERE|GROUP\s+BY|HAVING|ORDER\s+BY|UNION|MINUS|INTERSECT|SET|VALUES)\b/g; let m;
  while ((m = re.exec(f))) pos.push({ k: m[1].replace(/\s+/, ' '), s: m.index, e: m.index + m[0].length });
  const out = { order: pos.map(p => p.k) };
  pos.forEach((p, i) => { if (!(p.k in out)) out[p.k] = t.slice(p.e, i + 1 < pos.length ? pos[i + 1].s : t.length).trim(); });
  return out;
}
function splitTop(s) {
  const out = []; let d = 0, st = 0;
  for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === '(') d++; else if (c === ')') d--; else if (c === ',' && !d) { out.push(s.slice(st, i).trim()); st = i + 1; } }
  out.push(s.slice(st).trim()); return out.filter(Boolean);
}
// tables named after FROM / JOIN anywhere in the query, with their aliases
const KW = /^(ON|JOIN|WHERE|INNER|LEFT|RIGHT|FULL|CROSS|NATURAL|USING|GROUP|ORDER|HAVING|UNION|MINUS|INTERSECT|SET|VALUES|OUTER|CONNECT|START)$/i;
function tablesIn(t) {
  const out = [];
  const re = /\b(?:FROM|JOIN|UPDATE|INTO)\s+(\w+)(?:\s+(\w+))?((?:\s*,\s*\w+(?:\s+\w+)?)*)/gi; let m;
  while ((m = re.exec(t))) {
    out.push({ table: m[1].toLowerCase(), alias: m[2] && !KW.test(m[2]) ? m[2].toLowerCase() : null });
    for (const x of (m[3] || '').split(',').slice(1)) { const [a, b] = x.trim().split(/\s+/); if (a) out.push({ table: a.toLowerCase(), alias: b && !KW.test(b) ? b.toLowerCase() : null }); }
  }
  return out;
}
function selectAliases(t) {
  const c = clauses(t); if (!c.SELECT) return [];
  return splitTop(c.SELECT).map(it => { const m = /(?:\bAS\s+|[\w)'"]\s+)(\w+|"#\d+")\s*$/i.exec(it); return m && !/^(DISTINCT|END)$/i.test(m[1]) ? m[1] : null; }).filter(Boolean);
}
function lev(a, b) {
  a = a.toLowerCase(); b = b.toLowerCase();
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
function closest(name, list) {
  let best = null, bd = 99;
  for (const x of list) { const d = lev(name, x) - (x.toLowerCase().startsWith(name.toLowerCase().slice(0, 3)) ? 0.5 : 0); if (d < bd) { bd = d; best = x; } }
  return bd <= Math.max(2, name.length / 3) ? best : null;
}

export async function getSchema(db) {
  const r = await db.query(`SELECT table_name, column_name, data_type FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name <> 'dual' ORDER BY table_name, ordinal_position`);
  const s = {};
  for (const x of r.rows) (s[x.table_name] ||= []).push({ c: x.column_name, t: /char|text/.test(x.data_type) ? 'text' : /time|date/.test(x.data_type) ? 'date' : 'num' });
  return s;
}
const colsOf = (schema, tbl) => (schema[tbl] || []).map(x => x.c);

// ---------- 1. errors ----------
export function explainError(err, sql, schema) {
  const F = []; const add = (title, text) => F.push({ title, text });
  const ora = err.ora || ''; const det = err.detail || '';
  const code = (/ORA-(\d{5})/.exec(ora) || [])[1] || '';
  const custom = det && det !== ora && !/^[a-z]/.test(det) ? det : '';
  const stmt = err.stmt || sql;
  const { t } = scan(stmt);
  const tabs = tablesIn(t), fromCols = [...new Set(tabs.flatMap(x => colsOf(schema, x.table)))];
  const allTables = Object.keys(schema);
  const fromNames = [...new Set(tabs.map(x => U(x.table)))].join(', ');

  switch (code) {
    case '00904': {
      if (custom) { add('What it means', custom); break; }
      const name = (/ORA-00904: ((?:"[^"]+"\.)?"[^"]+")/.exec(ora) || [])[1] || '';
      const parts = name.split('.').map(p => p.replace(/"/g, '')), col = parts.pop() || '', pre = parts.pop();
      const fnMissing = /function (\w+)\(/i.exec(det);
      if (fnMissing && !NOT_ORACLE[U(fnMissing[1])]) { const near = closest(fnMissing[1], ORA_FUNCS); add(`\`${U(fnMissing[1])}\` is not an Oracle function`, near ? `Did you mean \`${near}\`?` : 'Check the spelling.'); break; }
      const fromMissing = /missing FROM-clause entry for table "(\w+)"/i.exec(det);
      if (fromMissing) {
        const al = tabs.map(x => x.alias || x.table).map(U);
        add(`\`${U(fromMissing[1])}\` is not a table or alias in this query`, `Prefixes must be a table name or an alias you defined in FROM / JOIN, like \`FROM employees e\`. Here you have: ${al.join(', ') || 'none'}.`); break;
      }
      if (selectAliases(t).some(a => U(a) === U(col))) {
        add(`\`${U(col)}\` is a column alias, and it can't be used there`, `You made that name in SELECT. Oracle runs **FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY**, so only ORDER BY can see it. Repeat the full expression in WHERE / GROUP BY / HAVING, or wrap the query: \`SELECT * FROM (your query) WHERE ${U(col)} > …\``); break;
      }
      if (NOT_ORACLE[U(col)]) { add(`\`${U(col)}\` is not an Oracle function`, `In Oracle 11g use \`${NOT_ORACLE[U(col)]}\`.`); break; }
      const inOther = allTables.filter(tb => !tabs.some(x => x.table === tb) && colsOf(schema, tb).some(c => U(c) === U(col)));
      if (pre) {
        const tb = (tabs.find(x => U(x.alias || '') === U(pre) || U(x.table) === U(pre)) || {}).table;
        if (tb && !colsOf(schema, tb).some(c => U(c) === U(col))) {
          const owner = tabs.find(x => colsOf(schema, x.table).some(c => U(c) === U(col)));
          const near = closest(col, colsOf(schema, tb));
          add(`\`${U(pre)}.${U(col)}\`: ${U(tb)} has no column ${U(col)}`, owner ? `${U(col)} is in ${U(owner.table)}, so write \`${U(owner.alias || owner.table)}.${U(col)}\`.` : near ? `Did you mean \`${U(pre)}.${U(near)}\`?` : `${U(tb)} has: ${colsOf(schema, tb).map(U).join(', ')}.`);
          break;
        }
      }
      if (inOther.length && !fromCols.some(c => U(c) === U(col))) {
        add(`\`${U(col)}\` is a column of ${inOther.map(U).join(' / ')}, which is not in your FROM`, `Join it: \`JOIN ${inOther[0]} x ON …\`, or pick the column from the tables you have (${fromNames || 'none'}).`); break;
      }
      const near = closest(col, fromCols.length ? fromCols : allTables.flatMap(tb => colsOf(schema, tb)));
      if (/^(TRUE|FALSE)$/i.test(col)) { add('Oracle SQL has no TRUE / FALSE', 'Use 1 / 0 or \'Y\' / \'N\', and write real conditions like `salary > 0`.'); break; }
      add(`There is no column called \`${U(col)}\`${fromNames ? ' in ' + fromNames : ''}`, (near ? `Did you mean \`${U(near)}\`? ` : '') + (fromCols.length ? `Columns you can use: ${fromCols.slice(0, 14).map(U).join(', ')}${fromCols.length > 14 ? ', …' : ''}.` : '') + ' If it is a text value, put it in single quotes.');
      break;
    }
    case '00942': {
      if (custom) { add('What it means', custom); break; }
      const name = (/relation "([^"]+)" does not exist/i.exec(det) || [])[1] || '';
      const real = name.replace(/__case$/, '');
      if (/_seq$/i.test(real)) { add(`Sequence \`${U(real)}\` doesn't exist`, `Create it first: \`CREATE SEQUENCE ${real};\` (check the spelling against your CREATE SEQUENCE).`); break; }
      const near = closest(real, allTables);
      add(`There is no table called \`${U(real)}\``, `${near ? `Did you mean \`${U(near)}\`? ` : ''}Tables here: ${allTables.map(U).join(', ')}.`);
      break;
    }
    case '00937': {
      const col = (/column "([^"]+)" must appear/.exec(det) || [])[1];
      add('You mixed a total with a plain column, but there is no GROUP BY', `COUNT / SUM / AVG / MIN / MAX squash many rows into one, so a plain column${col ? ` like \`${U(col.split('.').pop())}\`` : ''} next to them has no single value. Add \`GROUP BY ${col ? col.split('.').pop() : 'that_column'}\` (one row per group), or remove the plain column.`);
      break;
    }
    case '00979': {
      const col = ((/column "([^"]+)" must appear/.exec(det) || [])[1] || '').split('.').pop();
      add(`\`${U(col) || 'A column'}\` is not in GROUP BY`, `Rule: every plain column in SELECT (and ORDER BY / HAVING) must also be in GROUP BY. Add \`${col || 'it'}\` to GROUP BY, or wrap it in an aggregate like \`MAX(${col || 'col'})\`.`);
      break;
    }
    case '00934': add('WHERE can\'t use COUNT / SUM / AVG / MIN / MAX', 'WHERE runs before rows are grouped. Put that condition in **HAVING** (after GROUP BY). To compare with an overall value, use a subquery: `WHERE salary > (SELECT AVG(salary) FROM employees)`.'); break;
    case '00935': add('Aggregate inside an aggregate', 'Nesting like `MAX(COUNT(*))` only works with GROUP BY in the same query, and only one level deep.'); break;
    case '30483': add('ROW_NUMBER / RANK / DENSE_RANK can\'t go in WHERE', 'Compute it in a subquery, then filter outside: `SELECT * FROM (SELECT e.*, RANK() OVER (ORDER BY salary DESC) rnk FROM employees e) WHERE rnk <= 3`.'); break;
    case '01427': add('Your subquery returns several rows, but = expects one', 'Use `IN (subquery)` for a list of values, or make it return one value (MAX, MIN, or a WHERE on the key). For "greater than all of them" use `> ALL (…)`.'); break;
    case '00918': {
      const c = U((/column reference "(\w+)"/.exec(det) || [])[1] || 'that column');
      add(`\`${c}\` exists in more than one table of the join`, `Oracle can't tell which one you mean. Prefix it with an alias: ${tabs.filter(x => colsOf(schema, x.table).some(z => U(z) === U(c))).map(x => '`' + U(x.alias || x.table) + '.' + c + '`').join(' or ') || '`e.' + c + '`'}. (With JOIN … USING, write the joined column without a prefix.)`);
      break;
    }
    case '01722': add('Oracle tried to turn text into a number', 'Usual causes: comparing a text column with a number (`WHERE name = 5`), text that is not a number inside TO_NUMBER, `+` used to join text (use `||`), or UNION columns of different types.'); break;
    case '01841': case '01861': case '01843': case '01847': case '01858':
      add('The date text doesn\'t match its format', 'Write the text and the mask the same way: `TO_DATE(\'15-01-2024\', \'DD-MM-YYYY\')`, `TO_DATE(\'15-JAN-2024\', \'DD-MON-YYYY\')`. Don\'t compare a date column with plain text like \'2024-01-15\'.'); break;
    case '01476': add('You divided by zero', 'Guard the divisor: `x / NULLIF(y, 0)` gives NULL instead of an error.'); break;
    case '00001': add('That key value already exists', 'A PRIMARY KEY or UNIQUE column can\'t repeat. Use a new value. If you ran the same INSERT twice, click **Reset data** (or change the id).'); break;
    case '02291': add('The parent row doesn\'t exist', 'Your foreign key value has no matching row in the parent table. Insert the parent first, or use an id that exists there.'); break;
    case '02292': add('Other rows still point at this row', 'Child rows use it through a foreign key. Delete or change those rows first, or define the key with `ON DELETE CASCADE`.'); break;
    case '01407': add('A required column can\'t be set to NULL', 'That column is NOT NULL, so UPDATE can\'t empty it. Give it a real value.'); break;
    case '01400': add('A required column got no value', 'That column is NOT NULL (primary keys are too). Give it a value; if you list columns in INSERT, include it.'); break;
    case '02290': add('A CHECK rule rejected the value', 'Look at the CHECK in CREATE TABLE and use a value that passes it.'); break;
    case '12899': add('The text is too long for the column', 'Shorten it, or widen the column: `ALTER TABLE t MODIFY (col VARCHAR2(100))`.'); break;
    case '01789': add('The SELECTs in your UNION / MINUS / INTERSECT have different column counts', 'Each part must return the same number of columns, in the same order. Use NULL as a filler if needed.'); break;
    case '01790': add('UNION columns have different types', 'Line up number with number and text with text. Convert one side with TO_CHAR / TO_NUMBER.'); break;
    case '00932': {
      const fn = (/function (\w+)\(/.exec(det) || [])[1];
      if (fn && NOT_ORACLE[U(fn)]) add(`\`${U(fn)}\` is not an Oracle function`, `In Oracle 11g use \`${NOT_ORACLE[U(fn)]}\`.`);
      else if (fn) add(`\`${U(fn)}\` doesn't exist with these arguments`, 'Check the spelling, the number of arguments and their types (e.g. TO_CHAR needs a date or number, SUBSTR needs text).');
      else add('Two values of different types were mixed', 'For example a date compared with text, or text with a number. Convert one side: TO_DATE, TO_CHAR or TO_NUMBER.');
      break;
    }
    case '00955': add('That name is already taken', 'An object with this name exists already. DROP it first, use another name, or click **Reset data**.'); break;
    case '00936': {
      const kw = /\b(ORDER\s+BY|GROUP\s+BY|WHERE|AND|OR|HAVING|ON|WHEN|THEN|ELSE|BETWEEN|LIKE|IN|NOT|SELECT)\s*(,|\)|\bASC\b|\bDESC\b|\bFROM\b|\bWHERE\b|\bAND\b|\bOR\b|\bORDER\b|\bGROUP\b|\bHAVING\b|\bTHEN\b|\bEND\b|;|$)/i.exec(t.trim());
      const op = /(=|<>|!=|<=|>=|<|>|\+|-|\/|\|\|)\s*(\bASC\b|\bDESC\b|\bFROM\b|\bWHERE\b|\bAND\b|\bOR\b|\bORDER\b|\bGROUP\b|\bHAVING\b|\)|;|$)/i.exec(t.trim());
      if (kw && /BY$/i.test(kw[1].replace(/\s+/g, ' ')) && /^(ASC|DESC)$/i.test(kw[2])) add(`${U(kw[1].replace(/\s+/g, ' '))} has no column`, `\`${U(kw[2])}\` only says the direction. Put a column (or its position) before it: \`ORDER BY first_name ${U(kw[2])}\` or \`ORDER BY 2 ${U(kw[2])}\`.`);
      else if (/,\s*FROM\b/i.test(t)) add('There is a comma right before FROM', 'Remove the last comma in the SELECT list.');
      else if (kw) add(`Nothing after ${U(kw[1].replace(/\s+/g, ' '))}`, `Oracle expected a column or value after ${U(kw[1].replace(/\s+/g, ' '))}, but found ${kw[2] ? '`' + U(kw[2]) + '`' : 'the end of the statement'}. Fill in what is missing there.`);
      else if (op) add(`Nothing after \`${op[1]}\``, `A value or column must follow \`${op[1]}\`, but Oracle found ${op[2] && op[2] !== ';' ? '`' + U(op[2]) + '`' : 'the end of the statement'}.`);
      else if (/\b(IN|VALUES)\s*\(\s*\)/i.test(t)) add('Empty brackets', 'IN ( ) and VALUES ( ) need at least one value inside.');
      else if (/\bSELECT\s+FROM\b/i.test(t)) add('Nothing between SELECT and FROM', 'List the columns you want (or *).');
      else if (/(=|<|>|\bAND|\bOR|,|\bWHERE|\bBY)\s*;?\s*$/i.test(t.trim())) add('The statement stops in the middle', 'Something is missing at the end: a value after =, a condition after AND / WHERE, or a column after ORDER BY.');
      else add('Something is missing', 'Look for a column missing after a comma, a value missing after = / AND, or empty brackets.');
      break;
    }
    case '00933': case '00923': {
      if (custom && code === '00933') { add('What it means', custom); break; }
      const c = clauses(t), want = ['SELECT', 'FROM', 'WHERE', 'GROUP BY', 'HAVING', 'ORDER BY'];
      const seq = c.order.filter(k => want.includes(k));
      for (let i = 1; i < seq.length; i++) if (want.indexOf(seq[i]) < want.indexOf(seq[i - 1])) {
        add('The clauses are in the wrong order', `You have ${seq[i - 1]} before ${seq[i]}. Oracle needs: **SELECT → FROM → WHERE → GROUP BY → HAVING → ORDER BY**.`); break;
      }
      if (F.length) break;
      const items = c.SELECT ? splitTop(c.SELECT) : [];
      const two = items.find(it => /^[\w.]+\s+[\w.]+\s+[\w.]+$/.test(it) && !/\b(AS|DISTINCT)\b/i.test(it) || /^[\w.]+\s+[\w.]+\s*$/.test(it) && fromCols.some(x => U(x) === U(it.split(/\s+/)[1])));
      if (two) { add('A comma is missing between two columns', `\`${two}\` reads as one column with an alias. Put a comma between the column names.`); break; }
      const join = /\b(?:INNER\s+|LEFT\s+(?:OUTER\s+)?|RIGHT\s+(?:OUTER\s+)?|FULL\s+(?:OUTER\s+)?)?JOIN\s+\w+(?:\s+\w+)?\s+(?!ON\b|USING\b)(WHERE|JOIN|INNER|LEFT|RIGHT|FULL|GROUP|ORDER|$)/i.exec(t);
      if (join && !/\b(CROSS|NATURAL)\s+JOIN\b/i.test(join[0])) { add('A JOIN has no ON', 'Every JOIN needs its condition: `JOIN departments d ON e.department = d.department` (or `USING (col)`).'); break; }
      if (code === '00923') { add('Oracle expected a comma or FROM', custom || 'Check for a missing comma between columns, or an alias with spaces that needs double quotes: `AS "Yearly Pay"`.'); break; }
      const near = (/near "([^"]*)"/.exec(ora + ' ' + det) || [])[1];
      add(`Oracle didn't expect ${near ? `\`${near}\`` : 'something'} there`, 'Usual causes: a missing comma, a keyword typo, AS before a table alias, a word Oracle doesn\'t have, or two statements without `;` between them.');
      break;
    }
    case '00907': {
      if (custom) { add('What it means', custom); break; }
      const o = (t.match(/\(/g) || []).length, cl = (t.match(/\)/g) || []).length;
      add('A bracket is missing', o !== cl ? `You have ${o} "(" but ${cl} ")".` : 'The brackets pair up, so something inside them is wrong (a missing comma, or a keyword typo in a column definition).');
      break;
    }
    case '01756': add('A text value has no closing quote', 'Every \' needs a partner. To put an apostrophe inside text, double it: `\'O\'\'Brien\'`.'); break;
    case '00909': case '00938': add('Wrong number of arguments', custom || 'NVL takes 2, NVL2 takes 3, CONCAT takes exactly 2 (use || for more), SUBSTR(text, start[, length]).'); break;
    case '08002': add('CURRVAL before NEXTVAL', 'Call `seq.NEXTVAL` once in this session before using `seq.CURRVAL`.'); break;
    case '01402': add('The view\'s WITH CHECK OPTION rejected the row', 'The new row would not be visible through the view, so Oracle refuses it.'); break;
    case '01732': add('This view can\'t be changed', 'Views with joins, GROUP BY or DISTINCT are read-only. Change the base table instead.'); break;
    case '00900': add('Nothing to run', 'Write a statement first.'); break;
    case '00920': add(custom ? 'Oracle has no such operator' : 'A condition has no operator', custom || 'WHERE / ON / HAVING need a full condition like `salary > 5000`, `name LIKE \'A%\'` or `id IN (1, 2)`, not just a column or a value.'); break;
    case '00911': add('A character Oracle doesn\'t accept', custom || 'Look for a stray symbol: `::`, a `;` inside the statement, a `#` or curly quotes copied from a document.'); break;
    case '01719': add('(+) can\'t be used with OR or IN', 'A condition with the old outer-join marker (+) must be joined with AND only. Write it with LEFT JOIN … ON instead, then OR works.'); break;
    case '25156': add('(+) and JOIN mixed in one query', 'Use one style: either FROM a, b WHERE a.id = b.id(+), or FROM a LEFT JOIN b ON a.id = b.id.'); break;
    case '01468': add('One (+) condition marks two tables', 'Put (+) on the columns of one table only: the table whose rows may be missing.'); break;
    case '01416': add('Every table is marked with (+)', 'At least one table must be the one whose rows are all kept: remove (+) from its side.'); break;
    default: add('What it means', custom || det || ora);
  }
  if (err.stmt && scan(sql).t.split(';').filter(x => x.trim()).length > 1) F.unshift({ title: 'This statement failed', text: '`' + err.stmt.replace(/\s+/g, ' ').slice(0, 110) + '`' });
  return F;
}

// ---------- 2. suspicious patterns in the SQL ----------
export async function lint(db, sql, schema, ctx = {}) {
  const F = []; const add = (title, text, lvl) => F.push({ title, text, lvl });
  const { t, lits } = scan(sql);
  const L = i => lits[+i];
  const tabs = tablesIn(t);
  const typeOf = col => { for (const x of tabs) { const c = (schema[x.table] || []).find(z => U(z.c) === U(col)); if (c) return { ...c, table: x.table }; } return null; };
  const top = flat(t), c = clauses(t);

  if (/(=|<>|!=)\s*NULL\b/i.test(t)) add('`= NULL` is never true', 'NULL is "unknown", so nothing equals it. Write `IS NULL` or `IS NOT NULL`.', 1);
  { const m = /\bROWNUM\s*(=|>=|>)\s*(\d+)/i.exec(t);
    if (m && ((m[1] === '=' && +m[2] > 1) || (m[1] === '>' && +m[2] >= 1) || (m[1] === '>=' && +m[2] > 1)))
      add(`\`ROWNUM ${m[1]} ${m[2]}\` returns no rows`, 'Oracle numbers rows as they pass the filter, so the first row is always 1 and never passes. For the Nth row use ROW_NUMBER() in a subquery: `SELECT * FROM (SELECT e.*, ROW_NUMBER() OVER (ORDER BY salary DESC) rn FROM employees e) WHERE rn = 3`.', 1); }
  if (/\bROWNUM\b/i.test(c.WHERE || '') && c['ORDER BY'] && /\bROWNUM\b/i.test(top))
    add('ROWNUM is applied before ORDER BY', 'In the same query, Oracle numbers the rows first and sorts only those few, so you get random rows, not the top ones. Sort in a subquery, then filter: `SELECT * FROM (SELECT … ORDER BY salary DESC) WHERE ROWNUM <= 3`.', 1);
  { const m = /\bBETWEEN\s+(-?\d+(?:\.\d+)?)\s+AND\s+(-?\d+(?:\.\d+)?)/i.exec(t);
    if (m && +m[1] > +m[2]) add(`\`BETWEEN ${m[1]} AND ${m[2]}\` is backwards`, 'BETWEEN needs the smaller value first, otherwise it matches nothing.', 1); }
  if (/'#\d+'\s*\+|\+\s*'#\d+'/.test(t)) add('`+` doesn\'t join text', 'In Oracle, + is only for numbers. Join text with `||`: `first_name || \' \' || last_name`.', 1);
  // TO_CHAR(date, 'MONTH') pads with spaces
  for (const m of t.matchAll(/TO_CHAR\s*\([^()]*'#(\d+)'\s*\)\s*(=|IN\s*\()/gi)) {
    const f = L(m[1]);
    if (/^(MONTH|Month|month|DAY|Day|day)$/.test(f)) add(`\`TO_CHAR(…, '${f}')\` pads the name with spaces`, `'${f}' gives e.g. '${/^m/i.test(f) ? 'MAY      ' : 'MONDAY   '}' (padded to 9 letters), so an = comparison fails. Use 'FM${f}' or TRIM(TO_CHAR(…)). Also mind the capitals: '${U(f)}' gives ${/^m/i.test(f) ? 'MAY' : 'MONDAY'}, '${f[0].toUpperCase() + f.slice(1).toLowerCase()}' gives ${/^m/i.test(f) ? 'May' : 'Monday'}.`, 1);
  }
  // comparisons with text values
  const work = /^\s*UPDATE\b/i.test(t) ? t.replace(/\bSET\b[\s\S]*?(?=\bWHERE\b|$)/i, ' ') : /^\s*INSERT\b/i.test(t) ? t.replace(/\bVALUES\s*\([\s\S]*\)/i, ' ') : t;
  const cmp = [];
  for (const m of work.matchAll(/(?:\b\w+\.)?(\w+)\s*(=|<>|!=|\bNOT\s+LIKE|\bLIKE)\s*'#(\d+)'/gi)) cmp.push({ col: m[1], op: U(m[2]).replace(/\s+/, ' '), v: L(m[3]) });
  for (const m of work.matchAll(/(?:\b\w+\.)?(\w+)\s+(NOT\s+)?IN\s*\(([^()]*)\)/gi)) for (const x of m[3].matchAll(/'#(\d+)'/g)) cmp.push({ col: m[1], op: m[2] ? 'NOT IN' : 'IN', v: L(x[1]) });
  // date columns compared with plain text
  for (const m of work.matchAll(/(?:\b\w+\.)?(\w+)\s*(=|<>|!=|<=|>=|<|>|\bBETWEEN)\s*'#(\d+)'/gi)) {
    const ty = typeOf(m[1]), v = L(m[3]);
    if (ty && ty.t === 'date' && /\d/.test(v)) { add(`\`${U(m[1])}\` is a date, but you compare it with plain text '${v}'`, 'That depends on the session date format (11g default DD-MON-RR) and often fails with ORA-01861 or compares wrongly. Write `TO_DATE(\'' + v + '\', \'' + (/^\d{4}-\d\d?-\d\d?$/.test(v) ? 'YYYY-MM-DD' : /^\d\d?-\d\d?-\d{4}$/.test(v) ? 'DD-MM-YYYY' : /[A-Z]{3}/i.test(v) ? 'DD-MON-YYYY' : 'format') + '\')`.', 1); break; }
  }
  for (const x of cmp.slice(0, 8)) {
    const ty = typeOf(x.col);
    if (/LIKE/.test(x.op) && !/[%_]/.test(x.v)) add(`\`LIKE '${x.v}'\` has no % or _`, 'Without wildcards LIKE works like =. Use \'%text%\' for "contains", \'text%\' for "starts with", \'%text\' for "ends with".', 2);
    if (!ty || ty.t !== 'text' || !db) continue;
    const col = `"${ty.c}"`, tb = `"${ty.table}"`, like = /LIKE/.test(x.op);
    try {
      const r = (await db.query(`SELECT count(*) FILTER (WHERE ${col} ${like ? 'LIKE' : '='} $1) AS a,
        count(*) FILTER (WHERE upper(${col}) ${like ? 'LIKE' : '='} upper($1)) AS b,
        count(*) FILTER (WHERE upper(trim(${col})) ${like ? 'LIKE' : '='} upper(trim($1))) AS c,
        (SELECT ${col} FROM ${tb} WHERE upper(trim(${col})) ${like ? 'LIKE' : '='} upper(trim($1)) LIMIT 1) AS ex FROM ${tb}`, [x.v])).rows[0];
      const a = Number(r.a), b = Number(r.b), cc = Number(r.c);
      if (!a && b) add(`'${x.v}' matches nothing: the data has '${r.ex}'`, `Text in quotes is case-sensitive. Write '${r.ex}', or compare in one case: \`UPPER(${x.col}) ${like ? 'LIKE' : '='} '${U(x.v)}'\`.`, 1);
      else if (!a && cc) add(`'${x.v}' matches nothing because of spaces`, `The data has '${r.ex}'. Check the spaces, or use TRIM(${x.col}).`, 1);
      else if (!a && !cc && (x.op === '=' || x.op === 'IN') && (ctx.zero || ctx.fewer)) {
        const ex = (await db.query(`SELECT DISTINCT ${col} AS v FROM ${tb} WHERE ${col} IS NOT NULL LIMIT 6`)).rows.map(z => `'${z.v}'`);
        add(`No row has ${U(x.col)} = '${x.v}'`, `Values in ${U(ty.table)}.${U(x.col)} look like: ${ex.join(', ')}. Check the spelling.`, 1);
      }
    } catch (_) { /* best effort */ }
  }
  if (ctx.zero && /\bNOT\s+IN\s*\(\s*SELECT\b/i.test(t)) add('NOT IN with a subquery that may contain NULL', 'If the subquery returns even one NULL, NOT IN returns no rows. Add `WHERE col IS NOT NULL` inside it, or use NOT EXISTS.', 1);
  if (ctx.wrong && c.WHERE) {
    const w = U(flat(c.WHERE)).replace(/\bBETWEEN\b[\s\S]*?\bAND\b/g, ' ');
    if (/\bOR\b/.test(w) && /\bAND\b/.test(w)) add('AND and OR mixed without brackets', 'AND is applied before OR, so `a AND b OR c` means `(a AND b) OR c`. Add brackets to say what you mean: `WHERE dept = \'Toys\' AND (salary > 5000 OR region_id = 2)`.', 2);
  }
  if (ctx.more && c.FROM && /,/.test(flat(c.FROM)) && !c.WHERE) add('Two tables but no join condition', 'FROM a, b with no WHERE pairs every row of a with every row of b (a Cartesian product). Add the matching condition, or use `JOIN … ON`.', 1);
  return F;
}

// ---------- 3. comparing your result with the expected one ----------
const isNum = v => v !== null && v !== undefined && /^-?\d+(\.\d+)?$/.test(String(v).trim());
const dec = v => { const m = /\.(\d+)$/.exec(String(display(v))); return m ? m[1].length : 0; };
function bagDiff(a, b) { // items of a not in b (as multisets)
  const m = new Map(); b.forEach(k => m.set(k, (m.get(k) || 0) + 1));
  return a.filter(k => { const c = m.get(k); if (c) { m.set(k, c - 1); return false; } return true; });
}
const show = v => { const d = display(v); return d === null ? 'NULL' : `'${d}'`.length > 40 ? d.slice(0, 36) + '…' : d; };

function explainColumn(i, exp, res, sql) {
  const ev = exp.rows.map(r => r[i]), uv = res.rows.map(r => r[i]);
  const name = res.columns[i], want = exp.columns[i];
  const head = `Column ${i + 1} (${name}) has different values`;
  const en = ev.filter(v => v === null).length, un = uv.filter(v => v === null).length;
  if (un > en && en === 0) return { title: head, text: `${un} of your values are NULL, but the answer has none. In Oracle anything + NULL is NULL: wrap the column that can be empty, e.g. \`NVL(commission, 0)\`.` };
  if (en > un) return { title: head, text: `The answer has NULL in ${en} rows where you show a value. Don't replace NULL there (no NVL), or check COUNT(*) vs COUNT(column).` };
  const ne = ev.filter(isNum).map(Number).sort((a, b) => a - b), nu = uv.filter(isNum).map(Number).sort((a, b) => a - b);
  if (ne.length === ev.length - en && nu.length === uv.length - un && ne.length === nu.length && ne.length) {
    const d = Math.max(...ev.filter(isNum).map(dec));
    const r = (x, k) => Math.round(x * 10 ** k) / 10 ** k;
    if (nu.every((x, k) => r(x, d) === r(ne[k], d))) return { title: head, text: `Your numbers need rounding: the answer has ${d ? d + ' decimal place' + (d > 1 ? 's' : '') : 'whole numbers'}. Use \`ROUND(expression, ${d})\`.` };
    if (nu.every((x, k) => Math.trunc(x) === ne[k])) return { title: head, text: 'The answer cuts the decimals off (no rounding up). Use `TRUNC(expression)`, or FLOOR.' };
    const ratio = ne[ne.length - 1] ? nu[nu.length - 1] / ne[ne.length - 1] : 0;
    if (ratio && Math.abs(ratio - 1) > 1e-6 && nu.every((x, k) => Math.abs(x - ne[k] * ratio) <= Math.abs(ne[k] * ratio) * 1e-6 + 0.01)) {
      const rr = Math.round(ratio * 1000) / 1000;
      return { title: head, text: `Every value is ${rr > 1 ? rr + ' times' : '1/' + Math.round(1 / ratio * 1000) / 1000 + ' of'} the answer's. Check the formula (×12 for yearly, /100 for a percent, the right column).` };
    }
    if (/COUNT\s*\(/i.test(sql) || /COUNT/i.test(name)) {
      const s = { title: head, text: 'Check what you count: COUNT(*) counts every row, COUNT(column) skips NULLs, COUNT(DISTINCT column) counts different values. Also check the WHERE / JOIN that decides which rows are counted.' };
      return s;
    }
  }
  const ue = uv.map(norm), ee = ev.map(norm);
  if (bagDiff(ue.map(U), ee.map(U)).length === 0) return { title: head, text: 'Same text, different capital letters. Check UPPER / LOWER / INITCAP (INITCAP makes \'john smith\' → \'John Smith\').' };
  const sq = s => U(s).replace(/\s+/g, ' ').trim();
  if (bagDiff(ue.map(sq), ee.map(sq)).length === 0) return { title: head, text: 'Same text, different spaces. Check the spaces you add with ||, TRIM, or TO_CHAR \'FM\' (which removes padding).' };
  const onlyE = bagDiff(ee, ue).slice(0, 3), onlyU = bagDiff(ue, ee).slice(0, 3);
  const dates = ev.some(v => /^\d{4}-\d\d-\d\d/.test(String(v)));
  return { title: head, text: `The answer has values like ${onlyE.map(v => '`' + v + '`').join(', ')}; you have ${onlyU.map(v => '`' + v + '`').join(', ')}.` + (dates ? ' Check the date maths (ADD_MONTHS, + days, LAST_DAY, TRUNC).' : /^\d/.test(onlyE[0] || '') ? ' Check the formula and which column it uses.' : ' Check the expression, the format mask, or the || joins.') };
}

export function compare(exp, res, sql, q = {}) {
  const F = []; const add = (title, text, rows) => F.push({ title, text, rows });
  const E = exp.rows, R = res.rows, ne = exp.columns.length, nr = res.columns.length;
  const { t } = scan(sql); const top = flat(t);
  const sig = (rows, j) => rows.map(r => norm(r[j])).sort().join('␟');

  if (nr !== ne) {
    let detail = '';
    if (E.length === R.length) {
      const us = res.columns.map((_, i) => sig(R, i)), es = exp.columns.map((_, j) => sig(E, j));
      const extra = res.columns.filter((_, i) => !es.includes(us[i])), miss = exp.columns.filter((_, j) => !us.includes(es[j]));
      if (extra.length) detail += ` Not asked for: ${extra.join(', ')}.`;
      if (miss.length) detail += ` Missing: ${miss.join(', ')}.`;
    }
    const sel = clauses(t).SELECT;
    const glued = nr < ne && sel && splitTop(sel).find(it => { const w = it.trim().split(/\s+/); return w.length === 2 && /^[\w.]+$/.test(w[0]) && exp.columns.some(c => U(c) === U(w[1])); });
    if (glued) { add('A comma is missing', `\`${glued}\` reads as one column with the alias ${U(glued.trim().split(/\s+/)[1])}. Write \`${glued.trim().split(/\s+/).join(', ')}\`.`); return F; }
    add(`You show ${nr} column${nr > 1 ? 's' : ''}, the question wants ${ne}`, `Show exactly: \`${q.cols || exp.columns.join(', ')}\`.${detail}${/\bSELECT\s+(DISTINCT\s+)?(\w+\.)?\*/i.test(top) ? ' Replace * with that column list.' : ''}`);
    return F;
  }
  const ek = E.map(key), uk = R.map(key);
  const missing = bagDiff(ek, uk), extra = bagDiff(uk, ek);
  const pick = (keys, rows, list) => { const want = new Map(); list.forEach(k => want.set(k, (want.get(k) || 0) + 1)); const out = []; keys.forEach((k, i) => { const c = want.get(k); if (c && out.length < 3) { out.push(rows[i]); want.set(k, c - 1); } }); return out; };

  if (!missing.length && !extra.length) {
    if (!q.ordered) return F;
    const rev = [...uk].reverse();
    if (!/\bORDER\s+BY\b/i.test(top)) add('The rows are right, but not sorted', /\bORDER\s+BY\b/i.test(t) ? 'Your ORDER BY is only inside a subquery. Add ORDER BY at the outer level.' : 'Add ORDER BY. Without it Oracle returns rows in no guaranteed order.');
    else if (rev.every((k, i) => k === ek[i])) add('Your order is reversed', 'Switch ASC ↔ DESC (ASC is the default; DESC puts the biggest / latest first).');
    else {
      const i = ek.findIndex((k, j) => k !== uk[j]);
      add('The rows are right, but the order isn\'t', `First difference at row ${i + 1}. Check which columns you sort by and ASC / DESC. If rows tie on the first column, the question may need a second sort column.`, { label: `Row ${i + 1}`, cols: exp.columns, rows: [E[i], R[i]], tags: ['Answer', 'Yours'] });
    }
    return F;
  }
  if (!R.length) add('Your query returns no rows', 'A condition is never true. Look at the WHERE / JOIN conditions below.');
  const uniq = a => [...new Set(a)].sort().join('␞');
  if (R.length > new Set(uk).size && uniq(uk) === uniq(ek) && E.length === new Set(ek).size) add('You have duplicate rows', 'The same row appears more than once. Use `SELECT DISTINCT`, or GROUP BY. If it comes from a join, check the join condition.');
  else if (E.length > new Set(ek).size && R.length === new Set(uk).size && uniq(uk) === uniq(ek)) add('The answer keeps duplicate rows', 'You removed duplicates (DISTINCT or GROUP BY), but the question wants every row.');
  else if (R.length >= 4 * Math.max(1, E.length) && (/,/.test(flat(clauses(t).FROM || '')) || /\bJOIN\b/i.test(t))) add('Far too many rows: the join multiplies rows', 'Each row is paired with many rows of the other table. Check the join condition matches the right key columns (e.g. `e.department = d.department`).');
  else if (E.length === R.length) {
    const us = res.columns.map((_, i) => sig(R, i)), es = exp.columns.map((_, j) => sig(E, j));
    const bad = exp.columns.map((_, i) => i).filter(i => us[i] !== es[i]);
    const sw = bad.find(i => es.indexOf(us[i]) >= 0 && es.indexOf(us[i]) !== i);
    if (sw !== undefined) add('The columns are in the wrong order', `Your column ${sw + 1} (${res.columns[sw]}) holds what the answer shows in position ${es.indexOf(us[sw]) + 1}. Order: \`${q.cols || exp.columns.join(', ')}\`.`);
    else if (bad.length) for (const i of bad.slice(0, 2)) F.push(explainColumn(i, exp, res, sql));
    else add('Every column has the right values, but they are paired up wrongly', 'Each column on its own is right, yet the rows mix them up. Check the join condition (which columns are matched).');
  }
  // what the extra / missing rows have in common
  const colLevel = F.some(f => /^(Column \d|The columns are|Every column)/.test(f.title));
  const exRows = colLevel ? [] : pick(uk, R, extra), miRows = colLevel ? [] : pick(ek, E, missing);
  const allMissing = pick(ek, E, missing.slice()), allExtra = pick(uk, R, extra.slice());
  for (let j = 0; j < ne; j++) {
    const col = res.columns[j];
    if (extra.length && allExtra.every(r => r[j] === null) && !E.some(r => r[j] === null)) { add(`The extra rows have no ${col}`, `Rows with an empty ${col} shouldn't be there. Use an inner JOIN instead of LEFT JOIN, or add \`${col} IS NOT NULL\`.`); break; }
    if (missing.length && allMissing.every(r => r[j] === null) && !R.some(r => r[j] === null)) {
      const neg = new RegExp(`\\b${col}\\s*(<>|!=|NOT\\s+(IN|LIKE))`, 'i').test(t);
      add(`The missing rows have no ${col} (NULL)`, neg ? `Your WHERE uses <> / NOT IN / NOT LIKE on ${col}, and NULL never passes those (NULL <> 'x' is unknown, not true). Add \`OR ${col} IS NULL\`, or use NVL(${col}, '…').`
        : /\bJOIN\b/i.test(t) && !/\b(LEFT|RIGHT|FULL)\b/i.test(t) ? 'They have no match in the other table, and an inner JOIN drops them. Use `LEFT JOIN` to keep every row of the first table.' : `Your query drops rows where ${col} is empty. Check the filters on ${col}.`);
      break;
    }
  }
  if (missing.length && !extra.length && /\bJOIN\b/i.test(t) && !/\b(LEFT|RIGHT|FULL)\b/i.test(t) && !F.some(f => /missing rows have no/.test(f.title)))
    add('Rows without a match are dropped', 'An inner JOIN keeps only rows that match in both tables. If the question wants every row of one table (even with no match, e.g. a count of 0), use `LEFT JOIN`.');
  // > vs >= at the edge
  for (const m of t.matchAll(/(?:\b\w+\.)?(\w+)\s*(>=|<=|>|<)\s*(-?\d+(?:\.\d+)?)/g)) {
    const j = res.columns.findIndex(c => U(c) === U(m[1])); if (j < 0) continue;
    const at = rows => rows.some(r => Number(r[j]) === Number(m[3]));
    if ((m[2] === '>' || m[2] === '<') && at(allMissing)) { add(`Rows with ${U(m[1])} exactly ${m[3]} are missing`, `\`${m[2]}\` leaves out the value itself. "At least" / "at most" / "from … to" include it: use \`${m[2]}=\`.`); break; }
    if ((m[2] === '>=' || m[2] === '<=') && at(allExtra)) { add(`Rows with ${U(m[1])} exactly ${m[3]} shouldn't be there`, `"More than" / "less than" leave the value out: use \`${m[2][0]}\` instead of \`${m[2]}\`.`); break; }
  }
  if (exRows.length) add(`${extra.length} row${extra.length > 1 ? 's' : ''} shouldn't be in your result`, 'Find what they have in common: that is the condition your WHERE / JOIN is missing.', { cols: res.columns, rows: exRows, more: extra.length - exRows.length });
  if (miRows.length) add(`${missing.length} row${missing.length > 1 ? 's are' : ' is'} missing from your result`, 'Your WHERE / JOIN removes these. Find the condition that excludes them.', { cols: exp.columns, rows: miRows, more: missing.length - miRows.length });
  return F;
}

// ---------- putting it together ----------
export async function diagnose(db, { sql, run, res, exp, q, checked }) {
  const schema = await getSchema(db);
  let F = [];
  if (run && run.error) {
    F = explainError(run.error, sql, schema);
    F.push(...(await lint(db, sql, schema, { wrong: true })).filter(x => x.lvl === 1 && !(/ORA-018(61|43)/.test(run.error.ora) && /is a date/.test(x.title))));
  } else if (res && exp) {
    const cmp = compare(exp, res, sql, q);
    const lt = await lint(db, sql, schema, { zero: !res.rows.length, fewer: res.rows.length < exp.rows.length, more: res.rows.length > exp.rows.length, wrong: true });
    // a definite cause found in the SQL goes first; the row lists come last
    const sure = lt.filter(x => x.lvl === 1);
    F = [...sure, ...cmp.filter(x => !x.rows).slice(0, sure.length ? 2 : 4), ...lt.filter(x => x.lvl !== 1), ...cmp.filter(x => x.rows)];
    if (!F.length && checked) F = checked.filter(c => !c.ok && c.fix).map(c => ({ title: c.label, text: c.fix }));
  } else if (res) {
    F = await lint(db, sql, schema, { zero: !res.rows.length, wrong: !res.rows.length });
  }
  const seen = new Set();
  return F.filter(x => { const k = x.title; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 6);
}

function mini(r) {
  const td = v => { const d = display(v); return d === null ? '<td class="nul">(null)</td>' : `<td>${esc(d)}</td>`; };
  return `<div class="grid mini"><table><thead><tr>${r.tags ? '<th></th>' : ''}${r.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${r.rows.map((row, i) => `<tr>${r.tags ? `<th>${esc(r.tags[i])}</th>` : ''}${row.map(td).join('')}</tr>`).join('')}</tbody></table></div>${r.more > 0 ? `<div class="cnt">…and ${r.more} more</div>` : ''}`;
}
export function renderFindings(F, { heading = "What's wrong", empty = '' } = {}) {
  if (!F.length) return empty ? `<div class="why ok"><h4>${esc(heading)}</h4><p>${md(empty)}</p></div>` : '';
  return `<div class="why"><h4>${esc(heading)}</h4><ol>${F.map(f => `<li><b>${md(f.title)}</b><p>${md(f.text)}</p>${f.rows ? mini(f.rows) : ''}</li>`).join('')}</ol></div>`;
}
export function renderExpected(exp, n = 8) {
  if (!exp) return '';
  return `<details class="expd"><summary>See the expected result (${exp.rows.length} row${exp.rows.length === 1 ? '' : 's'}${exp.rows.length > n ? `, first ${n} shown` : ''})</summary>${mini({ cols: exp.columns, rows: exp.rows.slice(0, n) })}</details>`;
}

// ---------- after two tries: exactly which part differs from the model answer ----------
function tokens(sql) {
  const s = sql.replace(/--[^\n]*/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/;\s*$/, '');
  return s.match(/'(?:[^']|'')*'|"[^"]*"|\w+(?:\.\w+|\.\*)*|<=|>=|<>|!=|\|\||\S/g) || [];
}
const tkey = x => x[0] === "'" ? x : x[0] === '"' ? U(x) : U(x).replace(/^\w+\./, '');   // text values keep their case; table prefixes ignored
const CLAUSE = /^(SELECT|FROM|WHERE|GROUP|HAVING|ORDER|UNION|MINUS|INTERSECT|SET|VALUES|INTO|UPDATE|DELETE|INSERT|CONNECT|START)$/i;
function clauseList(toks) {
  const out = []; let d = 0, cur = null;
  toks.forEach((x, i) => {
    if (x === '(') d++; else if (x === ')') d--;
    if (!d && CLAUSE.test(x) && x !== '(') {
      let name = U(x);
      if ((name === 'GROUP' || name === 'ORDER' || name === 'CONNECT') && /^BY$/i.test(toks[i + 1] || '')) name += ' BY';
      if (name === 'UNION' && /^ALL$/i.test(toks[i + 1] || '')) name += ' ALL';
      cur = { name, toks: [] }; out.push(cur); return;
    }
    if (cur && /^(BY|ALL)$/i.test(x) && !cur.toks.length && / (BY|ALL)$/.test(cur.name)) return;
    if (!cur) { cur = { name: '', toks: [] }; out.push(cur); }
    cur.toks.push(x);
  });
  return out;
}
function lcs(a, b) {
  const n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const ka = new Array(n).fill(false), kb = new Array(m).fill(false); let i = 0, j = 0;
  while (i < n && j < m) { if (a[i] === b[j]) { ka[i++] = kb[j++] = true; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  return { len: L[0][0], ka, kb };
}
function joinToks(toks, keep, cls) {
  let h = '';
  toks.forEach((x, i) => {
    const prev = toks[i - 1];
    const tight = i === 0 || x === ',' || x === ')' || prev === '(' || x === '.' || (x === '(' && prev && /^\w+$/.test(prev) && !/^(AND|OR|IN|ON|FROM|WHERE|SELECT|EXISTS|AS|THEN|ELSE|VALUES|INTO|NOT|ALL|ANY)$/i.test(prev));
    h += (tight ? '' : ' ') + (keep && !keep[i] ? `<mark class="${cls}">${esc(x)}</mark>` : esc(x));
  });
  return h;
}
export function exactDiff(userSql, answers) {
  const ut = tokens(userSql); if (!ut.length) return '';
  let best = null;
  for (const a of answers.filter(Boolean)) { const at = tokens(a); const s = lcs(ut.map(tkey), at.map(tkey)).len / Math.max(ut.length, at.length); if (!best || s > best.s) best = { at, s }; }
  if (!best) return '';
  const uc = clauseList(ut), ac = clauseList(best.at);
  const aliasesOf = sql => new Set(tablesIn(scan(sql).t).map(x => x.alias).filter(Boolean).map(U));
  const ua = aliasesOf(userSql), aa = aliasesOf(best.at.join(' '));
  const rows = []; const used = new Set();
  for (const a of ac) {
    const ui = uc.findIndex((u, i) => !used.has(i) && u.name === a.name);
    if (ui < 0) { rows.push(`<li><b>Add ${esc(a.name || 'this')}</b><div class="dl"><span>Model</span><code>${esc(a.name)} ${joinToks(a.toks, a.toks.map(() => false), 'add')}</code></div></li>`); continue; }
    used.add(ui); const u = uc[ui];
    const ak = a.toks.map(tkey), uk = u.toks.map(tkey);
    if (ak.join(' ') === uk.join(' ')) continue;
    const d = lcs(uk, ak);
    u.toks.forEach((x, i) => { if (ua.has(U(x))) d.ka[i] = true; });   // table aliases are a free choice
    a.toks.forEach((x, i) => { if (aa.has(U(x))) d.kb[i] = true; });
    if (d.ka.every(Boolean) && d.kb.every(Boolean)) continue;
    rows.push(`<li><b>${esc(a.name || 'Statement')}</b><div class="dl"><span>Yours</span><code>${esc(u.name)} ${joinToks(u.toks, d.ka, 'del')}</code></div><div class="dl"><span>Model</span><code>${esc(a.name)} ${joinToks(a.toks, d.kb, 'add')}</code></div></li>`);
  }
  uc.forEach((u, i) => { if (!used.has(i)) rows.push(`<li><b>Remove ${esc(u.name || 'this part')}</b><div class="dl"><span>Yours</span><code>${joinToks([u.name, ...u.toks].filter(Boolean), [u.name, ...u.toks].filter(Boolean).map(() => false), 'del')}</code></div></li>`); });
  if (!rows.length) return `<div class="exact"><h4>Exactly what to change</h4><p>Your query matches the model answer word for word (ignoring capitals of keywords and table prefixes). Check spaces inside text values.</p></div>`;
  return `<div class="exact"><h4>Exactly what to change</h4><p class="sub">Part by part against the model answer. <mark class="del">Red</mark> = change or remove in yours, <mark class="add">green</mark> = what the model has there. (Another way of writing it is fine if it gives the same rows.)</p><ol>${rows.join('')}</ol></div>`;
}

// ---------- step-by-step: run the query one stage at a time, in the order Oracle processes it ----------
const unmask = (t, lits) => t.replace(/(['"])#(\d+)\1/g, (_, q, i) => q + lits[+i].split(q).join(q + q) + q);
function clausePos(t) {   // top-level clauses with their positions
  const f = U(flat(t)), out = []; const re = /\b(SELECT|FROM|WHERE|GROUP\s+BY|HAVING|ORDER\s+BY|UNION|MINUS|INTERSECT)\b/g; let m;
  while ((m = re.exec(f))) out.push({ k: m[1].replace(/\s+/, ' '), s: m.index, e: m.index + m[0].length });
  return out.map((p, i) => ({ ...p, end: i + 1 < out.length ? out[i + 1].s : t.length }));
}
const ONE = s => s.replace(/\s+/g, ' ').trim();
export async function traceSelect(db, sql) {
  const { t: raw, lits } = scan(sql);
  const t = raw.replace(/;\s*$/, '').trim();
  if (!/^SELECT\b/i.test(t) || /;/.test(t)) return null;
  const cp = clausePos(t);
  if (cp.some(p => /UNION|MINUS|INTERSECT/.test(p.k))) return null;
  const get = k => { const p = cp.find(x => x.k === k); return p ? t.slice(p.e, p.end).trim() : null; };
  const part = { SELECT: get('SELECT'), FROM: get('FROM'), WHERE: get('WHERE'), 'GROUP BY': get('GROUP BY'), HAVING: get('HAVING'), 'ORDER BY': get('ORDER BY') };
  if (!part.FROM) return null;
  const U_ = s => unmask(s, lits);
  const go = async q => { const r = await runScript(db, q); if (r.error) return { error: r.error.ora }; const res = lastResult(r); return { rows: res ? res.rows.length : 0, res }; };
  const steps = [];
  // subqueries: innermost first, placed before the clause that holds them
  const subs = []; let d = 0; const stack = [];
  for (let i = 0; i < t.length; i++) {
    if (t[i] === '(') { stack.push({ i, sel: /^\(\s*SELECT\b/i.test(t.slice(i, i + 12)) }); d++; }
    else if (t[i] === ')' && stack.length) { const o = stack.pop(); d--; if (o.sel) subs.push({ s: o.i, e: i, depth: stack.length, text: t.slice(o.i + 1, i).trim() }); }
  }
  subs.sort((a, b) => b.depth - a.depth || a.s - b.s);
  const fail = (step) => { steps.push(step); return steps; };
  const whereIn = s => (cp.filter(p => p.s < s.s).pop() || { k: 'SELECT' }).k;
  const subStep = async s => {
    const r = await go(U_(s.text));
    const st = { kind: 'sub', clause: whereIn(s), sql: ONE(U_(s.text)) };
    if (r.error) { if (/ORA-00904/.test(r.error)) return { ...st, correlated: true }; return { ...st, error: r.error }; }
    return { ...st, rows: r.rows, values: r.res ? r.res.rows.slice(0, 5).map(x => x.map(display).join(' | ')) : [] };
  };
  // 0. parse: Oracle checks grammar, then names, for the whole statement before any row is read
  const full = await go(U_(t));
  const GRAMMAR = /ORA-(00933|00936|00923|00905|00907|00924|01756|00911|00920|00909|00938|00917|00921|00906|25156|01719)/;
  steps.push({ kind: 'parse', error: full.error || null, stage: full.error ? (GRAMMAR.test(full.error) ? 'grammar' : /ORA-(00942|00904|00918|00937|00979|00934|00935|30483|01468|01416)/.test(full.error) ? 'names' : 'run') : null });
  const distinct = /^DISTINCT\b/i.test(part.SELECT || '');
  const order = ['FROM', 'WHERE', 'GROUP BY', 'HAVING', 'SELECT', 'DISTINCT', 'ORDER BY'];
  const done = new Set();
  for (const k of order) {
    if (k === 'DISTINCT' ? !distinct : k !== 'FROM' && k !== 'SELECT' && !part[k]) continue;
    for (const s of subs.filter(x => !done.has(x) && whereIn(x) === k)) {
      done.add(s); const st = await subStep(s); steps.push(st); if (st.error) return steps;
    }
    const from = `FROM ${U_(part.FROM)}`, where = part.WHERE ? ` WHERE ${U_(part.WHERE)}` : '', gb = part['GROUP BY'] ? ` GROUP BY ${U_(part['GROUP BY'])}` : '', hv = part.HAVING ? ` HAVING ${U_(part.HAVING)}` : '';
    let q, what;
    if (k === 'FROM') { q = `SELECT COUNT(*) ${from}`; what = 'rows'; }
    else if (k === 'WHERE') { q = `SELECT COUNT(*) ${from}${where}`; what = 'rows'; }
    else if (k === 'GROUP BY') { q = `SELECT COUNT(*) FROM (SELECT 1 ${from}${where}${gb})`; what = 'groups'; }
    else if (k === 'HAVING') { q = `SELECT COUNT(*) FROM (SELECT 1 ${from}${where}${gb}${hv})`; what = 'groups'; }
    else if (k === 'SELECT') { q = `SELECT ${U_(distinct ? part.SELECT.replace(/^DISTINCT\s+/i, '') : part.SELECT)} ${from}${where}${gb}${hv}`; what = 'result'; }
    else if (k === 'DISTINCT') { q = `SELECT ${U_(part.SELECT)} ${from}${where}${gb}${hv}`; what = 'result'; }
    else { q = U_(t); what = 'result'; }
    const r = await go(q);
    const text = k === 'SELECT' ? `SELECT ${U_(distinct ? part.SELECT.replace(/^DISTINCT\s+/i, '') : part.SELECT)}` : k === 'DISTINCT' ? 'DISTINCT' : `${k} ${U_(part[k])}`;
    if (r.error) return fail({ kind: 'clause', clause: k, text: ONE(text), error: r.error });
    const n = what === 'result' ? r.rows : Number((r.res.rows[0] || [0])[0]);
    steps.push({ kind: 'clause', clause: k, text: ONE(text), what, n, cols: what === 'result' ? r.res.columns : null,
      sample: what === 'result' ? r.res.rows.slice(0, 3).map(x => x.map(display).join(' | ')) : null });
  }
  return steps;
}
const DOES = { FROM: 'reads the table(s) and joins them', WHERE: 'keeps only the rows that pass (ROWNUM is numbered here, as rows pass)', 'GROUP BY': 'puts the rows into groups', HAVING: 'keeps only the groups that pass', SELECT: 'works out the columns and expressions for each row', DISTINCT: 'removes duplicate rows', 'ORDER BY': 'sorts the final rows' };
export function traceText(steps) {
  if (!steps) return '';
  return steps.map((s, i) => {
    const n = `Step ${i}`;
    if (s.kind === 'parse') return `${n}. Parse (Oracle checks the grammar, then the table/column names, of the whole statement before reading any row): ${!s.error ? 'OK' : s.stage === 'run' ? `OK. The error ${s.error} comes later, while the rows are being processed, at the step marked FAILS below.` : `FAILS at the ${s.stage === 'grammar' ? 'grammar check' : 'names check'} with ${s.error}. Nothing runs. The steps below were run one by one by the lab only to show which clause holds the problem.`}`;
    if (s.kind === 'sub') return s.correlated ? `${n}. Subquery inside ${s.clause} (${s.sql}): uses a column of the outer query, so Oracle runs it once for every outer row.`
      : s.error ? `${n}. Subquery inside ${s.clause} (${s.sql}): FAILS with ${s.error}`
      : `${n}. Subquery inside ${s.clause} runs first (${s.sql}): gives ${s.rows} row(s)${s.values.length ? ': ' + s.values.join('; ') + (s.rows > s.values.length ? '; …' : '') : ''}`;
    if (s.error) return `${n}. ${s.text}: FAILS with ${s.error}`;
    return `${n}. ${s.text}: ${DOES[s.clause]} → ${s.n} ${s.what === 'result' ? 'row(s), columns ' + s.cols.join(', ') + (s.sample.length ? '; first: ' + s.sample.join('; ') : '') : s.what}`;
  }).join('\n');
}
