export default [
  {
    files: ['site/js/*.js', 'src/*.js'],
    ignores: ['site/js/cena.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'module' },
    rules: {
      'no-var': 'error',
      'prefer-const': ['error', { destructuring: 'all' }],
      'prefer-arrow-callback': 'error',
      'object-shorthand': 'error',
      'prefer-template': 'error',
      'no-unused-vars': 'error',
      eqeqeq: 'error'
    }
  }
];
