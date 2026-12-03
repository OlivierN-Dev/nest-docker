# Keeping a project up to date

A project created from this template owns its code: there is no `nest-docker`
dependency to upgrade. Two kinds of updates exist, handled differently.

## 1. Dependencies (automatic)

[Renovate](https://docs.renovatebot.com) opens pull requests for new versions of
npm packages, Docker images and CI actions, configured in `renovate.json`:

- every Monday morning, one grouped pull request for minor and patch updates;
- NestJS packages are always updated together;
- each major update gets its own pull request, to review its breaking changes;
- commit messages follow Conventional Commits, so they pass the commit check.

The CI runs on every Renovate pull request: merge when it is green.

**GitHub**: install the [Renovate app](https://github.com/apps/renovate) on the repository.
**GitLab**: run Renovate as a scheduled pipeline, see the
[GitLab runner guide](https://docs.renovatebot.com/modules/platform/gitlab/).

Security: the CI also scans the production image with [Trivy](https://trivy.dev) and
fails on HIGH or CRITICAL vulnerabilities that already have a fix.

## 2. Template improvements (manual)

When the template itself improves (a CI fix, a better Dockerfile...), apply the
changes to your project. The cleanest way is to compare with git:

```bash
# Once: add the template as a second remote
git remote add template https://github.com/<owner>/nest-docker.git

# Each time: fetch it and look at what changed in the infrastructure files
git fetch template
git diff HEAD template/main -- Dockerfile compose*.yaml docker/ config/caddy/ .github/ .gitlab-ci.yml Makefile
```

Then copy what you want, file by file:

```bash
git checkout template/main -- Dockerfile docker/
```

Review the result before committing: these files may contain your own changes.

### What is safe to copy

| Files | Safe to copy as is? |
|---|---|
| `Dockerfile`, `docker/`, `compose*.yaml` | Usually yes, unless you added services |
| `.github/`, `.gitlab-ci.yml`, `renovate.json` | Usually yes, unless you added jobs |
| `config/caddy/Caddyfile` | Check your custom directives first |
| `Makefile`, `docs/` | Yes |
| `config/app.config.ts`, `config/env.config.ts` | No: merge by hand, they hold your settings |
| `src/` | No: it is your application code now |

### New dependencies

If a template update relies on a new package (listed in `TEMPLATE_DEPENDENCIES` at the
top of `docker/node/docker-entrypoint.sh`), install it **before** copying the files:

```bash
make pnpm c="add <package>"
```
