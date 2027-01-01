import { describe, expect, it } from 'vitest';
import { girlsLine, isWomanFilterGone, manLine } from '../girls-with-man';

const words = { withMan: 'GIRLS {n}', hersNow: 'NOW {name}' };
const page = (girls_with_man?: number | null) => ({ girls_with_man });

describe('the girls a man teaches, over the list of students (R-OPEN-02)', () => {
  it('says how many there are', () => {
    expect(girlsLine(page(4), { isFilterOn: false, words })).toBe('GIRLS 4');
  });

  it('is absent with nobody, with the rule off, on an older API, before the answer', () => {
    const quiet = [page(0), page(null), page(), undefined];
    const said = quiet.map((answer) => girlsLine(answer, { isFilterOn: false, words }));
    expect(said).toEqual([undefined, undefined, undefined, undefined]);
  });

  it('is absent while the filter shows them already', () => {
    expect(girlsLine(page(4), { isFilterOn: true, words })).toBeUndefined();
  });

  it('a kept filter has nothing to ask for once men may teach girls too', () => {
    expect(isWomanFilterGone(page(null), true)).toBe(true);
    expect(isWomanFilterGone(page(0), true)).toBe(false);
    expect(isWomanFilterGone(page(null), false)).toBe(false);
    expect(isWomanFilterGone(undefined, true)).toBe(false);
  });

  it('names the man who teaches her now, his title once', () => {
    expect(manLine('Omar', words)).toBe('NOW Omar');
    expect(manLine('أ. عمر', words)).toBe('NOW عمر');
    expect(manLine('أ/ عمر', words)).toBe('NOW عمر');
    expect(manLine('أحمد', words)).toBe('NOW أحمد');
    expect([manLine(null, words), manLine(undefined, words)]).toEqual([undefined, undefined]);
  });
});
