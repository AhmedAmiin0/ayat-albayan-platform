import { describe, expect, it } from 'vitest';
import { durationOptions, packagePatch, PACKAGE_OPTIONS } from './package-steps.helpers';

describe('durationOptions', () => {
  it('weekly offers 90 minutes too; the rest offer 30, 45 and 60', () => {
    expect(durationOptions('weekly').map((o) => o.value)).toEqual(['30', '45', '60', '90']);
    expect(durationOptions('premium').map((o) => o.value)).toEqual(['30', '45', '60']);
    expect(durationOptions('custom').map((o) => o.value)).toEqual(['30', '45', '60']);
  });
});

describe('packagePatch', () => {
  it('picking weekly opens on 90 minutes', () => {
    expect(packagePatch('weekly', 45)).toEqual({ pkg: 'weekly', duration: 90 });
  });

  it('leaving weekly at 90 falls back to 45; any other length is kept', () => {
    expect(packagePatch('standard', 90)).toEqual({ pkg: 'standard', duration: 45 });
    expect(packagePatch('custom', 30)).toEqual({ pkg: 'custom', duration: 30 });
  });
});

describe('PACKAGE_OPTIONS', () => {
  it('lists the packages from once a week up to every day, then the custom count', () => {
    expect(PACKAGE_OPTIONS.map((o) => o.value)).toEqual([
      'weekly',
      'starter',
      'standard',
      'premium',
      'monthly',
      'bulk',
      'custom',
    ]);
  });
});
