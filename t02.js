export default {
  title: 'Character and number functions',
  steps: [
    { type: 'concept', title: 'UPPER, LOWER, INITCAP',
      say: 'These change the letter case. Use them for searches that ignore case.',
      code: `SELECT last_name,
       UPPER(last_name)   AS up,
       LOWER(last_name)   AS low,
       INITCAP('mary ANN o''neil') AS nice      -- first letter of each word in capitals
FROM   employees
WHERE  UPPER(last_name) LIKE 'MC%'              -- finds McNee, MCNEE, mcnee…
AND    ROWNUM <= 3;                             -- only the first 3 matches`,
      try: "Remove UPPER( ) from the WHERE and search LIKE 'mc%': you get no rows.",
      trap: 'To ignore case, wrap the column in a function. Changing the case of only the search value is not enough.' },

    { type: 'concept', title: 'LENGTH and SUBSTR',
      say: 'LENGTH counts characters. SUBSTR(text, start, how_many) cuts out a piece.',
      code: `SELECT first_name,
       LENGTH(first_name)        AS len,
       SUBSTR(first_name, 1, 3)  AS first3,     -- from position 1, take 3
       SUBSTR(first_name, -2)    AS last2,      -- negative start = count from the end
       SUBSTR(first_name, 2)     AS from2       -- no length = until the end
FROM   employees
WHERE  employee_id <= 3;`,
      try: "Run: SELECT SUBSTR('SERVERTEST', -9, -1) FROM dual;  (a length below 1 gives NULL)",
      trap: "Positions start at 1, not 0. SUBSTR('ABC', 0, 1) is treated like start 1." },

    { type: 'concept', title: 'INSTR finds a position',
      say: 'INSTR(text, search) returns where the search text starts, or 0 if it is not found. It pairs with SUBSTR.',
      code: `SELECT email,
       INSTR(email, '@')                        AS at_pos,
       SUBSTR(email, 1, INSTR(email, '@') - 1)  AS user_part,   -- before the @
       SUBSTR(email, INSTR(email, '@') + 1)     AS domain       -- after the @
FROM   employees
WHERE  employee_id IN (1, 2, 3);`,
      try: "INSTR('hello world', 'o', 1, 2) finds the 2nd 'o' (8). INSTR('hello', 'l', -1) searches from the end (4).",
      trap: 'INSTR returns 0 (not NULL) when the text is missing, so SUBSTR(x, 0 + 1) returns the whole string.' },

    { type: 'concept', title: 'LPAD, RPAD and TRIM',
      say: 'LPAD and RPAD pad text to a fixed width. TRIM removes characters from the ends.',
      code: `SELECT LPAD(employee_id, 5, '0')         AS code5,      -- 00001
       RPAD(first_name, 10, '.')         AS dotted,
       TRIM('  hello  ')                 AS t1,
       TRIM(LEADING '0' FROM '000450')   AS t2,         -- 450
       LTRIM('xxabc', 'x')               AS t3
FROM   employees
WHERE  employee_id <= 3;`,
      try: 'LPAD(\'abcdef\', 3) cuts the text down to 3 characters: abc.',
      trap: 'If the text is longer than the width, LPAD and RPAD cut it off.' },

    { type: 'concept', title: 'REPLACE and TRANSLATE',
      say: 'REPLACE swaps whole substrings. TRANSLATE swaps one character for another, position by position.',
      code: `SELECT REPLACE('2026-12-07', '-', '/')     AS r1,   -- 2026/12/07
       REPLACE('banana', 'an')               AS r2,   -- no 3rd argument = remove: ba
       TRANSLATE('ab-cd', 'abcd-', 'ABCD ')  AS t1    -- a→A, b→B, -→space
FROM   dual;`,
      try: "Count the a's in a name: LENGTH(name) - LENGTH(REPLACE(LOWER(name), 'a')).",
      trap: 'REPLACE with 2 arguments deletes the text you search for.' },

    { type: 'concept', title: 'ROUND, TRUNC, CEIL, FLOOR',
      say: 'ROUND rounds to the nearest value, TRUNC cuts digits off, CEIL always rounds up and FLOOR always rounds down.',
      code: `SELECT ROUND(1234.567, 2)  AS r2,     -- 1234.57
       ROUND(1234.567, -2) AS rm2,    -- 1200 (negative = left of the point)
       TRUNC(1234.567, 1)  AS t1,     -- 1234.5 (no rounding)
       CEIL(4.1)           AS c,      -- 5
       FLOOR(4.9)          AS f,      -- 4
       ROUND(-2.5)         AS neg     -- -3 (halves round away from zero)
FROM   dual;`,
      try: 'Try ROUND(salary, -3) on employees to get the salary to the nearest thousand.',
      trap: 'CEIL(-4.1) is -4 and FLOOR(-4.1) is -5. Negative numbers flip the direction.' },

    { type: 'concept', title: 'MOD, ABS, POWER, SQRT',
      say: 'MOD gives the remainder after division. The others are plain maths.',
      code: `SELECT MOD(10, 4) AS m,        -- 2
       MOD(-7, 3) AS m2,        -- -1 (takes the sign of the first number)
       ABS(-15)   AS a,
       POWER(2, 10) AS p,
       SQRT(144)  AS s
FROM   dual;`,
      try: 'Find even ids: WHERE MOD(employee_id, 2) = 0',
      trap: 'Oracle has no % operator for the remainder. Use MOD.' },

    { type: 'concept', title: 'Functions in WHERE and ORDER BY',
      say: 'You can use a function anywhere a column can go: SELECT, WHERE or ORDER BY.',
      code: `SELECT first_name, LENGTH(first_name) AS len
FROM   employees
WHERE  LENGTH(first_name) > 11
ORDER  BY LENGTH(first_name) DESC, first_name;`,
      try: 'Change it to sort by the last letter: ORDER BY SUBSTR(first_name, -1).',
      trap: 'A function on a column in WHERE stops Oracle using a normal index on that column. This is a Topic 14 topic.' },

    { type: 'q', level: 'Easy', title: 'Shout the names',
      prompt: 'For employee_id **1 to 5**, show the employee_id and the last name in **CAPITALS** as **LAST_UP**. Sort by employee_id.',
      cols: 'EMPLOYEE_ID, LAST_UP', ordered: true, alias: ['LAST_UP'],
      answer: `SELECT employee_id, UPPER(last_name) AS last_up
FROM   employees
WHERE  employee_id <= 5
ORDER  BY employee_id;`,
      hints: ['UPPER(column), then alias it.'] },

    { type: 'q', level: 'Medium', title: 'Case-insensitive search',
      prompt: 'Find employees whose last name starts with **mc** in any letter case (McNee, MCNEE…). Sort by employee_id.',
      cols: 'EMPLOYEE_ID, LAST_NAME', ordered: true,
      answer: `SELECT employee_id, last_name
FROM   employees
WHERE  UPPER(last_name) LIKE 'MC%'
ORDER  BY employee_id;`,
      hints: ['Make the column a single case with UPPER or LOWER, and write the pattern in that same case.'] },

    { type: 'q', level: 'Medium', title: 'Initial + last name',
      prompt: 'For the **Toys** department, show the name as **first initial + ". " + last name** (e.g. *Z. Keyworth*) as **SHORT_NAME**. Sort by employee_id.',
      cols: 'EMPLOYEE_ID, SHORT_NAME', ordered: true, alias: ['SHORT_NAME'],
      answer: `SELECT employee_id,
       SUBSTR(first_name, 1, 1) || '. ' || last_name AS short_name
FROM   employees
WHERE  department = 'Toys'
ORDER  BY employee_id;`,
      hints: ['SUBSTR(first_name, 1, 1) takes the first letter.', "Then add '. ' and the last name with ||."] },

    { type: 'q', level: 'Medium', title: 'Email domain',
      prompt: 'For employee_id **1 to 10** who **have an email**, show the email and its **domain** (everything after @) as **DOMAIN**. Sort by employee_id.',
      cols: 'EMPLOYEE_ID, EMAIL, DOMAIN', ordered: true, alias: ['DOMAIN'],
      answer: `SELECT employee_id, email,
       SUBSTR(email, INSTR(email, '@') + 1) AS domain   -- start right after the @
FROM   employees
WHERE  employee_id <= 10
AND    email IS NOT NULL
ORDER  BY employee_id;`,
      hints: ["INSTR(email, '@') gives the position of @.", 'Start one character after it, with no length.'] },

    { type: 'q', level: 'Medium', title: 'M03 knowledge check: J, K, L or M',
      prompt: 'Count the employees whose last name **starts with J, K, L or M** (Oracle has no [JKLM] pattern). Name the column **CNT**.',
      cols: 'CNT', ordered: false, alias: ['CNT'],
      answer: `SELECT COUNT(*) AS cnt
FROM   employees
WHERE  SUBSTR(last_name, 1, 1) IN ('J', 'K', 'L', 'M');`,
      hints: ['Take the first letter with SUBSTR, then use IN.', 'Oracle LIKE has no [JKLM] character lists. It only knows % and _.'] },

    { type: 'q', level: 'Medium', title: 'Long first names',
      prompt: 'Show first names **longer than 9 characters** with their length as **LEN**. Longest first, then A→Z by name.',
      cols: 'EMPLOYEE_ID, FIRST_NAME, LEN', ordered: true, alias: ['LEN'],
      answer: `SELECT employee_id, first_name, LENGTH(first_name) AS len
FROM   employees
WHERE  LENGTH(first_name) > 9
ORDER  BY len DESC, first_name, employee_id;`,
      sortKeys: [[2, 'desc'], [1, 'asc']],
      hints: ['LENGTH in WHERE and in ORDER BY.'] },

    { type: 'q', level: 'Easy', title: 'Monthly pay, rounded',
      prompt: 'For employee_id **1 to 5**: salary, monthly pay **salary / 12 rounded to 2 decimals** as **MONTHLY**, and the salary to the **nearest thousand** as **ROUNDED_K**.',
      cols: 'EMPLOYEE_ID, SALARY, MONTHLY, ROUNDED_K', ordered: false, alias: ['MONTHLY', 'ROUNDED_K'],
      answer: `SELECT employee_id, salary,
       ROUND(salary / 12, 2) AS monthly,
       ROUND(salary, -3)     AS rounded_k      -- -3 = thousands
FROM   employees
WHERE  employee_id <= 5;`,
      hints: ['ROUND(x, 2) for 2 decimals. ROUND(x, -3) for thousands.'] },

    { type: 'q', level: 'Medium', title: 'Even ids in Music',
      prompt: 'Show employees in **Music** whose employee_id is an **even number**. Sort by employee_id.',
      cols: 'EMPLOYEE_ID, FIRST_NAME', ordered: true,
      answer: `SELECT employee_id, first_name
FROM   employees
WHERE  department = 'Music'
AND    MOD(employee_id, 2) = 0
ORDER  BY employee_id;`,
      hints: ['Even means the remainder after dividing by 2 is 0.'] },

    { type: 'q', level: 'Medium', title: 'Employee codes',
      prompt: "For employee_id **1 to 5**, build a code like **E00001**: the letter E followed by the id padded to 5 digits with zeros. Name it **EMP_CODE**.",
      cols: 'EMPLOYEE_ID, EMP_CODE', ordered: false, alias: ['EMP_CODE'],
      answer: `SELECT employee_id,
       'E' || LPAD(employee_id, 5, '0') AS emp_code
FROM   employees
WHERE  employee_id <= 5;`,
      hints: ["LPAD(value, 5, '0') pads on the left."] },

    { type: 'q', level: 'Tricky', title: "Names with three or more a's",
      prompt: "Find first names containing the letter **a at least 3 times** (any case), e.g. *Adelaida*. Sort by employee_id.",
      cols: 'EMPLOYEE_ID, FIRST_NAME', ordered: true,
      answer: `SELECT employee_id, first_name
FROM   employees
WHERE  LENGTH(first_name) - LENGTH(REPLACE(LOWER(first_name), 'a')) >= 3
ORDER  BY employee_id;`,
      hints: ["Remove all a's with REPLACE, then compare the length before and after.", 'Lower-case the name first so that A counts too.'] },
  ],
};
