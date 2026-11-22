const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const { Pool } = require('pg');

async function testConn(url, label, timeout) {
  console.log(`\nTesting ${label}...`);
  const pool = new Pool({
    connectionString: url,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: timeout || 15000,
  });

  const start = Date.now();
  try {
    const res = await pool.query('SELECT NOW() as now, current_database() as db, version()');
    console.log(`[SUCCESS ${label}] in ${Date.now() - start}ms:`, res.rows[0]);
    return pool;
  } catch (err) {
    console.error(`[FAIL ${label}] in ${Date.now() - start}ms:`, err.message);
    return null;
  }
}

async function run() {
  const rawUrl = process.env.DATABASE_URL;
  const cleanUrl = rawUrl.replace(/&channel_binding=require/g, '');

  console.log('Testing with raw URL (includes channel_binding):');
  const p1 = await testConn(rawUrl, 'RAW URL', 15000);
  if (p1) await p1.end();

  console.log('\nTesting with cleaned URL (removed channel_binding):');
  const p2 = await testConn(cleanUrl, 'CLEAN URL', 15000);
  if (p2) {
    const res = await p2.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name");
    console.log('\n--- TABLES IN DB ---');
    for (const row of res.rows) {
      const countRes = await p2.query(`SELECT count(*) FROM "${row.table_name}"`);
      console.log(`- ${row.table_name}: ${countRes.rows[0].count} rows`);
    }
    await p2.end();
  }
}

run();
