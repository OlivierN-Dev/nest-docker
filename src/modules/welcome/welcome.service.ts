import { Injectable } from '@nestjs/common';

import { appConfig } from '../../../config/app.config';
import { env } from '../../../config/env.config';
import { packageVersion } from '../../common/utils/package-version';
import { type WelcomeDetailsDto, type WelcomeResponseDto } from './dto/welcome-response.dto';

@Injectable()
export class WelcomeService {
  getWelcome(): WelcomeResponseDto {
    const response: WelcomeResponseDto = {
      name: appConfig.name,
      version: packageVersion,
      status: 'ok',
    };

    const isProduction = env.NODE_ENV === 'production';
    if (isProduction && !appConfig.welcome.exposeDetailsInProduction) {
      return response;
    }

    return { ...response, details: this.buildDetails() };
  }

  private buildDetails(): WelcomeDetailsDto {
    const { globalPrefix } = appConfig.http;
    const docsEnabled = appConfig.docs.enabled;

    return {
      environment: env.NODE_ENV,
      node: process.version,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      links: {
        documentation: appConfig.welcome.documentationUrl,
        apiDocs: docsEnabled ? `/${[globalPrefix, appConfig.docs.path].filter(Boolean).join('/')}` : null,
        health: '/health',
        mercure: env.MERCURE_PUBLIC_URL ?? null,
      },
    };
  }
}
