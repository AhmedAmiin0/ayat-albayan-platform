import { counted } from '@ab/core';
import { t } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import { valuesHeadSummary } from './values-summary';

const v = t.settingsValues;

describe('valuesHeadSummary', () => {
  it('is undefined until the counts are known', () => {
    expect(valuesHeadSummary(undefined)).toBeUndefined();
  });

  it('fills the total, modified and public counts', () => {
    const text = valuesHeadSummary({ total: 12, modified: 3, public: 4 });
    expect(text).toContain(counted(v.count, 12));
    expect(text).not.toMatch(/\{(total|modified|public)\}/);
  });
});
