// Entry point of the backend
require('dotenv').config({ quiet: true });
const express = require('express');
const cors = require('cors');
const db = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '100kb' }));

// Health check: also confirms the database connection
app.get('/', async (req, res, next) => {
  try {
    await db.query('SELECT 1');
    res.json({ success: true, message: 'Student Management System backend is running' });
  } catch (error) {
    next(error);
  }
});

app.use('/api/students', require('./routes/studentRoutes'));
app.use('/api/departments', require('./routes/departmentRoutes'));
app.use('/api/attendance', require('./routes/attendanceRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));

app.use(notFound);
app.use(errorHandler);

app.listen(PORT, (error) => {
  if (error) {
    console.error('Server failed to start:', error.message);
    process.exit(1);
  }
  console.log(`Server running on http://localhost:${PORT}`);
});
