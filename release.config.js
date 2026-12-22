/**
 * Creates a version from the commits merged into master: a tag and its notes on GitHub, without
 * commits. RELEASE_PREVIEW leaves out GitHub (scripts/release-preview.sh).
 */
const preset = 'conventionalcommits';

export default {
  branches: ['master'],
  // The first tags have no "v" prefix.
  tagFormat: '${version}',
  plugins: [
    [
      '@semantic-release/commit-analyzer',
      {
        preset,
        releaseRules: [
          // Until 1.0.0 an incompatible change raises the minor number. Remove this rule to reach 1.0.0.
          { breaking: true, release: 'minor' },
          { type: 'revert', release: 'patch' },
        ],
      },
    ],
    ['@semantic-release/release-notes-generator', { preset }],
    ...(process.env.RELEASE_PREVIEW
      ? []
      : [['@semantic-release/github', { successComment: false, failComment: false, releasedLabels: false }]]),
  ],
};
