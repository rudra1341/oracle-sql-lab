export default {
  title: 'Top-N and ranking',
  steps: [
    { type: 'concept', title: 'ROWNUM: sort first, then cut',
      say: 'ROWNUM numbers the rows as Oracle fetches them, before ORDER BY runs. Sort in a subquery, then filter outside it.',
      code: `SELECT employee_id, first_name, hire_date
FROM  (SELECT employee_id, first_name, hire_date
       FROM   employees
       ORDER  BY hire_date DESC)        -- 1. sort
WHERE  ROWNUM <= 3;                     -- 2. take the first 3`,
      try: 'Move the ORDER BY outside and the WHERE ROWNUM <= 3 into the same query: you get 3 arbitrary rows, sorted.',
      trap: 'WHERE ROWNUM = 2 or ROWNUM > 1 returns no rows, because the first candidate row is always number 1.' },

    { type: 'concept', title: 'Top-N with ties, and the Nth row',
      say: 'ROWNUM cuts at exactly N rows. To keep ties, rank the rows first. To get the Nth row, number them with ROW_NUMBER.',
      code: `-- top 3 by age, ties included (3rd place is tied, so 4 rows come back)
SELECT student_name, age
FROM  (SELECT student_name, age, RANK() OVER (ORDER BY age DESC) AS rnk FROM students)
WHERE  rnk <= 3;

-- the 3rd most recent hire
SELECT employee_id, hire_date
FROM  (SELECT employee_id, hire_date,
              ROW_NUMBER() OVER (ORDER BY hire_date DESC, employee_id) AS rn
       FROM   employees)
WHERE  rn = 3;`,
      try: 'Change rn = 3 to rn <= 3 to get the 3 most recent hires. Change RANK() to ROW_NUMBER() in the first query: the tie disappears and you get exactly 3 rows.',
      trap: 'ROWNUM always cuts at exactly N rows. Use RANK() to keep ties and ROW_NUMBER() for the Nth row, always inside a subquery, because analytic functions cannot go in WHERE.' },

    { type: 'concept', title: 'WITH (common table expressions)',
      say: 'Name a subquery once and use it below like a table. It keeps complex queries readable.',
      code: `WITH dept_avg AS (
  SELECT department, AVG(salary) AS avg_sal
  FROM   employees
  GROUP  BY department
)
SELECT department, ROUND(avg_sal) AS avg_sal
FROM   dept_avg
WHERE  avg_sal > (SELECT AVG(avg_sal) FROM dept_avg)   -- reuse it
ORDER  BY avg_sal DESC;`,
      try: 'Add a second CTE after a comma: WITH a AS (…), b AS (…) SELECT …',
      trap: 'There is only one WITH keyword, with the CTEs separated by commas. The main SELECT must come straight after them.' },

    { type: 'concept', title: 'ROW_NUMBER vs RANK vs DENSE_RANK',
      say: 'Three ways to number rows, which differ only on ties.',
      code: `SELECT student_name, age,
       ROW_NUMBER() OVER (ORDER BY age DESC) AS rn,      -- 1 2 3 4 5 … (always unique)
       RANK()       OVER (ORDER BY age DESC) AS rnk,     -- 1 2 3 3 5 … (gaps after ties)
       DENSE_RANK() OVER (ORDER BY age DESC) AS drnk     -- 1 2 3 3 4 … (no gaps)
FROM   students;`,
      try: 'For the "second highest salary", which one do you need? DENSE_RANK() = 2.',
      trap: 'You cannot use a window function in WHERE. Wrap the query and filter on it outside (ORA-30483).' },

    { type: 'concept', title: 'PARTITION BY: rank within groups',
      say: 'Restarts the numbering for each group. This gives you the top-N per group.',
      code: `SELECT department, first_name, salary, rnk
FROM  (SELECT department, first_name, salary,
              RANK() OVER (PARTITION BY department ORDER BY salary DESC) AS rnk
       FROM   employees
       WHERE  department IN ('Toys', 'Games'))
WHERE  rnk <= 2
ORDER  BY department, rnk;`,
      try: 'Remove PARTITION BY: the ranking now runs across both departments together.',
      trap: 'GROUP BY collapses the rows into one per group, while PARTITION BY keeps every row.' },

    { type: 'concept', title: 'Running totals, LAG and LEAD',
      say: 'An aggregate with OVER (ORDER BY …) gives a running total. LAG and LEAD look at the previous or next row.',
      code: `SELECT id, name, supply,
       SUM(supply) OVER (ORDER BY id)  AS running_total,
       LAG(supply)  OVER (ORDER BY id) AS prev_supply,
       supply - LAG(supply) OVER (ORDER BY id) AS change
FROM   fruit_imports
WHERE  id <= 5;`,
      try: 'Add PARTITION BY season to restart the running total for each season.',
      trap: 'LAG on the first row is NULL, so any maths with it is NULL too.' },

    { type: 'q', level: 'Easy', title: 'Hands-on 11.6: the 2 least experienced',
      prompt: 'Employee_id, first_name and email of the **least and second-least experienced** employees (the two most recent hires).',
      cols: 'EMPLOYEE_ID, FIRST_NAME, EMAIL', ordered: false,
      answer: `SELECT employee_id, first_name, email
FROM  (SELECT employee_id, first_name, email FROM employees ORDER BY hire_date DESC)
WHERE  ROWNUM <= 2;`,
      hints: ['Sort by hire_date DESC inside a subquery, then ROWNUM <= 2 outside.'] },

    { type: 'q', level: 'Easy', title: 'Hands-on 19.2: top 4 oldest students',
      prompt: 'Names and ages of the **4 oldest** students.',
      cols: 'STUDENT_NAME, AGE', ordered: false,
      answer: `SELECT student_name, age
FROM  (SELECT student_name, age FROM students ORDER BY age DESC)
WHERE  ROWNUM <= 4;`,
      hints: ['Sort by age DESC in a subquery, then ROWNUM <= 4 outside it.'] },

    { type: 'q', level: 'Medium', title: 'Second highest salary',
      prompt: 'Return the **second highest distinct salary** in the company as **SECOND_SAL**.',
      cols: 'SECOND_SAL', ordered: false, alias: ['SECOND_SAL'],
      answer: `SELECT salary AS second_sal
FROM  (SELECT DISTINCT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS dr FROM employees)
WHERE  dr = 2;`,
      hints: ['DENSE_RANK() = 2, or MAX(salary) WHERE salary < (SELECT MAX(salary) …).'] },

    { type: 'q', level: 'Medium', title: 'Third most recent hire',
      prompt: 'Return the **3rd most recent** hire (ties broken by lower employee_id): employee_id and hire_date.',
      cols: 'EMPLOYEE_ID, HIRE_DATE', ordered: false,
      answer: `SELECT employee_id, hire_date
FROM  (SELECT employee_id, hire_date,
              ROW_NUMBER() OVER (ORDER BY hire_date DESC, employee_id) AS rn
       FROM   employees)
WHERE  rn = 3;`,
      hints: ['Number the rows with ROW_NUMBER() OVER (ORDER BY hire_date DESC, employee_id), then keep rn = 3.', 'WHERE ROWNUM = 3 never returns a row.'] },

    { type: 'q', level: 'Tricky', title: 'Top 3 earners per department',
      prompt: 'For **every department**, the **top 3 salaries** (ties share a rank, so more than 3 rows are possible): department, first_name, salary, and the rank as **RNK**.',
      cols: 'DEPARTMENT, FIRST_NAME, SALARY, RNK', ordered: false, alias: ['RNK'],
      answer: `SELECT department, first_name, salary, rnk
FROM  (SELECT department, first_name, salary,
              RANK() OVER (PARTITION BY department ORDER BY salary DESC) AS rnk
       FROM   employees)
WHERE  rnk <= 3;`,
      hints: ['RANK() OVER (PARTITION BY department ORDER BY salary DESC), then filter outside.'] },

    { type: 'q', level: 'Tricky', title: 'Activity 4: best employee and client per department',
      prompt: 'Tables: **empdetails, empsales**. Best employee = highest **total** sales in the department. Best client = client giving the department the highest **total** sales. Show **DEP_ID, BEST_EMP, BEST_CLIENT**.',
      cols: 'DEP_ID, BEST_EMP, BEST_CLIENT', ordered: false, alias: ['DEP_ID', 'BEST_EMP', 'BEST_CLIENT'],
      answer: `WITH ds AS (SELECT d.dep_id, s.emp_id, s.client_id, s.sales
            FROM empsales s JOIN empdetails d ON s.emp_id = d.emp_id),
     er AS (SELECT dep_id, emp_id,
                   RANK() OVER (PARTITION BY dep_id ORDER BY SUM(sales) DESC) AS r
            FROM ds GROUP BY dep_id, emp_id),
     cr AS (SELECT dep_id, client_id,
                   RANK() OVER (PARTITION BY dep_id ORDER BY SUM(sales) DESC) AS r
            FROM ds GROUP BY dep_id, client_id)
SELECT er.dep_id, er.emp_id AS best_emp, cr.client_id AS best_client
FROM   er JOIN cr ON er.dep_id = cr.dep_id
WHERE  er.r = 1 AND cr.r = 1;`,
      hints: ['Join empsales to empdetails to get the dep_id.', 'Rank SUM(sales) per department, once for employees and once for clients.', 'MAX(sales), the biggest single sale, gives the wrong answer.'] },

    { type: 'q', level: 'Medium', title: 'Salary rank within Toys',
      prompt: 'For **Toys**: first_name, salary, and the **dense rank** of salary (highest = 1) as **DR**.',
      cols: 'FIRST_NAME, SALARY, DR', ordered: false, alias: ['DR'],
      answer: `SELECT first_name, salary,
       DENSE_RANK() OVER (ORDER BY salary DESC) AS dr
FROM   employees
WHERE  department = 'Toys';`,
      hints: ['DENSE_RANK() OVER (ORDER BY salary DESC).'] },

    { type: 'q', level: 'Medium', title: 'Running total of fruit supply',
      prompt: 'For every fruit_imports row: id, name, supply and the **running total** of supply in id order as **RUNNING_TOTAL**. Sort by id.',
      cols: 'ID, NAME, SUPPLY, RUNNING_TOTAL', ordered: true, alias: ['RUNNING_TOTAL'],
      answer: `SELECT id, name, supply,
       SUM(supply) OVER (ORDER BY id) AS running_total
FROM   fruit_imports
ORDER  BY id;`,
      hints: ['SUM(supply) OVER (ORDER BY id).'] },
  ],
};
