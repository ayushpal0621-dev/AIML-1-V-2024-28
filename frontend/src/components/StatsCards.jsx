import { Building2, Percent, UserCheck, UserX, Users } from 'lucide-react';
import { dashboardApi } from '../services/api.js';
import { today } from '../services/helpers.js';
import useLoad from '../services/useLoad.js';
import { Status } from './Feedback.jsx';

export default function StatsCards({ version }) {
  const { data, loading, error, reload } = useLoad(() => dashboardApi.stats(today()), [version]);
  const percentage = data?.attendance_percentage;

  const cards = data && [
    ['Total students', data.total_students, Users],
    ['Departments', data.total_departments, Building2],
    ['Present today', data.present_today, UserCheck, 'good'],
    ['Absent today', data.absent_today, UserX, 'bad'],
    ['Overall attendance', percentage === null ? 'N/A' : `${percentage}%`, Percent],
  ];

  return (
    <section aria-label="Dashboard statistics">
      <Status loading={loading && !data} error={error} onRetry={reload}>
        <div className="stats">
          {cards?.map(([label, value, Icon, tone]) => (
            <div key={label} className={`panel stat ${tone || ''}`}>
              <Icon size={20} aria-hidden="true" />
              <strong>{value}</strong>
              <span className="muted">{label}</span>
            </div>
          ))}
        </div>
      </Status>
    </section>
  );
}
