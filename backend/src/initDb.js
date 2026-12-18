import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import pg from 'pg';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const { Client } = pg;

const targetDb = process.env.PGDATABASE || 'student_management';
const databaseUrl = process.env.DATABASE_URL;
const isRemoteUrl =
  Boolean(databaseUrl) &&
  !databaseUrl.includes('localhost') &&
  !databaseUrl.includes('127.0.0.1');

async function init() {
  let dbClient;

  if (isRemoteUrl) {
    dbClient = new Client({
      connectionString: databaseUrl,
      ssl: { rejectUnauthorized: false },
    });
    await dbClient.connect();
  } else {
    const adminClient = new Client({
      host: process.env.PGHOST || 'localhost',
      port: Number(process.env.PGPORT || 5432),
      user: process.env.PGUSER || 'postgres',
      password: process.env.PGPASSWORD || 'postgres',
      database: 'postgres',
    });

    await adminClient.connect();
    const exists = await adminClient.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [targetDb]
    );

    if (exists.rowCount === 0) {
      const safeDbName = targetDb.replace(/[^a-zA-Z0-9_]/g, '');
      await adminClient.query(`CREATE DATABASE "${safeDbName}"`);
      console.log(`Created database "${safeDbName}".`);
    }
    await adminClient.end();

    dbClient = new Client({
      host: process.env.PGHOST || 'localhost',
      port: Number(process.env.PGPORT || 5432),
      user: process.env.PGUSER || 'postgres',
      password: process.env.PGPASSWORD || 'postgres',
      database: targetDb,
    });

    await dbClient.connect();
  }
  const schemaSql = await fs.readFile(path.join(__dirname, '..', 'schema.sql'), 'utf8');
  await dbClient.query(schemaSql);

  const countRes = await dbClient.query('SELECT COUNT(*)::int AS count FROM students');
  if (countRes.rows[0].count === 0) {
    await dbClient.query(`
      INSERT INTO students (student_code, first_name, last_name, email, phone, course, year_level, gpa, status, enrolled_at)
      VALUES
        ('STU-1001', 'Aarav', 'Sharma', 'aarav.sharma@university.edu', '+1-555-0101', 'Computer Science', 3, 3.85, 'active', '2024-09-01'),
        ('STU-1002', 'Maya', 'Patel', 'maya.patel@university.edu', '+1-555-0102', 'Data Science', 2, 3.92, 'active', '2025-09-01'),
        ('STU-1003', 'Liam', 'Carter', 'liam.carter@university.edu', '+1-555-0103', 'Software Engineering', 4, 3.45, 'active', '2023-09-01'),
        ('STU-1004', 'Sofia', 'Chen', 'sofia.chen@university.edu', '+1-555-0104', 'Artificial Intelligence', 1, 3.78, 'active', '2026-09-01'),
        ('STU-1005', 'Noah', 'Brooks', 'noah.brooks@university.edu', '+1-555-0105', 'Computer Science', 4, 3.60, 'graduated', '2022-09-01')
    `);
    console.log('Seeded sample students.');
  }

  await dbClient.end();
  console.log('Database initialization complete.');
}

init().catch((err) => {
  console.error('Database initialization failed:', err.message);
  process.exit(1);
});
