/** Body of GET /api. */
export class WelcomeResponseDto {
  /** Application name, from config/app.config.ts. */
  readonly name!: string;

  /** Current release, from package.json. */
  readonly version!: string;

  readonly status!: 'ok';

  /** Runtime information. Omitted in production unless enabled in the config. */
  readonly details?: WelcomeDetailsDto;
}

export class WelcomeDetailsDto {
  readonly environment!: string;

  /** Node.js version running the API, e.g. "v22.12.0". */
  readonly node!: string;

  /** Seconds since the process started. */
  readonly uptimeSeconds!: number;

  /** Server time, ISO 8601. */
  readonly timestamp!: string;

  readonly links!: WelcomeLinksDto;
}

export class WelcomeLinksDto {
  /** Framework documentation. */
  readonly documentation!: string;

  /** Interactive API docs (Swagger UI), or null when disabled. */
  readonly apiDocs!: string | null;

  readonly health!: string;

  /** Public Mercure hub URL, or null when Mercure is not configured. */
  readonly mercure!: string | null;
}
