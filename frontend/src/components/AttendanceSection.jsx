import { useState } from 'react';
import { attendanceApi, studentApi } from '../services/api.js';
import { SEMESTERS, today } from '../services/helpers.js';
import useLoad from '../services/useLoad.js';
import { Status } from './Feedback.jsx';

export default function AttendanceSection({ departments, version, onSaved, notify }) {
  const [date, setDate] = useState(today());
  const [departmentId, setDepartmentId] = useState('');
  const [semester, setSemester] = useState('');
  const [marks, setMarks] = useState({}); // changes not yet saved: { studentId: status }
  const [saving, setSaving] = useState(false);
  const ready = Boolean(date && departmentId && semester);

  // Load the class together with any attendance already saved for that date
  const { data, loading, error, reload } = useLoad(async () => {
    if (!ready) return null;
    const filters = { department_id: departmentId, semester };
    const [students, records] = await Promise.all([
      studentApi.list(filters),
      attendanceApi.list({ ...filters, date }),
    ]);
    return {
      students: students.filter((s) => s.admission_date <= date),
      saved: Object.fromEntries(records.map((r) => [r.student_id, r.status])),
    };
  }, [date, departmentId, semester, version]);

  const students = data?.students || [];
  const statusOf = (id) => marks[id] || data?.saved[id];
  const marked = students.filter((s) => statusOf(s.student_id));

  // Changing the class or date discards unsaved marks
  const change = (setter) => (e) => {
    setter(e.target.value);
    setMarks({});
  };
  const markAll = (status) =>
    setMarks(Object.fromEntries(students.map((s) => [s.student_id, status])));

  const save = async () => {
    setSaving(true);
    try {
      await attendanceApi.save({
        attendance_date: date,
        records: marked.map((s) => ({ student_id: s.student_id, status: statusOf(s.student_id) })),
      });
      notify('Attendance saved');
      setMarks({});
      onSaved();
    } catch (e) {
      notify(e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="panel">
      <h2>Attendance</h2>
      <div className="form-grid">
        <label>Date
          <input type="date" max={today()} value={date} onChange={change(setDate)} />
        </label>
        <label>Department
          <select value={departmentId} onChange={change(setDepartmentId)}>
            <option value="">Select department</option>
            {departments.map((d) => (
              <option key={d.department_id} value={d.department_id}>{d.department_code}</option>
            ))}
          </select>
        </label>
        <label>Semester
          <select value={semester} onChange={change(setSemester)}>
            <option value="">Select semester</option>
            {SEMESTERS.map((s) => <option key={s} value={s}>Semester {s}</option>)}
          </select>
        </label>
      </div>

      {!ready ? (
        <p className="state">Choose a date, department and semester to see the class.</p>
      ) : (
        <Status loading={loading} error={error} onRetry={reload}
          empty={students.length === 0} emptyText="No students in this class on that date.">
          <div className="actions">
            <button type="button" className="btn" onClick={() => markAll('Present')}>Mark all present</button>
            <button type="button" className="btn" onClick={() => markAll('Absent')}>Mark all absent</button>
          </div>
          <ul className="roster">
            {students.map((s) => (
              <li key={s.student_id}>
                <span><strong>{s.name}</strong> <span className="muted">{s.enrollment}</span></span>
                <span className="toggle" role="group" aria-label={`Attendance for ${s.name}`}>
                  {['Present', 'Absent'].map((status) => (
                    <button key={status} type="button"
                      className={statusOf(s.student_id) === status ? status.toLowerCase() : ''}
                      aria-pressed={statusOf(s.student_id) === status}
                      onClick={() => setMarks({ ...marks, [s.student_id]: status })}>
                      {status}
                    </button>
                  ))}
                </span>
              </li>
            ))}
          </ul>
          <div className="actions">
            <button type="button" className="btn primary" onClick={save}
              disabled={saving || marked.length === 0}>
              {saving ? 'Saving...' : 'Save attendance'}
            </button>
            <span className="muted">{marked.length} of {students.length} marked</span>
          </div>
        </Status>
      )}
    </section>
  );
}
