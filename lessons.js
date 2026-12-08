import t2 from './t02.js';
import t3 from './t03.js';
import t4 from './t04.js';
import t5 from './t05.js';
import t6 from './t06.js';
import t7 from './t07.js';
import t8 from './t08.js';
import t9 from './t09.js';
import t10 from './t10.js';
import t11 from './t11.js';
import t12 from './t12.js';
import t13 from './t13.js';
import t14 from './t14.js';
import t15 from './t15.js';
// Course content. Each topic = small runnable concept cards, then practice questions checked against a reference answer.
export const ROADMAP = [
  { n: 1, title: 'SELECT basics and operators', parts: ['Aliases', 'DISTINCT', '||', 'WHERE', 'AND / OR', 'BETWEEN', 'IN', 'LIKE', 'NULL', 'ORDER BY'] },
  { n: 2, title: 'Character and number functions', parts: ['UPPER / LOWER / INITCAP', 'SUBSTR / INSTR', 'LENGTH', 'LPAD / RPAD / TRIM', 'REPLACE', 'ROUND / TRUNC', 'CEIL / FLOOR / MOD'] },
  { n: 3, title: 'Date and conversion functions', parts: ['SYSDATE', 'MONTHS_BETWEEN', 'ADD_MONTHS / LAST_DAY / NEXT_DAY', 'EXTRACT', 'TO_CHAR formats', 'TO_DATE / TO_NUMBER', 'Date arithmetic'] },
  { n: 4, title: 'NULL and conditional functions', parts: ['NVL / NVL2', 'NULLIF / COALESCE', 'CASE', 'DECODE'] },
  { n: 5, title: 'Aggregation', parts: ['COUNT variants', 'SUM / AVG / MIN / MAX', 'GROUP BY', 'HAVING', 'Nested aggregates', 'LISTAGG'] },
  { n: 6, title: 'Joins', parts: ['INNER', 'LEFT / RIGHT / FULL', 'Self join', 'CROSS', '3+ tables', 'Non-equi join'] },
  { n: 7, title: 'Subqueries', parts: ['Single-row', 'IN / ANY / ALL', 'Pair matching', 'Correlated', 'EXISTS / NOT EXISTS', 'In FROM and HAVING'] },
  { n: 8, title: 'Set operators', parts: ['UNION', 'UNION ALL', 'INTERSECT', 'MINUS'] },
  { n: 9, title: 'Top-N and ranking', parts: ['ROWNUM', 'Top-N with ties', 'WITH', 'RANK / DENSE_RANK / ROW_NUMBER', 'PARTITION BY'] },
  { n: 10, title: 'ROLLUP and CUBE', parts: ['ROLLUP', 'CUBE', 'GROUPING'] },
  { n: 11, title: 'Regular expressions', parts: ['REGEXP_LIKE', 'REGEXP_SUBSTR', 'REGEXP_REPLACE', 'REGEXP_INSTR / COUNT'] },
  { n: 12, title: 'DDL, DML and TCL', parts: ['CREATE / ALTER / DROP', 'Constraints', 'INSERT / UPDATE / DELETE', 'MERGE', 'COMMIT / ROLLBACK / SAVEPOINT', 'TRUNCATE vs DELETE'] },
  { n: 13, title: 'Database objects', parts: ['Views', 'Sequences', 'Synonyms', 'Indexes', 'Triggers', 'GRANT / REVOKE'] },
  { n: 14, title: 'Performance', parts: ['EXPLAIN PLAN', 'Index-friendly WHERE', 'OR vs UNION'] },
  { n: 15, title: 'Mock round', parts: ['Olympic-style questions', 'Real-estate-style questions', 'Mixed hands-on'] },
];

export const TOPICS = {
  2: t2, 3: t3, 4: t4, 5: t5, 6: t6, 7: t7, 8: t8, 9: t9, 10: t10, 11: t11, 12: t12, 13: t13, 14: t14, 15: t15,
  1: {
    title: 'SELECT basics and operators',
    steps: [
      { type: 'concept', title: 'SELECT, maths and aliases',
        say: 'Pick columns, calculate new ones, and rename them with AS.',
        code: `SELECT first_name,
       salary,
       salary * 12 AS annual_salary,   -- alias: shows as ANNUAL_SALARY
       salary * 12 "Yearly Pay"        -- double quotes keep spaces and case
FROM   employees
WHERE  employee_id <= 3;`,
        try: 'Change "Yearly Pay" to \'Yearly Pay\' (single quotes) and run it.',
        trap: 'Single quotes are for text values; aliases with spaces need double quotes.' },

      { type: 'concept', title: 'DISTINCT',
        say: 'Removes repeated rows from the result.',
        code: `SELECT DISTINCT division
FROM   departments;`,
        try: 'Now run: SELECT DISTINCT department, gender FROM employees WHERE department = \'Toys\';',
        trap: 'DISTINCT applies to the whole row (every column together), not just the first column.' },

      { type: 'concept', title: 'Joining text with ||',
        say: '|| glues values into one string. Numbers are converted to text automatically.',
        code: `SELECT first_name || ' ' || last_name AS full_name,
       'Earns $' || salary            AS pay_text,
       'Mail: ' || email              AS mail_text      -- employee 4 has no email
FROM   employees
WHERE  employee_id <= 4;`,
        try: 'Run: SELECT CONCAT(first_name, \' \', last_name) FROM employees;',
        trap: 'Oracle CONCAT takes exactly 2 arguments (3 gives ORA-00909). In Oracle, NULL inside || just disappears.' },

      { type: 'concept', title: 'WHERE with comparison operators',
        say: 'Use =, <> (or !=), <, >, <=, >=. Text goes in single quotes, and dates use DATE \'YYYY-MM-DD\'.',
        code: `SELECT first_name, department, hire_date
FROM   employees
WHERE  department = 'Toys'
AND    hire_date >= DATE '2016-01-01';`,
        try: "Change 'Toys' to 'toys' and run it again.",
        trap: "Text comparisons are case-sensitive: 'toys' matches 0 rows." },

      { type: 'concept', title: 'AND runs before OR',
        say: 'Without brackets, AND is evaluated first. Put brackets around OR groups.',
        code: `-- ❌ reads as: Toys  OR  (Games AND salary > 150000)
SELECT COUNT(*) FROM employees
WHERE  department = 'Toys' OR department = 'Games' AND salary > 150000;

-- ✅ brackets: (Toys or Games) AND salary > 150000
SELECT COUNT(*) FROM employees
WHERE  (department = 'Toys' OR department = 'Games') AND salary > 150000;`,
        try: 'Both queries run. Compare the counts: 48 vs 6.',
        trap: 'Exam favourite: a missing bracket returns far more rows.' },

      { type: 'concept', title: 'BETWEEN … AND …',
        say: 'Range check that includes both ends. Put the low value first.',
        code: `SELECT first_name, salary
FROM   employees
WHERE  salary BETWEEN 50000 AND 51000      -- 50000 and 51000 both count
ORDER  BY salary;`,
        try: 'Swap the numbers (BETWEEN 51000 AND 50000) and run it. Then try NOT BETWEEN.',
        trap: 'BETWEEN high AND low returns no rows. NOT BETWEEN keeps the values outside the range.' },

      { type: 'concept', title: 'IN and NOT IN',
        say: 'IN is a short way to write several ORs on one column.',
        code: `SELECT first_name, department, region_id
FROM   employees
WHERE  region_id IN (1, 2)
AND    department NOT IN ('Toys', 'Games', 'Music')
AND    salary > 160000;`,
        try: "Run: SELECT COUNT(*) FROM employees WHERE department NOT IN ('Toys', NULL);",
        trap: 'If a NOT IN list contains NULL, the query returns no rows at all.' },

      { type: 'concept', title: 'LIKE patterns',
        say: '% means any number of characters (even none), and _ means exactly one character.',
        code: `SELECT employee_id, first_name, last_name
FROM   employees
WHERE  first_name LIKE 'J___'          -- starts with J, exactly 4 letters
OR     last_name  LIKE 'O''%';          -- '' = one quote inside text → O'Leary`,
        try: "Try LIKE '%a_' (2nd-last letter is a). To search for a real % or _, use: LIKE '%\\_%' ESCAPE '\\'",
        trap: "LIKE is case-sensitive: 'j%' misses Jodi. To write a quote inside text, double it: 'O''Leary'." },

      { type: 'concept', title: 'NULL means unknown',
        say: 'Use IS NULL or IS NOT NULL. Comparing anything with = NULL is never true.',
        code: `SELECT COUNT(*) AS no_email   FROM employees WHERE email IS NULL;   -- 204
SELECT COUNT(*) AS wrong_way  FROM employees WHERE email = NULL;     -- always 0`,
        try: 'Run: SELECT 100 + NULL FROM dual;  → any maths with NULL gives NULL.',
        trap: 'NULL is not 0 and not empty text. Nothing is equal to NULL, not even NULL itself.' },

      { type: 'concept', title: 'ORDER BY',
        say: 'Sorts the result. You can sort by several columns, by an alias or by position. It always comes last.',
        code: `SELECT first_name, department, salary AS pay
FROM   employees
WHERE  department IN ('Toys', 'Games')
AND    salary > 150000
ORDER  BY department ASC, pay DESC;    -- tie on department? then pay high→low`,
        try: 'Change it to ORDER BY 2, 3 DESC (by column position). Then sort by email with NULLS FIRST.',
        trap: 'ASC puts NULLs last and DESC puts them first. Use an alias in ORDER BY only, never in WHERE.' },

      { type: 'q', level: 'Easy', title: 'Top earners in Toys',
        prompt: 'Show employees in the **Toys** department earning **more than 150000**, highest salary first.',
        cols: 'FIRST_NAME, LAST_NAME, SALARY', tables: ['employees'], ordered: true,
        answer: `SELECT first_name, last_name, salary
FROM   employees
WHERE  department = 'Toys'
AND    salary > 150000
ORDER  BY salary DESC;`,
        hints: ['Two conditions joined with AND.', 'Highest first = ORDER BY salary DESC.'] },

      { type: 'q', level: 'Easy', title: 'Every division once',
        prompt: 'List each **division** from the departments table **once**, in A→Z order.',
        cols: 'DIVISION', tables: ['departments'], ordered: true,
        answer: `SELECT DISTINCT division
FROM   departments
ORDER  BY division;`,
        hints: ['One keyword removes the duplicates.'] },

      { type: 'q', level: 'Easy', title: 'Newest hires',
        prompt: 'Show employees hired **on or after 1 December 2016**, newest first.',
        cols: 'EMPLOYEE_ID, FIRST_NAME, HIRE_DATE', tables: ['employees'], ordered: true,
        answer: `SELECT employee_id, first_name, hire_date
FROM   employees
WHERE  hire_date >= DATE '2016-12-01'
ORDER  BY hire_date DESC;`,
        hints: ["Write the date as DATE '2016-12-01'.", '"On or after" means >=.'] },

      { type: 'q', level: 'Medium', title: 'Full names with .com emails',
        prompt: 'For **Clothing** employees whose email **ends with .com**, show the full name (first + space + last) as **FULL_NAME**, plus the email. Sort by FULL_NAME.',
        cols: 'FULL_NAME, EMAIL', tables: ['employees'], ordered: true, alias: ['FULL_NAME'],
        answer: `SELECT first_name || ' ' || last_name AS full_name,
       email
FROM   employees
WHERE  department = 'Clothing'
AND    email LIKE '%.com'            -- ends with .com
ORDER  BY full_name;                 -- an alias is allowed in ORDER BY`,
        hints: ["Ends with .com → LIKE '%.com'.", 'Use || with a space in between, and alias it AS full_name.'] },

      { type: 'q', level: 'Medium', title: 'Hands-on 11.2: outside the salary band',
        prompt: 'Show **last_name** and **email** of **female** employees whose salary is **not in the range** 50000 to 150000.',
        cols: 'LAST_NAME, EMAIL', tables: ['employees'], ordered: false,
        answer: `SELECT last_name, email
FROM   employees
WHERE  gender = 'F'
AND    salary NOT BETWEEN 50000 AND 150000;`,
        hints: ['NOT BETWEEN keeps values below 50000 or above 150000.', "Gender is stored as 'F' / 'M'."] },

      { type: 'q', level: 'Medium', title: 'Four-letter J names',
        prompt: 'Find employees whose first name **starts with J** and has **exactly 4 letters**. Sort by employee_id.',
        cols: 'EMPLOYEE_ID, FIRST_NAME', tables: ['employees'], ordered: true,
        answer: `SELECT employee_id, first_name
FROM   employees
WHERE  first_name LIKE 'J___'      -- J + exactly three more characters
ORDER  BY employee_id;`,
        hints: ['_ stands for exactly one character.', 'J followed by three underscores.'] },

      { type: 'q', level: 'Tricky', title: 'Region 1 or 2, high pay',
        prompt: 'Show employees in **region 1 or region 2** who earn **more than 160000**.',
        cols: 'EMPLOYEE_ID, FIRST_NAME, REGION_ID, SALARY', tables: ['employees'], ordered: false,
        answer: `SELECT employee_id, first_name, region_id, salary
FROM   employees
WHERE  (region_id = 1 OR region_id = 2)    -- brackets make the OR run first
AND    salary > 160000;                     -- or: region_id IN (1, 2)`,
        hints: ['If you got 162 rows, AND ran before OR.', 'Wrap the OR in brackets, or use IN (1, 2).'] },

      { type: 'q', level: 'Tricky', title: 'Sports staff without email',
        prompt: 'Find employees in **Sports** who have **no email** on record.',
        cols: 'EMPLOYEE_ID, FIRST_NAME', tables: ['employees'], ordered: false,
        answer: `SELECT employee_id, first_name
FROM   employees
WHERE  department = 'Sports'
AND    email IS NULL;          -- = NULL would return nothing`,
        hints: ['A missing value is NULL.', '= NULL never matches. Use IS NULL.'] },

      { type: 'q', level: 'Medium', title: 'Hands-on 11.7: hired in 2013 (no functions)',
        prompt: 'Show employees hired **in 2013** using a **date range** only (no TO_CHAR / EXTRACT). Sort by hire_date, then employee_id.',
        cols: 'EMPLOYEE_ID, HIRE_DATE', tables: ['employees'], ordered: true,
        mustNot: [[/TO_CHAR|EXTRACT/i, 'Use a date range here, not TO_CHAR or EXTRACT. A range lets Oracle use an index on hire_date.']],
        answer: `SELECT employee_id, hire_date
FROM   employees
WHERE  hire_date >= DATE '2013-01-01'
AND    hire_date <  DATE '2014-01-01'      -- before 1 Jan 2014
ORDER  BY hire_date, employee_id;`,
        hints: ['From 1 Jan 2013 up to (but not including) 1 Jan 2014.', "BETWEEN DATE '2013-01-01' AND DATE '2013-12-31' also works for pure dates."] },

      { type: 'q', level: 'Medium', title: "Hands-on 14.1: 'Average Expected Salaries'",
        prompt: 'For employee_id **1 to 5**, build one column named exactly **Average Expected Salaries**:\n`Employee <first> <last> earns $<salary> monthly but wants $<3 × salary>`. Sort by employee_id.',
        cols: '"Average Expected Salaries"', tables: ['employees'], ordered: true, alias: ['Average Expected Salaries'],
        answer: `SELECT 'Employee ' || first_name || ' ' || last_name ||
       ' earns $' || salary ||
       ' monthly but wants $' || salary * 3      -- * runs before ||
       AS "Average Expected Salaries"            -- spaces → double quotes
FROM   employees
WHERE  employee_id BETWEEN 1 AND 5
ORDER  BY employee_id;`,
        hints: ['Join every piece with ||, and remember the spaces inside the quotes.', 'The alias has spaces, so it needs double quotes.'] },

      { type: 'q', level: 'Tricky', title: "Names with an apostrophe",
        prompt: "Find employees whose **last name starts with O'** (like O'Leary).",
        cols: 'EMPLOYEE_ID, LAST_NAME', tables: ['employees'], ordered: false,
        answer: `SELECT employee_id, last_name
FROM   employees
WHERE  last_name LIKE 'O''%';     -- '' inside quotes = one apostrophe`,
        hints: ['A quote inside text is written as two single quotes.', "Pattern: 'O''%'"] },

      { type: 'q', level: 'Tricky', title: 'Hands-on 19.3: the two-part age rule',
        prompt: 'From **students**: return a student if they are **20 or younger AND** (student_no **between 3 and 5** OR student_no **= 7**), **OR** if they are **older than 20 AND** student_no **≥ 4**.',
        cols: 'STUDENT_NO, STUDENT_NAME, AGE', tables: ['students'], ordered: false,
        answer: `SELECT student_no, student_name, age
FROM   students
WHERE  (age <= 20 AND (student_no BETWEEN 3 AND 5 OR student_no = 7))
OR     (age > 20  AND student_no >= 4);`,
        hints: ['Write the two rules separately, each in its own brackets, then join them with OR.', 'The inner OR (3–5 or 7) needs its own brackets too.'] },

      { type: 'q', level: 'Medium', title: 'Fruit in season',
        prompt: 'From **fruit_imports**: fruits in **Spring or Summer** with supply **from 10000 to 20000** (both included), biggest supply first.',
        cols: 'NAME, SEASON, SUPPLY', tables: ['fruit_imports'], ordered: true,
        answer: `SELECT name, season, supply
FROM   fruit_imports
WHERE  season IN ('Spring', 'Summer')
AND    supply BETWEEN 10000 AND 20000
ORDER  BY supply DESC;`,
        hints: ['IN for the seasons and BETWEEN for the supply.'] },

      { type: 'q', level: 'Tricky', title: 'Two-way sort',
        prompt: 'List all departments with their division: **division A→Z**, and inside each division, **department Z→A**.',
        cols: 'DEPARTMENT, DIVISION', tables: ['departments'], ordered: true,
        answer: `SELECT department, division
FROM   departments
ORDER  BY division ASC, department DESC;   -- each column gets its own direction`,
        hints: ['DESC applies only to the column right before it.'] },
    ],
  },
};
