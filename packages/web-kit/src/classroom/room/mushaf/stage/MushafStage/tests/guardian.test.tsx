import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import {
  drawn,
  GUARDIAN,
  openStage,
  word,
} from '@ab/web-kit/classroom/room/mushaf/testing/mushaf-stage.fixture';

describe('the guardian watches the shared page', () => {
  it('has no tools, switches, save button or page turns', async () => {
    openStage({ me: GUARDIAN });
    await drawn();
    expect(screen.queryAllByTestId(/^mushaf-tool-/)).toHaveLength(0);
    expect(screen.queryByTestId('mushaf-perm-student')).toBeNull();
    expect(screen.queryByTestId('mushaf-save-marks')).toBeNull();
    expect(screen.queryByTestId('mushaf-next')).toBeNull();
    expect(screen.queryByTestId('mushaf-follow-me')).toBeNull();
    expect(word('1:1:1')).toHaveProperty('disabled', true);
    expect(screen.getByText(t.mushaf.watch.note)).toBeTruthy();
  });

  it('reads the latest mark the teacher set, with the word itself', async () => {
    const { fromLead } = openStage({ me: GUARDIAN });
    await drawn();
    const status = screen.getByTestId('mushaf-watch-status');
    expect(status.textContent).toBe('');
    fromLead({ t: 'mark', w: '1:2:3', k: 'mistake' });
    expect(status.textContent).toBe('علّمت المعلمة «رَبِّ» خطأً في الحفظ');
    expect(word('1:2:3').dataset.mark).toBe('mistake');
    expect(screen.getByRole('list', { name: t.mushaf.watch.legend })).toBeTruthy();
  });
});
