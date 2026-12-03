/**
 * Application entry point
 * =======================
 *
 * Creates the NestJS application and starts the HTTP server.
 *
 * This file is the stable foundation of the project: everyday settings live in
 * `config/`. Only edit this file for specific needs, such as registering
 * another global pipe, filter or interceptor.
 */

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { type NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';

import { appConfig, areApiDocsEnabled } from '../config/app.config';
import { env } from '../config/env.config';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { packageVersion } from './common/utils/package-version';
import { createValidationPipe } from './common/validation/validation.pipe';

/** Routes served without the global prefix. The Docker healthcheck relies on /health. */
const UNPREFIXED_ROUTES = ['health'];

/**
 * Applies the HTTP configuration to an application instance.
 *
 * Kept separate from `bootstrap()` so end-to-end tests build the app exactly
 * like production does (see test/app.e2e-spec.ts).
 */
export function configureApp(app: NestExpressApplication): void {
  const { globalPrefix, trustProxy } = appConfig.http;

  if (globalPrefix) {
    app.setGlobalPrefix(globalPrefix, { exclude: UNPREFIXED_ROUTES });
  }

  // Read the client IP and protocol from Caddy's X-Forwarded-* headers.
  // Rate limiting relies on it to count requests per real client.
  app.set('trust proxy', trustProxy);

  if (appConfig.security.helmet) {
    // Swagger UI needs inline scripts: relax the Content-Security-Policy only while it is served.
    const docsServed = areApiDocsEnabled(env.NODE_ENV);
    app.use(helmet({ contentSecurityPolicy: docsServed ? false : undefined }));
  }

  const corsOrigins = env.CORS_ORIGINS ?? appConfig.cors.origins;
  if (corsOrigins.length > 0) {
    app.enableCors({ origin: [...corsOrigins], credentials: appConfig.cors.credentials });
  }

  // Check every incoming body, query and param against its DTO.
  app.useGlobalPipes(createValidationPipe());

  // Every error leaves the API in the same JSON format.
  app.useGlobalFilters(new AllExceptionsFilter());

  // Close connections cleanly when Docker stops the container (SIGTERM).
  app.enableShutdownHooks();
}

/**
 * Serves Swagger UI, generated from the controllers and DTOs.
 * Returns the docs path, or null when the docs are disabled.
 */
function setupApiDocs(app: NestExpressApplication): string | null {
  if (!areApiDocsEnabled(env.NODE_ENV)) {
    return null;
  }

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle(appConfig.name)
      .setDescription(appConfig.docs.description)
      .setVersion(packageVersion)
      .addBearerAuth()
      .build(),
  );

  const path = [appConfig.http.globalPrefix, appConfig.docs.path].filter(Boolean).join('/');
  SwaggerModule.setup(path, app, document);

  return path;
}

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  configureApp(app);
  const docsPath = setupApiDocs(app);

  const port = env.PORT ?? appConfig.http.defaultPort;
  await app.listen(port);

  const logger = new Logger('Bootstrap');
  const prefix = appConfig.http.globalPrefix ? `/${appConfig.http.globalPrefix}` : '/';
  logger.log(`${appConfig.name} is listening on port ${port}, routes under ${prefix}`);
  if (docsPath) {
    logger.log(`API docs available at /${docsPath}`);
  }
}

// Start the server only when this file is run directly, not when a test imports it.
if (require.main === module) {
  void bootstrap();
}
