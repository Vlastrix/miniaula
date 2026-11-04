import { readdir, readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { db } from './models.js';

export async function migrate() {
  await db.transaction(async (transaction) => {
    await db.query('SELECT pg_advisory_xact_lock(728104)', { transaction });
    await db.query(
      'CREATE TABLE IF NOT EXISTS __migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())',
      { transaction },
    );
    const folder = new URL('./migrations/', import.meta.url);
    const files = (await readdir(folder)).filter((name) => name.endsWith('.sql')).sort();
    for (const name of files) {
      const [applied] = await db.query('SELECT name FROM __migrations WHERE name = :name', {
        replacements: { name },
        transaction,
      });
      if (applied.length) continue;
      await db.query(await readFile(new URL(name, folder), 'utf8'), { transaction });
      await db.query('INSERT INTO __migrations (name) VALUES (:name)', {
        replacements: { name },
        transaction,
      });
      console.log(`Migración aplicada: ${name}`);
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await migrate();
  } finally {
    await db.close();
  }
}
