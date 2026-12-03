# Debugging

In development, NestJS runs with the Node inspector open on port **9229**,
published on `127.0.0.1` only, never exposed to the network.

## VS Code

1. Open the project in VS Code.
2. **Run and Debug** panel, then **Attach to NestJS (Docker)** (provided in `.vscode/launch.json`).
3. Set a breakpoint in `src/`, call the route: execution stops there.

Thanks to `"restart": true`, VS Code reattaches automatically after every hot reload.

## Chrome DevTools

Open `chrome://inspect`, click **Configure**, add `localhost:9229`, then click
**inspect** under the target that appears.

## WebStorm / IntelliJ

**Run, Edit Configurations, +, Attach to Node.js/Chrome**, host `localhost`,
port `9229`, and map the project folder to `/app`.

## Logs

```bash
make logs                                   # every service
docker compose logs -f api                  # the API only
GLOBAL_OPTIONS=debug docker compose up --wait   # verbose Caddy
```

## Dev Container

With the VS Code **Dev Containers** extension, run **Reopen in Container**.
VS Code then runs inside the `api` container, with Node, pnpm and the extensions
already installed. Nothing but Docker is needed on your machine.
