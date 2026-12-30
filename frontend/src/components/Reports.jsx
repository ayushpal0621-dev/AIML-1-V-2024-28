import { useState } from 'react';
import { attendanceApi, dashboardApi, studentApi } from '../services/api.js';
import { formatDate, today } from '../services/helpers.js';
import useLoad from '../services/useLoad.js';
import { Progress, Status } from './Feedback.jsx';
import Summary from './Summary.jsx';

const TYPES = {
  range: 'Date range',
  daily: 'Daily',
  monthly: 'Monthly',
  student: 'Student',
  department: 'Department',
};

export default function Reports({ departments, version, onSaved, notify }) {
  const [type, setType] = useState('range');
  const [values, setValues] = useState({
    from: '', to: '', date: today(), month: today().slice(0, 7), student_id: '', department_id: '',
  });
  const set = (name) => (e) => setValues({ ...values, [name]: e.target.value });

  const students = useLoad(() => studentApi.list(), [version]);
  const overview = useLoad(() => dashboardApi.departments(), [version]);

  // Pick the API call and parameters for the selected report type
  const run = () => {
    const range = { from: values.from, to: values.to };
    if (range.from && range.to && range.from > range.to) {
      return Promise.reject(new Error('"From" date must not be after "To" date'));
    }
    if (type === 'daily') return values.date ? attendanceApi.report({ date: values.date }) : null;
    if (type === 'monthly') return values.month ? attendanceApi.report({ month: values.month }) : null;
    if (type === 'student') {
      return values.student_id ? attendanceApi.student(values.student_id, range) : null;
    }
    if (type === 'department') {
      return values.department_id ? attendanceApi.department(values.department_id, range) : null;
    }
    return attendanceApi.report(range);
  };

  const report = useLoad(async () => {
    const data = await run();
    // Attendance history: individual records that match the same filters
    if (!data) return null;
    if (data.records) return data;
    const params = {
      range: { from: values.from, to: values.to },
      daily: { date: values.date },
      monthly: { month: values.month },
      department: { from: values.from, to: values.to, department_id: values.department_id },
    }[type];
    return { ...data, records: await attendanceApi.list(params) };
  }, [type, JSON.stringify(values), version]);

  // Correct a saved record straight from the history table
  const correct = async (id, status) => {
    try {
      await attendanceApi.update(id, status);
      notify('Attendance corrected');
      onSaved();
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  const data = report.data;
  const usesRange = ['range', 'student', 'department'].includes(type);

  return (
    <section className="panel">
      <h2>Attendance reports</h2>

      <details>
        <summary>Department overview</summary>
        <Status loading={overview.loading} error={overview.error} onRetry={overview.reload}
          empty={overview.data?.length === 0} emptyText="No departments yet.">
          <ul className="roster">
            {overview.data?.map((d) => (
              <li key={d.department_id}>
                <span><strong>{d.department_code}</strong> <span className="muted">{d.total_students} student(s)</span></span>
                <Progress value={d.attendance_percentage} />
              </li>
            ))}
          </ul>
        </Status>
      </details>

      <div className="form-grid">
        <label>Report type
          <select value={type} onChange={(e) => setType(e.target.value)}>
            {Object.entries(TYPES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        {type === 'student' && (
          <label>Student
            <select value={values.student_id} onChange={set('student_id')}>
              <option value="">Select student</option>
              {students.data?.map((s) => (
                <option key={s.student_id} value={s.student_id}>{s.name} ({s.enrollment})</option>
              ))}
            </select>
          </label>
        )}
        {type === 'department' && (
          <label>Department
            <select value={values.department_id} onChange={set('department_id')}>
              <option value="">Select department</option>
              {departments.map((d) => (
                <option key={d.department_id} value={d.department_id}>{d.department_code}</option>
              ))}
            </select>
          </label>
        )}
        {type === 'daily' && (
          <label>Date<input type="date" value={values.date} onChange={set('date')} /></label>
        )}
        {type === 'monthly' && (
          <label>Month<input type="month" value={values.month} onChange={set('month')} /></label>
        )}
        {usesRange && (
          <>
            <label>From<input type="date" value={values.from} onChange={set('from')} /></label>
            <label>To<input type="date" value={values.to} onChange={set('to')} /></label>
          </>
        )}
      </div>

      <Status loading={report.loading} error={report.error} onRetry={report.reload}
        empty={!data} emptyText="Make a selection to see the report.">
        {data && (
          <>
            <Summary summary={data.summary} />
            {data.students?.length > 0 && (
              <details open>
                <summary>Student attendance percentage</summary>
                <ul className="roster">
                  {data.students.map((s) => (
                    <li key={s.student_id}>
                      <span><strong>{s.name}</strong> <span className="muted">
                        {s.present_days} present, {s.absent_days} absent of {s.total_days}
                      </span></span>
                      <Progress value={s.percentage} />
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {data.records.length > 0 && (
              <details>
                <summary>Attendance history ({data.records.length})</summary>
                <div className="table-wrap tall">
                  <table>
                    <thead><tr><th>Date</th><th>Name</th><th>Enrollment</th><th>Status</th></tr></thead>
                    <tbody>
                      {data.records.map((r) => (
                        <tr key={r.attendance_id}>
                          <td>{formatDate(r.attendance_date)}</td>
                          <td>{r.name}</td>
                          <td>{r.enrollment}</td>
                          <td>
                            <select className={`status ${r.status.toLowerCase()}`} value={r.status}
                              aria-label={`Status of ${r.name} on ${r.attendance_date}`}
                              onChange={(e) => correct(r.attendance_id, e.target.value)}>
                              <option>Present</option>
                              <option>Absent</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            )}
          </>
        )}
      </Status>
    </section>
  );
}
