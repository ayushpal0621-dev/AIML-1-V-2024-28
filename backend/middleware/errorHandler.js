// Turns every error into the same JSON shape
const notFound = (req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
};

// Database constraint errors that can happen even after our own checks
const DB_ERRORS = {
  23505: [409, 'This record already exists'],
  23503: [409, 'The related record does not exist or is still in use'],
};

const CONNECTION_ERRORS = [
  'ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT',
  '28P01', // invalid password
  '3D000', // database does not exist
];

const errorHandler = (error, req, res, next) => {
  let status = error.status || 500;
  let message = status < 500 ? error.message : 'Something went wrong on the server';

  if (error.type === 'entity.parse.failed') {
    message = 'Request body is not valid JSON';
  } else if (DB_ERRORS[error.code]) {
    [status, message] = DB_ERRORS[error.code];
  } else if (CONNECTION_ERRORS.includes(error.code)) {
    status = 503;
    message = 'Database is unavailable. Check PostgreSQL and the .env settings';
  }

  if (status >= 500) console.error(error);
  res.status(status).json({ success: false, message });
};

module.exports = { notFound, errorHandler };
