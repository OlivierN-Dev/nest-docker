# Using an existing NestJS project

The entry point only generates a project when there is no `package.json`.
With an existing project, it just installs the dependencies.

1. Copy these files from the template into your project root:

   ```
   Dockerfile
   compose.yaml  compose.override.yaml  compose.prod.yaml
   docker/
   config/caddy/
   .dockerignore
   Makefile
   .devcontainer/  .vscode/  .github/  .gitlab-ci.yml  .releaserc.js   (optional)
   ```

2. Make sure the project uses **pnpm** (a `pnpm-lock.yaml` exists). Otherwise,
   convert the existing lockfile, then delete the old one:

   ```bash
   docker compose run --rm api pnpm import
   rm -rf node_modules package-lock.json yarn.lock
   ```

3. Make sure `main.ts` listens on the `PORT` variable:

   ```ts
   await app.listen(process.env.PORT ?? 3000);
   ```

4. Expose a `GET /health` route answering with a status below 500, or point the
   healthcheck to another route:

   ```yaml
   # compose.yaml, api service
   environment:
     HEALTHCHECK_PATH: /status
   ```

5. If your build output is not `dist/src/main.js` (it is `dist/main.js` when nothing
   lives outside `src/`), update the last line of the `Dockerfile`.

6. Start:

   ```bash
   docker compose build --pull && docker compose up --wait
   ```

You can also copy `config/app.config.ts` and the starter files in `src/` to get the
same structure as a freshly generated project.
