const db = require('../config/db');

const SELECT_DEPARTMENTS = `
  SELECT d.department_id, d.department_name, d.department_code,
         COUNT(s.student_id) AS total_students
  FROM departments d
  LEFT JOIN students s ON s.department_id = d.department_id`;

const notFound = (res) => res.status(404).json({ success: false, message: 'Department not found' });

// Returns a message if another department already uses the name or code
const findDuplicate = async (name, code, ignoreId = 0) => {
  const { rows } = await db.query(
    `SELECT department_code FROM departments
     WHERE (department_name = $1 OR department_code = $2) AND department_id <> $3`,
    [name, code, ignoreId]
  );
  if (rows.length === 0) return null;
  return rows.some((r) => r.department_code.toUpperCase() === code)
    ? 'Department code already exists'
    : 'Department name already exists';
};

exports.getAll = async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `${SELECT_DEPARTMENTS} GROUP BY d.department_id ORDER BY d.department_code`
    );
    res.json({ success: true, message: 'Departments fetched', data: rows });
  } catch (error) {
    next(error);
  }
};

exports.getOne = async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `${SELECT_DEPARTMENTS} WHERE d.department_id = $1 GROUP BY d.department_id`,
      [req.params.id]
    );
    if (rows.length === 0) return notFound(res);
    res.json({ success: true, message: 'Department fetched', data: rows[0] });
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { department_name, department_code } = req.body;
    const duplicate = await findDuplicate(department_name, department_code);
    if (duplicate) return res.status(409).json({ success: false, message: duplicate });

    const { rows } = await db.query(
      'INSERT INTO departments (department_name, department_code) VALUES ($1, $2) RETURNING department_id',
      [department_name, department_code]
    );
    res.status(201).json({
      success: true,
      message: 'Department added successfully',
      data: { department_id: rows[0].department_id },
    });
  } catch (error) {
    next(error);
  }
};

exports.update = async (req, res, next) => {
  try {
    const { department_name, department_code } = req.body;
    const duplicate = await findDuplicate(department_name, department_code, req.params.id);
    if (duplicate) return res.status(409).json({ success: false, message: duplicate });

    const result = await db.query(
      'UPDATE departments SET department_name = $1, department_code = $2 WHERE department_id = $3',
      [department_name, department_code, req.params.id]
    );
    if (result.rowCount === 0) return notFound(res);
    res.json({ success: true, message: 'Department updated successfully' });
  } catch (error) {
    next(error);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const { rows: [{ total }] } = await db.query(
      'SELECT COUNT(*) AS total FROM students WHERE department_id = $1',
      [req.params.id]
    );
    if (total > 0) {
      return res.status(409).json({
        success: false,
        message: `Cannot delete: ${total} student(s) belong to this department`,
      });
    }
    const result = await db.query('DELETE FROM departments WHERE department_id = $1', [
      req.params.id,
    ]);
    if (result.rowCount === 0) return notFound(res);
    res.json({ success: true, message: 'Department deleted successfully' });
  } catch (error) {
    next(error);
  }
};
