const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const { Pool } = require('pg');

let databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error('FATAL: DATABASE_URL environment variable is not defined!');
}

// Ensure connection string does not force unsupported channel_binding in Node.js
if (databaseUrl && databaseUrl.includes('channel_binding=require')) {
  databaseUrl = databaseUrl.replace('&channel_binding=require', '').replace('?channel_binding=require&', '?').replace('?channel_binding=require', '');
}

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: {
    rejectUnauthorized: false,
  },
  max: process.env.VERCEL ? 5 : 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 30000, // 30s allowance for Neon serverless wake-up
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle PostgreSQL client:', err);
});

module.exports = {
  pool,
  query: (text, params) => pool.query(text, params),
};
