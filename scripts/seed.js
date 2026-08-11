const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error('Error: DATABASE_URL not set. Set it to your Postgres connection string.');
    process.exit(1);
  }

  if (process.env.SEED_CONFIRM !== 'true') {
    console.error('Refusing to run seeds: set SEED_CONFIRM=true to confirm you want to run seeds against the target database.');
    console.error('Example (bash): SEED_CONFIRM=true DATABASE_URL="postgres://..." npm run db:seed:node');
    process.exit(1);
  }

  const sqlPath = path.join(process.cwd(), 'supabase', 'seeds', 'seed_all.sql');
  if (!fs.existsSync(sqlPath)) {
    console.error('Seed file not found at', sqlPath);
    process.exit(1);
  }

  const sql = fs.readFileSync(sqlPath, 'utf8');

  const client = new Client({ connectionString: databaseUrl });
  try {
    await client.connect();
    console.log('Connected to DB, running seeds...');
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('COMMIT');
    console.log('Seeds applied successfully.');
    await client.end();
    process.exit(0);
  } catch (err) {
    console.error('Failed to apply seeds:', err);
    try { await client.query('ROLLBACK'); } catch (_) {}
    try { await client.end(); } catch (_) {}
    process.exit(1);
  }
}

main();
