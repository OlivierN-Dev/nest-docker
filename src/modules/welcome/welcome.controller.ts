import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { WelcomeResponseDto } from './dto/welcome-response.dto';
import { WelcomeService } from './welcome.service';

@ApiTags('welcome')
@Controller()
export class WelcomeController {
  constructor(private readonly welcomeService: WelcomeService) {}

  /**
   * API identity: name, version and status.
   * Served at /api, or the root of whatever prefix is set in config/app.config.ts.
   */
  @Get()
  getWelcome(): WelcomeResponseDto {
    return this.welcomeService.getWelcome();
  }
}
