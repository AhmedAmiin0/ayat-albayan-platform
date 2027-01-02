import { describe, expect, it } from 'vitest';
import { OPEN_COURSE } from '../../../../notifications';
import { opensStaffPapers, staffPapersNoticeData } from './staff-papers-notice';

describe('a notice about staff papers', () => {
  it('carries where to go and nothing of the paper or the person', () => {
    expect(staffPapersNoticeData()).toEqual({ open: 'staff_papers' });
  });

  it('is told apart from every other notice of the same kind', () => {
    const kind = 'meeting_invite';
    expect(opensStaffPapers({ kind, ...staffPapersNoticeData() })).toBe(true);
    for (const data of [{ kind }, { kind, open: OPEN_COURSE }, { kind, open: 1 }, null, 'open']) {
      expect(opensStaffPapers(data)).toBe(false);
    }
  });
});
