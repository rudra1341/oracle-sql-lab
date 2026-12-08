export default {
  title: 'Aggregation',
  steps: [
    { type: 'concept', title: 'COUNT(*) vs COUNT(col) vs COUNT(DISTINCT col)',
      say: 'COUNT(*) counts rows. COUNT(col) skips NULLs. COUNT(DISTINCT col) counts the different values.',
      code: `SELECT COUNT(*)                   AS all_rows,      -- 1000
       COUNT(email)               AS with_email,    -- 796 (204 NULLs skipped)
       COUNT(DISTINCT department) AS departments    -- 27
FROM   employees;`,
      try: 'COUNT(*) - COUNT(email) gives the number of missing emails.',
      trap: 'COUNT never returns NULL. On an empty set it gives 0.' },

    { type: 'concept', title: 'SUM, AVG, MIN, MAX',
      say: 'They squash many rows into one value. NULLs are ignored.',
      code: `SELECT SUM(salary)            AS total,
       ROUND(AVG(salary), 2)  AS average,
       MIN(salary)            AS lowest,
       MAX(hire_date)         AS newest_hire       -- MIN/MAX also work on dates and text
FROM   employees;`,
      try: 'Add WHERE department = \'Toys\': the WHERE filters rows before they are aggregated.',
      trap: 'AVG ignores NULLs. If you want NULLs to count as 0, use AVG(NVL(col, 0)).' },

    { type: 'concept', title: 'GROUP BY',
      say: 'Gives one summary row per group. Every column in the SELECT list must be grouped or aggregated.',
      code: `SELECT department,
       COUNT(*)              AS emp_count,
       ROUND(AVG(salary), 2) AS avg_salary
FROM   employees
GROUP  BY department
ORDER  BY emp_count DESC;`,
      try: 'Remove the GROUP BY line and run it. You get ORA-00937. Then add first_name to the SELECT list: ORA-00979.',
      trap: 'An alias from SELECT cannot be used in GROUP BY, because GROUP BY runs first. Repeat the expression instead.' },

    { type: 'concept', title: 'GROUP BY several columns or an expression',
      say: 'Each distinct combination becomes one group.',
      code: `SELECT department, gender, COUNT(*) AS n
FROM   employees
WHERE  department IN ('Toys', 'Games')
GROUP  BY department, gender
ORDER  BY department, gender;

SELECT EXTRACT(YEAR FROM hire_date) AS yr, COUNT(*) AS hires
FROM   employees
GROUP  BY EXTRACT(YEAR FROM hire_date)       -- repeat the expression here
ORDER  BY yr;`,
      try: 'Group by TO_CHAR(hire_date, \'Q\') to count the hires per quarter.',
      trap: 'GROUP BY yr (using the alias) fails with ORA-00904 in Oracle.' },

    { type: 'concept', title: 'HAVING filters the groups',
      say: 'WHERE filters rows before grouping. HAVING filters the groups after.',
      code: `SELECT department, COUNT(*) AS n, ROUND(AVG(salary)) AS avg_sal
FROM   employees
WHERE  gender = 'F'               -- rows first: only women
GROUP  BY department
HAVING COUNT(*) >= 25             -- then groups: only large ones
ORDER  BY n DESC;`,
      try: 'Move COUNT(*) >= 25 into the WHERE: ORA-00934.',
      trap: 'The order of a query: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY.' },

    { type: 'concept', title: 'Nested aggregates (Oracle only)',
      say: 'Oracle lets you put one aggregate inside another, as long as there is a GROUP BY: MAX(COUNT(*)).',
      code: `SELECT MAX(COUNT(*)) AS biggest_dept_size
FROM   employees
GROUP  BY department;                 -- 58

-- use it to find WHICH department that is
SELECT department, COUNT(*) AS n
FROM   employees
GROUP  BY department
HAVING COUNT(*) = (SELECT MAX(COUNT(*)) FROM employees GROUP BY department);`,
      try: 'Change MAX to MIN to find the smallest department.',
      trap: 'Only two levels are allowed, and only with a GROUP BY: MAX(COUNT(*)) works, MAX(MAX(COUNT(*))) does not.' },

    { type: 'concept', title: 'Counting with conditions (pivot style)',
      say: 'Put a CASE inside SUM or COUNT to turn categories into columns.',
      code: `SELECT department,
       SUM(CASE WHEN gender = 'F' THEN 1 ELSE 0 END) AS women,
       SUM(CASE WHEN gender = 'M' THEN 1 ELSE 0 END) AS men,
       COUNT(*)                                     AS total
FROM   employees
WHERE  department IN ('Toys', 'Games', 'Music')
GROUP  BY department;`,
      try: 'Use COUNT(CASE WHEN email IS NULL THEN 1 END) to count the missing emails per department.',
      trap: 'This is how the Olympic "gold / silver / bronze per country" question is solved.' },

    { type: 'concept', title: 'LISTAGG',
      say: 'Joins the values of a group into one text cell.',
      code: `SELECT department,
       LISTAGG(first_name, ', ') WITHIN GROUP (ORDER BY first_name) AS people
FROM   employees
WHERE  department IN ('Plumbing', 'Security')
GROUP  BY department;`,
      try: 'Change the separator to \' | \'.',
      trap: 'You need WITHIN GROUP (ORDER BY …) in Oracle. Without it, you get a syntax error in most versions.' },

    { type: 'q', level: 'Easy', title: 'Hands-on 14.2: salary summary',
      prompt: 'Show the **maximum, minimum and average** salary of all employees (average rounded to 2 decimals).',
      cols: 'MAX_SAL, MIN_SAL, AVG_SAL', ordered: false,
      answer: `SELECT MAX(salary) AS max_sal,
       MIN(salary) AS min_sal,
       ROUND(AVG(salary), 2) AS avg_sal
FROM   employees;`,
      hints: ['No GROUP BY is needed: the whole table is one group.'] },

    { type: 'q', level: 'Easy', title: 'Hands-on 14.3: per department',
      prompt: 'For **each department**: max, min and average salary (average rounded to 2 decimals). Sort by department.',
      cols: 'DEPARTMENT, MAX_SAL, MIN_SAL, AVG_SAL', ordered: true,
      answer: `SELECT department, MAX(salary) AS max_sal, MIN(salary) AS min_sal,
       ROUND(AVG(salary), 2) AS avg_sal
FROM   employees
GROUP  BY department
ORDER  BY department;`,
      hints: ['GROUP BY department.'] },

    { type: 'q', level: 'Easy', title: 'Hands-on 14.4: headcount',
      prompt: 'Count the employees in each department as **EMP_COUNT**. Biggest first (ties A→Z).',
      cols: 'DEPARTMENT, EMP_COUNT', ordered: true, alias: ['EMP_COUNT'],
      answer: `SELECT department, COUNT(*) AS emp_count
FROM   employees
GROUP  BY department
ORDER  BY emp_count DESC, department;`,
      hints: ['COUNT(*) with GROUP BY department.'] },

    { type: 'q', level: 'Medium', title: 'Hands-on 14.5: hires per year 2004–2016',
      prompt: 'How many employees were hired in each year from **2004 to 2016**? Show **HIRE_YEAR** and **HIRES**, in year order.',
      cols: 'HIRE_YEAR, HIRES', ordered: true, alias: ['HIRE_YEAR', 'HIRES'],
      answer: `SELECT EXTRACT(YEAR FROM hire_date) AS hire_year, COUNT(*) AS hires
FROM   employees
WHERE  EXTRACT(YEAR FROM hire_date) BETWEEN 2004 AND 2016
GROUP  BY EXTRACT(YEAR FROM hire_date)
ORDER  BY hire_year;`,
      hints: ['Filter the years in WHERE, then group by the year expression.'] },

    { type: 'q', level: 'Medium', title: 'Missing emails per department',
      prompt: 'For each department, count employees **without an email** as **NO_EMAIL**. Show only departments with **at least 10**. Sort by NO_EMAIL descending, then department.',
      cols: 'DEPARTMENT, NO_EMAIL', ordered: true, alias: ['NO_EMAIL'],
      answer: `SELECT department, COUNT(*) - COUNT(email) AS no_email
FROM   employees
GROUP  BY department
HAVING COUNT(*) - COUNT(email) >= 10
ORDER  BY no_email DESC, department;`,
      hints: ['COUNT(*) - COUNT(email) counts the NULL emails.', 'A filter on a count goes in HAVING.'] },

    { type: 'q', level: 'Medium', title: 'Hands-on 22.1: seasons with 3 or 4 fruits',
      prompt: 'From **fruit_imports**, return the seasons that have **exactly 3 or 4** fruits.',
      cols: 'SEASON, FRUITS', ordered: false,
      answer: `SELECT season, COUNT(*) AS fruits
FROM   fruit_imports
GROUP  BY season
HAVING COUNT(*) IN (3, 4);`,
      hints: ['GROUP BY season, then HAVING COUNT(*) IN (3, 4).'] },

    { type: 'q', level: 'Tricky', title: 'Hands-on 22.2: most expensive state',
      prompt: 'Total cost = supply × cost_per_unit. Return the **state with the highest total cost** and that total as **TOTAL_COST**.',
      cols: 'STATE, TOTAL_COST', ordered: false, alias: ['TOTAL_COST'],
      answer: `SELECT state, SUM(supply * cost_per_unit) AS total_cost
FROM   fruit_imports
GROUP  BY state
HAVING SUM(supply * cost_per_unit) = (SELECT MAX(SUM(supply * cost_per_unit))
                                      FROM fruit_imports GROUP BY state);`,
      hints: ['Group by state and sum supply * cost_per_unit.', 'Keep only the group whose sum equals MAX(SUM(…)).'] },

    { type: 'q', level: 'Medium', title: 'Hands-on 22.3: fruit supply category',
      prompt: 'For each **fruit name**: total supply as **TOTAL_SUPPLY** and a **CATEGORY**: LOW below 20000, ENOUGH from 20000 to 50000, FULL above 50000. Sort by name.',
      cols: 'NAME, TOTAL_SUPPLY, CATEGORY', ordered: true, alias: ['TOTAL_SUPPLY', 'CATEGORY'],
      answer: `SELECT name, SUM(supply) AS total_supply,
       CASE WHEN SUM(supply) < 20000  THEN 'LOW'
            WHEN SUM(supply) <= 50000 THEN 'ENOUGH'
            ELSE 'FULL' END AS category
FROM   fruit_imports
GROUP  BY name
ORDER  BY name;`,
      hints: ['GROUP BY name, and use SUM(supply) inside the CASE.', 'Apricot has 2 rows, and together they make it FULL.'] },

    { type: 'q', level: 'Tricky', title: 'The biggest department (nested aggregate)',
      prompt: 'Return the department(s) with the **most employees** and that count as **N**.',
      cols: 'DEPARTMENT, N', ordered: false, alias: ['N'],
      answer: `SELECT department, COUNT(*) AS n
FROM   employees
GROUP  BY department
HAVING COUNT(*) = (SELECT MAX(COUNT(*)) FROM employees GROUP BY department);`,
      hints: ['HAVING COUNT(*) = (subquery with MAX(COUNT(*)) … GROUP BY).'] },

    { type: 'q', level: 'Medium', title: 'Women and men per department',
      prompt: "For **Toys, Games and Music**: number of women as **WOMEN** and men as **MEN**. Sort by department.",
      cols: 'DEPARTMENT, WOMEN, MEN', ordered: true, alias: ['WOMEN', 'MEN'],
      answer: `SELECT department,
       SUM(CASE WHEN gender = 'F' THEN 1 ELSE 0 END) AS women,
       SUM(CASE WHEN gender = 'M' THEN 1 ELSE 0 END) AS men
FROM   employees
WHERE  department IN ('Toys', 'Games', 'Music')
GROUP  BY department
ORDER  BY department;`,
      hints: ['SUM(CASE WHEN … THEN 1 ELSE 0 END) for each gender.'] },

    { type: 'q', level: 'Medium', title: 'Names in one cell',
      prompt: "For the **Plumbing** department: all first names in **one cell**, A→Z, separated by **', '**, as **PEOPLE**.",
      cols: 'DEPARTMENT, PEOPLE', ordered: false, alias: ['PEOPLE'],
      answer: `SELECT department,
       LISTAGG(first_name, ', ') WITHIN GROUP (ORDER BY first_name) AS people
FROM   employees
WHERE  department = 'Plumbing'
GROUP  BY department;`,
      hints: ["LISTAGG(first_name, ', ') WITHIN GROUP (ORDER BY first_name)."] },

    { type: 'q', level: 'Tricky', title: 'Regions with high earners',
      prompt: 'For each **region_id**, count employees earning **more than 150000** as **HIGH_EARNERS**. Show only regions where that count is **more than 15**. Sort by region_id.',
      cols: 'REGION_ID, HIGH_EARNERS', ordered: true, alias: ['HIGH_EARNERS'],
      answer: `SELECT region_id, COUNT(*) AS high_earners
FROM   employees
WHERE  salary > 150000          -- row filter
GROUP  BY region_id
HAVING COUNT(*) > 15            -- group filter
ORDER  BY region_id;`,
      hints: ['The salary condition is a row filter (WHERE). The count condition is a group filter (HAVING).'] },
  ],
};
