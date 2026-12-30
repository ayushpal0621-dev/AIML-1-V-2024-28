// Small shared pieces: loading, error, empty state and progress bar
import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';

export function Status({ loading, error, onRetry, empty, emptyText, children }) {
  if (error) {
    return (
      <div className="state error-text" role="alert">
        <AlertTriangle size={20} aria-hidden="true" />
        <span>{error}</span>
        {onRetry && <button type="button" className="btn" onClick={onRetry}>Retry</button>}
      </div>
    );
  }
  if (loading) {
    return (
      <div className="state" role="status">
        <Loader2 size={20} className="spin" aria-hidden="true" /> Loading...
      </div>
    );
  }
  if (empty) {
    return (
      <div className="state">
        <Inbox size={20} aria-hidden="true" /> {emptyText}
      </div>
    );
  }
  return children;
}

export function Progress({ value }) {
  if (value === null || value === undefined) {
    return <span className="muted">No records</span>;
  }
  const low = value < 75;
  return (
    <div className={`progress ${low ? 'low' : ''}`}>
      <progress max="100" value={value} aria-label="Attendance percentage" />
      <span>{value}%</span>
      {low && <AlertTriangle size={14} aria-label="Below 75%" />}
    </div>
  );
}
