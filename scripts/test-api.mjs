import { readdirSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import dotenv from 'dotenv';

const root = fileURLToPath(new URL('../', import.meta.url));
dotenv.config({ path: `${root}/.env`, quiet: true });
let databaseUrl = process.env.TEST_DATABASE_URL;
let admin;
let databaseName;
if (!databaseUrl) {
  let password;
  try {
    password = execFileSync(
      'docker',
      ['compose', 'exec', '-T', 'db', 'cat', '/run/miniaula/db-password'],
      { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    ).trim();
  } catch {
    console.error(
      'Inicia PostgreSQL con docker compose up -d db o define TEST_DATABASE_URL apuntando a una base exclusiva de pruebas.',
    );
    process.exit(1);
  }
  const user = encodeURIComponent(process.env.DB_USER || 'miniaula');
  const host = `127.0.0.1:${process.env.DB_PORT || 5432}`;
  admin = new pg.Client({
    connectionString: `postgres://${user}:${encodeURIComponent(password)}@${host}/postgres`,
  });
  await admin.connect();
  databaseName = `miniaula_test_${randomBytes(6).toString('hex')}`;
  await admin.query(`CREATE DATABASE "${databaseName}"`);
  databaseUrl = `postgres://${user}:${encodeURIComponent(password)}@${host}/${databaseName}`;
}

const testFiles = readdirSync(new URL('../api/test/', import.meta.url))
  .filter((name) => name.endsWith('.test.js'))
  .sort()
  .map((name) => `api/test/${name}`);

try {
  const child = spawn(process.execPath, ['--test', '--test-concurrency=1', ...testFiles], {
    cwd: root,
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_ENV: 'test',
      DATABASE_URL: databaseUrl,
      TEST_DATABASE_URL: databaseUrl,
      JWT_SECRET: randomBytes(48).toString('hex'),
    },
  });
  process.exitCode = await new Promise((resolve, reject) => {
    child.on('exit', (code) => resolve(code ?? 1));
    child.on('error', reject);
  });
} finally {
  if (admin) {
    await admin.query(`DROP DATABASE "${databaseName}" WITH (FORCE)`);
    await admin.end();
  }
}
