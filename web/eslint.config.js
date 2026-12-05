import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import stylistic from '@stylistic/eslint-plugin'

export default [
  {
    ignores: ['dist', 'public', 'src/engine/chess.js', 'src/data/openings.js'],
  },
  js.configs.recommended,
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.worker },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { 'react-hooks': reactHooks, '@stylistic': stylistic },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // The code ignores storage and engine errors on purpose (try {} catch {}).
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-unused-vars': ['error', { caughtErrors: 'none' }],
      // A blank line around every function, multi-line declaration and multi-line call.
      '@stylistic/padding-line-between-statements': [
        'error',
        {
          blankLine: 'always',
          prev: '*',
          next: [
            'function',
            'multiline-const',
            'multiline-let',
            'multiline-expression',
          ],
        },
        {
          blankLine: 'always',
          prev: [
            'function',
            'multiline-const',
            'multiline-let',
            'multiline-expression',
          ],
          next: '*',
        },
      ],
    },
  },
  {
    files: ['vite.config.js', 'eslint.config.js'],
    languageOptions: { globals: globals.node },
  },
]
