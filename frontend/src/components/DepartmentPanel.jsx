import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { departmentApi } from '../services/api.js';
import { Status } from './Feedback.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';
import Modal from './Modal.jsx';

const EMPTY = { department_name: '', department_code: '' };

export default function DepartmentPanel({ departments, state, onChanged, onSelect, notify }) {
  const [form, setForm] = useState(null); // null means the modal is closed
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      if (form.department_id) await departmentApi.update(form.department_id, form);
      else await departmentApi.create(form);
      notify(form.department_id ? 'Department updated' : 'Department added');
      setForm(null);
      onChanged();
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await departmentApi.remove(toDelete.department_id);
      notify('Department deleted');
      onChanged();
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setBusy(false);
      setToDelete(null);
    }
  };

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Departments</h2>
        <button type="button" className="btn primary" onClick={() => setForm(EMPTY)}>
          <Plus size={16} aria-hidden="true" /> Add department
        </button>
      </div>

      <Status loading={state.loading && !state.data} error={state.error} onRetry={state.reload}
        empty={departments.length === 0} emptyText="No departments yet. Add one to begin.">
        <ul className="chips">
          {departments.map((d) => (
            <li key={d.department_id} className="chip">
              <button type="button" className="chip-main" title="Show these students"
                onClick={() => onSelect(d.department_id)}>
                <strong>{d.department_code}</strong>
                <span>{d.department_name}</span>
                <span className="muted">{d.total_students} student(s)</span>
              </button>
              <button type="button" className="icon-btn" onClick={() => setForm(d)}
                aria-label={`Edit ${d.department_code}`}>
                <Pencil size={15} />
              </button>
              <button type="button" className="icon-btn danger" onClick={() => setToDelete(d)}
                disabled={d.total_students > 0}
                title={d.total_students > 0 ? 'Has students, so it cannot be deleted' : 'Delete'}
                aria-label={`Delete ${d.department_code}`}>
                <Trash2 size={15} />
              </button>
            </li>
          ))}
        </ul>
      </Status>

      {form && (
        <Modal title={form.department_id ? 'Edit department' : 'Add department'}
          onClose={() => setForm(null)}>
          <form onSubmit={save}>
            <label>Department name
              <input required minLength="2" maxLength="100" value={form.department_name}
                onChange={(e) => setForm({ ...form, department_name: e.target.value })} />
            </label>
            <label>Department code
              <input required pattern="[A-Za-z0-9]{2,10}" title="2 to 10 letters or numbers"
                value={form.department_code}
                onChange={(e) => setForm({ ...form, department_code: e.target.value })} />
            </label>
            <div className="actions end">
              <button type="button" className="btn" onClick={() => setForm(null)}>Cancel</button>
              <button type="submit" className="btn primary" disabled={busy}>Save</button>
            </div>
          </form>
        </Modal>
      )}

      {toDelete && (
        <ConfirmDialog title="Delete department" busy={busy}
          message={`Delete ${toDelete.department_name}?`}
          onConfirm={remove} onCancel={() => setToDelete(null)} />
      )}
    </section>
  );
}
