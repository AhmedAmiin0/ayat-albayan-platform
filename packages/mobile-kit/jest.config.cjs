// The timing benchmarks run alone afterwards (jest.bench.config.cjs), away from the parallel pool.
module.exports = {
  ...require('@ab/testing/jest'),
  setupFiles: require('./jest.cjs').setupFiles,
  testPathIgnorePatterns: ['/node_modules/', '-benchmark\\.test\\.'],
};
