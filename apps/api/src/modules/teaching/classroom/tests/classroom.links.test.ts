import { describe, expect, it } from 'vitest';
import { LINK_ORIGIN } from '@/modules/teaching/classroom/tests/links.fakes';

// docs/72 Part 6: each unit's links test builds its links on this origin and matches them against
// the shared links table.
describe('classroom links against the links table', () => {
  it('builds every link on the staff web origin, the first of WEB_ORIGIN', () => {
    expect(LINK_ORIGIN).toBe('https://app.ayatalbayan.com');
  });
});
