export default {
  title: 'Set operators',
  steps: [
    { type: 'concept', title: 'UNION removes duplicates',
      say: 'Stacks two results on top of each other and removes repeated rows.',
      code: `SELECT department FROM employees
UNION
SELECT department FROM departments;      -- 28 distinct departments in total`,
      try: 'Wrap it in SELECT COUNT(*) FROM ( … ) to count the rows.',
      trap: 'UNION sorts and removes duplicates, so it never returns a duplicate row (M03 knowledge check).' },

    { type: 'concept', title: 'UNION ALL keeps everything',
      say: 'Stacks the results and keeps every row. It is faster because nothing is removed.',
      code: `SELECT COUNT(*) AS stacked
FROM  (SELECT department FROM employees
       UNION ALL
       SELECT department FROM departments);     -- 1000 + 24 = 1024`,
      try: 'Change it to UNION: 28.',
      trap: 'Use UNION ALL when duplicates are impossible or wanted. It avoids an extra sort.' },

    { type: 'concept', title: 'INTERSECT and MINUS',
      say: 'INTERSECT keeps the rows found in both results. MINUS keeps the rows of the first result that are not in the second.',
      code: `SELECT department FROM departments
MINUS
SELECT department FROM employees;          -- departments nobody works in

SELECT course_no FROM teach
INTERSECT
SELECT course_no FROM student_enrollment
ORDER  BY course_no;                       -- taught AND has students`,
      try: 'Swap the two halves of the MINUS. You get a different answer: employee departments that are missing from departments.',
      trap: 'The Oracle keyword is MINUS. Order matters: A MINUS B is not the same as B MINUS A.' },

    { type: 'concept', title: 'The rules',
      say: 'Same number of columns, matching data types, names from the first query, and one ORDER BY at the very end.',
      code: `SELECT first_name AS name, 'Employee' AS kind FROM employees WHERE employee_id <= 2
UNION ALL
SELECT student_name, 'Student'               FROM students  WHERE student_no <= 2
ORDER  BY kind, name;                        -- only here, at the end, using the first query's names`,
      try: 'Remove the second column from the bottom query: ORA-01789.',
      trap: 'Put a number in one query and text in the other: ORA-01790. An ORDER BY inside the first query is not allowed.' },

    { type: 'q', level: 'Easy', title: 'Departments without staff (MINUS)',
      prompt: 'Using **MINUS**: departments in the **departments** table that have **no employees**.',
      cols: 'DEPARTMENT', ordered: false,
      must: [[/MINUS/i, 'Practise MINUS here.']],
      answer: `SELECT department FROM departments
MINUS
SELECT department FROM employees;`,
      hints: ['All departments, minus the ones that appear in employees.'] },

    { type: 'q', level: 'Medium', title: 'Unknown departments (MINUS the other way)',
      prompt: 'Using **MINUS**: departments used in **employees** that are **missing** from the departments table.',
      cols: 'DEPARTMENT', ordered: false,
      must: [[/MINUS/i, 'Practise MINUS here.']],
      answer: `SELECT department FROM employees
MINUS
SELECT department FROM departments;`,
      hints: ['Swap the order compared with the previous question.'] },

    { type: 'q', level: 'Medium', title: 'Physics and US History (INTERSECT)',
      prompt: 'Student numbers taking **both** Physics (CS180) **and** US History (CS220), using **INTERSECT**.',
      cols: 'STUDENT_NO', ordered: false,
      must: [[/INTERSECT/i, 'Practise INTERSECT here.']],
      answer: `SELECT student_no FROM student_enrollment WHERE course_no = 'CS180'
INTERSECT
SELECT student_no FROM student_enrollment WHERE course_no = 'CS220';`,
      hints: ['One query per course, then keep the student numbers that appear in both.'] },

    { type: 'q', level: 'Medium', title: 'Summer states but never Winter',
      prompt: 'States that import fruit in **Summer** but **never in Winter**.',
      cols: 'STATE', ordered: false,
      answer: `SELECT state FROM fruit_imports WHERE season = 'Summer'
MINUS
SELECT state FROM fruit_imports WHERE season = 'Winter';`,
      hints: ["This is the same pattern as the Olympic question 'never won gold but won silver or bronze'."] },

    { type: 'q', level: 'Medium', title: 'One people list',
      prompt: "One list of **names** with a **KIND** column: professors' last_name as 'Professor', plus student_name as 'Student'. Keep duplicates. Sort by KIND, then NAME.",
      cols: 'NAME, KIND', ordered: true, alias: ['NAME', 'KIND'],
      answer: `SELECT last_name AS name, 'Professor' AS kind FROM professors
UNION ALL
SELECT student_name, 'Student' FROM students
ORDER  BY kind, name;`,
      hints: ['The aliases go in the first query. A single ORDER BY goes at the end.'] },

    { type: 'q', level: 'Tricky', title: 'How many distinct departments overall?',
      prompt: 'Count the **distinct** department names across **both** employees and departments, as **CNT**.',
      cols: 'CNT', ordered: false, alias: ['CNT'],
      answer: `SELECT COUNT(*) AS cnt
FROM  (SELECT department FROM employees
       UNION
       SELECT department FROM departments);`,
      hints: ['UNION in an inline view, then COUNT(*). UNION ALL would give 1024.'] },
  ],
};
