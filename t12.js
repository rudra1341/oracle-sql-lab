const SANDBOX = 'Sandbox note: everything you run here is undone afterwards, so you can never break the practice data. In real Oracle, DDL (CREATE, ALTER, DROP, TRUNCATE) also commits automatically.';
export default {
  title: 'DDL, DML and TCL',
  steps: [
    { type: 'concept', title: 'CREATE TABLE with constraints',
      say: 'Define the columns, their types and the rules the data must follow.',
      code: `CREATE TABLE projects (
  proj_id    NUMBER(4)     PRIMARY KEY,                       -- NOT NULL + UNIQUE
  proj_name  VARCHAR2(30)  NOT NULL,
  budget     NUMBER(10,2)  CONSTRAINT proj_budget_ck CHECK (budget > 0),
  start_date DATE          DEFAULT SYSDATE,
  owner_dept VARCHAR2(100) REFERENCES departments (department), -- foreign key
  CONSTRAINT proj_name_uk UNIQUE (proj_name)                  -- table-level constraint
);
INSERT INTO projects (proj_id, proj_name, budget, owner_dept) VALUES (1, 'Payroll', 50000, 'Toys');
SELECT * FROM projects;`,
      try: SANDBOX,
      trap: 'NUMBER(10,2) holds 8 digits before the point and 2 after it. VARCHAR2 needs a length.' },

    { type: 'concept', title: 'Constraint errors you must recognise',
      say: 'Each broken rule raises its own ORA error. Run this script and read the errors one by one (comment lines out to see the next one).',
      code: `CREATE TABLE t (id NUMBER PRIMARY KEY, nm VARCHAR2(5) NOT NULL, qty NUMBER CHECK (qty >= 0));
INSERT INTO t VALUES (1, 'ok', 5);
INSERT INTO t VALUES (1, 'dup', 1);       -- ORA-00001 unique constraint violated
-- INSERT INTO t VALUES (2, NULL, 1);     -- ORA-01400 cannot insert NULL
-- INSERT INTO t VALUES (3, 'x', -1);     -- ORA-02290 check constraint violated
-- INSERT INTO t VALUES (4, 'toolong', 1);-- ORA-12899 value too large for column`,
      expectError: true,
      try: 'Remove the -- from one line at a time (and comment out the duplicate insert).',
      trap: 'FK errors: ORA-02291 (the parent key is not found) and ORA-02292 (child rows exist when you delete the parent).' },

    { type: 'concept', title: 'ALTER TABLE',
      say: 'Add, change, rename or drop columns and constraints.',
      code: `CREATE TABLE p (id NUMBER(4), nm VARCHAR2(10));
ALTER TABLE p ADD (comm NUMBER(10,2), note VARCHAR2(20));   -- add columns
ALTER TABLE p MODIFY (nm VARCHAR2(40) NOT NULL);            -- change type / add NOT NULL
ALTER TABLE p RENAME COLUMN note TO remarks;
ALTER TABLE p DROP COLUMN comm;
ALTER TABLE p ADD CONSTRAINT p_pk PRIMARY KEY (id);
DESC p`,
      try: 'DESC table_name shows the columns, whether they can be NULL, and their types.',
      trap: 'In Oracle the syntax is ADD (…) and MODIFY (…), with no COLUMN keyword.' },

    { type: 'concept', title: 'INSERT: three ways',
      say: 'Insert all columns in order, only the columns you name, or rows from a SELECT.',
      code: `CREATE TABLE toys_staff (id NUMBER, name VARCHAR2(50), salary NUMBER);
INSERT INTO toys_staff VALUES (1, 'Test', 1000);                     -- all columns, in order
INSERT INTO toys_staff (id, name) VALUES (2, 'NoSalary');            -- named columns; the rest are NULL
INSERT INTO toys_staff (id, name, salary)                            -- copy rows from a query
  SELECT employee_id, first_name, salary FROM employees WHERE department = 'Toys';
SELECT COUNT(*) AS cnt, COUNT(salary) AS with_salary FROM toys_staff;`,
      try: 'CREATE TABLE x AS SELECT … copies the structure and the data in one step.',
      trap: 'Text and dates need quotes; numbers do not. The number of values must match the number of columns.' },

    { type: 'concept', title: 'UPDATE and DELETE',
      say: 'Always think about the WHERE. Without it, every row changes.',
      code: `UPDATE employees
SET    salary = salary * 1.10                 -- 10% raise
WHERE  department = 'Music' AND salary < 30000;

DELETE FROM employees
WHERE  department NOT IN (SELECT department FROM departments);   -- 57 rows

SELECT COUNT(*) AS remaining FROM employees;`,
      try: 'Run the UPDATE alone and read the feedback: "n rows updated."',
      trap: 'UPDATE … SET a = 1 AND b = 2 is wrong: use a comma, SET a = 1, b = 2.' },

    { type: 'concept', title: 'DELETE vs TRUNCATE vs DROP',
      say: 'DELETE removes rows (DML, can be rolled back). TRUNCATE empties the table fast (DDL). DROP removes the whole table.',
      code: `CREATE TABLE tmp AS SELECT * FROM fruit_imports;
DELETE FROM tmp WHERE season = 'Winter';    -- some rows; can be rolled back
SELECT COUNT(*) AS after_delete FROM tmp;
TRUNCATE TABLE tmp;                         -- all rows; frees the space
SELECT COUNT(*) AS after_truncate FROM tmp;
DROP TABLE tmp;                             -- the structure is gone too`,
      try: 'After DROP, run SELECT * FROM tmp: ORA-00942.',
      trap: 'In Oracle, TRUNCATE commits automatically and cannot be rolled back. (The sandbox undoes it anyway, but the exam will not.)' },

    { type: 'concept', title: 'MERGE (upsert)',
      say: 'Update a row if it exists, insert it if it does not, in one statement.',
      code: `CREATE TABLE stock AS SELECT name, supply FROM fruit_imports WHERE season = 'Winter';
MERGE INTO stock s
USING (SELECT name, supply FROM fruit_imports WHERE season = 'Spring') n
ON    (s.name = n.name)
WHEN MATCHED     THEN UPDATE SET s.supply = s.supply + n.supply
WHEN NOT MATCHED THEN INSERT (name, supply) VALUES (n.name, n.supply);
SELECT * FROM stock ORDER BY name;`,
      try: 'Orange appears in both seasons, so it is updated. Lime, Mango and Apricot are inserted.',
      trap: 'The ON condition must be in brackets, and you cannot UPDATE a column that is used in ON.' },

    { type: 'concept', title: 'COMMIT, ROLLBACK, SAVEPOINT',
      say: 'Changes are temporary until COMMIT. ROLLBACK undoes them, either all of them or back to a savepoint.',
      code: `INSERT INTO students VALUES (11, 'Zara', 18);
SAVEPOINT after_zara;
INSERT INTO students VALUES (12, 'Yusuf', 21);
ROLLBACK TO after_zara;                     -- undoes only Yusuf
SELECT student_no, student_name FROM students WHERE student_no > 10;`,
      try: 'Change it to a plain ROLLBACK; and both rows disappear.',
      trap: 'If the session crashes before COMMIT, Oracle rolls back. Any DDL statement commits everything pending (an implicit COMMIT).' },

    { type: 'concept', title: 'ON DELETE CASCADE / SET NULL',
      say: 'This decides what happens to the child rows when you delete their parent row.',
      code: `CREATE TABLE course2 (id NUMBER PRIMARY KEY, title VARCHAR2(20));
CREATE TABLE enroll2 (sid NUMBER, cid NUMBER REFERENCES course2 (id) ON DELETE CASCADE);
INSERT INTO course2 VALUES (1, 'SQL');
INSERT INTO enroll2 VALUES (100, 1);
INSERT INTO enroll2 VALUES (101, 1);
DELETE FROM course2 WHERE id = 1;           -- the two enroll2 rows go with it
SELECT COUNT(*) AS enrolments_left FROM enroll2;`,
      try: 'Change CASCADE to SET NULL: the rows stay, but cid becomes NULL. With neither, the delete fails with ORA-02292.',
      trap: 'This is from the M02 knowledge check: ON DELETE CASCADE deletes the child rows, and SET NULL only blanks the foreign key.' },

    { type: 'q', level: 'Medium', title: 'Create and fill a table',
      prompt: "Create **projects**: proj_id NUMBER(4) primary key, proj_name VARCHAR2(30) not null, budget NUMBER(10,2) > 0. Insert (1,'Payroll',50000), (2,'CRM',120000.50), (3,'Data Lake',300000). **End with** `SELECT * FROM projects ORDER BY proj_id;`",
      cols: 'PROJ_ID, PROJ_NAME, BUDGET', ordered: true,
      answer: `CREATE TABLE projects (
  proj_id   NUMBER(4)    PRIMARY KEY,
  proj_name VARCHAR2(30) NOT NULL,
  budget    NUMBER(10,2) CHECK (budget > 0)
);
INSERT INTO projects VALUES (1, 'Payroll', 50000);
INSERT INTO projects VALUES (2, 'CRM', 120000.50);
INSERT INTO projects VALUES (3, 'Data Lake', 300000);
SELECT * FROM projects ORDER BY proj_id;`,
      hints: ['One statement per line, each ending with ;', 'Text in single quotes, numbers without.'] },

    { type: 'q', level: 'Medium', title: 'Hands-on 23.2: add a comm column',
      prompt: "Add a **comm NUMBER(10,2)** column to employees, set comm = **5% of salary (rounded to 2 decimals) for Toys** employees, then **end with** `SELECT employee_id, salary, comm FROM employees WHERE department = 'Toys' ORDER BY employee_id;`",
      cols: 'EMPLOYEE_ID, SALARY, COMM', ordered: true,
      answer: `ALTER TABLE employees ADD (comm NUMBER(10,2));
UPDATE employees SET comm = ROUND(salary * 0.05, 2) WHERE department = 'Toys';
SELECT employee_id, salary, comm FROM employees WHERE department = 'Toys' ORDER BY employee_id;`,
      hints: ['ALTER TABLE … ADD (…), then UPDATE … SET … WHERE.'] },

    { type: 'q', level: 'Easy', title: 'Give a raise',
      prompt: 'Give a **10% raise** to **Music** employees earning **below 30000**, then **end with** `SELECT employee_id, salary FROM employees WHERE department = \'Music\' ORDER BY employee_id;`',
      cols: 'EMPLOYEE_ID, SALARY', ordered: true,
      answer: `UPDATE employees SET salary = salary * 1.10
WHERE  department = 'Music' AND salary < 30000;
SELECT employee_id, salary FROM employees WHERE department = 'Music' ORDER BY employee_id;`,
      hints: ['Both conditions go in the UPDATE\'s WHERE.'] },

    { type: 'q', level: 'Medium', title: 'Clean out unknown departments',
      prompt: 'Delete employees whose department is **not in** the departments table, then **end with** `SELECT COUNT(*) AS remaining FROM employees;`',
      cols: 'REMAINING', ordered: false,
      answer: `DELETE FROM employees
WHERE  department NOT IN (SELECT department FROM departments);
SELECT COUNT(*) AS remaining FROM employees;`,
      hints: ['DELETE … WHERE department NOT IN (subquery).'] },

    { type: 'q', level: 'Tricky', title: 'Activity 3: rooms and room types',
      prompt: "Create **room_types**(room_type_id NUMBER PK, type_name VARCHAR2(30) UNIQUE NOT NULL) and **meeting_rooms**(room_id VARCHAR2(5) PK, room_name VARCHAR2(30), room_type_id NUMBER **FK** to room_types). Insert types (1,'Large Conference'), (2,'Small Meeting') and rooms ('R101','Everest',1), ('R102','Ganga',2), ('R103','Idea Lab',2). **End with** a join showing **room_name, type_name** sorted by room_name.",
      cols: 'ROOM_NAME, TYPE_NAME', ordered: true,
      answer: `CREATE TABLE room_types (
  room_type_id NUMBER PRIMARY KEY,
  type_name    VARCHAR2(30) NOT NULL UNIQUE
);
CREATE TABLE meeting_rooms (
  room_id      VARCHAR2(5) PRIMARY KEY,
  room_name    VARCHAR2(30),
  room_type_id NUMBER REFERENCES room_types (room_type_id)
);
INSERT INTO room_types VALUES (1, 'Large Conference');
INSERT INTO room_types VALUES (2, 'Small Meeting');
INSERT INTO meeting_rooms VALUES ('R101', 'Everest', 1);
INSERT INTO meeting_rooms VALUES ('R102', 'Ganga', 2);
INSERT INTO meeting_rooms VALUES ('R103', 'Idea Lab', 2);
SELECT m.room_name, t.type_name
FROM   meeting_rooms m JOIN room_types t ON m.room_type_id = t.room_type_id
ORDER  BY m.room_name;`,
      hints: ['Create the parent table (room_types) first.', 'REFERENCES room_types (room_type_id) creates the FK.'] },

    { type: 'q', level: 'Tricky', title: 'MERGE the spring stock',
      prompt: "Create **stock** AS SELECT name, supply FROM fruit_imports WHERE season = 'Winter'. **MERGE** the Spring rows into it: when the name matches, add the supply; otherwise insert it. **End with** `SELECT name, supply FROM stock ORDER BY name, supply;`",
      cols: 'NAME, SUPPLY', ordered: true,
      must: [[/MERGE/i, 'Use MERGE here.']],
      answer: `CREATE TABLE stock AS SELECT name, supply FROM fruit_imports WHERE season = 'Winter';
MERGE INTO stock s
USING (SELECT name, supply FROM fruit_imports WHERE season = 'Spring') n
ON    (s.name = n.name)
WHEN MATCHED     THEN UPDATE SET s.supply = s.supply + n.supply
WHEN NOT MATCHED THEN INSERT (name, supply) VALUES (n.name, n.supply);
SELECT name, supply FROM stock ORDER BY name, supply;`,
      hints: ['MERGE INTO target USING source ON (match) WHEN MATCHED … WHEN NOT MATCHED …'] },

    { type: 'q', level: 'Medium', title: 'SAVEPOINT in action',
      prompt: "Insert student (11,'Zara',18), create a **savepoint**, insert (12,'Yusuf',21) and (13,'Ira',19), then **roll back to the savepoint**. **End with** `SELECT student_no, student_name FROM students WHERE student_no > 10;`",
      cols: 'STUDENT_NO, STUDENT_NAME', ordered: false,
      must: [[/SAVEPOINT/i, 'Use SAVEPOINT and ROLLBACK TO.']],
      answer: `INSERT INTO students VALUES (11, 'Zara', 18);
SAVEPOINT sp1;
INSERT INTO students VALUES (12, 'Yusuf', 21);
INSERT INTO students VALUES (13, 'Ira', 19);
ROLLBACK TO sp1;
SELECT student_no, student_name FROM students WHERE student_no > 10;`,
      hints: ['ROLLBACK TO sp1 keeps Zara and undoes everything after the savepoint.'] },

    { type: 'q', level: 'Easy', title: 'Copy a table with CTAS',
      prompt: 'Create **toys_staff** as a copy of Toys employees (employee_id, first_name, salary) with **CREATE TABLE … AS SELECT**. **End with** `SELECT COUNT(*) AS cnt, MAX(salary) AS top FROM toys_staff;`',
      cols: 'CNT, TOP', ordered: false,
      answer: `CREATE TABLE toys_staff AS
  SELECT employee_id, first_name, salary FROM employees WHERE department = 'Toys';
SELECT COUNT(*) AS cnt, MAX(salary) AS top FROM toys_staff;`,
      hints: ['CREATE TABLE name AS SELECT …'] },
  ],
};
