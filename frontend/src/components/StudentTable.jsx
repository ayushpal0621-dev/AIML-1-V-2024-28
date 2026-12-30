import { useState } from 'react';
import { Eye, Pencil, Trash2 } from 'lucide-react';
import { studentApi } from '../services/api.js';
import useLoad from '../services/useLoad.js';
import { Progress, Status } from './Feedback.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';
import StudentDetails from './StudentDetails.jsx';

export default function StudentTable({ filters, version, onEdit, onDeleted, notify }) {
  const { data, loading, error, reload } = useLoad(
    () => studentApi.list(filters),
    [filters.search, filters.department_id, filters.semester, version]
  );
  const [viewing, setViewing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);
  const students = data || [];

  const remove = async () => {
    setBusy(true);
    try {
      await studentApi.remove(toDelete.student_id);
      notify('Student deleted');
      onDeleted(toDelete.student_id);
    } catch (e) {
      notify(e.message, 'error');
    } finally {
      setBusy(false);
      setToDelete(null);
    }
  };

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Student details</h2>
        <span className="muted" aria-live="polite">{students.length} matching student(s)</span>
      </div>

      <Status loading={loading && !data} error={error} onRetry={reload}
        empty={students.length === 0} emptyText="No results. Try changing the search or filters.">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {['ID', 'Name', 'Enrollment', 'Dept.', 'Sem', 'Email', 'Phone', 'Attendance', 'Actions']
                  .map((h) => <th key={h}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.student_id}>
                  <td>{s.student_id}</td>
                  <td>{s.name}</td>
                  <td>{s.enrollment}</td>
                  <td>{s.department_code}</td>
                  <td>{s.semester}</td>
                  <td>{s.email}</td>
                  <td>{s.phone}</td>
                  <td><Progress value={s.attendance_percentage} /></td>
                  <td>
                    <div className="row-actions">
                      <button type="button" className="icon-btn" onClick={() => setViewing(s)}
                        aria-label={`View ${s.name}`} title="View details"><Eye size={16} /></button>
                      <button type="button" className="icon-btn" onClick={() => onEdit(s)}
                        aria-label={`Edit ${s.name}`} title="Edit"><Pencil size={16} /></button>
                      <button type="button" className="icon-btn danger" onClick={() => setToDelete(s)}
                        aria-label={`Delete ${s.name}`} title="Delete"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Status>

      {viewing && <StudentDetails student={viewing} onClose={() => setViewing(null)} />}
      {toDelete && (
        <ConfirmDialog title="Delete student" busy={busy}
          message={`Delete ${toDelete.name} and all of their attendance records? This cannot be undone.`}
          onConfirm={remove} onCancel={() => setToDelete(null)} />
      )}
    </section>
  );
}
