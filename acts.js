// Hands-on activities in the order of the SQL Foundation Hands-On sheet (Activity 1, the ER design, is skipped).
const FULL = "first_name || ' ' || last_name";

const ACT3_SCHEMA = `-- Sample Activity 3 design (BCNF). Load it once, then write your queries.
CREATE TABLE room_types (
  room_type_id NUMBER PRIMARY KEY,
  type_name    VARCHAR2(30) NOT NULL UNIQUE,
  max_capacity NUMBER
);
CREATE TABLE meeting_rooms (
  room_id      VARCHAR2(5) PRIMARY KEY,
  room_name    VARCHAR2(30) NOT NULL,
  room_type_id NUMBER NOT NULL REFERENCES room_types (room_type_id)
);
CREATE TABLE crs_employees (
  emp_id   VARCHAR2(5) PRIMARY KEY,
  emp_name VARCHAR2(40) NOT NULL
);
CREATE TABLE reservations (
  booking_id   NUMBER PRIMARY KEY,                -- filled from reservations_seq.NEXTVAL
  emp_id       VARCHAR2(5) NOT NULL REFERENCES crs_employees (emp_id),
  room_id      VARCHAR2(5) NOT NULL REFERENCES meeting_rooms (room_id),
  event_title  VARCHAR2(100) NOT NULL,
  attendees    NUMBER CHECK (attendees > 0),
  start_time   DATE NOT NULL,
  end_time     DATE NOT NULL,
  status       VARCHAR2(10) DEFAULT 'Tentative' CHECK (status IN ('Tentative', 'Confirmed', 'Canceled')),
  approval_ref VARCHAR2(30),
  created_at   DATE DEFAULT SYSDATE NOT NULL,
  CONSTRAINT res_slot_uk UNIQUE (room_id, start_time, end_time),
  CONSTRAINT res_time_ck CHECK (end_time > start_time),
  CONSTRAINT res_tat_ck  CHECK (start_time >= created_at + 1)
);
CREATE SEQUENCE reservations_seq START WITH 1 INCREMENT BY 1;
CREATE TABLE accessories (accessory_id NUMBER PRIMARY KEY, name VARCHAR2(30) UNIQUE);
CREATE TABLE reservation_accessories (
  booking_id NUMBER REFERENCES reservations (booking_id) ON DELETE CASCADE,
  accessory_id NUMBER REFERENCES accessories (accessory_id),
  PRIMARY KEY (booking_id, accessory_id));
CREATE TABLE reservation_spocs (
  booking_id NUMBER REFERENCES reservations (booking_id) ON DELETE CASCADE,
  emp_id VARCHAR2(5) REFERENCES crs_employees (emp_id),
  PRIMARY KEY (booking_id, emp_id));

INSERT INTO room_types VALUES (1, 'Large Conference', NULL);
INSERT INTO room_types VALUES (2, 'Small Meeting', 20);
INSERT INTO room_types VALUES (3, 'Brainstorming', 30);
INSERT INTO room_types VALUES (4, 'Videoconferencing', NULL);
INSERT INTO meeting_rooms VALUES ('R101', 'Everest', 1);
INSERT INTO meeting_rooms VALUES ('R102', 'Ganga', 2);
INSERT INTO meeting_rooms VALUES ('R103', 'Idea Lab', 3);
INSERT INTO meeting_rooms VALUES ('R104', 'Zoom Bay', 4);
INSERT INTO crs_employees VALUES ('E01', 'Asha');
INSERT INTO crs_employees VALUES ('E02', 'Ravi');
INSERT INTO crs_employees VALUES ('E03', 'Meena');
INSERT INTO crs_employees VALUES ('E04', 'Kiran');
INSERT INTO reservations (booking_id, emp_id, room_id, event_title, attendees, start_time, end_time, status, created_at)
  VALUES (reservations_seq.NEXTVAL, 'E01', 'R101', 'Q4 town hall', 25, TO_DATE('2026-11-03 10:00','YYYY-MM-DD HH24:MI'), TO_DATE('2026-11-03 12:00','YYYY-MM-DD HH24:MI'), 'Confirmed', DATE '2026-11-01');
INSERT INTO reservations (booking_id, emp_id, room_id, event_title, attendees, start_time, end_time, status, created_at)
  VALUES (reservations_seq.NEXTVAL, 'E01', 'R104', 'Client demo', 8, TO_DATE('2026-11-10 15:00','YYYY-MM-DD HH24:MI'), TO_DATE('2026-11-10 16:00','YYYY-MM-DD HH24:MI'), 'Canceled', DATE '2026-11-05');
INSERT INTO reservations (booking_id, emp_id, room_id, event_title, attendees, start_time, end_time, status, created_at)
  VALUES (reservations_seq.NEXTVAL, 'E02', 'R102', 'Sprint planning', 10, TO_DATE('2026-11-12 09:30','YYYY-MM-DD HH24:MI'), TO_DATE('2026-11-12 10:30','YYYY-MM-DD HH24:MI'), 'Confirmed', DATE '2026-11-09');
INSERT INTO reservations (booking_id, emp_id, room_id, event_title, attendees, start_time, end_time, status, created_at)
  VALUES (reservations_seq.NEXTVAL, 'E01', 'R103', 'Design sprint', 12, TO_DATE('2026-12-15 14:00','YYYY-MM-DD HH24:MI'), TO_DATE('2026-12-15 17:00','YYYY-MM-DD HH24:MI'), 'Tentative', DATE '2026-12-01');
INSERT INTO reservations (booking_id, emp_id, room_id, event_title, attendees, start_time, end_time, status, created_at)
  VALUES (reservations_seq.NEXTVAL, 'E03', 'R101', 'Budget review', 22, TO_DATE('2026-11-20 11:00','YYYY-MM-DD HH24:MI'), TO_DATE('2026-11-20 12:00','YYYY-MM-DD HH24:MI'), 'Confirmed', DATE '2026-11-15');
INSERT INTO reservations (booking_id, emp_id, room_id, event_title, attendees, start_time, end_time, status, created_at)
  VALUES (reservations_seq.NEXTVAL, 'E02', 'R104', 'Vendor call', 5, TO_DATE('2026-11-25 16:00','YYYY-MM-DD HH24:MI'), TO_DATE('2026-11-25 17:00','YYYY-MM-DD HH24:MI'), 'Canceled', DATE '2026-11-20');
INSERT INTO accessories VALUES (1, 'Projector');
INSERT INTO accessories VALUES (2, 'Video bar');
INSERT INTO reservation_accessories VALUES (1, 1);
INSERT INTO reservation_accessories VALUES (2, 2);
INSERT INTO reservation_spocs VALUES (1, 'E03');
COMMIT;
SELECT 'Sample schema loaded: room_types, meeting_rooms, crs_employees, reservations, accessories, reservation_accessories, reservation_spocs' AS status FROM dual`;

const NEEDS3 = 'Load the sample schema first: open the "Brief" card of Activity 3 and press "Load sample schema". The checks compare with that design.';

export const ACTS = {
  2: {
    title: 'Activity 2: Basic SQL use-case', short: 'Activity 2',
    steps: [
      { type: 'brief', title: 'Activity brief',
        say: 'Hands-On Activity 2 uses **employees, departments, regions, students, courses, student_enrollment, professors, teach and fruit_imports**, the same data as your sql_sample script. Each card is named **slide.bullet** from the PDF: **11.2** = slide 11, 2nd bullet. Slide 18 has one bullet with 3 parts (18a, 18b, 18c), so the 40 bullets make 42 cards. Write each query in its own card. **Run** shows the result, and **Run and check** compares it with a correct answer. Where the wording can be read two ways, both readings are accepted.',
        tables: ['employees', 'departments', 'regions', 'students', 'courses', 'student_enrollment', 'professors', 'teach', 'fruit_imports'] },

      { type: 'q', title: '11.1', prompt: 'Display name (concatenated first and last name) of employees working in Clothing department.',
        cols: 'NAME', answer: `SELECT ${FULL} AS name FROM employees WHERE department = 'Clothing';`,
        alts: [`SELECT first_name || last_name FROM employees WHERE department = 'Clothing';`] },
      { type: 'q', title: '11.2', prompt: "Display last_name and email-id of female employees with salary not in range of '$50000' and '$150000'.",
        cols: 'LAST_NAME, EMAIL', answer: `SELECT last_name, email FROM employees WHERE gender = 'F' AND salary NOT BETWEEN 50000 AND 150000;` },
      { type: 'q', title: '11.3', prompt: "Display ID and first_name of employees with '.com' email-ids.",
        cols: 'EMPLOYEE_ID, FIRST_NAME', answer: `SELECT employee_id, first_name FROM employees WHERE email LIKE '%.com';` },
      { type: 'q', title: '11.4', prompt: "Fetch the details like ID, name (concatenated first and last name), and gender of the employees with gender being 'M' and first name beginning with 'M' and ending with 'on'. Sort the output in the increasing order of the ID.",
        cols: 'EMPLOYEE_ID, NAME, GENDER', ordered: true,
        answer: `SELECT employee_id, ${FULL} AS name, gender FROM employees WHERE gender = 'M' AND first_name LIKE 'M%on' ORDER BY employee_id;`,
        note: 'The correct answer returns no rows: no first name both starts with M and ends with on.' },
      { type: 'q', title: '11.5', prompt: "Select ID and name (concatenated first and last name) of employees who have joined after employee with first name 'Cortie' and last_name 'Ambrosini'.",
        cols: 'EMPLOYEE_ID, NAME',
        answer: `SELECT employee_id, ${FULL} AS name FROM employees
WHERE hire_date > (SELECT hire_date FROM employees WHERE first_name = 'Cortie' AND last_name = 'Ambrosini');` },
      { type: 'q', title: '11.6', prompt: 'Select ID, first_name, and email id of least and second-least experienced employee in the organization.',
        cols: 'EMPLOYEE_ID, FIRST_NAME, EMAIL',
        answer: `SELECT employee_id, first_name, email FROM (SELECT employee_id, first_name, email FROM employees ORDER BY hire_date DESC) WHERE ROWNUM <= 2;` },
      { type: 'q', title: '11.7', prompt: "Display the ID, name (concatenated first and last name), and hire_date of employees hired in '2013'.",
        cols: 'EMPLOYEE_ID, NAME, HIRE_DATE',
        answer: `SELECT employee_id, ${FULL} AS name, hire_date FROM employees WHERE EXTRACT(YEAR FROM hire_date) = 2013;` },
      { type: 'q', title: '11.8', prompt: 'Display, for each employee, the last name and number of months worked between today and the hiring date. Label the column MONTHS_WORKED. Order your results by the number of months worked. Round the number of months up to the closest whole number.',
        cols: 'LAST_NAME, MONTHS_WORKED', ordered: true, sortKeys: [[1, 'asc']], alias: ['MONTHS_WORKED'],
        answer: `SELECT last_name, CEIL(MONTHS_BETWEEN(SYSDATE, hire_date)) AS months_worked FROM employees ORDER BY months_worked;` },
      { type: 'q', title: '11.9', prompt: 'Display the weekday name on 1st December 2018.',
        cols: 'WEEKDAY', answer: `SELECT TO_CHAR(DATE '2018-12-01', 'FMDay') AS weekday FROM dual;`,
        alts: [`SELECT TO_CHAR(DATE '2018-12-01', 'FMDAY') FROM dual;`] },

      { type: 'q', title: '14.1', prompt: 'Produce the following for each employee in a new temporary column "Average Expected Salaries": Employee <full name> earns $<salary> monthly but wants $<3 times salary>.',
        cols: '"Average Expected Salaries"', alias: ['Average Expected Salaries'],
        answer: `SELECT 'Employee ' || ${FULL} || ' earns $' || salary || ' monthly but wants $' || salary * 3 AS "Average Expected Salaries" FROM employees;` },
      { type: 'q', title: '14.2', prompt: 'Display maximum, minimum, and average salary for all employees.',
        cols: 'MAX, MIN, AVG', answer: `SELECT MAX(salary), MIN(salary), AVG(salary) FROM employees;` },
      { type: 'q', title: '14.3', prompt: 'Display maximum, minimum, and average salary for each department type.',
        cols: 'DEPARTMENT, MAX, MIN, AVG', answer: `SELECT department, MAX(salary), MIN(salary), AVG(salary) FROM employees GROUP BY department;` },
      { type: 'q', title: '14.4', prompt: 'Display the count of employees working in each department.',
        cols: 'DEPARTMENT, COUNT', answer: `SELECT department, COUNT(*) FROM employees GROUP BY department;` },
      { type: 'q', title: '14.5', prompt: 'How many employees have been hired between 2004 and 2016? Display year-wise breakdown of the count.',
        cols: 'YEAR, COUNT',
        answer: `SELECT EXTRACT(YEAR FROM hire_date) AS yr, COUNT(*) FROM employees
WHERE EXTRACT(YEAR FROM hire_date) BETWEEN 2004 AND 2016 GROUP BY EXTRACT(YEAR FROM hire_date);` },
      { type: 'q', title: '14.6', prompt: 'Select the Emp_Id and Full name of employee with highest and lowest salaries in each department.',
        cols: 'EMPLOYEE_ID, FULL_NAME',
        answer: `SELECT employee_id, ${FULL} AS full_name FROM employees
WHERE (department, salary) IN (SELECT department, MAX(salary) FROM employees GROUP BY department)
   OR (department, salary) IN (SELECT department, MIN(salary) FROM employees GROUP BY department);` },
      { type: 'q', title: '14.7', prompt: "Display Emp_Id, Full name, hire date and salary for all employees who have same salary as Lanny Comolli where 'Lanny' and 'Comolli' are respectively the first_name and last_name of an employee.",
        cols: 'EMPLOYEE_ID, FULL_NAME, HIRE_DATE, SALARY',
        answer: `SELECT employee_id, ${FULL} AS full_name, hire_date, salary FROM employees
WHERE salary = (SELECT salary FROM employees WHERE first_name = 'Lanny' AND last_name = 'Comolli');`,
        alts: [`SELECT employee_id, ${FULL}, hire_date, salary FROM employees
WHERE salary = (SELECT salary FROM employees WHERE first_name = 'Lanny' AND last_name = 'Comolli')
AND NOT (first_name = 'Lanny' AND last_name = 'Comolli');`] },
      { type: 'q', title: '14.8', prompt: 'Display Emp_Id, Full name, hire date, salary, department for all employees who earn more than the average salary.',
        cols: 'EMPLOYEE_ID, FULL_NAME, HIRE_DATE, SALARY, DEPARTMENT',
        answer: `SELECT employee_id, ${FULL} AS full_name, hire_date, salary, department FROM employees WHERE salary > (SELECT AVG(salary) FROM employees);` },
      { type: 'q', title: '14.9', prompt: 'Display Emp_Id, Full name, hire date, salary, department for all employees who earn less than the average salary for each department. Order the results in descending order of salary.',
        cols: 'EMPLOYEE_ID, FULL_NAME, HIRE_DATE, SALARY, DEPARTMENT', ordered: true, sortKeys: [[3, 'desc']],
        answer: `SELECT e.employee_id, e.first_name || ' ' || e.last_name AS full_name, e.hire_date, e.salary, e.department
FROM employees e WHERE e.salary < (SELECT AVG(i.salary) FROM employees i WHERE i.department = e.department)
ORDER BY e.salary DESC;` },

      { type: 'q', title: '15.1', prompt: 'Display the Emp_Id, Full name, Department, and Division for each employee.',
        cols: 'EMPLOYEE_ID, FULL_NAME, DEPARTMENT, DIVISION',
        answer: `SELECT e.employee_id, e.first_name || ' ' || e.last_name AS full_name, e.department, d.division
FROM employees e JOIN departments d ON e.department = d.department;`,
        alts: [`SELECT e.employee_id, e.first_name || ' ' || e.last_name, e.department, d.division
FROM employees e LEFT JOIN departments d ON e.department = d.department;`] },
      { type: 'q', title: '15.2', prompt: 'Display the Emp_Id, Full name, Department, Division, Region, and Country for each employee.',
        cols: 'EMPLOYEE_ID, FULL_NAME, DEPARTMENT, DIVISION, REGION, COUNTRY',
        answer: `SELECT e.employee_id, e.first_name || ' ' || e.last_name AS full_name, e.department, d.division, r.region, r.country
FROM employees e JOIN departments d ON e.department = d.department JOIN regions r ON e.region_id = r.region_id;`,
        alts: [`SELECT e.employee_id, e.first_name || ' ' || e.last_name, e.department, d.division, r.region, r.country
FROM employees e LEFT JOIN departments d ON e.department = d.department LEFT JOIN regions r ON e.region_id = r.region_id;`] },
      { type: 'q', title: '15.3', prompt: "Display the Emp_Id, Full name, Department, and Division for all employees working in either 'Central Asia' or 'East Asia'.",
        cols: 'EMPLOYEE_ID, FULL_NAME, DEPARTMENT, DIVISION',
        answer: `SELECT e.employee_id, e.first_name || ' ' || e.last_name AS full_name, e.department, d.division
FROM employees e JOIN departments d ON e.department = d.department JOIN regions r ON e.region_id = r.region_id
WHERE r.region IN ('Central', 'East Asia') AND r.country = 'Asia';`,
        alts: [`SELECT e.employee_id, e.first_name || ' ' || e.last_name, e.department, d.division
FROM employees e LEFT JOIN departments d ON e.department = d.department JOIN regions r ON e.region_id = r.region_id
WHERE r.country = 'Asia';`] },
      { type: 'q', title: '15.4', prompt: "Display last_name of employees working in 'Home' division along with their completed tenure.",
        cols: 'LAST_NAME, TENURE (completed years)',
        answer: `SELECT e.last_name, FLOOR(MONTHS_BETWEEN(SYSDATE, e.hire_date) / 12) AS tenure
FROM employees e JOIN departments d ON e.department = d.department WHERE d.division = 'Home';` },
      { type: 'q', title: '15.5', prompt: 'Display each department’s name, division, number of employees and average salary for all employees in that department. Round the salary to two decimal places if needed. Order the results in descending order of salary.',
        cols: 'DEPARTMENT, DIVISION, EMP_COUNT, AVG_SALARY', ordered: true, sortKeys: [[3, 'desc']],
        answer: `SELECT d.department, d.division, COUNT(*) AS emp_count, ROUND(AVG(e.salary), 2) AS avg_salary
FROM employees e JOIN departments d ON e.department = d.department
GROUP BY d.department, d.division ORDER BY avg_salary DESC;` },
      { type: 'q', title: '15.6', prompt: "Display Emp_Id, Full name, hire date, department, and division for all employees who have same division as Lanny Comolli where 'Lanny' and 'Comolli' are respectively the first_name and last_name of an employee.",
        cols: 'EMPLOYEE_ID, FULL_NAME, HIRE_DATE, DEPARTMENT, DIVISION',
        answer: `SELECT e.employee_id, e.first_name || ' ' || e.last_name AS full_name, e.hire_date, e.department, d.division
FROM employees e JOIN departments d ON e.department = d.department
WHERE d.division = (SELECT d2.division FROM employees e2 JOIN departments d2 ON e2.department = d2.department
                    WHERE e2.first_name = 'Lanny' AND e2.last_name = 'Comolli');` },
      { type: 'q', title: '15.7', prompt: 'Display names and division of those departments where total salary is greater than one tenth (1/10) of the total salary of all employees.',
        cols: 'DEPARTMENT, DIVISION',
        answer: `SELECT d.department, d.division FROM employees e JOIN departments d ON e.department = d.department
GROUP BY d.department, d.division HAVING SUM(e.salary) > (SELECT SUM(salary) / 10 FROM employees);`,
        note: 'The correct answer returns no rows. The biggest department payroll is about 1/18 of the total.' },
      { type: 'q', title: '15.8', prompt: 'Display Emp_Id, Full name, and salary of any employee whose division and region are same as any employee hired in March 2015.',
        cols: 'EMPLOYEE_ID, FULL_NAME, SALARY',
        answer: `SELECT e.employee_id, e.first_name || ' ' || e.last_name AS full_name, e.salary
FROM employees e JOIN departments d ON e.department = d.department
WHERE (d.division, e.region_id) IN (SELECT d2.division, e2.region_id FROM employees e2 JOIN departments d2 ON e2.department = d2.department
                                    WHERE e2.hire_date >= DATE '2015-03-01' AND e2.hire_date < DATE '2015-04-01');` },
      { type: 'q', title: '18a', prompt: 'Display department name, division, and number of employees working in the department with maximum employees.',
        cols: 'DEPARTMENT, DIVISION, EMP_COUNT',
        answer: `SELECT d.department, d.division, COUNT(*) AS emp_count FROM employees e JOIN departments d ON e.department = d.department
GROUP BY d.department, d.division
HAVING COUNT(*) = (SELECT MAX(COUNT(*)) FROM employees e2 JOIN departments d2 ON e2.department = d2.department GROUP BY d2.department);` },
      { type: 'q', title: '18b', prompt: 'Display department name, division, and number of employees working in the department with minimum employees.',
        cols: 'DEPARTMENT, DIVISION, EMP_COUNT',
        note: 'Two readings are accepted: Camping and Fishing with 0 (counting from the departments table), or Grocery with 28 (counting only departments that have staff).',
        answer: `WITH dc AS (SELECT d.department, d.division, COUNT(e.employee_id) AS emp_count
            FROM departments d LEFT JOIN employees e ON e.department = d.department GROUP BY d.department, d.division)
SELECT * FROM dc WHERE emp_count = (SELECT MIN(emp_count) FROM dc);`,
        alts: [`SELECT d.department, d.division, COUNT(*) FROM employees e JOIN departments d ON e.department = d.department
GROUP BY d.department, d.division
HAVING COUNT(*) = (SELECT MIN(COUNT(*)) FROM employees e2 JOIN departments d2 ON e2.department = d2.department GROUP BY d2.department);`] },
      { type: 'q', title: '18c', prompt: 'Display department name, division, and number of employees working in department(s) with less than 30 employees.',
        cols: 'DEPARTMENT, DIVISION, EMP_COUNT',
        answer: `SELECT d.department, d.division, COUNT(e.employee_id) AS emp_count
FROM departments d LEFT JOIN employees e ON e.department = d.department
GROUP BY d.department, d.division HAVING COUNT(e.employee_id) < 30;`,
        alts: [`SELECT d.department, d.division, COUNT(*) FROM employees e JOIN departments d ON e.department = d.department
GROUP BY d.department, d.division HAVING COUNT(*) < 30;`] },

      { type: 'q', title: '19.1', prompt: 'Students: display the name of those students that have the letters "ae" or "ph" in their name and are NOT 19 years old.',
        cols: 'STUDENT_NAME',
        answer: `SELECT student_name FROM students WHERE (student_name LIKE '%ae%' OR student_name LIKE '%ph%') AND age <> 19;`,
        note: 'The correct answer returns no rows: every matching name belongs to a 19-year-old.' },
      { type: 'q', title: '19.2', prompt: 'Students: display the names and ages of the top 4 oldest students.',
        cols: 'STUDENT_NAME, AGE', answer: `SELECT student_name, age FROM (SELECT student_name, age FROM students ORDER BY age DESC) WHERE ROWNUM <= 4;` },
      { type: 'q', title: '19.3', prompt: '"The student must not be older than age 20 if their student_no is either between 3 and 5 or their student_no is 7. Your query should also return students older than age 20 but in that case they must have a student_no that is at least 4."',
        cols: 'STUDENT_NO, STUDENT_NAME, AGE',
        answer: `SELECT student_no, student_name, age FROM students
WHERE (age <= 20 AND (student_no BETWEEN 3 AND 5 OR student_no = 7)) OR (age > 20 AND student_no >= 4);`,
        alts: [`SELECT * FROM students WHERE (age <= 20 AND (student_no BETWEEN 3 AND 5 OR student_no = 7)) OR (age > 20 AND student_no >= 4);`] },
      { type: 'q', title: '19.4', prompt: 'Professors: return "It is false that professor Chong is highly paid", "It is true that professor Brown is highly paid", … (highly paid = more than 95000).',
        cols: 'RESULT',
        answer: `SELECT 'It is ' || CASE WHEN salary > 95000 THEN 'true' ELSE 'false' END || ' that professor ' || last_name || ' is highly paid' FROM professors;` },
      { type: 'q', title: '22.1', prompt: 'fruit_imports: return the seasons that produce either 3 fruits or 4 fruits.',
        cols: 'SEASON (+ optional count)',
        answer: `SELECT season FROM fruit_imports GROUP BY season HAVING COUNT(*) IN (3, 4);`,
        alts: [`SELECT season, COUNT(*) FROM fruit_imports GROUP BY season HAVING COUNT(*) IN (3, 4);`] },
      { type: 'q', title: '22.2', prompt: 'fruit_imports: take supply and cost_per_unit into account to determine the total cost, and return the most expensive state with the total cost.',
        cols: 'STATE, TOTAL_COST',
        answer: `SELECT state, SUM(supply * cost_per_unit) AS total_cost FROM fruit_imports GROUP BY state
HAVING SUM(supply * cost_per_unit) = (SELECT MAX(SUM(supply * cost_per_unit)) FROM fruit_imports GROUP BY state);`,
        note: 'The sandbox stores cost_per_unit as NUMBER(5,2). In Oracle, the original script (plain DECIMAL) rounds the prices to whole numbers, which changes the answer.' },
      { type: 'q', title: '22.3', prompt: 'fruit_imports: display 3 columns: the fruit, its total supply, and a category: LOW (< 20,000), ENOUGH (20,000–50,000), FULL (> 50,000).',
        cols: 'NAME, TOTAL_SUPPLY, CATEGORY',
        answer: `SELECT name, SUM(supply) AS total_supply,
       CASE WHEN SUM(supply) < 20000 THEN 'LOW' WHEN SUM(supply) <= 50000 THEN 'ENOUGH' ELSE 'FULL' END AS category
FROM fruit_imports GROUP BY name;` },
      { type: 'q', title: '22.4', prompt: 'Return the names of those students who are taking Physics and US History courses. Use subqueries only.',
        cols: 'STUDENT_NAME', mustNot: [[/\bJOIN\b/i, 'The question says subqueries only.']],
        answer: `SELECT student_name FROM students
WHERE student_no IN (SELECT student_no FROM student_enrollment WHERE course_no = (SELECT course_no FROM courses WHERE course_title = 'Physics'))
  AND student_no IN (SELECT student_no FROM student_enrollment WHERE course_no = (SELECT course_no FROM courses WHERE course_title = 'US History'));` },
      { type: 'q', title: '22.5', prompt: 'Return the name of the student who is taking the highest number of courses. Use subqueries only.',
        cols: 'STUDENT_NAME', mustNot: [[/\bJOIN\b/i, 'The question says subqueries only.']],
        answer: `SELECT student_name FROM students WHERE student_no IN
  (SELECT student_no FROM student_enrollment GROUP BY student_no
   HAVING COUNT(*) = (SELECT MAX(COUNT(*)) FROM student_enrollment GROUP BY student_no));` },
      { type: 'q', title: '22.6', prompt: 'Return ALL the students as well as any courses they may or may not be taking.',
        cols: 'STUDENT_NAME, COURSE_TITLE',
        answer: `SELECT s.student_name, c.course_title FROM students s
LEFT JOIN student_enrollment se ON s.student_no = se.student_no LEFT JOIN courses c ON se.course_no = c.course_no;`,
        alts: [`SELECT s.student_name, se.course_no FROM students s LEFT JOIN student_enrollment se ON s.student_no = se.student_no;`] },
      { type: 'q', title: '23.1', prompt: "Display the student's name, the courses the student is taking, and the professors that teach that course. Each record in the output must be distinct.",
        cols: 'STUDENT_NAME, COURSE_TITLE, PROFESSOR',
        answer: `SELECT DISTINCT s.student_name, c.course_title, t.last_name FROM students s
JOIN student_enrollment se ON s.student_no = se.student_no JOIN courses c ON se.course_no = c.course_no
JOIN teach t ON t.course_no = c.course_no;` },
      { type: 'free', title: '23.2', prompt: 'Employees: update the table to add a new column named "comm" with appropriate values for each employee.',
        say: 'Any sensible rule is fine, so this one has no automatic check. Run your script, then SELECT a few rows to see the result.',
        sample: `ALTER TABLE employees ADD (comm NUMBER(10,2));
UPDATE employees
SET    comm = ROUND(salary * CASE WHEN salary < 50000 THEN 0.10
                                  WHEN salary < 100000 THEN 0.07
                                  ELSE 0.05 END, 2);
SELECT employee_id, salary, comm FROM employees WHERE employee_id <= 10 ORDER BY employee_id;` },
      { type: 'q', title: '23.3', prompt: 'Employees: find sub and grand totals based on Department and Gender columns.',
        cols: 'DEPARTMENT, GENDER, + count and/or total salary',
        answer: `SELECT department, gender, COUNT(*), SUM(salary) FROM employees GROUP BY ROLLUP (department, gender);`,
        alts: [`SELECT department, gender, COUNT(*) FROM employees GROUP BY ROLLUP (department, gender);`,
               `SELECT department, gender, SUM(salary) FROM employees GROUP BY ROLLUP (department, gender);`,
               `SELECT department, gender, SUM(salary), COUNT(*) FROM employees GROUP BY ROLLUP (department, gender);`] },
    ],
  },

  3: {
    title: 'Activity 3: Conference Room Reservation', short: 'Activity 3', persist: true,
    steps: [
      { type: 'brief', title: 'Activity brief', loader: ACT3_SCHEMA,
        say: 'Create the tables from Activity 1 with DDL and constraints, add records with DML, then answer the 3 queries. **In this activity your tables and rows are kept** until you press **Reset data**. Use your own design in the **26 · Build it** card, or press **Load sample schema** to get a ready-made BCNF design with November data, which the checks use.',
        tables: [] },
      { type: 'free', title: '26 · Build it', persistNote: true,
        prompt: 'Create the tables identified in Hands-On Activity 1 using appropriate DDL statements along with relevant constraints, and add relevant records using DML statements.',
        say: 'Write CREATE TABLE and INSERT statements here. They are kept (Reset data clears them). Use DESC table_name to check your structure.',
        sample: ACT3_SCHEMA },
      { type: 'q', title: '26.1', needs: NEEDS3,
        prompt: "Write a query to display the reservation details of meeting room(s) booked with employee id 'E01'.",
        cols: 'BOOKING_ID, EVENT_TITLE, ROOM_NAME, TYPE_NAME, START_TIME, END_TIME, STATUS',
        answer: `SELECT r.booking_id, r.event_title, m.room_name, t.type_name, r.start_time, r.end_time, r.status
FROM reservations r JOIN meeting_rooms m ON r.room_id = m.room_id JOIN room_types t ON m.room_type_id = t.room_type_id
WHERE r.emp_id = 'E01';`,
        alts: [`SELECT * FROM reservations WHERE emp_id = 'E01';`,
               `SELECT r.booking_id, r.event_title, m.room_name, r.start_time, r.end_time, r.status
FROM reservations r JOIN meeting_rooms m ON r.room_id = m.room_id WHERE r.emp_id = 'E01';`] },
      { type: 'q', title: '26.2', needs: NEEDS3,
        prompt: "Write a query to display the total number of Confirmed and Canceled Reservations for the month of 'November'.",
        cols: 'STATUS, TOTAL',
        answer: `SELECT status, COUNT(*) AS total FROM reservations
WHERE status IN ('Confirmed', 'Canceled') AND EXTRACT(MONTH FROM start_time) = 11 GROUP BY status;`,
        alts: [`SELECT SUM(CASE WHEN status = 'Confirmed' THEN 1 ELSE 0 END), SUM(CASE WHEN status = 'Canceled' THEN 1 ELSE 0 END)
FROM reservations WHERE EXTRACT(MONTH FROM start_time) = 11;`,
               `SELECT COUNT(*) FROM reservations WHERE status IN ('Confirmed', 'Canceled') AND EXTRACT(MONTH FROM start_time) = 11;`] },
      { type: 'q', title: '26.3', needs: NEEDS3,
        prompt: 'Write a query to display the count of reservations made by each employee.',
        cols: 'EMP_ID, (EMP_NAME), RESERVATIONS',
        answer: `SELECT e.emp_id, e.emp_name, COUNT(r.booking_id) AS reservations
FROM crs_employees e LEFT JOIN reservations r ON e.emp_id = r.emp_id GROUP BY e.emp_id, e.emp_name;`,
        alts: [`SELECT e.emp_id, COUNT(r.booking_id) FROM crs_employees e LEFT JOIN reservations r ON e.emp_id = r.emp_id GROUP BY e.emp_id;`,
               `SELECT emp_id, COUNT(*) FROM reservations GROUP BY emp_id;`] },
    ],
  },

  4: {
    title: 'Activity 4: Best Employee and Client', short: 'Activity 4',
    steps: [
      { type: 'brief', title: 'Activity brief',
        say: 'Best employee in a department = the highest **total** sales in that department. Best client = the client who gave the department the most sales. Tables: **empdetails, empsales, department, client**. Expected output: dep 1 → 21 / 1001, dep 2 → 27 / 1002.',
        tables: ['empdetails', 'empsales', 'department', 'client'] },
      { type: 'q', title: '27.1', prompt: 'Write a query to find the client_id and emp_id of the best client and the best employee respectively for each department.',
        cols: 'DEP_ID, BEST_EMP, BEST_CLIENT',
        answer: `WITH ds AS (SELECT d.dep_id, s.emp_id, s.client_id, s.sales FROM empsales s JOIN empdetails d ON s.emp_id = d.emp_id),
     er AS (SELECT dep_id, emp_id, RANK() OVER (PARTITION BY dep_id ORDER BY SUM(sales) DESC) r FROM ds GROUP BY dep_id, emp_id),
     cr AS (SELECT dep_id, client_id, RANK() OVER (PARTITION BY dep_id ORDER BY SUM(sales) DESC) r FROM ds GROUP BY dep_id, client_id)
SELECT er.dep_id, er.emp_id AS best_emp, cr.client_id AS best_client
FROM er JOIN cr ON er.dep_id = cr.dep_id WHERE er.r = 1 AND cr.r = 1;` },
    ],
  },

  5: {
    title: 'Activity 5: Olympic History', short: 'Activity 5',
    steps: [
      { type: 'brief', title: 'Activity brief',
        say: 'The real dataset (120 years, about 270,000 rows) is not in your files, so this playground uses a **small practice sample with the same columns**: athlete_events (ID, NAME, SEX, AGE, TEAM, NOC, GAMES, YEAR, SEASON, CITY, SPORT, EVENT, MEDAL) and noc_regions (NOC, REGION). The queries you write here work unchanged on the full dataset. In team events, several players share one medal.',
        tables: ['athlete_events', 'noc_regions'] },
      { type: 'q', title: '36.1', prompt: 'Which year saw the highest and lowest no of countries participating in Olympics?',
        cols: 'GAMES, COUNTRIES',
        answer: `WITH c AS (SELECT games, COUNT(DISTINCT noc) AS countries FROM athlete_events GROUP BY games)
SELECT games, countries FROM c WHERE countries = (SELECT MAX(countries) FROM c) OR countries = (SELECT MIN(countries) FROM c);`,
        alts: [`WITH c AS (SELECT year, COUNT(DISTINCT noc) AS countries FROM athlete_events GROUP BY year)
SELECT year, countries FROM c WHERE countries = (SELECT MAX(countries) FROM c) OR countries = (SELECT MIN(countries) FROM c);`] },
      { type: 'q', title: '36.2', prompt: 'Which nation has participated in all of the Olympic games?',
        cols: 'REGION (or NOC)',
        answer: `SELECT r.region FROM athlete_events a JOIN noc_regions r ON a.noc = r.noc
GROUP BY r.region HAVING COUNT(DISTINCT a.games) = (SELECT COUNT(DISTINCT games) FROM athlete_events);`,
        alts: [`SELECT noc FROM athlete_events GROUP BY noc HAVING COUNT(DISTINCT games) = (SELECT COUNT(DISTINCT games) FROM athlete_events);`] },
      { type: 'q', title: '36.3', prompt: 'Identify the sport that was played in all summer Olympics.',
        cols: 'SPORT',
        answer: `SELECT sport FROM athlete_events WHERE season = 'Summer' GROUP BY sport
HAVING COUNT(DISTINCT games) = (SELECT COUNT(DISTINCT games) FROM athlete_events WHERE season = 'Summer');` },
      { type: 'q', title: '36.4', prompt: 'Which sports were played only once in the Olympics?',
        cols: 'SPORT (+ optional games)',
        answer: `SELECT sport FROM athlete_events GROUP BY sport HAVING COUNT(DISTINCT games) = 1;`,
        alts: [`SELECT sport, MIN(games) FROM athlete_events GROUP BY sport HAVING COUNT(DISTINCT games) = 1;`] },
      { type: 'q', title: '36.5', prompt: 'Fetch the total no of sports played in each Olympic games.',
        cols: 'GAMES, SPORTS', answer: `SELECT games, COUNT(DISTINCT sport) FROM athlete_events GROUP BY games;` },
      { type: 'q', title: '36.6', prompt: 'Fetch details of the oldest athletes to win a gold medal.',
        cols: 'any athlete columns (e.g. NAME, AGE, GAMES, EVENT)',
        answer: `SELECT * FROM athlete_events WHERE medal = 'Gold' AND age = (SELECT MAX(age) FROM athlete_events WHERE medal = 'Gold');`,
        alts: [`SELECT name, age, games, event FROM athlete_events WHERE medal = 'Gold' AND age = (SELECT MAX(age) FROM athlete_events WHERE medal = 'Gold');`,
               `SELECT name, age FROM athlete_events WHERE medal = 'Gold' AND age = (SELECT MAX(age) FROM athlete_events WHERE medal = 'Gold');`] },
      { type: 'free', title: '36.7', prompt: 'Find the Ratio of male and female athletes who participated in all Olympic games.',
        say: 'Ratios can be written in many formats, so check yours by eye against the sample answer.',
        sample: `SELECT '1 : ' || ROUND(SUM(CASE WHEN sex = 'M' THEN 1 ELSE 0 END) / SUM(CASE WHEN sex = 'F' THEN 1 ELSE 0 END), 2) AS ratio
FROM athlete_events;` },
      { type: 'q', title: '36.8', prompt: 'Fetch the top 5 athletes who have won the most medals (gold/silver/bronze).',
        cols: 'NAME, MEDALS',
        answer: `SELECT name, medals FROM (SELECT name, COUNT(medal) AS medals, DENSE_RANK() OVER (ORDER BY COUNT(medal) DESC) AS dr
FROM athlete_events WHERE medal IS NOT NULL GROUP BY name) WHERE dr <= 5;`,
        alts: [`SELECT name, medals FROM (SELECT name, COUNT(medal) AS medals, RANK() OVER (ORDER BY COUNT(medal) DESC) AS rnk
FROM athlete_events WHERE medal IS NOT NULL GROUP BY name) WHERE rnk <= 5;`] },
      { type: 'q', title: '36.9', prompt: 'Fetch the top 5 most successful countries in Olympics. Success is defined by no of medals won.',
        cols: 'REGION, MEDALS',
        answer: `SELECT region, medals FROM (SELECT r.region, COUNT(a.medal) AS medals, DENSE_RANK() OVER (ORDER BY COUNT(a.medal) DESC) AS dr
FROM athlete_events a JOIN noc_regions r ON a.noc = r.noc WHERE a.medal IS NOT NULL GROUP BY r.region) WHERE dr <= 5;`,
        alts: [`SELECT region, medals FROM (SELECT r.region, COUNT(a.medal) AS medals, RANK() OVER (ORDER BY COUNT(a.medal) DESC) AS rnk
FROM athlete_events a JOIN noc_regions r ON a.noc = r.noc WHERE a.medal IS NOT NULL GROUP BY r.region) WHERE rnk <= 5;`,
               `SELECT * FROM (SELECT r.region, COUNT(a.medal) AS medals FROM athlete_events a JOIN noc_regions r ON a.noc = r.noc
WHERE a.medal IS NOT NULL GROUP BY r.region ORDER BY 2 DESC) WHERE ROWNUM <= 5;`] },
      { type: 'q', title: '36.10', prompt: 'List down the total gold, silver, and bronze medals won by each country corresponding to each Olympic games.',
        cols: 'GAMES, REGION, GOLD, SILVER, BRONZE',
        answer: `SELECT a.games, r.region,
       SUM(CASE WHEN a.medal = 'Gold' THEN 1 ELSE 0 END) AS gold,
       SUM(CASE WHEN a.medal = 'Silver' THEN 1 ELSE 0 END) AS silver,
       SUM(CASE WHEN a.medal = 'Bronze' THEN 1 ELSE 0 END) AS bronze
FROM athlete_events a JOIN noc_regions r ON a.noc = r.noc WHERE a.medal IS NOT NULL GROUP BY a.games, r.region;` },
      { type: 'free', title: '36.11', prompt: 'Identify which country won the most gold, most silver, most bronze medals, and the most medals in each Olympic games.',
        say: 'Ties make several answers valid, so compare yours with the sample by eye. The pattern is: count per (games, country), then FIRST_VALUE or RANK per games.',
        sample: `WITH t AS (
  SELECT a.games, r.region,
         SUM(CASE WHEN a.medal = 'Gold'   THEN 1 ELSE 0 END) AS gold,
         SUM(CASE WHEN a.medal = 'Silver' THEN 1 ELSE 0 END) AS silver,
         SUM(CASE WHEN a.medal = 'Bronze' THEN 1 ELSE 0 END) AS bronze,
         COUNT(a.medal) AS total
  FROM athlete_events a JOIN noc_regions r ON a.noc = r.noc
  GROUP BY a.games, r.region)
SELECT DISTINCT games,
       FIRST_VALUE(region || ' - ' || gold)   OVER (PARTITION BY games ORDER BY gold DESC, region)   AS max_gold,
       FIRST_VALUE(region || ' - ' || silver) OVER (PARTITION BY games ORDER BY silver DESC, region) AS max_silver,
       FIRST_VALUE(region || ' - ' || bronze) OVER (PARTITION BY games ORDER BY bronze DESC, region) AS max_bronze,
       FIRST_VALUE(region || ' - ' || total)  OVER (PARTITION BY games ORDER BY total DESC, region)  AS max_medals
FROM t ORDER BY games;` },
      { type: 'q', title: '36.12', prompt: 'Which countries have never won gold medal but have won silver/bronze medals?',
        cols: 'REGION (+ optional counts)',
        answer: `SELECT r.region FROM athlete_events a JOIN noc_regions r ON a.noc = r.noc GROUP BY r.region
HAVING SUM(CASE WHEN a.medal = 'Gold' THEN 1 ELSE 0 END) = 0 AND SUM(CASE WHEN a.medal IN ('Silver', 'Bronze') THEN 1 ELSE 0 END) > 0;` },
      { type: 'q', title: '36.13', prompt: 'In which Sport/event, India has won highest medals.',
        cols: 'SPORT, MEDALS',
        answer: `SELECT * FROM (SELECT sport, COUNT(medal) AS medals FROM athlete_events WHERE noc = 'IND' GROUP BY sport ORDER BY medals DESC) WHERE ROWNUM = 1;`,
        alts: [`SELECT sport FROM (SELECT sport FROM athlete_events WHERE noc = 'IND' GROUP BY sport ORDER BY COUNT(medal) DESC) WHERE ROWNUM = 1;`] },
      { type: 'q', title: '36.14', prompt: 'Break down all Olympic games where India won medal for Hockey and how many medals were won in each Olympic game.',
        cols: 'GAMES, MEDALS (a team medal counts once)',
        answer: `SELECT games, COUNT(DISTINCT event || medal) AS medals FROM athlete_events
WHERE noc = 'IND' AND sport = 'Hockey' AND medal IS NOT NULL GROUP BY games;`,
        alts: [`SELECT games, COUNT(medal) FROM athlete_events WHERE noc = 'IND' AND sport = 'Hockey' AND medal IS NOT NULL GROUP BY games;`] },
    ],
  },

  6: {
    title: 'Activity 6: Real Estate Sales', short: 'Activity 6', persist: true,
    steps: [
      { type: 'brief', title: 'Activity brief',
        say: 'The real dataset (2001–2020) is not in your files, so this uses a **15-row practice sample** named real_estate, with the same kind of columns: serial_no, list_year, town, address, assessed_value, sale_amount, property_type, residential_type. **In this activity your tables are kept** until you press **Reset data**, so you can normalize the sample and then build indexes.',
        tables: ['real_estate'] },
      { type: 'free', title: '39.1', persistNote: true,
        prompt: 'Normalize the dataset and create required tables.',
        say: 'Design it yourself. One good answer: towns, property types and residential types become lookup tables, and the sales keep foreign keys to them.',
        sample: `CREATE TABLE towns (town_id NUMBER PRIMARY KEY, town_name VARCHAR2(20) UNIQUE NOT NULL);
CREATE TABLE property_types (ptype_id NUMBER PRIMARY KEY, ptype_name VARCHAR2(20) UNIQUE NOT NULL);
CREATE TABLE sales (
  serial_no NUMBER PRIMARY KEY, list_year NUMBER(4),
  town_id NUMBER REFERENCES towns (town_id), address VARCHAR2(40),
  assessed_value NUMBER, sale_amount NUMBER,
  ptype_id NUMBER REFERENCES property_types (ptype_id), residential_type VARCHAR2(20));
INSERT INTO towns (town_id, town_name) SELECT ROWNUM, town FROM (SELECT DISTINCT town FROM real_estate);          -- ROWNUM numbers the rows 1, 2, 3…
INSERT INTO property_types (ptype_id, ptype_name) SELECT ROWNUM, property_type FROM (SELECT DISTINCT property_type FROM real_estate);
INSERT INTO sales SELECT r.serial_no, r.list_year, t.town_id, r.address, r.assessed_value, r.sale_amount, p.ptype_id, r.residential_type
FROM real_estate r JOIN towns t ON t.town_name = r.town JOIN property_types p ON p.ptype_name = r.property_type;
SELECT t.town_name, COUNT(*) AS sales FROM sales s JOIN towns t ON s.town_id = t.town_id GROUP BY t.town_name ORDER BY 1;` },
      { type: 'q', title: '40.1', prompt: 'Find all the vacant land in the outskirts of a given town. Assume land on a highway route is in the outskirts, i.e. the address includes either "ROUTE", "RTE" or "RT" as a discrete word. (Then generate an Explain Plan, and create indexes if required.)',
        cols: 'any columns, one row per matching property (e.g. SERIAL_NO, TOWN, ADDRESS)',
        answer: `SELECT serial_no, town, address FROM real_estate
WHERE property_type = 'Vacant Land' AND REGEXP_LIKE(address, '(^|[[:space:]])(ROUTE|RTE|RT)([[:space:]]|$)');`,
        alts: [`SELECT * FROM real_estate WHERE property_type = 'Vacant Land' AND REGEXP_LIKE(address, '(^|[[:space:]])(ROUTE|RTE|RT)([[:space:]]|$)');`,
               `SELECT serial_no, address FROM real_estate WHERE property_type = 'Vacant Land' AND REGEXP_LIKE(address, '(^|[[:space:]])(ROUTE|RTE|RT)([[:space:]]|$)');`],
        note: "Then try: CREATE INDEX re_type_ix ON real_estate (property_type); EXPLAIN PLAN FOR <your query>; SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY); With only 15 rows, the optimizer may still choose a full scan." },
      { type: 'q', title: '40.2', prompt: 'Find all the single-family residences in the central areas of the town. If the address contains "ST" or "STREET" it is in a central area.',
        cols: 'any columns, one row per matching property (e.g. SERIAL_NO, TOWN, ADDRESS)',
        answer: `SELECT serial_no, town, address FROM real_estate
WHERE residential_type = 'Single Family' AND REGEXP_LIKE(address, '(^|[[:space:]])(ST|STREET)([[:space:]]|$)');`,
        alts: [`SELECT * FROM real_estate WHERE residential_type = 'Single Family' AND REGEXP_LIKE(address, '(^|[[:space:]])(ST|STREET)([[:space:]]|$)');`,
               `SELECT serial_no, address FROM real_estate WHERE residential_type = 'Single Family' AND REGEXP_LIKE(address, '(^|[[:space:]])(ST|STREET)([[:space:]]|$)');`] },
    ],
  },

  7: {
    title: 'Free playground', short: 'Scratchpad', persist: true,
    steps: [
      { type: 'free', title: 'Scratchpad', persistNote: true,
        prompt: 'Write anything: test an idea, build your own tables, repeat a hands-on query.',
        say: 'All 16 tables are here. Changes you make in the scratchpad are kept until you press **Reset data**.',
        sample: `SELECT *
FROM  (SELECT department, COUNT(*) AS staff
       FROM   employees
       GROUP  BY department
       ORDER  BY staff DESC)
WHERE  ROWNUM <= 5;` },
    ],
  },
};
