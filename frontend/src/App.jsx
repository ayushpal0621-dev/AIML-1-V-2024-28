import { useCallback, useEffect, useState } from 'react';
import { departmentApi } from './services/api.js';
import useLoad from './services/useLoad.js';
import AttendanceSection from './components/AttendanceSection.jsx';
import DepartmentPanel from './components/DepartmentPanel.jsx';
import Header from './components/Header.jsx';
import Reports from './components/Reports.jsx';
import SearchFilters from './components/SearchFilters.jsx';
import StatsCards from './components/StatsCards.jsx';
import StudentForm from './components/StudentForm.jsx';
import StudentTable from './components/StudentTable.jsx';

const NO_FILTERS = { search: '', department_id: '', semester: '' };

const scrollToId = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

// The single page. Sections appear in the required order.
function App() {
  const [version, setVersion] = useState(0); // increases after every change
  const [filters, setFilters] = useState(NO_FILTERS);
  const [editing, setEditing] = useState(null);
  const [toast, setToast] = useState(null);

  const departmentState = useLoad(() => departmentApi.list(), [version]);
  const departments = departmentState.data || [];

  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  const notify = useCallback((message, type = 'success') => setToast({ message, type }), []);

  // Hide notifications automatically
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <main className="container">
      <Header />
      <StatsCards version={version} />

      <StudentForm
        key={editing?.student_id || 'new'}
        student={editing}
        departments={departments}
        notify={notify}
        onCancel={() => setEditing(null)}
        onDone={() => {
          setEditing(null);
          refresh();
        }}
      />

      <DepartmentPanel
        departments={departments}
        state={departmentState}
        notify={notify}
        onChanged={refresh}
        onSelect={(id) => {
          setFilters({ ...NO_FILTERS, department_id: String(id) });
          scrollToId('search');
        }}
      />

      <SearchFilters
        filters={filters}
        departments={departments}
        onChange={setFilters}
        onClear={() => setFilters(NO_FILTERS)}
      />

      <StudentTable
        filters={filters}
        version={version}
        notify={notify}
        onEdit={(student) => {
          setEditing(student);
          scrollToId('student-form');
        }}
        onDeleted={(id) => {
          if (editing?.student_id === id) setEditing(null);
          refresh();
        }}
      />

      <AttendanceSection departments={departments} version={version} notify={notify} onSaved={refresh} />
      <Reports departments={departments} version={version} notify={notify} onSaved={refresh} />

      {/* The popover attribute keeps notifications above open dialogs */}
      {toast && (
        <div key={toast.message} popover="manual" ref={(el) => el?.showPopover?.()}
          className={`toast ${toast.type}`} role="status">
          {toast.message}
        </div>
      )}
    </main>
  );
}

export default App;
