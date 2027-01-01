import type { NestExpressApplication } from '@nestjs/platform-express';
import compression from 'compression';
import helmet from 'helmet';
import { appConfig, type AppConfig } from './config/app.config.js';
import { SocketIoAdapter } from './modules/realtime/socket-io.adapter.js';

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
}
