export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

// Today's date in the user's timezone as YYYY-MM-DD
export const today = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

// '2026-12-28' -> '28 Dec 2026'
export const formatDate = (value) =>
  new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
