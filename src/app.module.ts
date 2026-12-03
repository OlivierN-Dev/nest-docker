/**
 * Root module
 * ===========
 *
 * Every feature module of the application is registered here.
 * Create a new one with:  make nest c="g resource <name>"
 */

import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

import { appConfig } from '../config/app.config';
import { HealthModule } from './modules/health/health.module';
import { WelcomeModule } from './modules/welcome/welcome.module';

const { rateLimit } = appConfig.security;

@Module({
  imports: [
    // Rate limiting, configured in config/app.config.ts (security.rateLimit).
    ...(rateLimit.enabled
      ? [ThrottlerModule.forRoot([{ ttl: rateLimit.ttlSeconds * 1000, limit: rateLimit.limit }])]
      : []),

    HealthModule,

    // Register your feature modules here, for example:
    // UsersModule,

    // Demo endpoint GET /api (see src/modules/welcome).
    // Imported last on purpose: if you declare your own GET /api, yours wins.
    // To remove it, delete this line and the src/modules/welcome folder.
    ...(appConfig.welcome.enabled ? [WelcomeModule] : []),
  ],
  providers: [
    // Applies the rate limit to every route.
    ...(rateLimit.enabled ? [{ provide: APP_GUARD, useClass: ThrottlerGuard }] : []),
  ],
})
export class AppModule {}
