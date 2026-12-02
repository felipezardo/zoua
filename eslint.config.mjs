// ESLint (flat config). O projeto usa scripts clássicos que compartilham funções globais (sem bundler),
// por isso as regras de variável global não declarada ficam desligadas; o resto segue o recomendado.
import js from '@eslint/js';

export default [
  js.configs.recommended,
  {
    files: ['js/**/*.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'script', globals: { window: 'readonly', document: 'readonly', localStorage: 'readonly', navigator: 'readonly', crypto: 'readonly', indexedDB: 'readonly', firebase: 'readonly', console: 'readonly' } },
    rules: { 'no-undef': 'off', 'no-unused-vars': 'off', 'no-empty': ['warn', { allowEmptyCatch: true }], eqeqeq: ['warn', 'smart'], 'no-var': 'off' },
  },
];
