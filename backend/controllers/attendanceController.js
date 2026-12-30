const db = require('../config/db');

const FROM_ATTENDANCE = `
  FROM attendance a
  JOIN students s ON s.student_id = a.student_id
  JOIN departments d ON d.department_id = s.department_id`;

const SELECT_RECORDS = `
  SELECT a.attendance_id, a.student_id, s.name, s.enrollment, d.department_code,
         s.semester, a.attendance_date, a.status
  ${FROM_ATTENDANCE}`;

const COUNTS = `
  COUNT(*) AS total_days,
  COUNT(*) FILTER (WHERE a.status = 'Present') AS present_days,
  COUNT(*) FILTER (WHERE a.status = 'Absent') AS absent_days,
  ROUND(100.0 * COUNT(*) FILTER (WHERE a.status = 'Present') / NULLIF(COUNT(*), 0), 2) AS percentage`;

// Builds a safe WHERE clause: column names are fixed, values use "$1", "$2", ...
const buildWhere = (query) => {
  const rules = [
    ['student_id', (n) => `a.student_id = $${n}`],
    ['department_id', (n) => `s.department_id = $${n}`],
    ['semester', (n) => `s.semester = $${n}`],
    ['date', (n) => `a.attendance_date = $${n}`],
    ['from', (n) => `a.attendance_date >= $${n}`],
    ['to', (n) => `a.attendance_date <= $${n}`],
    ['month', (n) => `TO_CHAR(a.attendance_date, 'YYYY-MM') = $${n}`],
  ];
  const used = rules.filter(([key]) => query[key]);
  return {
    where: used.length ? `WHERE ${used.map(([, sql], i) => sql(i + 1)).join(' AND ')}` : '',
    values: used.map(([key]) => query[key]),
  };
};

// Totals for a set of records. percentage is null when nothing is recorded.
const getSummary = async (query) => {
  const { where, values } = buildWhere(query);
  const { rows: [row] } = await db.query(`SELECT ${COUNTS} ${FROM_ATTENDANCE} ${where}`, values);
  return {
    total_days: row.total_days,
    present_days: row.present_days || 0,
    absent_days: row.absent_days || 0,
    percentage: row.percentage,
  };
};

const getByStudentRows = async (query) => {
  const { where, values } = buildWhere(query);
  const { rows } = await db.query(
    `SELECT s.student_id, s.name, s.enrollment, d.department_code, ${COUNTS}
     ${FROM_ATTENDANCE} ${where}
     GROUP BY s.student_id, d.department_code ORDER BY s.name`,
    values
  );
  return rows;
};

// Saves a whole class in one transaction. Saving the same student and date
// again updates the existing row, so duplicates are never created.
exports.saveBulk = async (req, res, next) => {
  let client;
  try {
    const { attendance_date, records } = req.body;
    client = await db.connect();
    await client.query('BEGIN');

    for (const record of records) {
      const { rows: students } = await client.query(
        'SELECT name, admission_date FROM students WHERE student_id = $1',
        [record.student_id]
      );
      let problem = null;
      if (students.length === 0) {
        problem = [404, `Student ${record.student_id} does not exist`];
      } else if (attendance_date < students[0].admission_date) {
        problem = [400, `${students[0].name} was not admitted on ${attendance_date}`];
      }
      if (problem) {
        await client.query('ROLLBACK');
        return res.status(problem[0]).json({ success: false, message: problem[1] });
      }

      await client.query(
        `INSERT INTO attendance (student_id, attendance_date, status) VALUES ($1, $2, $3)
         ON CONFLICT (student_id, attendance_date) DO UPDATE SET status = EXCLUDED.status`,
        [record.student_id, attendance_date, record.status]
      );
    }

    await client.query('COMMIT');
    res.status(201).json({
      success: true,
      message: `Attendance saved for ${records.length} student(s)`,
      data: { saved: records.length },
    });
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    next(error);
  } finally {
    if (client) client.release();
  }
};

exports.getAll = async (req, res, next) => {
  try {
    const { where, values } = buildWhere(req.query);
    const { rows } = await db.query(
      `${SELECT_RECORDS} ${where} ORDER BY a.attendance_date DESC, s.name`,
      values
    );
    res.json({ success: true, message: 'Attendance fetched', data: rows });
  } catch (error) {
    next(error);
  }
};

exports.update = async (req, res, next) => {
  try {
    const result = await db.query(
      'UPDATE attendance SET status = $1 WHERE attendance_id = $2',
      [req.body.status, req.params.id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Attendance record not found' });
    }
    res.json({ success: true, message: 'Attendance updated successfully' });
  } catch (error) {
    next(error);
  }
};

exports.getStudentReport = async (req, res, next) => {
  try {
    const { rows: students } = await db.query(
      'SELECT student_id, name, enrollment FROM students WHERE student_id = $1',
      [req.params.id]
    );
    if (students.length === 0) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }
    const query = { ...req.query, student_id: req.params.id };
    const { where, values } = buildWhere(query);
    const { rows: records } = await db.query(
      `${SELECT_RECORDS} ${where} ORDER BY a.attendance_date DESC`,
      values
    );
    res.json({
      success: true,
      message: 'Student report fetched',
      data: { student: students[0], summary: await getSummary(query), records },
    });
  } catch (error) {
    next(error);
  }
};

exports.getDepartmentReport = async (req, res, next) => {
  try {
    const { rows: departments } = await db.query(
      'SELECT department_id, department_name, department_code FROM departments WHERE department_id = $1',
      [req.params.id]
    );
    if (departments.length === 0) {
      return res.status(404).json({ success: false, message: 'Department not found' });
    }
    const query = { ...req.query, department_id: req.params.id };
    res.json({
      success: true,
      message: 'Department report fetched',
      data: {
        department: departments[0],
        summary: await getSummary(query),
        students: await getByStudentRows(query),
      },
    });
  } catch (error) {
    next(error);
  }
};

// Daily (?date=), monthly (?month=YYYY-MM) and date range (?from=&to=) reports
exports.getReport = async (req, res, next) => {
  try {
    const { where, values } = buildWhere(req.query);
    const { rows: daily } = await db.query(
      `SELECT a.attendance_date, ${COUNTS} ${FROM_ATTENDANCE} ${where}
       GROUP BY a.attendance_date ORDER BY a.attendance_date DESC`,
      values
    );
    res.json({
      success: true,
      message: 'Report generated',
      data: {
        summary: await getSummary(req.query),
        students: await getByStudentRows(req.query),
        daily,
      },
    });
  } catch (error) {
    next(error);
  }
};
