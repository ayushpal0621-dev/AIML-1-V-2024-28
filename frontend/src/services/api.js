// All communication with the backend goes through this file
import axios from 'axios';

const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
});

// Return the "data" part of successful responses and a readable error otherwise
http.interceptors.response.use(
  (response) => response.data.data ?? response.data,
  (error) => {
    const message =
      error.response?.data?.message ||
      'Cannot reach the server. Make sure the backend is running.';
    return Promise.reject(new Error(message));
  }
);

export const studentApi = {
  list: (params) => http.get('/students', { params }),
  get: (id) => http.get(`/students/${id}`),
  create: (student) => http.post('/students', student),
  update: (id, student) => http.put(`/students/${id}`, student),
  remove: (id) => http.delete(`/students/${id}`),
};

export const departmentApi = {
  list: () => http.get('/departments'),
  create: (department) => http.post('/departments', department),
  update: (id, department) => http.put(`/departments/${id}`, department),
  remove: (id) => http.delete(`/departments/${id}`),
};

export const attendanceApi = {
  list: (params) => http.get('/attendance', { params }),
  save: (payload) => http.post('/attendance', payload),
  update: (id, status) => http.put(`/attendance/${id}`, { status }),
  student: (id, params) => http.get(`/attendance/student/${id}`, { params }),
  department: (id, params) => http.get(`/attendance/department/${id}`, { params }),
  report: (params) => http.get('/attendance/report', { params }),
};

export const dashboardApi = {
  stats: (date) => http.get('/dashboard/stats', { params: { date } }),
  departments: () => http.get('/dashboard/departments'),
  recentStudents: () => http.get('/dashboard/recent-students'),
};
