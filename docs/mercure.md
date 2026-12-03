# Real-time updates with Mercure

[Mercure](https://mercure.rocks) pushes updates to browsers in real time over
Server-Sent Events. The hub runs **inside Caddy**: nothing to install.

- The **API publishes** internally to `MERCURE_URL` (`http://caddy/.well-known/mercure`).
- **Browsers subscribe** to `MERCURE_PUBLIC_URL` (`https://localhost/.well-known/mercure`).
- In development, the debug UI lives at https://localhost/.well-known/mercure/debug/.

The template uses **Mercure 1.0**. Tokens follow RFC 9068: a `typ: at+jwt` header,
mandatory `iss`, `aud` and `exp` claims, and permissions in `authorization_details`.
The hub configuration lives in `config/caddy/Caddyfile`.

## Publishing from NestJS

```bash
make pnpm c="add jose"
```

```ts
// src/modules/mercure/mercure.publisher.ts
import { Injectable } from '@nestjs/common';
import { SignJWT } from 'jose';
import { randomUUID } from 'node:crypto';

@Injectable()
export class MercurePublisher {
  private readonly hubUrl = process.env.MERCURE_URL!;
  private readonly audience = process.env.MERCURE_PUBLIC_URL!;
  private readonly issuer = process.env.MERCURE_ISSUER!;
  private readonly secret = new TextEncoder().encode(process.env.MERCURE_JWT_SECRET!);

  async publish(topic: string, data: unknown, options: { private?: boolean } = {}): Promise<void> {
    const body = new URLSearchParams({ topic, data: JSON.stringify(data) });
    if (options.private) {
      body.set('private', 'on');
    }

    const response = await fetch(this.hubUrl, {
      method: 'POST',
      headers: { Authorization: `Bearer ${await this.createPublisherToken()}` },
      body,
    });

    if (!response.ok) {
      throw new Error(`Mercure publish failed (${response.status}): ${await response.text()}`);
    }
  }

  /** Short-lived token (1 minute) allowed to publish on every topic. */
  private createPublisherToken(): Promise<string> {
    return new SignJWT({
      client_id: this.issuer,
      authorization_details: [
        {
          type: 'https://mercure.rocks/authorization-detail',
          actions: ['publish'],
          topics: [{ match: '*' }],
        },
      ],
    })
      .setProtectedHeader({ alg: 'HS256', typ: 'at+jwt' })
      .setIssuer(this.issuer)
      .setSubject(this.issuer)
      .setAudience(this.audience)
      .setIssuedAt()
      .setExpirationTime('1m')
      .setJti(randomUUID())
      .sign(this.secret);
  }
}
```

Usage in any service:

```ts
await this.mercure.publish('https://example.com/projects/42', { status: 'ACTIVE' });
```

## Subscribing from the browser

```js
const url = new URL('https://localhost/.well-known/mercure');
url.searchParams.append('topic', 'https://example.com/projects/42');

const events = new EventSource(url);
events.onmessage = (event) => console.log(JSON.parse(event.data));
```

**Public** updates are received without a token (`anonymous` is enabled).
**Private** updates require a subscriber token, usually sent in the
`__Secure-mercure_access_token` cookie.

## In production

- Change `CADDY_MERCURE_JWT_SECRET` (`openssl rand -base64 32`).
- Set `MERCURE_ISSUER` to your application URL.
- If the frontend lives on another domain: `MERCURE_EXTRA_DIRECTIVES="cors_origins https://app.example.com"`.
- The `playground` debug UI is only enabled in development.

Full documentation: https://mercure.rocks/docs
