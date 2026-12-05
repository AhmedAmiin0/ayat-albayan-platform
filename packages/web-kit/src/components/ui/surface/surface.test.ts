import { describe, expect, it } from 'vitest';
import * as surface from '.';

describe('surface entry', () => {
  it('exposes every surface component', () => {
    for (const name of ['Card', 'Pill', 'Dot', 'SectionHeader', 'StatusMark', 'WarnLine'] as const) {
      expect(surface[name]).toBeTypeOf('function');
    }
  });
});
