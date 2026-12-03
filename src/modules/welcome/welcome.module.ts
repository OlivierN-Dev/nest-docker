import { Module } from '@nestjs/common';

import { WelcomeController } from './welcome.controller';
import { WelcomeService } from './welcome.service';

/**
 * Welcome endpoint: GET /api returns the API name and version.
 *
 * Also a reference for how a feature module is organized:
 *   module      wires the pieces together
 *   controller  handles HTTP, delegates to the service
 *   service     holds the logic, knows nothing about HTTP
 *   dto/        shapes of the data going in and out
 *
 * Safe to delete: remove this folder and its line in src/app.module.ts.
 */
@Module({
  controllers: [WelcomeController],
  providers: [WelcomeService],
})
export class WelcomeModule {}
