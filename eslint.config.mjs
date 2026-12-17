import oclif from 'eslint-config-oclif';

const disabledPrefixes = [
  '@stylistic/',
  'perfectionist/',
  'unicorn/',
  'n/',
  'jsdoc/',
  'import-x/',
];
const disabledRules = [
  'no-console',
  'no-await-in-loop',
  'max-params',
  'object-shorthand',
  'arrow-body-style',
  'require-unicode-regexp',
  '@eslint-community/eslint-comments/require-description',
  '@typescript-eslint/array-type',
  '@typescript-eslint/no-require-imports',
  '@typescript-eslint/no-restricted-types',
  '@typescript-eslint/prefer-nullish-coalescing',
  '@typescript-eslint/promise-function-async',
  '@typescript-eslint/no-explicit-any',
  '@typescript-eslint/no-unsafe-argument',
  '@typescript-eslint/no-unsafe-assignment',
  '@typescript-eslint/no-unsafe-call',
  '@typescript-eslint/no-unsafe-member-access',
  '@typescript-eslint/no-unsafe-return',
];

const configuredRules = oclif.flatMap(config => Object.keys(config.rules ?? {}));
const rulesToDisable = [
  ...disabledRules,
  ...configuredRules.filter(rule =>
    disabledPrefixes.some(prefix => rule.startsWith(prefix)),
  ),
];

export default [
  { ignores: ['lib/**', 'oclif.manifest.json'] },
  ...oclif,
  { rules: Object.fromEntries(rulesToDisable.map(rule => [rule, 'off'])) },
];
