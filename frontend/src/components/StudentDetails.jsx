import { attendanceApi } from '../services/api.js';
import { formatDate } from '../services/helpers.js';
import useLoad from '../services/useLoad.js';
import { Status } from './Feedback.jsx';
import Modal from './Modal.jsx';
import Summary from './Summary.jsx';

export default function StudentDetails({ student, onClose }) {
  const { data, loading, error, reload } = useLoad(
    () => attendanceApi.student(student.student_id),
    [student.student_id]
  );
  const details = [
    ['Student ID', student.student_id],
    ['Enrollment', student.enrollment],
    ['Department', student.department_name],
    ['Semester', student.semester],
    ['Email', student.email],
    ['Phone', student.phone],
    ['Admission date', formatDate(student.admission_date)],
  ];

  return (
    <Modal title={student.name} onClose={onClose} wide>
      <dl className="details">
        {details.map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      <h3>Attendance</h3>
      <Status loading={loading} error={error} onRetry={reload}>
        {data && <Summary summary={data.summary} />}
      </Status>
    </Modal>
  );
}
