// Server-side validation. Never trust data sent by the browser.
const STATUSES = ['Present', 'Absent'];

const fail = (res, message) => res.status(400).json({ success: false, message });

const isId = (value) => /^[1-9]\d{0,8}$/.test(String(value));
const isSemester = (value) => isId(value) && Number(value) <= 8;

// Accepts only real calendar dates written as YYYY-MM-DD
const isDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

// Today's date on the server computer, as YYYY-MM-DD
const today = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

const text = (value) => (typeof value === 'string' ? value.trim() : '');

// Checks ":id" in the URL
const validateId = (req, res, next) =>
  isId(req.params.id) ? next() : fail(res, 'ID must be a positive number');

// Checks optional filters in the query string
const validateQuery = (req, res, next) => {
  const rules = {
    department_id: isId,
    student_id: isId,
    semester: isSemester,
    date: isDate,
    from: isDate,
    to: isDate,
    month: (v) => isDate(`${v}-01`),
    search: (v) => typeof v === 'string' && v.length <= 100,
  };
  for (const [key, isValid] of Object.entries(rules)) {
    const value = req.query[key];
    if (value !== undefined && value !== '' && !isValid(value)) {
      return fail(res, `Invalid value for ${key}`);
    }
  }
  const { from, to } = req.query;
  if (from && to && from > to) return fail(res, '"from" date must not be after "to" date');
  next();
};

const validateDepartment = (req, res, next) => {
  const name = text(req.body?.department_name);
  const code = text(req.body?.department_code).toUpperCase();
  if (name.length < 2 || name.length > 100) {
    return fail(res, 'Department name must be 2 to 100 characters');
  }
  if (!/^[A-Z0-9]{2,10}$/.test(code)) {
    return fail(res, 'Department code must be 2 to 10 letters or numbers');
  }
  req.body = { department_name: name, department_code: code };
  next();
};

const validateStudent = (req, res, next) => {
  const body = req.body || {};
  const student = {
    name: text(body.name),
    enrollment: text(body.enrollment).toUpperCase(),
    department_id: body.department_id,
    semester: body.semester,
    email: text(body.email),
    phone: text(body.phone),
    admission_date: body.admission_date,
  };

  if (student.name.length < 2 || student.name.length > 100) {
    return fail(res, 'Full name must be 2 to 100 characters');
  }
  if (!/^[A-Z0-9/-]{3,30}$/.test(student.enrollment)) {
    return fail(res, 'Enrollment number must be 3 to 30 letters, numbers, "/" or "-"');
  }
  if (!isId(student.department_id)) return fail(res, 'Select a valid department');
  if (!isSemester(student.semester)) return fail(res, 'Semester must be from 1 to 8');
  if (student.email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(student.email)) {
    return fail(res, 'Enter a valid email address');
  }
  if (!/^\d{10}$/.test(student.phone)) return fail(res, 'Phone number must be 10 digits');
  if (!isDate(student.admission_date)) return fail(res, 'Enter a valid admission date');
  if (student.admission_date > today()) return fail(res, 'Admission date cannot be in the future');

  req.body = student;
  next();
};

const validateBulkAttendance = (req, res, next) => {
  const { attendance_date: date, records } = req.body || {};
  if (!isDate(date)) return fail(res, 'Enter a valid attendance date');
  if (date > today()) return fail(res, 'Attendance cannot be marked for a future date');
  if (!Array.isArray(records) || records.length === 0 || records.length > 1000) {
    return fail(res, 'Send between 1 and 1000 attendance records');
  }
  const seen = new Set();
  for (const record of records) {
    if (!record || !isId(record.student_id) || !STATUSES.includes(record.status)) {
      return fail(res, 'Each record needs a student_id and a status of Present or Absent');
    }
    if (seen.has(Number(record.student_id))) {
      return fail(res, 'The same student appears twice in this request');
    }
    seen.add(Number(record.student_id));
  }
  next();
};

const validateStatus = (req, res, next) =>
  STATUSES.includes(req.body?.status) ? next() : fail(res, 'Status must be Present or Absent');

module.exports = {
  today,
  validateId,
  validateQuery,
  validateDepartment,
  validateStudent,
  validateBulkAttendance,
  validateStatus,
};
