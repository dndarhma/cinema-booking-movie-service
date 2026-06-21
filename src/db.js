const { Pool } = require('pg');
const { db } = require('./config');

const pool = new Pool({
  host:     db.host,
  port:     db.port,
  database: db.database,
  user:     db.user,
  password: db.password,
});

pool.on('error', (err) => {
  console.error('[MovieService] Unexpected PostgreSQL error:', err.message);
});

module.exports = pool;
