import { execFile } from 'node:child_process';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type { Socket } from 'socket.io-client';
import { PrismaService } from '../../src/database/prisma.service.js';

const MIGRATIONS = new URL('../../prisma/migrations/', import.meta.url);
const SEED = fileURLToPath(new URL('../../prisma/seed.ts', import.meta.url));
const SEED_PASSWORD = 'test-password';
const run = promisify(execFile);

interface RequestOptions {
  token?: string;
  body?: unknown;
}

// Tests read many response shapes, so the data is not typed here.
interface ApiResponse {
  status: number;
  success: boolean;
  message?: string;
  data?: any;
}

/** Waits for the next event of a live connection and returns its data. */
export const nextEvent = (socket: Socket, event: string) =>
  new Promise<unknown>((resolve) => socket.once(event, resolve));

async function applyMigrations(db: PGlite) {
  const entries = await readdir(MIGRATIONS, { withFileTypes: true });
  const folders = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  for (const folder of folders.sort()) {
    await db.exec(await readFile(new URL(`${folder}/migration.sql`, MIGRATIONS), 'utf8'));
  }
}

/**
 * Starts the app on an in-memory PostgreSQL with the real migrations and seed.
 * These variables win over .env, so tests never touch the Neon database.
 */
export async function startTestServer() {
  const db = await PGlite.create();
  await applyMigrations(db);
  const dbServer = new PGLiteSocketServer({ db, port: 0, host: '127.0.0.1', maxConnections: 20 });
  await dbServer.start();

  Object.assign(process.env, {
    DATABASE_URL: `postgresql://postgres@${dbServer.getServerConn()}/postgres?sslmode=disable`,
    JWT_SECRET: 'test-secret-test-secret-test-secret',
    CLIENT_ORIGIN: 'http://localhost:5173',
    SEED_PASSWORD,
  });
  const seed = () => run(process.execPath, ['--import', 'tsx', SEED]);
  await seed();

  // Imported late, because the configuration reads the variables above.
  const { AppModule } = await import('../../src/app.module.js');
  const { setupApp } = await import('../../src/app.setup.js');
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = module.createNestApplication<NestExpressApplication>({ bodyParser: false });
  setupApp(app);
  await app.listen(0, '127.0.0.1');
  const url = await app.getUrl();

  async function request(
    method: string,
    path: string,
    { token, body }: RequestOptions = {},
  ): Promise<ApiResponse> {
    const response = await fetch(`${url}/api${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, ...(await response.json()) };
  }

  async function login(username: string): Promise<string> {
    const body = { username, password: SEED_PASSWORD };
    return (await request('POST', '/auth/login', { body })).data.token;
  }

  async function stop() {
    await app.close();
    await dbServer.stop();
    await db.close();
  }

  return { url, request, login, seed, prisma: app.get(PrismaService), stop };
}

export type TestServer = Awaited<ReturnType<typeof startTestServer>>;
