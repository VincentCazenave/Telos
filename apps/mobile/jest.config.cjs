/** Tests des services de l'app (jest-preset-angular, jsdom). */
module.exports = {
  preset: 'jest-preset-angular',
  setupFilesAfterEnv: ['<rootDir>/setup-jest.ts'],
  testMatch: ['<rootDir>/src/**/*.spec.ts'],
  transform: {
    '^.+\\.(ts|mjs|js|html)$': [
      'jest-preset-angular',
      { tsconfig: '<rootDir>/tsconfig.spec.json', stringifyContentPathRegex: '\\.(html|svg)$' },
    ],
  },
  // ionicons n'exporte ses composants qu'en ESM (« import ») : on pointe Jest sur le fichier.
  moduleNameMapper: {
    '^ionicons/components/(.*)$': '<rootDir>/../../node_modules/ionicons/components/$1',
  },
  transformIgnorePatterns: ['node_modules/(?!.*\\.mjs$|@ionic|ionicons|@stencil|@capacitor)'],
};
