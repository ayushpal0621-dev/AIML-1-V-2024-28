import { useState } from 'react';
import { studentApi } from '../services/api.js';
import { SEMESTERS, today } from '../services/helpers.js';

const EMPTY = {
  name: '', enrollment: '', department_id: '', semester: '',
  email: '', phone: '', admission_date: '',
};

// Used for both adding and editing. App.jsx gives it a new "key" when the
// student being edited changes, so the fields start with the right values.
export default function StudentForm({ student, departments, onDone, onCancel, notify }) {
  const initial = student
    ? Object.fromEntries(Object.keys(EMPTY).map((key) => [key, String(student[key])]))
    : EMPTY;
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);

  // Shared props for every form control
  const field = (name) => ({
    name,
    id: name,
    required: true,
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        department_id: Number(form.department_id),
        semester: Number(form.semester),
      };
      if (student) await studentApi.update(student.student_id, payload);
      else await studentApi.create(payload);
      notify(student ? 'Student updated successfully' : 'Student added successfully');
      setForm(EMPTY);
      onDone();
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="panel" id="student-form">
      <h2>{student ? `Edit student: ${student.name}` : 'Register student'}</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <label>Full name
            <input {...field('name')} minLength="2" maxLength="100" />
          </label>
          <label>Enrollment number
            <input {...field('enrollment')} pattern="[A-Za-z0-9\/\-]{3,30}"
              title="3 to 30 letters, numbers, / or -" />
          </label>
          <label>Department
            <select {...field('department_id')}>
              <option value="">Select department</option>
              {departments.map((d) => (
                <option key={d.department_id} value={d.department_id}>
                  {d.department_code} - {d.department_name}
                </option>
              ))}
            </select>
          </label>
          <label>Semester
            <select {...field('semester')}>
              <option value="">Select semester</option>
              {SEMESTERS.map((s) => <option key={s} value={s}>Semester {s}</option>)}
            </select>
          </label>
          <label>Email
            <input {...field('email')} type="email" maxLength="150" />
          </label>
          <label>Phone number
            <input {...field('phone')} type="tel" inputMode="numeric" pattern="[0-9]{10}"
              title="10 digits" />
          </label>
          <label>Admission date
            <input {...field('admission_date')} type="date" max={today()} />
          </label>
        </div>
        <div className="actions">
          <button type="submit" className="btn primary" disabled={saving}>
            {saving ? 'Saving...' : student ? 'Update student' : 'Add student'}
          </button>
          <button type="button" className="btn" onClick={() => setForm(initial)}>
            {student ? 'Reset' : 'Clear form'}
          </button>
          {student && <button type="button" className="btn" onClick={onCancel}>Cancel edit</button>}
        </div>
      </form>
    </section>
  );
}
