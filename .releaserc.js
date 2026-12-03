/**
 * semantic-release configuration
 * ==============================
 *
 * On every push to main, semantic-release reads the commit messages since the
 * last release (Conventional Commits) and decides the next version:
 *
 *   fix: ...                          -> patch  1.2.3 -> 1.2.4
 *   feat: ...                         -> minor  1.2.3 -> 1.3.0
 *   feat!: ... / BREAKING CHANGE: ... -> major  1.2.3 -> 2.0.0
 *   chore:, docs:, test:, ...         -> no release
 *
 * It then updates CHANGELOG.md and the version in package.json (which GET /api
 * returns), commits them, tags the release and publishes release notes on
 * GitHub or GitLab, depending on which CI runs it.
 *
 * See docs/releases.md.
 */

const isGitLab = Boolean(process.env.GITLAB_CI);

module.exports = {
  branches: ['main'],

  plugins: [
    // Decide the next version from the commits.
    '@semantic-release/commit-analyzer',

    // Write the release notes.
    '@semantic-release/release-notes-generator',

    // Prepend the notes to CHANGELOG.md.
    ['@semantic-release/changelog', { changelogFile: 'CHANGELOG.md' }],

    // Bump "version" in package.json. The package is never published to npm.
    ['@semantic-release/npm', { npmPublish: false }],

    // Commit the updated files. "[skip ci]" prevents an infinite release loop.
    [
      '@semantic-release/git',
      {
        assets: ['CHANGELOG.md', 'package.json'],
        message: 'chore(release): ${nextRelease.version} [skip ci]\n\n${nextRelease.notes}',
      },
    ],

    // Create the release page on the hosting platform.
    isGitLab ? '@semantic-release/gitlab' : '@semantic-release/github',
  ],
};
