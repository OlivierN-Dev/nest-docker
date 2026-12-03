/**
 * Commit message rules
 * ====================
 *
 * Conventional Commits, checked in CI on every pull/merge request, and locally
 * by the commit-msg hook in .githooks/ (enable it with `make hooks`).
 *
 * semantic-release reads the same format to compute each new version:
 * see docs/releases.md.
 */

module.exports = {
  extends: ['@commitlint/config-conventional'],

  rules: {
    // Allow long lines in the body (URLs, stack traces); the header stays limited to 100 characters.
    'body-max-line-length': [0],
    'footer-max-line-length': [0],
  },
};
