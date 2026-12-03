/**
 * End-to-end tests: boot the whole application in memory and call it over HTTP.
 * Run with: make test-e2e
 */

import { type NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { appConfig } from '../config/app.config';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/main';
import { type WelcomeResponseDto } from '../src/modules/welcome/dto/welcome-response.dto';

const welcomePath = appConfig.http.globalPrefix ? `/${appConfig.http.globalPrefix}` : '/';

describe('Application (e2e)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health answers without the global prefix', () => {
    return request(app.getHttpServer()).get('/health').expect(200).expect({ status: 'ok' });
  });

  (appConfig.welcome.enabled ? it : it.skip)(`GET ${welcomePath} returns the API identity`, async () => {
    const response = await request(app.getHttpServer()).get(welcomePath).expect(200);
    const body = response.body as WelcomeResponseDto;

    expect(body).toMatchObject({ name: appConfig.name, status: 'ok' });
    expect(body.version).toEqual(expect.any(String));
  });

  it('unknown routes return 404', () => {
    return request(app.getHttpServer()).get('/this-route-does-not-exist').expect(404);
  });
});
