export default {
  title: 'Date and conversion functions',
  steps: [
    { type: 'concept', title: 'SYSDATE and date maths',
      say: 'SYSDATE is today. You can add or subtract days, and date minus date gives the number of days between them.',
      code: `SELECT SYSDATE,
       SYSDATE + 7              AS next_week,
       hire_date,
       hire_date + 30           AS plus_30_days,
       SYSDATE - hire_date      AS days_since_hire
FROM   employees
WHERE  employee_id <= 3;`,
      try: 'Try hire_date - 1 to get the day before. Date + date gives an error.',
      trap: 'In real Oracle, SYSDATE also holds the time, so date differences come out with decimals. In this sandbox, SYSDATE is midnight today.' },

    { type: 'concept', title: 'MONTHS_BETWEEN',
      say: 'Returns the months between two dates (later date first), with a fractional part.',
      code: `SELECT hire_date,
       MONTHS_BETWEEN(SYSDATE, hire_date)               AS exact_months,
       CEIL(MONTHS_BETWEEN(SYSDATE, hire_date))         AS rounded_up,
       FLOOR(MONTHS_BETWEEN(SYSDATE, hire_date) / 12)   AS completed_years
FROM   employees
WHERE  employee_id <= 3;`,
      try: 'Swap the arguments: MONTHS_BETWEEN(hire_date, SYSDATE) gives a negative number.',
      trap: '"Rounded up" means CEIL and "completed years" means FLOOR. ROUND matches neither.' },

    { type: 'concept', title: 'ADD_MONTHS, LAST_DAY, NEXT_DAY',
      say: 'Calendar helpers that work in months, month-ends and weekdays.',
      code: `SELECT ADD_MONTHS(DATE '2026-01-31', 1)      AS a,   -- 2026-02-28 (month-end stays month-end)
       ADD_MONTHS(DATE '2026-05-15', -3)     AS b,   -- go back 3 months
       LAST_DAY(DATE '2024-02-10')           AS c,   -- 2024-02-29 (leap year)
       NEXT_DAY(DATE '2026-12-07', 'FRIDAY') AS d    -- the next Friday after that date
FROM   dual;`,
      try: "Use LAST_DAY(hire_date) - hire_date to get the days left in the hire month.",
      trap: 'NEXT_DAY never returns the same day: from a Friday, it returns the following Friday.' },

    { type: 'concept', title: 'EXTRACT',
      say: 'Pulls one part (YEAR, MONTH or DAY) out of a date as a number.',
      code: `SELECT hire_date,
       EXTRACT(YEAR  FROM hire_date) AS yr,
       EXTRACT(MONTH FROM hire_date) AS mon,
       EXTRACT(DAY   FROM hire_date) AS dy
FROM   employees
WHERE  employee_id <= 3;`,
      try: 'Filter: WHERE EXTRACT(MONTH FROM hire_date) = 12',
      trap: 'EXTRACT returns a number, while TO_CHAR returns text: compare with = 2013, not = \'2013\'.' },

    { type: 'concept', title: 'TO_CHAR: date → text',
      say: 'The format mask decides how the date looks. The case of the mask sets the case of the output.',
      code: `SELECT TO_CHAR(d, 'DD-MON-YYYY') AS f1,   -- 22-JUL-2026
       TO_CHAR(d, 'DD-Mon-YYYY') AS f2,   -- 22-Jul-2026
       TO_CHAR(d, 'Month')       AS f3,   -- padded to 9 characters
       TO_CHAR(d, 'FMDay')       AS f4,   -- Wednesday (FM removes the padding)
       TO_CHAR(d, 'DY')          AS f5,   -- WED
       TO_CHAR(d, 'Q')           AS f6,   -- quarter 3
       TO_CHAR(d, 'YY')          AS f7
FROM   (SELECT DATE '2026-07-22' AS d FROM dual);`,
      try: "Try 'DD/MM/YYYY', 'Mon YYYY' and 'FMDD Month YYYY'.",
      trap: "'Day' pads names to 9 characters ('Monday   '), so WHERE TO_CHAR(d,'Day') = 'Monday' fails. Use 'FMDay' or 'DY'." },

    { type: 'concept', title: 'TO_DATE: text → date',
      say: 'Tells Oracle how to read a date written as text.',
      code: `SELECT TO_DATE('15/06/2016', 'DD/MM/YYYY')   AS d1,
       TO_DATE('2016-06-15', 'YYYY-MM-DD')   AS d2,
       TO_DATE('15-JUN-2016', 'DD-MON-YYYY') AS d3
FROM   dual;`,
      try: "Make the mask not match: TO_DATE('15/06/2016', 'YYYY-MM-DD') → error.",
      trap: "DATE '2016-06-15' only accepts YYYY-MM-DD. For any other layout, use TO_DATE with a mask." },

    { type: 'concept', title: 'TO_NUMBER and TO_CHAR for numbers',
      say: 'TO_NUMBER reads a number from text. TO_CHAR(number, mask) formats a number.',
      code: `SELECT TO_NUMBER('1,250.75', '9,999.99') AS n1,
       TO_NUMBER('42')                    AS n2,
       TO_CHAR(1234567.891, '9,999,999.99') AS money,
       TO_CHAR(salary)                    AS sal_text
FROM   employees
WHERE  employee_id = 1;`,
      try: "TO_NUMBER('abc') → ORA-01722: invalid number.",
      trap: 'If a number has more digits than the mask, TO_CHAR shows ####. Make the mask wide enough.' },

    { type: 'concept', title: 'Filtering by date',
      say: 'Compare dates with DATE literals, BETWEEN or TRUNC. Ranges work best.',
      code: `SELECT employee_id, hire_date
FROM   employees
WHERE  hire_date BETWEEN DATE '2016-12-01' AND DATE '2016-12-31'
ORDER  BY hire_date;

SELECT COUNT(*) AS hired_mar_2015
FROM   employees
WHERE  TRUNC(hire_date, 'MM') = DATE '2015-03-01';   -- TRUNC to the month start`,
      try: "TRUNC(hire_date, 'YYYY') = DATE '2013-01-01' gives the 2013 hires.",
      trap: "With a time part, BETWEEN … AND DATE '2016-12-31' misses times later on 31 Dec. Use < DATE '2017-01-01'." },

    { type: 'q', level: 'Easy', title: 'Hands-on 11.9: weekday of 1 Dec 2018',
      prompt: 'Show the **weekday name** of 1 December 2018 (e.g. *Saturday*, with no trailing spaces) as **WEEKDAY**.',
      cols: 'WEEKDAY', ordered: false, alias: ['WEEKDAY'],
      answer: `SELECT TO_CHAR(DATE '2018-12-01', 'FMDay') AS weekday
FROM   dual;`,
      hints: ['TO_CHAR with a day mask, FROM dual.', "Use 'FMDay' so the name isn't padded with spaces."] },

    { type: 'q', level: 'Medium', title: 'Hands-on 11.8: MONTHS_WORKED',
      prompt: 'For every employee: last name and months worked up to today, **rounded up** to a whole number, as **MONTHS_WORKED**. Sort by MONTHS_WORKED.',
      cols: 'LAST_NAME, MONTHS_WORKED', ordered: true, alias: ['MONTHS_WORKED'], sortKeys: [[1, 'asc']],
      answer: `SELECT last_name,
       CEIL(MONTHS_BETWEEN(SYSDATE, hire_date)) AS months_worked
FROM   employees
ORDER  BY months_worked;`,
      hints: ['MONTHS_BETWEEN(SYSDATE, hire_date), with SYSDATE first.', 'Rounding up is CEIL.'] },

    { type: 'q', level: 'Easy', title: 'Joining date, formatted',
      prompt: 'For employee_id **1 to 5**, show the hire date as text like **20-Apr-2006** in a column named **JOINED**.',
      cols: 'EMPLOYEE_ID, JOINED', ordered: false, alias: ['JOINED'],
      answer: `SELECT employee_id, TO_CHAR(hire_date, 'DD-Mon-YYYY') AS joined
FROM   employees
WHERE  employee_id <= 5;`,
      hints: ["'Mon' gives Apr. 'MON' would give APR."] },

    { type: 'q', level: 'Medium', title: 'Hired in March 2015',
      prompt: 'List employees hired in **March 2015**, earliest first.',
      cols: 'EMPLOYEE_ID, HIRE_DATE', ordered: true, sortKeys: [[1, 'asc']],
      answer: `SELECT employee_id, hire_date
FROM   employees
WHERE  TO_CHAR(hire_date, 'MM-YYYY') = '03-2015'    -- or a date range
ORDER  BY hire_date;`,
      hints: ["TO_CHAR(hire_date, 'MM-YYYY') = '03-2015', or a range from 1 Mar to before 1 Apr."] },

    { type: 'q', level: 'Medium', title: 'Probation and review dates',
      prompt: 'For employee_id **1 to 5**: hire_date, the date **90 days later** as **PROBATION_END**, and the date **6 months later** as **REVIEW_DATE**.',
      cols: 'EMPLOYEE_ID, HIRE_DATE, PROBATION_END, REVIEW_DATE', ordered: false, alias: ['PROBATION_END', 'REVIEW_DATE'],
      answer: `SELECT employee_id, hire_date,
       hire_date + 90            AS probation_end,
       ADD_MONTHS(hire_date, 6)  AS review_date
FROM   employees
WHERE  employee_id <= 5;`,
      hints: ['Adding a number to a date adds days.', 'Months need ADD_MONTHS: their lengths differ.'] },

    { type: 'q', level: 'Tricky', title: 'Weekend hires in Toys',
      prompt: 'Find **Toys** employees who were hired on a **Saturday or Sunday**. Sort by employee_id.',
      cols: 'EMPLOYEE_ID, HIRE_DATE', ordered: true,
      answer: `SELECT employee_id, hire_date
FROM   employees
WHERE  department = 'Toys'
AND    TO_CHAR(hire_date, 'DY') IN ('SAT', 'SUN')    -- 'DY' has no padding
ORDER  BY employee_id;`,
      hints: ["'DY' gives SAT and SUN, with no padding.", "With 'Day' you'd have to compare against padded names."] },

    { type: 'q', level: 'Medium', title: 'Completed years (Clothing)',
      prompt: 'For **Clothing** employees: last name and **completed years** of service up to today as **TENURE_YEARS**. Sort by employee_id.',
      cols: 'EMPLOYEE_ID, LAST_NAME, TENURE_YEARS', ordered: true, alias: ['TENURE_YEARS'],
      answer: `SELECT employee_id, last_name,
       FLOOR(MONTHS_BETWEEN(SYSDATE, hire_date) / 12) AS tenure_years
FROM   employees
WHERE  department = 'Clothing'
ORDER  BY employee_id;`,
      hints: ['Months ÷ 12 = years. "Completed" = FLOOR.'] },

    { type: 'q', level: 'Medium', title: 'TO_DATE with a custom format',
      prompt: "Show employees hired **after '15/06/2016'** (that text is in DD/MM/YYYY format). Earliest first.",
      cols: 'EMPLOYEE_ID, HIRE_DATE', ordered: true, sortKeys: [[1, 'asc']],
      answer: `SELECT employee_id, hire_date
FROM   employees
WHERE  hire_date > TO_DATE('15/06/2016', 'DD/MM/YYYY')
ORDER  BY hire_date;`,
      hints: ["TO_DATE('15/06/2016', 'DD/MM/YYYY')."] },

    { type: 'q', level: 'Tricky', title: 'Hired on a month-end',
      prompt: 'Find employees hired on the **last day of a month**. Sort by hire_date.',
      cols: 'EMPLOYEE_ID, HIRE_DATE', ordered: true, sortKeys: [[1, 'asc']],
      answer: `SELECT employee_id, hire_date
FROM   employees
WHERE  hire_date = LAST_DAY(hire_date)
ORDER  BY hire_date;`,
      hints: ['LAST_DAY(hire_date) is the last day of that month. Compare it with hire_date.'] },

    { type: 'q', level: 'Medium', title: 'Days employed by year-end 2016',
      prompt: 'For employee_id **1 to 5**: the number of days from hire_date to **31 Dec 2016** as **DAYS_EMPLOYED**.',
      cols: 'EMPLOYEE_ID, DAYS_EMPLOYED', ordered: false, alias: ['DAYS_EMPLOYED'],
      answer: `SELECT employee_id,
       DATE '2016-12-31' - hire_date AS days_employed    -- date - date = days
FROM   employees
WHERE  employee_id <= 5;`,
      hints: ['Subtract the hire date from the later date.'] },
  ],
};
