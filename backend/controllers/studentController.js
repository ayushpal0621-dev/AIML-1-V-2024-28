const db = require('../config/db');

// Percentage is NULL when a student has no attendance records
const SELECT_STUDENTS = `
  SELECT s.student_id, s.name, s.enrollment, s.department_id, d.department_code,
         d.department_name, s.semester, s.email, s.phone, s.admission_date,
         (SELECT ROUND(100.0 * COUNT(*) FILTER (WHERE a.status = 'Present') / NULLIF(COUNT(*), 0), 2)
            FROM attendance a WHERE a.student_id = s.student_id) AS attendance_percentage
  FROM students s
  JOIN departments d ON d.department_id = s.department_id`;

const FIELDS = [
  'name', 'enrollment', 'department_id', 'semester', 'email', 'phone', 'admission_date',
];

const notFound = (res) => res.status(404).json({ success: false, message: 'Student not found' });

// Checks rules that need the database. Returns [status, message] or null.
const checkReferences = async (student, ignoreId = 0) => {
  const { rows: departments } = await db.query(
    'SELECT 1 FROM departments WHERE department_id = $1',
    [student.department_id]
  );
  if (departments.length === 0) return [400, 'Selected department does not exist'];

  const { rows: duplicates } = await db.query(
    'SELECT 1 FROM students WHERE enrollment = $1 AND student_id <> $2',
    [student.enrollment, ignoreId]
  );
  if (duplicates.length > 0) return [409, 'Enrollment number already exists'];
  return null;
};

// Supports ?search=, ?department_id= and ?semester= in any combination
exports.getAll = async (req, res, next) => {
  try {
    const { search, department_id, semester } = req.query;
    const conditions = [];
    const values = [];

    if (search) {
      // Escape % and _ so they are searched as normal characters
      const term = `%${search.trim().replace(/[\\%_]/g, '\\$&')}%`;
      values.push(term);
      conditions.push(`(s.name ILIKE $${values.length} OR s.enrollment ILIKE $${values.length})`);
    }
    if (department_id) {
      values.push(department_id);
      conditions.push(`s.department_id = $${values.length}`);
    }
    if (semester) {
      values.push(semester);
      conditions.push(`s.semester = $${values.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await db.query(`${SELECT_STUDENTS} ${where} ORDER BY s.student_id`, values);
    res.json({ success: true, message: 'Students fetched', data: rows });
  } catch (error) {
    next(error);
  }
};

exports.getOne = async (req, res, next) => {
  try {
    const { rows } = await db.query(`${SELECT_STUDENTS} WHERE s.student_id = $1`, [req.params.id]);
    if (rows.length === 0) return notFound(res);
    res.json({ success: true, message: 'Student fetched', data: rows[0] });
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  try {
    const problem = await checkReferences(req.body);
    if (problem) return res.status(problem[0]).json({ success: false, message: problem[1] });

    const placeholders = FIELDS.map((_, i) => `$${i + 1}`).join(', ');
    const { rows } = await db.query(
      `INSERT INTO students (${FIELDS.join(', ')}) VALUES (${placeholders}) RETURNING student_id`,
      FIELDS.map((field) => req.body[field])
    );
    res.status(201).json({
      success: true,
      message: 'Student added successfully',
      data: { student_id: rows[0].student_id },
    });
  } catch (error) {
    next(error);
  }
};

exports.update = async (req, res, next) => {
  try {
    const problem = await checkReferences(req.body, req.params.id);
    if (problem) return res.status(problem[0]).json({ success: false, message: problem[1] });

    const assignments = FIELDS.map((field, i) => `${field} = $${i + 1}`).join(', ');
    const result = await db.query(
      `UPDATE students SET ${assignments} WHERE student_id = $${FIELDS.length + 1}`,
      [...FIELDS.map((field) => req.body[field]), req.params.id]
    );
    if (result.rowCount === 0) return notFound(res);
    res.json({ success: true, message: 'Student updated successfully' });
  } catch (error) {
    next(error);
  }
};

// Attendance rows of the student are removed by ON DELETE CASCADE
exports.remove = async (req, res, next) => {
  try {
    const result = await db.query('DELETE FROM students WHERE student_id = $1', [
      req.params.id,
    ]);
    if (result.rowCount === 0) return notFound(res);
    res.json({ success: true, message: 'Student deleted successfully' });
  } catch (error) {
    next(error);
  }
};
