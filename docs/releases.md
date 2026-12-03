# Versioning and releases

Versions are computed automatically by [semantic-release](https://semantic-release.gitbook.io)
from commit messages. Nobody edits the version number by hand.

## How it works

On every push to `main`, once the tests pass, the CI:

1. reads the commits since the last release;
2. decides the next version from their type;
3. updates `CHANGELOG.md` and `version` in `package.json`;
4. commits both files and creates a `vX.Y.Z` git tag;
5. publishes the release notes on GitHub or GitLab;
6. builds the production images and pushes them to the registry, tagged with the
   version and `latest`: `<registry>/api:1.4.0` and `<registry>/caddy:1.4.0`.

`GET /api` returns the version from `package.json`, so the API always reports the
release it was built from.

The configuration lives in `.releaserc.js`.

## Writing commits

Commits follow [Conventional Commits](https://www.conventionalcommits.org):

| Commit | Release | Example |
|---|---|---|
| `fix: ...` | patch: 1.2.3 to 1.2.4 | `fix: return 404 for unknown project` |
| `feat: ...` | minor: 1.2.3 to 1.3.0 | `feat: add project archiving` |
| `feat!: ...` or a `BREAKING CHANGE:` footer | major: 1.2.3 to 2.0.0 | `feat!: rename /projects to /workspaces` |
| `chore:`, `docs:`, `test:`, `refactor:`, `ci:`... | none | `docs: explain Mercure tokens` |

A scope is optional: `feat(auth): add refresh tokens`.

## How the format is enforced

Two checks, using the same rules (`commitlint.config.cjs`):

| Where | When | Tool |
|---|---|---|
| Your machine | on `git commit`, before the commit is created | `.githooks/commit-msg`, plain shell, no Node.js needed |
| CI | on every pull request (GitHub) or merge request (GitLab) | commitlint, the complete check |

Enable the local hook once per clone (`make start` does it too):

```bash
make hooks
```

A rejected commit explains what is wrong:

```
Commit rejected: the description must start with a lowercase letter.

  Your message:  feat: Add project archiving
```

In an emergency, skip the local check once with `git commit --no-verify`.
The CI still checks the pull request.

## GitHub setup

Nothing to configure: the `release` job in `.github/workflows/ci.yml` uses the
built-in `GITHUB_TOKEN`. Images go to the GitHub Container Registry,
`ghcr.io/<owner>/<repo>/api` and `.../caddy`, visible under the repository's **Packages**.

If `main` is a protected branch that requires pull requests, the release commit
cannot be pushed with `GITHUB_TOKEN`. Either allow GitHub Actions to bypass the
rule, or use a fine-grained personal access token stored as a secret.

## GitLab setup

1. Create a **project access token** with the `api` and `write_repository` scopes
   (Settings, Access tokens).
2. Store it as a masked CI/CD variable named `GITLAB_TOKEN` (Settings, CI/CD, Variables).
3. The runner must use the Docker executor in privileged mode, since the test job
   runs Docker-in-Docker.

`.gitlab-ci.yml` runs the same checks as GitHub, then the `release` job on the default
branch, then the `images` job, which pushes to the project's container registry
(`$CI_REGISTRY_IMAGE/api` and `.../caddy`). The registry must be enabled for the project.

## Before the first release

The first run of the template generates `package.json`. Commit it, push to `main`,
and the first release is created from your commit history.

To preview the next version without publishing anything:

```bash
npx -p semantic-release@24 -p @semantic-release/changelog@6 -p @semantic-release/git@10 \
  semantic-release --dry-run --no-ci
```
