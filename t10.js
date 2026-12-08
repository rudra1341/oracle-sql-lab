export default {
  title: 'ROLLUP and CUBE',
  steps: [
    { type: 'concept', title: 'ROLLUP: subtotals and a grand total',
      say: 'ROLLUP(a, b) gives the (a, b) rows, then a subtotal for each a, then one grand total.',
      code: `SELECT department, gender, COUNT(*) AS n
FROM   employees
WHERE  department IN ('Toys', 'Games')
GROUP  BY ROLLUP (department, gender)
ORDER  BY department, gender;`,
      try: 'Swap the columns to ROLLUP(gender, department): now the subtotals are per gender.',
      trap: 'The NULLs in total rows are not missing data. They mean "all values".' },

    { type: 'concept', title: 'CUBE: every combination',
      say: 'CUBE(a, b) gives the subtotals for a, for b, and for both, plus the grand total.',
      code: `SELECT department, gender, COUNT(*) AS n
FROM   employees
WHERE  department IN ('Toys', 'Games')
GROUP  BY CUBE (department, gender)
ORDER  BY department, gender;              -- 9 rows: 4 + 2 + 2 + 1`,
      try: 'Count the rows for ROLLUP (7) and for CUBE (9).',
      trap: 'CUBE with n columns makes 2ⁿ grouping levels, so the output grows quickly.' },

    { type: 'concept', title: 'GROUPING: label the total rows',
      say: 'GROUPING(col) is 1 in the rows where that column was rolled up into a total.',
      code: `SELECT CASE WHEN GROUPING(department) = 1 THEN 'ALL DEPARTMENTS' ELSE department END AS department,
       CASE WHEN GROUPING(gender) = 1 THEN 'Total' ELSE gender END AS gender,
       COUNT(*) AS n
FROM   employees
WHERE  department IN ('Toys', 'Games')
GROUP  BY ROLLUP (department, gender)
ORDER  BY GROUPING(department), department, GROUPING(gender), gender;`,
      try: 'Use NVL(department, \'ALL\'). That breaks if real NULLs exist, which is why GROUPING is safer.',
      trap: 'GROUPING tells a "total" NULL apart from a real NULL in the data.' },

    { type: 'concept', title: 'GROUPING SETS',
      say: 'List exactly the groupings you want, and only those.',
      code: `SELECT department, gender, COUNT(*) AS n
FROM   employees
WHERE  department IN ('Toys', 'Games')
GROUP  BY GROUPING SETS ((department), (gender), ());   -- per dept, per gender, grand total`,
      try: 'ROLLUP(a, b) = GROUPING SETS ((a, b), (a), ()).',
      trap: '() means the grand total.' },

    { type: 'q', level: 'Medium', title: 'Hands-on 23.3: sub and grand totals',
      prompt: 'Using **ROLLUP**: count and total salary by **department and gender**, with department subtotals and a grand total. Columns: department, gender, **EMP_COUNT**, **TOTAL_SALARY**.',
      cols: 'DEPARTMENT, GENDER, EMP_COUNT, TOTAL_SALARY', ordered: false, alias: ['EMP_COUNT', 'TOTAL_SALARY'],
      must: [[/ROLLUP/i, 'This one is about ROLLUP.']],
      answer: `SELECT department, gender, COUNT(*) AS emp_count, SUM(salary) AS total_salary
FROM   employees
GROUP  BY ROLLUP (department, gender);`,
      hints: ['GROUP BY ROLLUP(department, gender) gives 82 rows.'] },

    { type: 'q', level: 'Medium', title: 'Fruit supply by season with a grand total',
      prompt: 'Total supply per **season** plus a grand total row, as **TOTAL_SUPPLY**.',
      cols: 'SEASON, TOTAL_SUPPLY', ordered: false, alias: ['TOTAL_SUPPLY'],
      answer: `SELECT season, SUM(supply) AS total_supply
FROM   fruit_imports
GROUP  BY ROLLUP (season);`,
      hints: ['ROLLUP with one column adds just the grand total.'] },

    { type: 'q', level: 'Tricky', title: 'Division → department totals',
      prompt: 'Headcount by **division and department** (join departments) with division subtotals and a grand total, as **N**.',
      cols: 'DIVISION, DEPARTMENT, N', ordered: false, alias: ['N'],
      answer: `SELECT d.division, e.department, COUNT(*) AS n
FROM   employees e
JOIN   departments d ON e.department = d.department
GROUP  BY ROLLUP (d.division, e.department);`,
      hints: ['Put the bigger level first in the ROLLUP: division, then department.'] },

    { type: 'q', level: 'Tricky', title: 'CUBE with labels',
      prompt: "For **Toys and Games**: headcount by department and gender using **CUBE**. Show 'ALL' instead of NULL for the rolled-up columns (use GROUPING). Columns: DEPARTMENT, GENDER, N.",
      cols: 'DEPARTMENT, GENDER, N', ordered: false, alias: ['DEPARTMENT', 'GENDER', 'N'],
      must: [[/CUBE/i, 'Use CUBE here.'], [/GROUPING/i, 'Use GROUPING() to create the labels.']],
      answer: `SELECT CASE WHEN GROUPING(department) = 1 THEN 'ALL' ELSE department END AS department,
       CASE WHEN GROUPING(gender) = 1 THEN 'ALL' ELSE gender END AS gender,
       COUNT(*) AS n
FROM   employees
WHERE  department IN ('Toys', 'Games')
GROUP  BY CUBE (department, gender);`,
      hints: ['CASE WHEN GROUPING(col) = 1 THEN \'ALL\' ELSE col END.'] },
  ],
};
