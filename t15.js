export default {
  title: 'Mock round',
  steps: [
    { type: 'concept', title: 'How to read the Olympic tables',
      say: 'athlete_events has one row per athlete per event per Games, and medal is NULL when the athlete did not win. noc_regions maps NOC codes to countries. This is a small sample in the same shape as the course dataset.',
      code: `SELECT a.name, a.games, a.sport, a.event, a.medal, r.region
FROM   athlete_events a
JOIN   noc_regions r ON a.noc = r.noc
WHERE  a.noc = 'IND'
ORDER  BY a.year;`,
      try: 'Count the distinct Games: SELECT COUNT(DISTINCT games) FROM athlete_events;',
      trap: 'Team events have one row per player. Count a team medal once, e.g. COUNT(DISTINCT games || event || medal).' },

    { type: 'q', level: 'Medium', title: 'O5: sports per Games',
      prompt: 'Total number of **distinct sports** played in **each Games** as **SPORTS**. Sort by games.',
      cols: 'GAMES, SPORTS', ordered: true, alias: ['SPORTS'],
      answer: `SELECT games, COUNT(DISTINCT sport) AS sports
FROM   athlete_events
GROUP  BY games
ORDER  BY games;`,
      hints: ['COUNT(DISTINCT sport) grouped by games.'] },

    { type: 'q', level: 'Tricky', title: 'O1: most and fewest countries',
      prompt: 'The **Games with the highest and the lowest** number of participating countries (distinct NOC) as **COUNTRIES**. Return both rows (ties included).',
      cols: 'GAMES, COUNTRIES', ordered: false, alias: ['COUNTRIES'],
      answer: `WITH c AS (SELECT games, COUNT(DISTINCT noc) AS countries
           FROM athlete_events GROUP BY games)
SELECT games, countries FROM c
WHERE  countries = (SELECT MAX(countries) FROM c)
OR     countries = (SELECT MIN(countries) FROM c);`,
      hints: ['Count the distinct noc per games in a CTE, then keep the MAX and the MIN.'] },

    { type: 'q', level: 'Tricky', title: 'O2: nation in every Games',
      prompt: 'Which **country** (region from noc_regions) took part in **all** Games?',
      cols: 'REGION', ordered: false,
      answer: `SELECT r.region
FROM   athlete_events a
JOIN   noc_regions r ON a.noc = r.noc
GROUP  BY r.region
HAVING COUNT(DISTINCT a.games) = (SELECT COUNT(DISTINCT games) FROM athlete_events);`,
      hints: ['HAVING COUNT(DISTINCT games) = (the total number of distinct games).'] },

    { type: 'q', level: 'Tricky', title: 'O3: sport in every Summer Games',
      prompt: 'Sports played in **all Summer** Games. Sort A→Z.',
      cols: 'SPORT', ordered: true,
      answer: `SELECT sport
FROM   athlete_events
WHERE  season = 'Summer'
GROUP  BY sport
HAVING COUNT(DISTINCT games) = (SELECT COUNT(DISTINCT games) FROM athlete_events WHERE season = 'Summer')
ORDER  BY sport;`,
      hints: ['Filter to Summer on both sides of the comparison.'] },

    { type: 'q', level: 'Medium', title: 'O4: sports played only once',
      prompt: 'Sports that appeared in **only one** Games, with that games.',
      cols: 'SPORT, GAMES', ordered: false,
      answer: `SELECT sport, MIN(games) AS games
FROM   athlete_events
GROUP  BY sport
HAVING COUNT(DISTINCT games) = 1;`,
      hints: ['HAVING COUNT(DISTINCT games) = 1. MIN(games) shows the only value.'] },

    { type: 'q', level: 'Medium', title: 'O6: oldest gold medallist',
      prompt: 'Details of the **oldest athlete(s) to win gold**: name, age, games, event.',
      cols: 'NAME, AGE, GAMES, EVENT', ordered: false,
      answer: `SELECT name, age, games, event
FROM   athlete_events
WHERE  medal = 'Gold'
AND    age = (SELECT MAX(age) FROM athlete_events WHERE medal = 'Gold');`,
      hints: ['MAX ignores NULL ages. Filter to Gold inside the subquery too.'] },

    { type: 'q', level: 'Medium', title: 'O7: male to female ratio',
      prompt: 'Show the counts of male and female entries and the ratio **1 : x** as text, e.g. *1 : 1.43*, in columns **MALE, FEMALE, RATIO** (x = male / female rounded to 2 decimals).',
      cols: 'MALE, FEMALE, RATIO', ordered: false, alias: ['MALE', 'FEMALE', 'RATIO'],
      answer: `SELECT SUM(CASE WHEN sex = 'M' THEN 1 ELSE 0 END) AS male,
       SUM(CASE WHEN sex = 'F' THEN 1 ELSE 0 END) AS female,
       '1 : ' || ROUND(SUM(CASE WHEN sex = 'M' THEN 1 ELSE 0 END)
                     / SUM(CASE WHEN sex = 'F' THEN 1 ELSE 0 END), 2) AS ratio
FROM   athlete_events;`,
      hints: ['Count each sex with SUM(CASE …), then divide and round.'] },

    { type: 'q', level: 'Medium', title: 'O8: top athletes by medals',
      prompt: 'Athletes with the **most medals** (any colour): name and **MEDALS**, top 3 including ties, sorted by MEDALS descending.',
      cols: 'NAME, MEDALS', ordered: true, alias: ['MEDALS'], sortKeys: [[1, 'desc']],
      answer: `SELECT name, medals
FROM  (SELECT name, COUNT(medal) AS medals,
              RANK() OVER (ORDER BY COUNT(medal) DESC) AS rnk
       FROM   athlete_events
       GROUP  BY name)
WHERE  rnk <= 3
ORDER  BY medals DESC;`,
      hints: ['COUNT(medal) skips NULLs.', 'Rank the counts with RANK() in a subquery, then keep rnk <= 3. RANK keeps the ties.'] },

    { type: 'q', level: 'Tricky', title: 'O10: gold, silver, bronze per country per Games',
      prompt: 'For each **Games and country** (region) that won something: **GOLD, SILVER, BRONZE** counts (count medal rows). Sort by games, then region.',
      cols: 'GAMES, REGION, GOLD, SILVER, BRONZE', ordered: true, alias: ['GOLD', 'SILVER', 'BRONZE'],
      answer: `SELECT a.games, r.region,
       SUM(CASE WHEN a.medal = 'Gold'   THEN 1 ELSE 0 END) AS gold,
       SUM(CASE WHEN a.medal = 'Silver' THEN 1 ELSE 0 END) AS silver,
       SUM(CASE WHEN a.medal = 'Bronze' THEN 1 ELSE 0 END) AS bronze
FROM   athlete_events a
JOIN   noc_regions r ON a.noc = r.noc
WHERE  a.medal IS NOT NULL
GROUP  BY a.games, r.region
ORDER  BY a.games, r.region;`,
      hints: ['Conditional SUMs make the pivot. Filter out the NULL medals first.'] },

    { type: 'q', level: 'Medium', title: 'O12: silver/bronze but never gold',
      prompt: 'Countries (region) that have **never won gold** but **have won silver or bronze**.',
      cols: 'REGION', ordered: false,
      answer: `SELECT r.region
FROM   athlete_events a JOIN noc_regions r ON a.noc = r.noc
GROUP  BY r.region
HAVING SUM(CASE WHEN a.medal = 'Gold' THEN 1 ELSE 0 END) = 0
AND    SUM(CASE WHEN a.medal IN ('Silver', 'Bronze') THEN 1 ELSE 0 END) > 0;`,
      hints: ['Two HAVING conditions with conditional SUMs, or MINUS between two queries.'] },

    { type: 'q', level: 'Medium', title: 'O13: India’s best sport',
      prompt: 'The **sport in which India won the most medals** (count medal rows) and that count as **MEDALS**.',
      cols: 'SPORT, MEDALS', ordered: false, alias: ['MEDALS'],
      answer: `SELECT sport, medals
FROM  (SELECT sport, COUNT(medal) AS medals
       FROM   athlete_events
       WHERE  noc = 'IND'
       GROUP  BY sport
       ORDER  BY medals DESC)
WHERE  ROWNUM = 1;`,
      hints: ["Group India's rows by sport and sort by the count in a subquery, then ROWNUM = 1 outside it."] },

    { type: 'q', level: 'Tricky', title: 'O14: India hockey medals per Games',
      prompt: 'Every Games where **India won a Hockey medal**, with the number of medals as **MEDALS**, counting a **team medal once**. Sort by games.',
      cols: 'GAMES, MEDALS', ordered: true, alias: ['MEDALS'],
      answer: `SELECT games, COUNT(DISTINCT event || medal) AS medals
FROM   athlete_events
WHERE  noc = 'IND' AND sport = 'Hockey' AND medal IS NOT NULL
GROUP  BY games
ORDER  BY games;`,
      hints: ['Several players share one team medal: COUNT(DISTINCT event || medal).'] },

    { type: 'q', level: 'Tricky', title: 'Mixed: department size extremes',
      prompt: 'From the **departments** table (with employee counts, 0 allowed): the department(s) with the **maximum** and the **minimum** number of employees, with **EMP_COUNT**.',
      cols: 'DEPARTMENT, DIVISION, EMP_COUNT', ordered: false, alias: ['EMP_COUNT'],
      answer: `WITH dc AS (SELECT d.department, d.division, COUNT(e.employee_id) AS emp_count
            FROM departments d LEFT JOIN employees e ON e.department = d.department
            GROUP BY d.department, d.division)
SELECT * FROM dc
WHERE  emp_count = (SELECT MAX(emp_count) FROM dc)
OR     emp_count = (SELECT MIN(emp_count) FROM dc);`,
      hints: ['A LEFT JOIN count in a CTE, then MAX and MIN.'] },

    { type: 'q', level: 'Tricky', title: 'Mixed: student, course and professor names',
      prompt: "For students older than **19**: student_name, course_title and the number of professors teaching that course as **PROFS**. Sort by student_name, then course_title.",
      cols: 'STUDENT_NAME, COURSE_TITLE, PROFS', ordered: true, alias: ['PROFS'],
      answer: `SELECT s.student_name, c.course_title, COUNT(t.last_name) AS profs
FROM   students s
JOIN   student_enrollment se ON s.student_no = se.student_no
JOIN   courses c             ON se.course_no = c.course_no
LEFT   JOIN teach t          ON t.course_no = c.course_no
WHERE  s.age > 19
GROUP  BY s.student_name, c.course_title
ORDER  BY s.student_name, c.course_title;`,
      hints: ['Join 3 tables, LEFT JOIN teach, then group by student and course.'] },
  ],
};
