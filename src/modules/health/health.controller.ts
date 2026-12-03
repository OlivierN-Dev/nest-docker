import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';

import { HealthResponseDto } from './dto/health-response.dto';

@ApiTags('health')
@SkipThrottle() // Docker probes this route every few seconds.
@Controller('health')
export class HealthController {
  /**
   * Liveness check, served at /health (never prefixed, see src/main.ts).
   *
   * Answering at all means the process is up and serving HTTP. Add checks here
   * (database ping...) only if a failure should make Docker restart the container.
   */
  @Get()
  check(): HealthResponseDto {
    return { status: 'ok' };
  }
}
