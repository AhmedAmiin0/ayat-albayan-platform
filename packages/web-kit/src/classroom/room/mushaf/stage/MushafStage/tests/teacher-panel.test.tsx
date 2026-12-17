import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import {
  drawn,
  LEAD,
  openStage,
  stage,
  word,
} from '@ab/web-kit/classroom/room/mushaf/testing/mushaf-stage.fixture';

const save = () => screen.getByTestId('mushaf-save-marks');

describe('the teacher panel', () => {
  it('tells the teacher, while sharing, that the students see this page and follow it', async () => {
    openStage({ me: LEAD });
    await drawn();
    expect(screen.getByTestId('mushaf-share-note').textContent).toBe(t.mushaf.share.note);
  });

  it('lets the student point and shade, and makes the students follow her page', async () => {
    const { mushaf } = openStage({ me: LEAD });
    await drawn();
    const perm = screen.getByTestId('mushaf-perm-student');
    const follow = screen.getByTestId('mushaf-follow');
    expect(perm).toHaveProperty('checked', false);
    fireEvent.click(perm);
    fireEvent.click(follow);
    expect(mushaf.state.getState()).toMatchObject({ studentPerm: true, follow: true });
    expect(perm.getAttribute('role')).toBe('switch');
    expect(perm).toHaveProperty('checked', true);
    expect(screen.getByRole('switch', { name: t.mushaf.perms.follow })).toBe(follow);
  });

  it('saves the marks to the report once there are some, and says so', async () => {
    const onSaveMarks = vi.fn(async () => undefined);
    openStage({ me: LEAD, onSaveMarks });
    await drawn();
    expect(save()).toHaveProperty('disabled', true);
    fireEvent.click(word('1:1:2'));
    fireEvent.click(save());
    expect(await screen.findByText(t.mushaf.marks.saved)).toBeTruthy();
    expect(onSaveMarks).toHaveBeenCalledWith({
      marks: [{ word: '1:1:2', kind: 'mistake', ayah: '1:1' }],
      studentId: 's-1',
    });
    expect(screen.queryByRole('group', { name: t.mushaf.marks.student })).toBeNull();
    fireEvent.click(word('1:1:3'));
    expect(screen.queryByText(t.mushaf.marks.saved)).toBeNull();
  });

  it('says when the save failed, so the teacher can try again', async () => {
    openStage({ me: LEAD, onSaveMarks: async () => Promise.reject(new Error('down')) });
    await drawn();
    fireEvent.click(word('1:1:2'));
    fireEvent.click(save());
    expect(await screen.findByText(t.mushaf.marks.failed)).toBeTruthy();
    expect(save()).toHaveProperty('disabled', false);
  });

  it('has no save button where the page passed no save (an admin visit, a meeting)', async () => {
    openStage({ me: LEAD });
    await drawn();
    expect(screen.queryByTestId('mushaf-save-marks')).toBeNull();
  });

  it('turns everyone’s page with the arrows and the surah picker', async () => {
    const { mushaf } = openStage({ me: LEAD });
    await drawn();
    expect(screen.getByTestId('mushaf-prev')).toHaveProperty('disabled', true);
    expect(screen.getByText('الجزء ١ · الصفحة ١ من ٦٠٤')).toBeTruthy();
    fireEvent.click(screen.getByTestId('mushaf-next'));
    await waitFor(() => expect(stage().dataset.page).toBe('2'));
    fireEvent.change(screen.getByTestId('mushaf-surah'), { target: { value: '18' } });
    await waitFor(() => expect(stage().dataset.page).toBe('293'));
    expect(screen.getByTestId('mushaf-surah')).toHaveProperty('value', '18');
    expect(mushaf.state.getState().page).toBe(293);
    await drawn();
  });
});
