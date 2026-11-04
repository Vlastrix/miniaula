import { app } from './app.js';
import { config } from './config.js';
import { db } from './db/models.js';
import { migrate } from './db/migrate.js';
import { seed } from './db/seed.js';

await migrate();
if (process.env.SEED_DEMO === 'true') await seed();

const server = app.listen(config.port, '0.0.0.0', () => {
  console.log(`MiniAula API disponible en el puerto ${config.port}.`);
});

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    server.close(async () => {
      await db.close();
      process.exit(0);
    });
  });
}
