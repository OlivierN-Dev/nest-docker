/**
 * Smoke test
 * ==========
 *
 * Calls a running API and checks that it answers correctly. Unlike the e2e
 * tests, it goes through the real network stack (Docker, Caddy, Node).
 *
 * Usage:
 *   make smoke                                    through Caddy, from inside Docker
 *   BASE_URL=http://localhost:3000 pnpm smoke     against any URL
 *
 * Exit code is 0 when every check passes and 1 otherwise, so it can gate a CI job.
 */

import { appConfig } from '../config/app.config';

const BASE_URL = (process.env.BASE_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
const WELCOME_PATH = appConfig.http.globalPrefix ? `/${appConfig.http.globalPrefix}` : '/';

interface Check {
  readonly name: string;
  readonly run: () => Promise<void>;
}

const checks: Check[] = [
  {
    name: 'GET /health returns 200 with status "ok"',
    run: async () => {
      const body = await getJson('/health', 200);
      expect(body.status === 'ok', `expected status "ok", got ${JSON.stringify(body.status)}`);
    },
  },
  {
    name: `GET ${WELCOME_PATH} returns the API name and version`,
    run: async () => {
      if (!appConfig.welcome.enabled) {
        return; // Endpoint disabled in config/app.config.ts: nothing to check.
      }
      const body = await getJson(WELCOME_PATH, 200);
      expect(body.name === appConfig.name, `expected name "${appConfig.name}", got ${JSON.stringify(body.name)}`);
      expect(typeof body.version === 'string', 'expected a "version" string');
    },
  },
  {
    name: 'Unknown routes return 404',
    run: async () => {
      const response = await fetch(`${BASE_URL}/this-route-does-not-exist`);
      expect(response.status === 404, `expected HTTP 404, got ${response.status}`);
    },
  },
];

async function main(): Promise<void> {
  console.log(`Smoke testing ${BASE_URL}\n`);

  let failures = 0;

  for (const check of checks) {
    try {
      await check.run();
      console.log(`  PASS  ${check.name}`);
    } catch (error) {
      failures += 1;
      console.log(`  FAIL  ${check.name}`);
      console.log(`        ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  console.log(`\n${checks.length - failures}/${checks.length} checks passed`);
  process.exitCode = failures === 0 ? 0 : 1;
}

/** Fetches a JSON endpoint and fails if the HTTP status is not the expected one. */
async function getJson(path: string, expectedStatus: number): Promise<Record<string, unknown>> {
  const response = await fetch(`${BASE_URL}${path}`);
  expect(response.status === expectedStatus, `expected HTTP ${expectedStatus}, got ${response.status}`);
  return (await response.json()) as Record<string, unknown>;
}

function expect(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

void main();
