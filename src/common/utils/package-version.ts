import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Version from package.json, kept up to date by semantic-release. Read once at startup. */
export const packageVersion: string = readPackageVersion();

function readPackageVersion(): string {
  try {
    const packageJson = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8')) as {
      version?: string;
    };
    return packageJson.version ?? '0.0.0';
  } catch {
    return '0.0.0';
  }
}
