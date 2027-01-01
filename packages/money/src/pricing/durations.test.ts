import { describe, expect, it } from 'vitest';
import {
  defaultDurationOf,
  durationAfterSwitch,
  durationFromText,
  durationsOf,
  openingDuration,
  pricedPackage,
  tierDuration,
} from './durations';

describe('lesson lengths per package', () => {
  it('weekly offers 30/45/60/90 and opens on 90', () => {
    expect(durationsOf('weekly')).toEqual([30, 45, 60, 90]);
    expect(defaultDurationOf('weekly')).toBe(90);
  });

  it('every other package, and a custom count, offers 30/45/60 and opens on 45', () => {
    expect(durationsOf('standard')).toEqual([30, 45, 60]);
    expect(durationsOf(undefined)).toEqual([30, 45, 60]);
    expect(durationsOf('custom')).toEqual([30, 45, 60]);
    expect(defaultDurationOf('monthly')).toBe(45);
    expect(defaultDurationOf(undefined)).toBe(45);
  });
});

describe('durationAfterSwitch: the length once the package changes', () => {
  it('picking weekly opens on its default, 90', () => {
    expect(durationAfterSwitch({ to: 'weekly', duration: 45 })).toBe(90);
  });

  it('leaving weekly at 90 falls back to 45: no other package has a 90-minute price', () => {
    expect(durationAfterSwitch({ to: 'standard', duration: 90 })).toBe(45);
    expect(durationAfterSwitch({ to: undefined, duration: 90 })).toBe(45);
  });

  it('any other switch keeps a length the new package offers', () => {
    expect(durationAfterSwitch({ to: 'starter', duration: 30 })).toBe(30);
    expect(durationAfterSwitch({ to: 'bulk', duration: 60 })).toBe(60);
  });
});

describe('durationFromText: a picker value read back', () => {
  it('reads a length the package is sold at', () => {
    expect(durationFromText('weekly', '90')).toBe(90);
    expect(durationFromText('custom', '30')).toBe(30);
  });

  it('anything else is the package default', () => {
    expect(durationFromText('standard', '90')).toBe(45);
    expect(durationFromText('weekly', '')).toBe(90);
  });
});

describe('openingDuration: the length a picker opens on for a package sold before', () => {
  it('keeps a length the package is sold at', () => {
    expect(openingDuration('premium', 60)).toBe(60);
    expect(openingDuration('weekly', 90)).toBe(90);
  });

  it('90 outside weekly opens on 45: only weekly has a 90-minute price', () => {
    expect(openingDuration('premium', 90)).toBe(45);
    expect(openingDuration('custom', 90)).toBe(45);
  });

  it('a length no package is sold at opens on none, never on the usual one', () => {
    expect(openingDuration('standard', 40)).toBeNull();
    expect(openingDuration('weekly', 50)).toBeNull();
    expect(openingDuration('custom', Number.NaN)).toBeNull();
  });
});

describe('pricedPackage and tierDuration: a length every package can be priced at', () => {
  it('weekly keeps any of its lengths', () => {
    expect(pricedPackage('weekly', 90)).toEqual({ tier: 'weekly', duration: 90 });
    expect(pricedPackage('weekly', 30)).toEqual({ tier: 'weekly', duration: 30 });
  });

  it('another package, or a custom count, falls back from 90 to 45', () => {
    expect(pricedPackage('bulk', 90)).toEqual({ tier: 'bulk', duration: 45 });
    expect(pricedPackage('bulk', 60)).toEqual({ tier: 'bulk', duration: 60 });
    expect(tierDuration(90)).toBe(45);
    expect(tierDuration(30)).toBe(30);
  });
});
