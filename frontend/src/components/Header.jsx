import { GraduationCap } from 'lucide-react';

export default function Header() {
  const date = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return (
    <header className="panel header">
      <div className="brand">
        <span className="brand-icon"><GraduationCap size={24} aria-hidden="true" /></span>
        <h1>Student Management System</h1>
      </div>
      <p className="muted">{date}</p>
    </header>
  );
}
