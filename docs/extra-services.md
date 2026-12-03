# Optional services

Optional services use Docker Compose **profiles**: they only start when you ask for them.

| Profile | Service | Access |
|---|---|---|
| `redis` | Redis 8 | `redis://redis:6379` from the API, `localhost:6379` in development |
| `mailer` | Mailpit (development only) | SMTP `smtp://mailpit:1025`, web UI http://localhost:8025 |

```bash
docker compose --profile redis up --wait
docker compose --profile redis --profile mailer up --wait
make up-all   # every profile
```

To enable a profile permanently, add it to `.env`:

```bash
COMPOSE_PROFILES=redis,mailer
```

## Redis with BullMQ (job queues)

```bash
make pnpm c="add @nestjs/bullmq bullmq"
```

```ts
// src/app.module.ts
BullModule.forRoot({ connection: { url: process.env.REDIS_URL } }),
```

## Emails with Mailpit

The API receives `MAILER_URL=smtp://mailpit:1025`. Every email sent in development
is captured, none actually leaves: read them at http://localhost:8025.

```bash
make pnpm c="add nodemailer"
make pnpm c="add -D @types/nodemailer"
```

```ts
const transport = nodemailer.createTransport(process.env.MAILER_URL);
```

## Adding another service

Declare it in `compose.yaml`, with a healthcheck so `--wait` waits for it, and a
profile if it is optional. Example with RabbitMQ:

```yaml
  rabbitmq:
    image: rabbitmq:4-management-alpine
    profiles: [rabbitmq]
    healthcheck:
      test: ["CMD", "rabbitmq-diagnostics", "-q", "ping"]
      interval: 10s
      timeout: 5s
      retries: 10
    volumes:
      - rabbitmq_data:/var/lib/rabbitmq
```

Remember to declare `rabbitmq_data` under the top-level `volumes:` key.
