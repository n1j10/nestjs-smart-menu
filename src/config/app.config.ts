import { registerAs, type ConfigType } from '@nestjs/config';
import { validateEnv } from './env.validation.js';

/** Inject with @Inject(appConfig.KEY) and the type AppConfig. */
export const appConfig = registerAs('app', () => {
  const env = validateEnv(process.env);
  return {
    databaseUrl: env.DATABASE_URL,
    port: env.PORT,
    clientOrigin: new URL(env.CLIENT_ORIGIN).origin,
    trustProxy: env.TRUST_PROXY,
    jwtSecret: env.JWT_SECRET,
  };
});

export type AppConfig = ConfigType<typeof appConfig>;
