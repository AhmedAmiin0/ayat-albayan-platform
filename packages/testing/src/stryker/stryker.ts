interface Options {
  /** The files to mutate, as patterns from the workspace's folder (default LOGIC_FILES). */
  mutate?: readonly string[];
  /** Another vitest config, or `related: false` when that config already names the tests. */
  vitest?: { configFile?: string; related?: boolean };
}

interface MutationConfig {
  mutate: readonly string[];
  vitest: { configFile: string; related: boolean };
  thresholds: { high: number; low: number; break: number };
  [option: string]: unknown;
}

/** What holds no decisions: types, schemas, wiring, barrels and what tests bring along. */
export const NO_LOGIC: readonly string[] = [
  '!src/**/*.{test,test-util,fake,fakes,fixture,fixtures,probe}.ts',
  '!src/**/*-{fake,fakes,fixture,fixtures}.ts',
  '!src/**/*.{types,schemas,routes,keys,builder,module,d,gen}.ts',
  '!src/**/{index,schemas,*-schemas,types,*-types}.ts',
  '!src/**/{test,tests,testing}/**',
];

/** Every source file with decisions in it. */
export const LOGIC_FILES: readonly string[] = ['src/**/*.ts', ...NO_LOGIC];

/**
 * The mutation run (Stryker) of a workspace, `pnpm --filter <workspace> mutation` (docs/57 §7.4).
 * A workspace names its files by pattern; the limit is the same for all.
 */
export function mutationConfig(options: Options = {}): MutationConfig {
  const { mutate = LOGIC_FILES, vitest = {} } = options;
  return {
    testRunner: 'vitest',
    plugins: ['@stryker-mutator/vitest-runner'],
    vitest: { configFile: 'vitest.config.mts', related: true, ...vitest },
    mutate,
    coverageAnalysis: 'perTest',
    // Measured while one run has the machine to itself; the others share it, and a run out of time
    // counts as a mistake noticed.
    timeoutFactor: 3,
    thresholds: { high: 90, low: 80, break: 80 },
    reporters: ['clear-text', 'progress', 'html', 'json'],
    jsonReporter: { fileName: 'reports/mutation/mutation.json' },
    htmlReporter: { fileName: 'reports/mutation/index.html' },
    clearTextReporter: { allowColor: false, logTests: false, reportMutants: true },
    tempDirName: '.stryker-tmp',
    cleanTempDir: 'always',
  };
}
