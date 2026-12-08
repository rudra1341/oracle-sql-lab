export default {
  title: 'Regular expressions',
  steps: [
    { type: 'concept', title: 'REGEXP_LIKE: pattern match in WHERE',
      say: 'A much stronger LIKE. ^ = start, $ = end, [abc] = one of, . = any character, * + ? {n} = how many times.',
      code: `SELECT employee_id, first_name
FROM   employees
WHERE  REGEXP_LIKE(first_name, '^[AEIOU].*[aeiou]$')     -- starts AND ends with a vowel
AND    employee_id < 100;`,
      try: "Add a 3rd argument 'i' to ignore case: REGEXP_LIKE(first_name, '^[aeiou]', 'i').",
      trap: "REGEXP_LIKE is a condition. It goes in WHERE, not in the SELECT list, and you never write = TRUE after it." },

    { type: 'concept', title: 'Character classes and counts',
      say: '[0-9] or \\d is a digit, [[:space:]] or \\s is a space, and {2} means exactly 2 times. | means OR.',
      code: `SELECT COUNT(*) AS two_digits_before_at
FROM   employees
WHERE  REGEXP_LIKE(email, '[0-9]{2}@');          -- e.g. ...19@...

SELECT employee_id, email
FROM   employees
WHERE  REGEXP_LIKE(email, '\\.(gov|edu)$')        -- ends with .gov or .edu  (\\. = a real dot)
AND    ROWNUM <= 5;`,
      try: "What does '^.{4}$' match? (names of exactly 4 characters)",
      trap: 'A plain . means "any character". To match a real dot, write \\. ' },

    { type: 'concept', title: 'REGEXP_SUBSTR: extract a match',
      say: 'Returns the part of the text that matches the pattern.',
      code: `SELECT email,
       REGEXP_SUBSTR(email, '[^@]+$')    AS domain,     -- everything after the last @
       REGEXP_SUBSTR(email, '^[^@]+')    AS user_part,  -- everything before the @
       REGEXP_SUBSTR(email, '[a-z]+$')   AS tld         -- the last letters: jp, es, gov
FROM   employees
WHERE  employee_id <= 3;`,
      try: "REGEXP_SUBSTR('a1b22c333', '[0-9]+', 1, 2) gives the 2nd group of digits: 22.",
      trap: '[^@] inside brackets means "any character except @". Outside brackets, ^ means "start of the text".' },

    { type: 'concept', title: 'REGEXP_REPLACE',
      say: 'Replaces every match. It is case-sensitive by default.',
      code: `SELECT REGEXP_REPLACE('Tomato', 't', 'p')        AS t1,     -- Tomapo (only the lowercase t)
       REGEXP_REPLACE(email, '[0-9]', '')         AS no_digits,
       REGEXP_REPLACE('a   b    c', ' +', ' ')     AS one_space
FROM   employees
WHERE  employee_id = 1;`,
      try: "REGEXP_REPLACE('Tomato', 't', 'p', 1, 0, 'i') ignores case: pomapo.",
      trap: 'This is the M03 knowledge check: Tomato → Tomapo, because the capital T does not match t.' },

    { type: 'concept', title: 'REGEXP_INSTR and REGEXP_COUNT',
      say: 'REGEXP_INSTR returns where a match starts. REGEXP_COUNT returns how many matches there are.',
      code: `SELECT first_name,
       REGEXP_INSTR(first_name, '[aeiou]')          AS first_vowel_pos,
       REGEXP_COUNT(first_name, '[aeiou]', 1, 'i')  AS vowels
FROM   employees
WHERE  employee_id <= 4;`,
      try: 'Find the names with 5 or more vowels: WHERE REGEXP_COUNT(first_name, \'[aeiou]\', 1, \'i\') >= 5',
      trap: "REGEXP_COUNT's arguments are (text, pattern, start_position, flags)." },

    { type: 'concept', title: 'Whole-word matching (real-estate questions)',
      say: "To match a whole word, require a start/space before it and a space/end after it. Otherwise 'RT' also matches ARTHUR.",
      code: `SELECT serial_no, address
FROM   real_estate
WHERE  REGEXP_LIKE(address, '(^|[[:space:]])(ROUTE|RTE|RT)([[:space:]]|$)');`,
      try: "Compare: WHERE address LIKE '%RT%' also returns ARTHUR ST and HARTFORD STREET.",
      trap: 'Oracle regex has no \\b word boundary. Use (^|[[:space:]]) and ([[:space:]]|$).' },

    { type: 'q', level: 'Easy', title: 'Names that start and end with a vowel',
      prompt: 'First names that **start and end with a vowel** (any case). Sort by employee_id.',
      cols: 'EMPLOYEE_ID, FIRST_NAME', ordered: true,
      answer: `SELECT employee_id, first_name
FROM   employees
WHERE  REGEXP_LIKE(first_name, '^[aeiou].*[aeiou]$', 'i')
ORDER  BY employee_id;`,
      hints: ["^ for the start and $ for the end. The 'i' flag ignores case."] },

    { type: 'q', level: 'Medium', title: 'Government or university emails',
      prompt: 'Count the emails that end in **.gov or .edu**, as **CNT**.',
      cols: 'CNT', ordered: false, alias: ['CNT'],
      answer: `SELECT COUNT(*) AS cnt
FROM   employees
WHERE  REGEXP_LIKE(email, '\\.(gov|edu)$');`,
      hints: ['Escape the dot. (gov|edu)$ means one of them, at the end.'] },

    { type: 'q', level: 'Medium', title: 'Two-word last names',
      prompt: 'Last names that contain a **space** (e.g. *De Caville*). Sort by employee_id.',
      cols: 'EMPLOYEE_ID, LAST_NAME', ordered: true,
      answer: `SELECT employee_id, last_name
FROM   employees
WHERE  REGEXP_LIKE(last_name, '[[:space:]]')
ORDER  BY employee_id;`,
      hints: ["[[:space:]] or simply ' ' works as the pattern."] },

    { type: 'q', level: 'Medium', title: 'Domain with REGEXP_SUBSTR',
      prompt: 'For employee_id **1 to 10** with an email: the **domain** after @ as **DOMAIN**, using **REGEXP_SUBSTR**.',
      cols: 'EMPLOYEE_ID, DOMAIN', ordered: false, alias: ['DOMAIN'],
      must: [[/REGEXP_SUBSTR/i, 'Use REGEXP_SUBSTR for this one.']],
      answer: `SELECT employee_id, REGEXP_SUBSTR(email, '[^@]+$') AS domain
FROM   employees
WHERE  employee_id <= 10 AND email IS NOT NULL;`,
      hints: ["'[^@]+$' = one or more non-@ characters running to the end."] },

    { type: 'q', level: 'Medium', title: 'Strip the digits',
      prompt: 'For employee_id **1 to 5** with an email: the email **without any digits** as **CLEAN_EMAIL**.',
      cols: 'EMPLOYEE_ID, CLEAN_EMAIL', ordered: false, alias: ['CLEAN_EMAIL'],
      answer: `SELECT employee_id, REGEXP_REPLACE(email, '[0-9]', '') AS clean_email
FROM   employees
WHERE  employee_id <= 5 AND email IS NOT NULL;`,
      hints: ["REGEXP_REPLACE(email, '[0-9]', '')."] },

    { type: 'q', level: 'Medium', title: 'Vowel-heavy names',
      prompt: 'First names with **5 or more vowels** (any case). Show the count as **VOWELS**, sorted by employee_id.',
      cols: 'EMPLOYEE_ID, FIRST_NAME, VOWELS', ordered: true, alias: ['VOWELS'],
      answer: `SELECT employee_id, first_name, REGEXP_COUNT(first_name, '[aeiou]', 1, 'i') AS vowels
FROM   employees
WHERE  REGEXP_COUNT(first_name, '[aeiou]', 1, 'i') >= 5
ORDER  BY employee_id;`,
      hints: ["REGEXP_COUNT(text, '[aeiou]', 1, 'i')."] },

    { type: 'q', level: 'Tricky', title: 'Activity 6: vacant land on a highway',
      prompt: "From **real_estate**: **Vacant Land** whose address has **ROUTE, RTE or RT as a separate word**. Sort by serial_no.",
      cols: 'SERIAL_NO, TOWN, ADDRESS', ordered: true,
      answer: `SELECT serial_no, town, address
FROM   real_estate
WHERE  property_type = 'Vacant Land'
AND    REGEXP_LIKE(address, '(^|[[:space:]])(ROUTE|RTE|RT)([[:space:]]|$)')
ORDER  BY serial_no;`,
      hints: ["A whole word needs (^|[[:space:]]) before it and ([[:space:]]|$) after it.", "Watch out: '2 ROUTES END' must not match."] },

    { type: 'q', level: 'Tricky', title: 'Activity 6: central single-family homes',
      prompt: "From **real_estate**: **Single Family** homes whose address has **ST or STREET as a separate word**. Sort by serial_no.",
      cols: 'SERIAL_NO, TOWN, ADDRESS', ordered: true,
      answer: `SELECT serial_no, town, address
FROM   real_estate
WHERE  residential_type = 'Single Family'
AND    REGEXP_LIKE(address, '(^|[[:space:]])(ST|STREET)([[:space:]]|$)')
ORDER  BY serial_no;`,
      hints: ["'3 STATE RD' must not count. LIKE '%ST%' would wrongly include it."] },
  ],
};
