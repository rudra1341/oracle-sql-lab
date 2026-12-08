export default {
  title: 'Performance',
  steps: [
    { type: 'concept', title: 'EXPLAIN PLAN',
      say: 'Shows how Oracle will run a query: a full table scan or an index, the join method, and the cost.',
      code: `EXPLAIN PLAN FOR
SELECT * FROM employees WHERE employee_id = 5;

SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY);    -- read the plan`,
      try: 'Change the WHERE to salary = 5: no index on salary → TABLE ACCESS FULL.',
      trap: 'The plan is read from the most indented line outwards. Lower cost is better, but only compare plans of the same query.' },

    { type: 'concept', title: 'Indexes change the plan',
      say: 'Without an index, Oracle reads the whole table. With an index, it jumps straight to the matching rows.',
      code: `EXPLAIN PLAN FOR SELECT * FROM employees WHERE hire_date >= DATE '2016-12-01';
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY);              -- TABLE ACCESS FULL

CREATE INDEX emp_hire_ix ON employees (hire_date);
EXPLAIN PLAN FOR SELECT * FROM employees WHERE hire_date >= DATE '2016-12-01';
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY);              -- INDEX RANGE SCAN`,
      try: 'Widen the range to 2003: when most of the table matches, a full scan can be cheaper and the optimizer picks it again.',
      trap: 'An index helps when you select a small slice of the table. For most of the rows, a full scan is faster.' },

    { type: 'concept', title: 'A function on the column hides the index',
      say: 'WHERE UPPER(col) = … or TO_CHAR(date) = … cannot use a normal index on col.',
      code: `CREATE INDEX emp_hire_ix ON employees (hire_date);

EXPLAIN PLAN FOR SELECT * FROM employees WHERE TO_CHAR(hire_date, 'YYYY-MM') = '2016-12';
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY);     -- full scan: the function hides the column

EXPLAIN PLAN FOR SELECT * FROM employees
WHERE hire_date >= DATE '2016-12-01' AND hire_date < DATE '2017-01-01';
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY);     -- index range scan`,
      try: 'Alternative: CREATE INDEX … ON employees (UPPER(last_name)) is a function-based index for UPPER searches.',
      trap: "Same for LIKE '%abc': a leading % cannot use an index. LIKE 'abc%' can." },

    { type: 'concept', title: 'OR across columns → UNION',
      say: 'OR across two different indexed columns often forces a full scan. Splitting the query with UNION lets each half use its own index (M04 knowledge check).',
      code: `CREATE INDEX emp_hire_ix ON employees (hire_date);
CREATE INDEX emp_last_ix ON employees (last_name);

SELECT employee_id FROM employees WHERE hire_date = DATE '2016-12-26'
UNION
SELECT employee_id FROM employees WHERE last_name = 'McNee';`,
      try: 'Write it with OR instead, and EXPLAIN both versions.',
      trap: 'Use UNION, not UNION ALL, when a row could match both halves. Otherwise it appears twice.' },

    { type: 'concept', title: 'Checklist for slow queries',
      say: 'What the course expects you to say about performance.',
      code: `-- 1. Filter early: WHERE before GROUP BY; HAVING only for conditions on aggregates
-- 2. Select only the columns you need (avoid SELECT *)
-- 3. Index the columns used in WHERE and JOIN; check with EXPLAIN PLAN
-- 4. No functions on indexed columns in WHERE (or use a function-based index)
-- 5. Ranges instead of TO_CHAR/EXTRACT on dates
-- 6. EXISTS instead of IN for big correlated checks; UNION ALL when duplicates are impossible
-- 7. Table size, joins and aggregation all affect speed (M04 knowledge check: "all of these")
SELECT 'read the comments above' AS tip FROM dual;`,
      try: 'Pick one tip and test it with EXPLAIN PLAN.',
      trap: 'The cost-based optimizer uses table statistics. Stale statistics lead to bad plans.' },

    { type: 'q', level: 'Medium', title: 'Rewrite for the index',
      prompt: "This query cannot use an index on hire_date: `SELECT employee_id, hire_date FROM employees WHERE TO_CHAR(hire_date, 'YYYY') = '2015'`. Rewrite it with a **date range** so it returns the **same rows**, sorted by employee_id.",
      cols: 'EMPLOYEE_ID, HIRE_DATE', ordered: true,
      mustNot: [[/TO_CHAR|EXTRACT|TRUNC/i, 'The point is to keep the hire_date column free of functions. Use a range.']],
      answer: `SELECT employee_id, hire_date
FROM   employees
WHERE  hire_date >= DATE '2015-01-01'
AND    hire_date <  DATE '2016-01-01'
ORDER  BY employee_id;`,
      hints: ['From 1 Jan 2015 up to (but not including) 1 Jan 2016.'] },

    { type: 'q', level: 'Medium', title: 'Rewrite OR as UNION',
      prompt: "Return employee_ids of people **hired on 2016-12-26** or whose **last_name is 'McNee'**, written with **UNION** instead of OR. Sort by employee_id.",
      cols: 'EMPLOYEE_ID', ordered: true,
      must: [[/UNION/i, 'Use UNION here.']],
      answer: `SELECT employee_id FROM employees WHERE hire_date = DATE '2016-12-26'
UNION
SELECT employee_id FROM employees WHERE last_name = 'McNee'
ORDER  BY employee_id;`,
      hints: ['One SELECT per condition, joined by UNION, with ORDER BY once at the end.'] },

    { type: 'q', level: 'Medium', title: 'Search a function-based index can serve',
      prompt: "Create a **function-based index** on UPPER(last_name), then **end with** a case-insensitive search for last name **'o''leary'** (any case) showing employee_id and last_name.",
      cols: 'EMPLOYEE_ID, LAST_NAME', ordered: false,
      must: [[/CREATE\s+INDEX/i, 'Create the index first.'], [/UPPER\s*\(\s*last_name\s*\)/i, 'Search with UPPER(last_name) so the index can be used.']],
      answer: `CREATE INDEX emp_upper_ln_ix ON employees (UPPER(last_name));
SELECT employee_id, last_name FROM employees WHERE UPPER(last_name) = 'O''LEARY';`,
      hints: ["The WHERE must use exactly the same expression as the index: UPPER(last_name).", "The apostrophe doubles: 'O''LEARY'."] },
  ],
};
