import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard.js';
import { RolesGuard } from './common/guards/roles.guard.js';
import { ResponseInterceptor } from './common/interceptors/response.interceptor.js';
import { AppValidationPipe } from './common/pipes/app-validation.pipe.js';
import { appConfig } from './config/app.config.js';
import { PrismaModule } from './database/prisma.module.js';
import { AddOnsModule } from './modules/add-ons/add-ons.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { CategoriesModule } from './modules/categories/categories.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { MenuModule } from './modules/menu/menu.module.js';
import { OrdersModule } from './modules/orders/orders.module.js';
import { ProductsModule } from './modules/products/products.module.js';
import { RealtimeModule } from './modules/realtime/realtime.module.js';
import { SessionsModule } from './modules/sessions/sessions.module.js';
import { TablesModule } from './modules/tables/tables.module.js';
import { UsersModule } from './modules/users/users.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [appConfig] }),
    PrismaModule,
    AuthModule,
    UsersModule,
    MenuModule,
    CategoriesModule,
    ProductsModule,
    AddOnsModule,
    TablesModule,
    SessionsModule,
    OrdersModule,
    RealtimeModule,
    HealthModule,
  ],
  providers: [
    // The order matters: the user is known before the role is checked.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_PIPE, useClass: AppValidationPipe },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
