import { describe, expect, it } from 'vitest';
import { LOGIC_FILES, mutationConfig } from '../stryker';

describe('mutationConfig', () => {
  it('holds every workspace to a score of 80 with its own vitest setup', () => {
    expect(mutationConfig()).toMatchObject({
      testRunner: 'vitest',
      vitest: { configFile: 'vitest.config.mts', related: true },
      coverageAnalysis: 'perTest',
      thresholds: { high: 90, low: 80, break: 80 },
      mutate: LOGIC_FILES,
    });
  });

  it('waits three times the first run: that one had the machine to itself', () => {
    expect(mutationConfig().timeoutFactor).toBe(3);
  });

  it('takes a workspace own files and setup, never another limit', () => {
    const own = mutationConfig({
      mutate: ['src/pay/*.ts'],
      vitest: { configFile: 'vitest.mutation.config.mts', related: false },
    });
    expect(own.mutate).toEqual(['src/pay/*.ts']);
    expect(own.vitest).toEqual({ configFile: 'vitest.mutation.config.mts', related: false });
    expect(own.thresholds.break).toBe(80);
  });
});
