import { Module } from '@nestjs/common';

import { HealthController } from './health.controller';

/**
 * Liveness endpoint used by the Docker healthcheck.
 * Keep this module: `docker compose up --wait` depends on it.
 */
@Module({
  controllers: [HealthController],
})
export class HealthModule {}
