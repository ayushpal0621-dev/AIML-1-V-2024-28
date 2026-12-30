import { SEMESTERS } from '../services/helpers.js';

export default function SearchFilters({ filters, onChange, onClear, departments }) {
  const set = (name) => (e) => onChange({ ...filters, [name]: e.target.value });

  return (
    <section className="panel" id="search">
      <h2>Search students</h2>
      <div className="form-grid filters">
        <label>Name or enrollment number
          <input type="search" maxLength="100" placeholder="e.g. Rahul or AIML2026001"
            value={filters.search} onChange={set('search')} />
        </label>
        <label>Department
          <select value={filters.department_id} onChange={set('department_id')}>
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d.department_id} value={d.department_id}>{d.department_code}</option>
            ))}
          </select>
        </label>
        <label>Semester
          <select value={filters.semester} onChange={set('semester')}>
            <option value="">All semesters</option>
            {SEMESTERS.map((s) => <option key={s} value={s}>Semester {s}</option>)}
          </select>
        </label>
        <button type="button" className="btn" onClick={onClear}>Clear filters</button>
      </div>
    </section>
  );
}
