import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { NestExpressApplication } from '@nestjs/platform-express';
import compression from 'compression';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { appConfig, type AppConfig } from './config/app.config.js';
import { SocketIoAdapter } from './modules/realtime/socket-io.adapter.js';

const FRONTEND = fileURLToPath(new URL('../../frontend/dist', import.meta.url));

/** Serves the built website, so one service runs the whole system. In development Vite does it. */
function serveFrontend(app: NestExpressApplication) {
  if (!existsSync(FRONTEND)) return;

  // Built files have a hash in their name, so browsers may keep them for good.
  app.use(
    '/assets',
    express.static(`${FRONTEND}/assets`, { immutable: true, maxAge: '1y' }),
    (_request: Request, response: Response) => {
      response.status(404).json({ success: false, message: 'المسار غير موجود' });
    },
  );
  app.use(express.static(FRONTEND));

  // React handles every other page address, such as /login or /t/:qrToken.
  app.use((request: Request, response: Response, next: NextFunction) => {
    const isRead = request.method === 'GET' || request.method === 'HEAD';
    if (isRead && !/^\/api(\/|$)/.test(request.path)) response.sendFile('index.html', { root: FRONTEND });
    else next();
  });
}

/** Everything around the modules. Create the app with bodyParser: false, so it only reads JSON. */
export function setupApp(app: NestExpressApplication) {
  const { clientOrigin, trustProxy } = app.get<AppConfig>(appConfig.KEY);

  app.set('trust proxy', trustProxy);
  app.setGlobalPrefix('api');
  // Product images may come from any https address.
  app.use(
    helmet({
      contentSecurityPolicy: { directives: { imgSrc: ["'self'", 'data:', 'https:'] } },
    }),
  );
  app.use(compression());
  app.enableCors({ origin: clientOrigin });
  app.useBodyParser('json', { limit: '100kb' });
  app.useWebSocketAdapter(new SocketIoAdapter(app, clientOrigin));
  app.enableShutdownHooks();
  serveFrontend(app);
}
