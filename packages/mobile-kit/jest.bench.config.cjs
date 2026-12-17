// docs/73 phone budget: run in band so a measure is not the other workers' load.
module.exports = {
  ...require('./jest.config.cjs'),
  testPathIgnorePatterns: ['/node_modules/'],
  testMatch: ['**/*-benchmark.test.ts?(x)'],
};
