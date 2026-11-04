import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { z } from 'zod';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true });
dotenv.config({ quiet: true });

function secret(name) {
  return process.env[`${name}_FILE`]
    ? readFileSync(process.env[`${name}_FILE`], 'utf8').trim()
    : process.env[name];
}

const schema = z.object({
  port: z.coerce.number().int().positive().default(3000),
  databaseUrl: z.string().min(1),
  jwtSecret: z.string().min(32),
  jwtExpiresIn: z.string().default('2h'),
  frontendOrigin: z.string().default('http://localhost:8080'),
});

const password = secret('DB_PASSWORD');
export const config = schema.parse({
  port: process.env.PORT,
  databaseUrl:
    process.env.DATABASE_URL ||
    (password
      ? `postgres://${encodeURIComponent(process.env.DB_USER || 'miniaula')}:${encodeURIComponent(password)}@${process.env.DB_HOST || 'db'}:5432/${process.env.DB_NAME || 'miniaula'}`
      : undefined),
  jwtSecret: secret('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN,
  frontendOrigin: process.env.FRONTEND_ORIGIN,
});
