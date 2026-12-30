// PostgreSQL connection pool shared by all controllers
const { Pool, types } = require('pg');

// Match MySQL's dateStrings: true and decimalNumbers: true
types.setTypeParser(1082, (val) => val); // DATE -> 'YYYY-MM-DD' (no timezone shifts)
types.setTypeParser(20, (val) => (val === null ? null : parseInt(val, 10))); // BIGINT (COUNT/SUM) -> number
types.setTypeParser(1700, (val) => (val === null ? null : parseFloat(val))); // NUMERIC (ROUND) -> number

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  max: 10,
});

module.exports = pool;
