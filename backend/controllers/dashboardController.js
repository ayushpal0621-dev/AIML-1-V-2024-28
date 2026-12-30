const db = require('../config/db');
const { today } = require('../middleware/validation');

// All numbers come from live database records
exports.getStats = async (req, res, next) => {
  try {
    const date = req.query.date || today();
    const { rows: [stats] } = await db.query(
      `SELECT
         (SELECT COUNT(*) FROM students) AS total_students,
         (SELECT COUNT(*) FROM departments) AS total_departments,
         (SELECT COUNT(*) FROM attendance WHERE attendance_date = $1 AND status = 'Present') AS present_today,
         (SELECT COUNT(*) FROM attendance WHERE attendance_date = $1 AND status = 'Absent') AS absent_today,
         (SELECT ROUND(100.0 * COUNT(*) FILTER (WHERE status = 'Present') / NULLIF(COUNT(*), 0), 2) FROM attendance) AS attendance_percentage`,
      [date]
    );
    res.json({ success: true, message: 'Statistics fetched', data: stats });
  } catch (error) {
    next(error);
  }
};

exports.getDepartments = async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT d.department_id, d.department_code, d.department_name,
              COUNT(DISTINCT s.student_id) AS total_students,
              ROUND(100.0 * COUNT(*) FILTER (WHERE a.status = 'Present') / NULLIF(COUNT(a.attendance_id), 0), 2) AS attendance_percentage
       FROM departments d
       LEFT JOIN students s ON s.department_id = d.department_id
       LEFT JOIN attendance a ON a.student_id = s.student_id
       GROUP BY d.department_id ORDER BY d.department_code`
    );
    res.json({ success: true, message: 'Department statistics fetched', data: rows });
  } catch (error) {
    next(error);
  }
};

exports.getRecentStudents = async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT s.student_id, s.name, s.enrollment, d.department_code, s.created_at
       FROM students s JOIN departments d ON d.department_id = s.department_id
       ORDER BY s.student_id DESC LIMIT 5`
    );
    res.json({ success: true, message: 'Recent students fetched', data: rows });
  } catch (error) {
    next(error);
  }
};
