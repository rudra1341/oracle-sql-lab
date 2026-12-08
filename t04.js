export default {
  title: 'NULL and conditional functions',
  steps: [
    { type: 'concept', title: 'NVL: replace NULL',
      say: 'NVL(value, replacement) returns the replacement when the value is NULL.',
      code: `SELECT employee_id,
       email,
       NVL(email, 'no email') AS email_shown
FROM   employees
WHERE  employee_id BETWEEN 3 AND 5;`,
      try: "Run NVL(salary, 'none'): the types differ, so it fails. NVL(TO_CHAR(salary), 'none') works.",
      trap: 'Both arguments must be the same kind of value (text with text, number with number).' },

    { type: 'concept', title: 'NVL2: one value if not NULL, another if NULL',
      say: 'NVL2(value, if_not_null, if_null) picks one of two results.',
      code: `SELECT employee_id,
       NVL2(email, 'Has email', 'Missing') AS status
FROM   employees
WHERE  employee_id BETWEEN 3 AND 5;`,
      try: 'Swap the 2nd and 3rd arguments and look at the result.',
      trap: 'The order is: not-NULL result first, then the NULL result. People often swap them.' },

    { type: 'concept', title: 'NULLIF and COALESCE',
      say: 'NULLIF(a, b) returns NULL when a = b. COALESCE returns the first value in its list that isn\'t NULL.',
      code: `SELECT NULLIF(10, 10)               AS n1,   -- NULL
       NULLIF(10, 20)               AS n2,   -- 10
       COALESCE(NULL, NULL, 'x', 'y') AS c1, -- x
       100 / NULLIF(0, 0)           AS safe  -- NULL instead of a divide-by-zero error
FROM   dual;`,
      try: 'Compare: SELECT 100 / 0 FROM dual;  → ORA-01476.',
      trap: 'COALESCE accepts many arguments, but NVL accepts exactly 2.' },

    { type: 'concept', title: 'CASE (searched)',
      say: 'Works like an IF/ELSE ladder. The first true WHEN wins.',
      code: `SELECT first_name, salary,
       CASE
         WHEN salary < 50000   THEN 'Low'
         WHEN salary <= 120000 THEN 'Medium'     -- reached only if not Low
         ELSE 'High'
       END AS band
FROM   employees
WHERE  employee_id <= 6;`,
      try: 'Remove the ELSE line: anything that matches no WHEN becomes NULL.',
      trap: 'Put the narrowest condition first. Order matters, because only the first match counts.' },

    { type: 'concept', title: 'CASE (simple) and DECODE',
      say: 'Compare one value against a list of options. DECODE is the older Oracle-only short form.',
      code: `SELECT employee_id, gender,
       CASE gender WHEN 'F' THEN 'Female' WHEN 'M' THEN 'Male' ELSE '?' END AS g_case,
       DECODE(gender, 'F', 'Female', 'M', 'Male', '?')                   AS g_decode
FROM   employees
WHERE  employee_id <= 4;`,
      try: 'DECODE(email, NULL, \'none\', email): DECODE treats NULL = NULL as a match. CASE email WHEN NULL never matches.',
      trap: 'DECODE can only test for equality. For ranges like salary > x, use a searched CASE.' },

    { type: 'concept', title: 'NULL in maths and sorting',
      say: 'Any maths with NULL gives NULL. Wrap the value in NVL first.',
      code: `SELECT 5000 + NULL          AS plain,      -- NULL
       5000 + NVL(NULL, 0)  AS safe        -- 5000
FROM   dual;`,
      try: 'Hands-on 23.2: salary + comm would be NULL wherever comm is NULL. Use salary + NVL(comm, 0).',
      trap: 'Aggregates like SUM and AVG skip NULLs, but + - * / give NULL.' },

    { type: 'q', level: 'Easy', title: 'Show a placeholder email',
      prompt: "For **Sports** employees, show the email, or **'Not provided'** when there is none, as **CONTACT**. Sort by employee_id.",
      cols: 'EMPLOYEE_ID, CONTACT', ordered: true, alias: ['CONTACT'],
      answer: `SELECT employee_id, NVL(email, 'Not provided') AS contact
FROM   employees
WHERE  department = 'Sports'
ORDER  BY employee_id;`,
      hints: ['NVL(email, …)'] },

    { type: 'q', level: 'Easy', title: 'Email status with NVL2',
      prompt: "For employee_id **1 to 8**: **'Has email'** or **'Missing'** as **EMAIL_STATUS**.",
      cols: 'EMPLOYEE_ID, EMAIL_STATUS', ordered: false, alias: ['EMAIL_STATUS'],
      answer: `SELECT employee_id, NVL2(email, 'Has email', 'Missing') AS email_status
FROM   employees
WHERE  employee_id <= 8;`,
      hints: ['NVL2(value, if not null, if null).'] },

    { type: 'q', level: 'Medium', title: 'Hands-on 19.4: highly paid professors',
      prompt: "From **professors**, return one sentence per professor, e.g. **It is true that professor Brown is highly paid** (highly paid = salary > 95000). Name the column **RESULT**.",
      cols: 'RESULT', ordered: false, alias: ['RESULT'],
      answer: `SELECT 'It is ' ||
       CASE WHEN salary > 95000 THEN 'true' ELSE 'false' END ||
       ' that professor ' || last_name || ' is highly paid' AS result
FROM   professors;`,
      hints: ['Build the sentence with ||, and put a CASE in the middle that returns true/false.'] },

    { type: 'q', level: 'Medium', title: 'Salary bands',
      prompt: "For employee_id **1 to 10**: salary and a **BAND**: 'Low' below 50000, 'Medium' from 50000 to 120000, 'High' above 120000.",
      cols: 'EMPLOYEE_ID, SALARY, BAND', ordered: false, alias: ['BAND'],
      answer: `SELECT employee_id, salary,
       CASE WHEN salary < 50000   THEN 'Low'
            WHEN salary <= 120000 THEN 'Medium'
            ELSE 'High' END AS band
FROM   employees
WHERE  employee_id <= 10;`,
      hints: ['A searched CASE with the WHENs in order.', '120000 itself is Medium, so use <= 120000.'] },

    { type: 'q', level: 'Easy', title: 'DECODE the gender',
      prompt: "For employee_id **1 to 6**, show **Female/Male** using **DECODE** as **GENDER_TEXT**.",
      cols: 'EMPLOYEE_ID, GENDER_TEXT', ordered: false, alias: ['GENDER_TEXT'],
      must: [[/DECODE/i, 'This one practises DECODE, so please use it.']],
      answer: `SELECT employee_id, DECODE(gender, 'F', 'Female', 'M', 'Male') AS gender_text
FROM   employees
WHERE  employee_id <= 6;`,
      hints: ["DECODE(gender, 'F', 'Female', 'M', 'Male')"] },

    { type: 'q', level: 'Medium', title: 'Fruit supply category (per row)',
      prompt: "From **fruit_imports**, for each row: name, supply and a **CATEGORY**: LOW below 20000, ENOUGH from 20000 to 50000, FULL above 50000. Sort by id.",
      cols: 'NAME, SUPPLY, CATEGORY', ordered: true, alias: ['CATEGORY'],
      answer: `SELECT name, supply,
       CASE WHEN supply < 20000  THEN 'LOW'
            WHEN supply <= 50000 THEN 'ENOUGH'
            ELSE 'FULL' END AS category
FROM   fruit_imports
ORDER  BY id;`,
      hints: ['Same pattern as the salary bands. Topic 5 does this per fruit name, with SUM.'] },

    { type: 'q', level: 'Tricky', title: 'Department bonus',
      prompt: 'For employees with employee_id **≤ 30**, show a **BONUS**: 10% of salary in Toys, 5% in Games, 2% everywhere else. Sort by employee_id.',
      cols: 'EMPLOYEE_ID, DEPARTMENT, SALARY, BONUS', ordered: true, alias: ['BONUS'],
      answer: `SELECT employee_id, department, salary,
       salary * CASE department WHEN 'Toys'  THEN 0.10
                                WHEN 'Games' THEN 0.05
                                ELSE 0.02 END AS bonus
FROM   employees
WHERE  employee_id <= 30
ORDER  BY employee_id;`,
      hints: ['A CASE can sit inside arithmetic: salary * CASE … END.'] },

    { type: 'q', level: 'Tricky', title: 'Custom sort order',
      prompt: "List departments with their division, with the **Home** division first, then all other divisions A→Z. Inside each division, sort departments A→Z.",
      cols: 'DEPARTMENT, DIVISION', ordered: true,
      answer: `SELECT department, division
FROM   departments
ORDER  BY CASE WHEN division = 'Home' THEN 0 ELSE 1 END,   -- Home gets 0, so it comes first
          division, department;`,
      hints: ['ORDER BY can contain a CASE that returns 0 for Home and 1 for everything else.'] },
  ],
};
