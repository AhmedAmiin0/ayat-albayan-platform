import { describe, expect, it } from 'vitest';
import { namesOnePackage } from '../thread-people';

describe('namesOnePackage (DATA-2): a line names one package only for its own lessons', () => {
  it('none or one open package → the package name', () => {
    expect(namesOnePackage({ open_packages: 0 })).toBe(true);
    expect(namesOnePackage({ open_packages: 1 })).toBe(true);
  });

  it('two open packages (an early renewal or a duplicate copy) → the count, not one name', () => {
    expect(namesOnePackage({ open_packages: 2 })).toBe(false);
  });
});
