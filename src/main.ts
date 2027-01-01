import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { setupApp } from './app.setup.js';
import { appConfig, type AppConfig } from './config/app.config.js';

const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });
setupApp(app);

const { port } = app.get<AppConfig>(appConfig.KEY);
await app.listen(port);
Logger.log(`Server running on http://localhost:${port}`, 'Main');
