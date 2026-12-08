export default {
  title: 'Subqueries',
  steps: [
    { type: 'concept', title: 'Single-row subquery',
      say: 'An inner query that returns one value. Use it with =, >, < and so on.',
      code: `SELECT employee_id, first_name, hire_date
FROM   employees
WHERE  hire_date > (SELECT hire_date FROM employees
                    WHERE first_name = 'Cortie' AND last_name = 'Ambrosini')   -- runs first: 2014-05-03
AND    employee_id < 60;`,
      try: "Change the inner WHERE to first_name = 'Lanny' only: there are two Lannys, so you get ORA-01427.",
      trap: 'If the subquery can return more than one row, use IN (or ANY/ALL) instead of =.' },

    { type: 'concept', title: 'Aggregate in a subquery',
      say: 'You cannot write WHERE salary > AVG(salary). Work out the average in a subquery first.',
      code: `SELECT COUNT(*) AS above_avg
FROM   employees
WHERE  salary > (SELECT AVG(salary) FROM employees);   -- 91571.59`,
      try: 'Change it to > (SELECT AVG(salary) FROM employees WHERE department = \'Toys\').',
      trap: 'WHERE salary > AVG(salary) gives ORA-00934: group function is not allowed here.' },

    { type: 'concept', title: 'IN, ANY and ALL (multi-row)',
      say: 'IN means "equals one of the values". > ALL means "bigger than every value". > ANY means "bigger than at least one".',
      code: `SELECT COUNT(*) AS beats_all_music
FROM   employees
WHERE  salary > ALL (SELECT salary FROM employees WHERE department = 'Music');  -- same as > MAX

SELECT COUNT(*) AS toys_below_some_plumber
FROM   employees
WHERE  department = 'Toys'
AND    salary < ANY (SELECT salary FROM employees WHERE department = 'Plumbing');  -- same as < MAX`,
      try: 'Use the subquery with IN: WHERE student_no IN (SELECT student_no FROM student_enrollment).',
      trap: 'NOT IN on a subquery that returns any NULL returns no rows at all. Use NOT EXISTS instead.' },

    { type: 'concept', title: 'Pair matching (multi-column)',
      say: 'Compare two columns together against the pairs the subquery returns.',
      code: `SELECT department, employee_id, salary
FROM   employees
WHERE  (department, salary) IN (SELECT department, MAX(salary)
                                FROM employees GROUP BY department)
AND    department IN ('Toys', 'Games', 'Music');`,
      try: 'Remove department from both sides. Now a salary that is a maximum in one department can match an employee in another.',
      trap: 'Both sides need the same number of columns, in the same order.' },

    { type: 'concept', title: 'Correlated subquery',
      say: 'The inner query refers to the outer row, so it runs again for every row.',
      code: `SELECT e.employee_id, e.department, e.salary
FROM   employees e
WHERE  e.salary > (SELECT AVG(i.salary)
                   FROM   employees i
                   WHERE  i.department = e.department)   -- e. = the outer row
AND    e.department = 'Toys';`,
      try: 'Remove the inner WHERE: now it compares every row with the company average.',
      trap: 'Use different aliases for the inner and outer table (i and e). Otherwise the inner query only refers to itself.' },

    { type: 'concept', title: 'EXISTS and NOT EXISTS',
      say: 'Checks only whether any row exists, so the SELECT list inside does not matter.',
      code: `SELECT s.student_name
FROM   students s
WHERE  NOT EXISTS (SELECT 1 FROM student_enrollment se
                   WHERE se.student_no = s.student_no);   -- students taking nothing`,
      try: 'Change it to EXISTS to get the students who are enrolled in something.',
      trap: 'EXISTS stops at the first match and handles NULLs safely. This is the M03 knowledge check about "checking for existence".' },

    { type: 'concept', title: 'Subquery in FROM (inline view) and in HAVING',
      say: 'A subquery in FROM acts like a temporary table. A subquery in HAVING compares a group against a value.',
      code: `SELECT department, avg_sal
FROM   (SELECT department, ROUND(AVG(salary), 2) AS avg_sal
        FROM employees GROUP BY department)          -- inline view
WHERE  avg_sal > 100000;                             -- now the alias can be filtered

SELECT department, SUM(salary) AS total
FROM   employees
GROUP  BY department
HAVING SUM(salary) > (SELECT SUM(salary) / 25 FROM employees);`,
      try: 'Without the inline view, WHERE avg_sal > 100000 would fail, because the alias does not exist at the WHERE stage.',
      trap: "Oracle does not need an alias for an inline view. Don't write AS before a table alias, either: FROM (…) AS x fails in Oracle." },

    { type: 'q', level: 'Easy', title: 'Hands-on 11.5: joined after Cortie',
      prompt: "Employees who joined **after Cortie Ambrosini** (first_name 'Cortie', last_name 'Ambrosini'): employee_id and FULL_NAME.",
      cols: 'EMPLOYEE_ID, FULL_NAME', ordered: false, alias: ['FULL_NAME'],
      answer: `SELECT employee_id, first_name || ' ' || last_name AS full_name
FROM   employees
WHERE  hire_date > (SELECT hire_date FROM employees
                    WHERE first_name = 'Cortie' AND last_name = 'Ambrosini');`,
      hints: ["Her hire_date goes in a subquery. Compare with >."] },

    { type: 'q', level: 'Easy', title: 'Hands-on 14.8: above the average',
      prompt: 'Employees earning **more than the average salary**: employee_id, FULL_NAME, hire_date, salary, department.',
      cols: 'EMPLOYEE_ID, FULL_NAME, HIRE_DATE, SALARY, DEPARTMENT', ordered: false, alias: ['FULL_NAME'],
      answer: `SELECT employee_id, first_name || ' ' || last_name AS full_name,
       hire_date, salary, department
FROM   employees
WHERE  salary > (SELECT AVG(salary) FROM employees);`,
      hints: ['AVG must go inside a subquery.'] },

    { type: 'q', level: 'Medium', title: 'Hands-on 14.7: same salary as Lanny Comolli',
      prompt: "Employees with the **same salary as Lanny Comolli**: employee_id, FULL_NAME, hire_date, salary.",
      cols: 'EMPLOYEE_ID, FULL_NAME, HIRE_DATE, SALARY', ordered: false, alias: ['FULL_NAME'],
      answer: `SELECT employee_id, first_name || ' ' || last_name AS full_name, hire_date, salary
FROM   employees
WHERE  salary = (SELECT salary FROM employees
                 WHERE first_name = 'Lanny' AND last_name = 'Comolli');`,
      hints: ['There are two Lannys, so filter on both names.', 'The only match is Lanny herself.'] },

    { type: 'q', level: 'Tricky', title: 'Hands-on 14.9: below their department average',
      prompt: 'Employees earning **less than the average of their own department**: employee_id, FULL_NAME, hire_date, salary, department. Highest salary first.',
      cols: 'EMPLOYEE_ID, FULL_NAME, HIRE_DATE, SALARY, DEPARTMENT', ordered: true, alias: ['FULL_NAME'], sortKeys: [[3, 'desc']],
      answer: `SELECT e.employee_id, e.first_name || ' ' || e.last_name AS full_name,
       e.hire_date, e.salary, e.department
FROM   employees e
WHERE  e.salary < (SELECT AVG(i.salary) FROM employees i
                   WHERE i.department = e.department)
ORDER  BY e.salary DESC;`,
      hints: ['A correlated subquery: the inner WHERE uses e.department from the outer row.'] },

    { type: 'q', level: 'Tricky', title: 'Hands-on 14.6: highest and lowest per department',
      prompt: 'The **highest and the lowest paid** employee of **each department**: employee_id, FULL_NAME, department, salary.',
      cols: 'EMPLOYEE_ID, FULL_NAME, DEPARTMENT, SALARY', ordered: false, alias: ['FULL_NAME'],
      answer: `SELECT employee_id, first_name || ' ' || last_name AS full_name, department, salary
FROM   employees
WHERE  (department, salary) IN (SELECT department, MAX(salary) FROM employees GROUP BY department)
OR     (department, salary) IN (SELECT department, MIN(salary) FROM employees GROUP BY department);`,
      hints: ['Match the pair (department, salary) against MAX per department, OR against MIN per department.'] },

    { type: 'q', level: 'Medium', title: 'Hands-on 15.6: same division as Lanny Comolli',
      prompt: "Employees in the **same division as Lanny Comolli**: employee_id, FULL_NAME, hire_date, department, division.",
      cols: 'EMPLOYEE_ID, FULL_NAME, HIRE_DATE, DEPARTMENT, DIVISION', ordered: false, alias: ['FULL_NAME'],
      answer: `SELECT e.employee_id, e.first_name || ' ' || e.last_name AS full_name,
       e.hire_date, e.department, d.division
FROM   employees e
JOIN   departments d ON e.department = d.department
WHERE  d.division = (SELECT d2.division
                     FROM   employees e2
                     JOIN   departments d2 ON e2.department = d2.department
                     WHERE  e2.first_name = 'Lanny' AND e2.last_name = 'Comolli');`,
      hints: ['The subquery needs a join too, because the division is in departments.'] },

    { type: 'q', level: 'Tricky', title: 'Hands-on 15.7: departments above 1/10 of payroll',
      prompt: 'Division-level version (the department version returns nothing): **divisions** whose total salary is **greater than 1/10** of the total salary of all employees.',
      cols: 'DIVISION', ordered: false,
      answer: `SELECT d.division
FROM   employees e
JOIN   departments d ON e.department = d.department
GROUP  BY d.division
HAVING SUM(e.salary) > (SELECT SUM(salary) / 10 FROM employees);`,
      hints: ['A condition on SUM goes in HAVING, compared with a subquery.'] },

    { type: 'q', level: 'Tricky', title: 'Hands-on 15.8: same division and region as a March-2015 hire',
      prompt: 'Employees whose **division and region** are the same as **any** employee hired in **March 2015**: employee_id, FULL_NAME, salary.',
      cols: 'EMPLOYEE_ID, FULL_NAME, SALARY', ordered: false, alias: ['FULL_NAME'],
      answer: `SELECT e.employee_id, e.first_name || ' ' || e.last_name AS full_name, e.salary
FROM   employees e
JOIN   departments d ON e.department = d.department
WHERE  (d.division, e.region_id) IN
       (SELECT d2.division, e2.region_id
        FROM   employees e2
        JOIN   departments d2 ON e2.department = d2.department
        WHERE  e2.hire_date >= DATE '2015-03-01'
        AND    e2.hire_date <  DATE '2015-04-01');`,
      hints: ['"Any" employee → IN.', 'Match the pair (division, region_id).'] },

    { type: 'q', level: 'Medium', title: 'Hands-on 22.4: Physics AND US History (subqueries only)',
      prompt: 'Names of students taking **both Physics and US History**. Use **subqueries only** (no JOIN).',
      cols: 'STUDENT_NAME', ordered: false,
      mustNot: [[/\bJOIN\b/i, 'The question says subqueries only, so solve it without JOIN.']],
      answer: `SELECT student_name
FROM   students
WHERE  student_no IN (SELECT student_no FROM student_enrollment
                      WHERE course_no = (SELECT course_no FROM courses WHERE course_title = 'Physics'))
AND    student_no IN (SELECT student_no FROM student_enrollment
                      WHERE course_no = (SELECT course_no FROM courses WHERE course_title = 'US History'));`,
      hints: ['Two separate IN lists joined with AND.', "One IN with both courses would mean 'either', not 'both'."] },

    { type: 'q', level: 'Tricky', title: 'Hands-on 22.5: student with the most courses (subqueries only)',
      prompt: 'Name of the student taking the **highest number of courses**. **Subqueries only.**',
      cols: 'STUDENT_NAME', ordered: false,
      mustNot: [[/\bJOIN\b/i, 'The question says subqueries only.']],
      answer: `SELECT student_name
FROM   students
WHERE  student_no IN (SELECT student_no FROM student_enrollment
                      GROUP BY student_no
                      HAVING COUNT(*) = (SELECT MAX(COUNT(*)) FROM student_enrollment
                                         GROUP BY student_no));`,
      hints: ['Group the enrolments by student and keep the group whose count = MAX(COUNT(*)).'] },

    { type: 'q', level: 'Medium', title: 'Departments with a top earner (EXISTS)',
      prompt: 'Using **EXISTS**: departments (from the departments table) that have **at least one employee earning over 165000**. Sort A→Z.',
      cols: 'DEPARTMENT', ordered: true,
      must: [[/EXISTS/i, 'Practise EXISTS here.']],
      answer: `SELECT d.department
FROM   departments d
WHERE  EXISTS (SELECT 1 FROM employees e
               WHERE e.department = d.department AND e.salary > 165000)
ORDER  BY d.department;`,
      hints: ['A correlated EXISTS: e.department = d.department.'] },

    { type: 'q', level: 'Medium', title: 'Students taking nothing (NOT EXISTS)',
      prompt: 'Students who are **not enrolled** in any course.',
      cols: 'STUDENT_NAME', ordered: false,
      answer: `SELECT s.student_name
FROM   students s
WHERE  NOT EXISTS (SELECT 1 FROM student_enrollment se WHERE se.student_no = s.student_no);`,
      hints: ['NOT EXISTS with a correlated subquery (NOT IN also works here, because there are no NULLs).'] },

    { type: 'q', level: 'Medium', title: 'Rich departments (inline view)',
      prompt: 'Departments whose **average salary** (rounded to 2 decimals) is **above 100000**, shown as **AVG_SAL**. Use an **inline view**, highest first.',
      cols: 'DEPARTMENT, AVG_SAL', ordered: true, alias: ['AVG_SAL'],
      answer: `SELECT department, avg_sal
FROM   (SELECT department, ROUND(AVG(salary), 2) AS avg_sal
        FROM employees GROUP BY department)
WHERE  avg_sal > 100000
ORDER  BY avg_sal DESC;`,
      hints: ['Group in the inner query, then filter on its alias in the outer query.'] },
  ],
};
