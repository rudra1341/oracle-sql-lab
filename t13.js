export default {
  title: 'Database objects',
  steps: [
    { type: 'concept', title: 'Views: a stored query',
      say: 'A view is a saved SELECT that you query like a table. It stores no data of its own.',
      code: `CREATE OR REPLACE VIEW toys_v AS
  SELECT employee_id, first_name, salary
  FROM   employees
  WHERE  department = 'Toys';

SELECT COUNT(*) AS staff, MAX(salary) AS top FROM toys_v;`,
      try: 'Add WHERE salary > 150000 when you query the view: the conditions combine.',
      trap: 'A view is a virtual table (M04 knowledge check). Only a materialized view stores rows.' },

    { type: 'concept', title: 'WITH CHECK OPTION and views you cannot change',
      say: 'CHECK OPTION blocks inserts and updates through the view that would fall outside its WHERE. A view with GROUP BY cannot be changed at all.',
      code: `CREATE VIEW toys_chk AS
  SELECT employee_id, first_name, department FROM employees
  WHERE  department = 'Toys'
  WITH CHECK OPTION;

UPDATE toys_chk SET department = 'Games' WHERE employee_id = 17;   -- ORA-01402`,
      expectError: true,
      try: "Create a view with GROUP BY and try to UPDATE it: ORA-01732.",
      trap: 'WITH READ ONLY blocks every change made through the view.' },

    { type: 'concept', title: 'Sequences',
      say: 'A sequence is a number generator for keys. NEXTVAL moves it forward, and CURRVAL repeats the last value.',
      code: `CREATE SEQUENCE proj_seq START WITH 100 INCREMENT BY 10 NOCACHE;
CREATE TABLE proj (id NUMBER PRIMARY KEY, name VARCHAR2(20));
INSERT INTO proj VALUES (proj_seq.NEXTVAL, 'Alpha');    -- 100
INSERT INTO proj VALUES (proj_seq.NEXTVAL, 'Beta');     -- 110
SELECT id, name, proj_seq.CURRVAL AS last_used FROM proj;`,
      try: 'Run SELECT proj_seq.CURRVAL FROM dual before any NEXTVAL in a new session: ORA-08002.',
      trap: 'A sequence can leave gaps (after a rollback, or with caching). It guarantees unique numbers, not consecutive ones.' },

    { type: 'concept', title: 'Synonyms',
      say: 'A synonym is another name for an object. It saves typing and hides which schema the object lives in.',
      code: `CREATE SYNONYM emp FOR employees;
SELECT COUNT(*) AS cnt FROM emp;
DROP SYNONYM emp;`,
      try: 'CREATE PUBLIC SYNONYM makes the name available to every user.',
      trap: '"Synonyms are not convenient and reduce complexity" is false (M02 knowledge check). They are convenient.' },

    { type: 'concept', title: 'Indexes',
      say: 'An index speeds up lookups and filters, but slows down writes a little.',
      code: `CREATE INDEX emp_hire_ix ON employees (hire_date);              -- normal B-tree index
CREATE UNIQUE INDEX emp_email_ux ON employees (email);           -- also blocks duplicates
CREATE INDEX emp_upper_ln_ix ON employees (UPPER(last_name));    -- function-based index
DROP INDEX emp_hire_ix;
SELECT 'indexes created and one dropped' AS status FROM dual;`,
      try: "Topic 14 shows how an index changes the EXPLAIN PLAN.",
      trap: 'The PRIMARY KEY and UNIQUE constraints create indexes automatically.' },

    { type: 'concept', title: 'Triggers (read only here)',
      say: 'A trigger is PL/SQL that runs automatically on DML (INSERT/UPDATE/DELETE), DDL or database events. Learn its shape: the sandbox cannot run PL/SQL.',
      readonly: 'Read-only example: triggers need PL/SQL, which this sandbox does not run. Know the syntax for MCQs.',
      code: `CREATE OR REPLACE TRIGGER emp_salary_audit
BEFORE UPDATE OF salary ON employees          -- timing: BEFORE / AFTER / INSTEAD OF (views)
FOR EACH ROW                                  -- row-level (no = statement-level)
WHEN (NEW.salary < OLD.salary)                -- optional condition
BEGIN
  INSERT INTO salary_log (emp_id, old_sal, new_sal, changed_on)
  VALUES (:OLD.employee_id, :OLD.salary, :NEW.salary, SYSDATE);
END;
/`,
      trap: 'Triggers can fire on DML, on DDL (CREATE, DROP…) and on events such as LOGON (M04 knowledge check: "both DDL and DML"). :OLD and :NEW are only available in row-level triggers.' },

    { type: 'concept', title: 'GRANT and REVOKE (DCL)',
      say: 'Give or take away privileges. GRANT and REVOKE are the DCL commands.',
      code: `GRANT SELECT, INSERT ON employees TO hr_user;
GRANT CREATE VIEW TO hr_user;
REVOKE INSERT ON employees FROM hr_user;`,
      try: 'WITH GRANT OPTION lets the receiver pass the privilege on to others.',
      trap: 'DDL = structure, DML = data, DCL = permissions, TCL = COMMIT / ROLLBACK / SAVEPOINT. (In this sandbox, privileges are simulated.)' },

    { type: 'q', level: 'Easy', title: 'A view of top earners',
      prompt: 'Create a view **high_earners_v** (employee_id, first_name, department, salary) of employees earning **over 160000**. **End with** `SELECT department, COUNT(*) AS n FROM high_earners_v GROUP BY department ORDER BY n DESC, department;`',
      cols: 'DEPARTMENT, N', ordered: true,
      must: [[/CREATE\s+(OR\s+REPLACE\s+)?VIEW/i, 'Create the view first.']],
      answer: `CREATE OR REPLACE VIEW high_earners_v AS
  SELECT employee_id, first_name, department, salary
  FROM   employees WHERE salary > 160000;
SELECT department, COUNT(*) AS n FROM high_earners_v GROUP BY department ORDER BY n DESC, department;`,
      hints: ['CREATE VIEW name AS SELECT …'] },

    { type: 'q', level: 'Medium', title: 'A view with a join',
      prompt: 'Create view **emp_div_v** with employee_id, department and **division** (join departments). **End with** `SELECT division, COUNT(*) AS n FROM emp_div_v GROUP BY division ORDER BY division;`',
      cols: 'DIVISION, N', ordered: true,
      answer: `CREATE OR REPLACE VIEW emp_div_v AS
  SELECT e.employee_id, e.department, d.division
  FROM   employees e JOIN departments d ON e.department = d.department;
SELECT division, COUNT(*) AS n FROM emp_div_v GROUP BY division ORDER BY division;`,
      hints: ['The view can contain any SELECT, joins included.'] },

    { type: 'q', level: 'Medium', title: 'Sequence-driven inserts',
      prompt: "Create sequence **ticket_seq** starting at **1000**, increment **5**. Create table **tickets**(id NUMBER PK, title VARCHAR2(30)). Insert 'Login bug', 'Slow report', 'New laptop' using **ticket_seq.NEXTVAL**. **End with** `SELECT id, title FROM tickets ORDER BY id;`",
      cols: 'ID, TITLE', ordered: true,
      must: [[/NEXTVAL/i, 'Use ticket_seq.NEXTVAL for the ids.']],
      answer: `CREATE SEQUENCE ticket_seq START WITH 1000 INCREMENT BY 5;
CREATE TABLE tickets (id NUMBER PRIMARY KEY, title VARCHAR2(30));
INSERT INTO tickets VALUES (ticket_seq.NEXTVAL, 'Login bug');
INSERT INTO tickets VALUES (ticket_seq.NEXTVAL, 'Slow report');
INSERT INTO tickets VALUES (ticket_seq.NEXTVAL, 'New laptop');
SELECT id, title FROM tickets ORDER BY id;`,
      hints: ['START WITH 1000 INCREMENT BY 5 gives 1000, 1005 and 1010.'] },

    { type: 'q', level: 'Easy', title: 'Query through a synonym',
      prompt: 'Create synonym **staff** for employees, then **end with** `SELECT gender, COUNT(*) AS n FROM staff GROUP BY gender ORDER BY gender;`',
      cols: 'GENDER, N', ordered: true,
      must: [[/SYNONYM/i, 'Create the synonym first.']],
      answer: `CREATE SYNONYM staff FOR employees;
SELECT gender, COUNT(*) AS n FROM staff GROUP BY gender ORDER BY gender;`,
      hints: ['CREATE SYNONYM name FOR table;'] },

    { type: 'q', level: 'Tricky', title: 'Unique index stops duplicates',
      prompt: "Create table **logins**(user_name VARCHAR2(20), email VARCHAR2(40)) and a **UNIQUE INDEX** on email. Insert ('asha','a@x.com') and ('ravi','r@x.com'). **End with** `SELECT COUNT(*) AS users FROM logins;` (A third insert repeating a@x.com would fail with ORA-00001, so leave it out.)",
      cols: 'USERS', ordered: false,
      must: [[/UNIQUE\s+INDEX/i, 'Create a UNIQUE INDEX on email.']],
      answer: `CREATE TABLE logins (user_name VARCHAR2(20), email VARCHAR2(40));
CREATE UNIQUE INDEX logins_email_ux ON logins (email);
INSERT INTO logins VALUES ('asha', 'a@x.com');
INSERT INTO logins VALUES ('ravi', 'r@x.com');
SELECT COUNT(*) AS users FROM logins;`,
      hints: ['CREATE UNIQUE INDEX name ON table (column);'] },
  ],
};
