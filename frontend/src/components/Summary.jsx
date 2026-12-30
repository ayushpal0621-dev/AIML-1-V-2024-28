import { AlertTriangle } from 'lucide-react';
import { Progress } from './Feedback.jsx';

// Totals shown in student details and reports
export default function Summary({ summary }) {
  if (summary.total_days === 0) {
    return <p className="state">No attendance has been recorded.</p>;
  }
  return (
    <div className="summary">
      <span>Recorded: <strong>{summary.total_days}</strong></span>
      <span>Present: <strong>{summary.present_days}</strong></span>
      <span>Absent: <strong>{summary.absent_days}</strong></span>
      <Progress value={summary.percentage} />
      {summary.percentage < 75 && (
        <p className="warning" role="alert">
          <AlertTriangle size={16} aria-hidden="true" /> Attendance is below 75%.
        </p>
      )}
    </div>
  );
}
