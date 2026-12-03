import { appConfig } from '../../../config/app.config';
import { env } from '../../../config/env.config';
import { WelcomeService } from './welcome.service';

describe('WelcomeService', () => {
  let service: WelcomeService;

  beforeEach(() => {
    service = new WelcomeService();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns the application name, version and status', () => {
    const response = service.getWelcome();

    expect(response.name).toBe(appConfig.name);
    expect(response.version).toEqual(expect.any(String));
    expect(response.status).toBe('ok');
  });

  it('includes runtime details outside production', () => {
    jest.replaceProperty(env, 'NODE_ENV', 'development');

    expect(service.getWelcome().details).toMatchObject({
      environment: 'development',
      node: process.version,
    });
  });

  it('follows the config to decide whether production exposes details', () => {
    jest.replaceProperty(env, 'NODE_ENV', 'production');

    const hasDetails = service.getWelcome().details !== undefined;

    expect(hasDetails).toBe(appConfig.welcome.exposeDetailsInProduction);
  });
});
