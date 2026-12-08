export default {
  title: 'Joins',
  steps: [
    { type: 'concept', title: 'INNER JOIN',
      say: 'Combines rows from two tables where the ON condition matches. Rows with no match are dropped.',
      code: `SELECT e.employee_id, e.first_name, e.department, d.division
FROM   employees e                                    -- e and d are table aliases
JOIN   departments d ON e.department = d.department   -- JOIN = INNER JOIN
WHERE  e.employee_id <= 5;`,
      try: 'Run SELECT COUNT(*) on the same join with no WHERE: you get 943, not 1000. 57 employees have a department that is not in the departments table.',
      trap: 'An inner join silently loses the rows that have no match. Always compare the row count with the original table.' },

    { type: 'concept', title: 'Column names and aliases',
      say: 'If both tables have a column with the same name, say which table you mean.',
      code: `SELECT e.department, d.division      -- prefix: which table's column
FROM   employees e
JOIN   departments d ON e.department = d.department
WHERE  ROWNUM <= 3;`,
      try: 'Remove the e. from e.department in the SELECT list: ORA-00918 (column ambiguously defined).',
      trap: 'Once you give a table an alias, use the alias: employees.department fails when the table is aliased as e.' },

    { type: 'concept', title: 'LEFT JOIN keeps every left row',
      say: 'Every row from the left table is kept. Where there is no match, the right side is NULL.',
      code: `SELECT e.employee_id, e.department, d.division
FROM   employees e
LEFT   JOIN departments d ON e.department = d.department
WHERE  e.department IN ('Camping', 'Toys')
AND    e.employee_id < 60;`,
      try: 'Change LEFT JOIN to JOIN: the Camping rows disappear.',
      trap: 'Filtering the right table in WHERE (WHERE d.division = …) turns a LEFT JOIN back into an inner one. Put that condition in the ON clause instead.' },

    { type: 'concept', title: 'Finding rows with no match',
      say: 'LEFT JOIN, then keep only the rows where the right side is NULL.',
      code: `SELECT d.department, d.division
FROM   departments d
LEFT   JOIN employees e ON e.department = d.department
WHERE  e.employee_id IS NULL;           -- no employee matched → Camping and Fishing`,
      try: 'Flip the tables round to find employees whose department is not in departments (57 rows).',
      trap: 'Test a NOT NULL column of the right table (such as its key), not a column that could be NULL anyway.' },

    { type: 'concept', title: 'RIGHT and FULL OUTER JOIN',
      say: 'RIGHT keeps every row from the right table. FULL keeps every row from both.',
      code: `SELECT p.last_name, t.course_no
FROM   teach t
RIGHT  JOIN professors p ON p.last_name = t.last_name    -- Miller teaches nothing
ORDER  BY p.last_name;

SELECT COUNT(*) AS full_rows
FROM   employees e
FULL   OUTER JOIN departments d ON e.department = d.department;  -- 1001`,
      try: 'Rewrite the first query as professors LEFT JOIN teach. The result is the same.',
      trap: 'A RIGHT JOIN B is the same as B LEFT JOIN A. Most people only write LEFT joins.' },

    { type: 'concept', title: 'Three or more tables',
      say: 'Chain the joins. Each JOIN needs its own ON condition.',
      code: `SELECT e.first_name, d.division, r.region, r.country
FROM   employees e
JOIN   departments d ON e.department = d.department
JOIN   regions     r ON e.region_id  = r.region_id
WHERE  e.employee_id <= 4;`,
      try: 'Students → student_enrollment → courses is the same pattern with a bridge table.',
      trap: 'A missing ON condition multiplies the rows (a cartesian product). Count your rows.' },

    { type: 'concept', title: 'Self join, CROSS JOIN and non-equi join',
      say: 'Joining a table to itself, every row to every row, or on a condition other than =.',
      code: `-- self join: pairs of students with the same age
SELECT a.student_name AS student_a, b.student_name AS student_b, a.age
FROM   students a
JOIN   students b ON a.age = b.age AND a.student_no < b.student_no;   -- < avoids duplicates and self-pairs

-- non-equi join: employees earning more than professor Wilson
SELECT COUNT(*) AS earn_more_than_wilson
FROM   employees e
JOIN   professors p ON e.salary > p.salary
WHERE  p.last_name = 'Wilson';

-- cross join: every region with every gender (7 × 2)
SELECT COUNT(*) AS combos FROM regions CROSS JOIN (SELECT DISTINCT gender FROM employees);`,
      try: 'Change < to <> in the self join: every pair appears twice.',
      trap: 'The old comma style, FROM a, b WHERE a.x = b.x, also works. If you forget the WHERE, it becomes a cross join.' },

    { type: 'q', level: 'Easy', title: 'Hands-on 15.1: department and division',
      prompt: 'Show **employee_id, full name** (first + space + last) as **FULL_NAME**, **department** and **division** for every employee who has a matching department.',
      cols: 'EMPLOYEE_ID, FULL_NAME, DEPARTMENT, DIVISION', ordered: false, alias: ['FULL_NAME'],
      answer: `SELECT e.employee_id, e.first_name || ' ' || e.last_name AS full_name,
       e.department, d.division
FROM   employees e
JOIN   departments d ON e.department = d.department;`,
      hints: ['JOIN departments ON the department column.', 'An inner join gives 943 rows.'] },

    { type: 'q', level: 'Medium', title: 'Hands-on 15.2: add region and country',
      prompt: 'Same as before, plus **region** and **country**: employee_id, FULL_NAME, department, division, region, country.',
      cols: 'EMPLOYEE_ID, FULL_NAME, DEPARTMENT, DIVISION, REGION, COUNTRY', ordered: false, alias: ['FULL_NAME'],
      answer: `SELECT e.employee_id, e.first_name || ' ' || e.last_name AS full_name,
       e.department, d.division, r.region, r.country
FROM   employees e
JOIN   departments d ON e.department = d.department
JOIN   regions     r ON e.region_id  = r.region_id;`,
      hints: ['Add a second JOIN to regions on region_id.'] },

    { type: 'q', level: 'Tricky', title: "Hands-on 15.3: 'Central Asia' or 'East Asia'",
      prompt: "Employees working in **'Central Asia' or 'East Asia'**: employee_id, FULL_NAME, department, division. (Look at the regions table carefully.)",
      cols: 'EMPLOYEE_ID, FULL_NAME, DEPARTMENT, DIVISION', ordered: false, alias: ['FULL_NAME'],
      answer: `SELECT e.employee_id, e.first_name || ' ' || e.last_name AS full_name,
       e.department, d.division
FROM   employees e
JOIN   departments d ON e.department = d.department
JOIN   regions     r ON e.region_id  = r.region_id
WHERE  r.region IN ('Central', 'East Asia')     -- stored as 'Central' + country 'Asia'
AND    r.country = 'Asia';`,
      hints: ["No region is literally 'Central Asia'. It's region 'Central' with country 'Asia'.", 'If you got only East Asia employees, that is the trap.'] },

    { type: 'q', level: 'Medium', title: 'Hands-on 15.4: Home division tenure',
      prompt: "Last names of employees in the **'Home' division** and their **completed years** of tenure as **TENURE_YEARS**.",
      cols: 'LAST_NAME, TENURE_YEARS', ordered: false, alias: ['TENURE_YEARS'],
      answer: `SELECT e.last_name,
       FLOOR(MONTHS_BETWEEN(SYSDATE, e.hire_date) / 12) AS tenure_years
FROM   employees e
JOIN   departments d ON e.department = d.department
WHERE  d.division = 'Home';`,
      hints: ['The division comes from departments, so join first.', 'Completed years = FLOOR(MONTHS_BETWEEN(…) / 12).'] },

    { type: 'q', level: 'Medium', title: 'Hands-on 15.5: department summary',
      prompt: 'For each department: name, division, number of employees as **EMP_COUNT**, and average salary rounded to 2 decimals as **AVG_SALARY**. Highest average first.',
      cols: 'DEPARTMENT, DIVISION, EMP_COUNT, AVG_SALARY', ordered: true, alias: ['EMP_COUNT', 'AVG_SALARY'],
      answer: `SELECT d.department, d.division,
       COUNT(*) AS emp_count,
       ROUND(AVG(e.salary), 2) AS avg_salary
FROM   employees e
JOIN   departments d ON e.department = d.department
GROUP  BY d.department, d.division
ORDER  BY avg_salary DESC;`,
      hints: ['GROUP BY must include both department and division.'] },

    { type: 'q', level: 'Tricky', title: 'Hands-on 18: smallest departments (including empty)',
      prompt: 'Show **every department** from the departments table with its number of employees as **EMP_COUNT** (0 if none), keeping only those with **fewer than 30**. Sort by EMP_COUNT.',
      cols: 'DEPARTMENT, DIVISION, EMP_COUNT', ordered: true, alias: ['EMP_COUNT'], sortKeys: [[2, 'asc']],
      answer: `SELECT d.department, d.division, COUNT(e.employee_id) AS emp_count
FROM   departments d
LEFT   JOIN employees e ON e.department = d.department
GROUP  BY d.department, d.division
HAVING COUNT(e.employee_id) < 30
ORDER  BY emp_count;`,
      hints: ['Start FROM departments and LEFT JOIN employees.', 'COUNT(e.employee_id) gives 0 for an empty department, while COUNT(*) would give 1.'] },

    { type: 'q', level: 'Medium', title: 'Employees with an unknown department',
      prompt: 'Find employees whose department does **not exist** in the departments table. Show employee_id and department, sorted by employee_id.',
      cols: 'EMPLOYEE_ID, DEPARTMENT', ordered: true,
      answer: `SELECT e.employee_id, e.department
FROM   employees e
LEFT   JOIN departments d ON e.department = d.department
WHERE  d.department IS NULL
ORDER  BY e.employee_id;`,
      hints: ['LEFT JOIN, then keep the rows where the departments side is NULL.'] },

    { type: 'q', level: 'Medium', title: 'Hands-on 22.6: all students and their courses',
      prompt: 'Return **all students** and any course titles they take (students with no course still appear, with NULL).',
      cols: 'STUDENT_NAME, COURSE_TITLE', ordered: false,
      answer: `SELECT s.student_name, c.course_title
FROM   students s
LEFT   JOIN student_enrollment se ON s.student_no = se.student_no
LEFT   JOIN courses c            ON se.course_no  = c.course_no;`,
      hints: ['Two LEFT JOINs: if the second one is an inner JOIN, the students without courses drop out again.'] },

    { type: 'q', level: 'Tricky', title: 'Hands-on 23.1: student, course, professor',
      prompt: 'Show each **student name, course title and professor** (last_name) who teaches that course. Every record must be **distinct**.',
      cols: 'STUDENT_NAME, COURSE_TITLE, PROFESSOR', ordered: false,
      answer: `SELECT DISTINCT s.student_name, c.course_title, t.last_name AS professor
FROM   students s
JOIN   student_enrollment se ON s.student_no = se.student_no
JOIN   courses c             ON se.course_no = c.course_no
JOIN   teach t               ON t.course_no  = c.course_no;`,
      hints: ['Four tables: students, then student_enrollment, then courses, then teach.', 'Two students are both called Michael, so DISTINCT removes 3 duplicate rows.'] },

    { type: 'q', level: 'Medium', title: 'Courses per professor',
      prompt: 'For **every professor** (even those who teach nothing): last_name and the number of courses they teach as **COURSES**. Sort by last_name.',
      cols: 'LAST_NAME, COURSES', ordered: true, alias: ['COURSES'],
      answer: `SELECT p.last_name, COUNT(t.course_no) AS courses
FROM   professors p
LEFT   JOIN teach t ON p.last_name = t.last_name
GROUP  BY p.last_name
ORDER  BY p.last_name;`,
      hints: ['Miller teaches nothing, so the answer needs a LEFT JOIN and COUNT of a column from teach.'] },

    { type: 'q', level: 'Tricky', title: 'Out-earning a professor',
      prompt: 'How many employees earn **more than professor Wilson**? Use a join to professors. Name the column **CNT**.',
      cols: 'CNT', ordered: false, alias: ['CNT'],
      must: [[/JOIN|,\s*professors/i, 'Practise the non-equi join: join employees to professors with ON e.salary > p.salary.']],
      answer: `SELECT COUNT(*) AS cnt
FROM   employees e
JOIN   professors p ON e.salary > p.salary      -- non-equi condition
WHERE  p.last_name = 'Wilson';`,
      hints: ['The join condition can be >, not just =.'] },
  ],
};
