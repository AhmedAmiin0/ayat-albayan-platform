import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import {
  drawn,
  openStage,
  PUPIL,
  stage,
  word,
} from '@ab/web-kit/classroom/room/mushaf/testing/mushaf-stage.fixture';

const tools = () => screen.queryAllByTestId(/^mushaf-tool-/);

describe('the student on the shared page', () => {
  it('has no tools and cannot tap a word until the teacher allows it', async () => {
    openStage({ me: PUPIL });
    await drawn();
    expect(tools()).toHaveLength(0);
    expect(word('1:1:1')).toHaveProperty('disabled', true);
    expect(screen.queryByTestId('mushaf-perm-student')).toBeNull();
    expect(screen.queryByTestId('mushaf-save-marks')).toBeNull();
    expect(screen.queryByTestId('mushaf-share-note')).toBeNull();
  });

  it('once allowed: point and shade only, their own pointer named «أنت هنا»', async () => {
    const { fromLead, mushaf } = openStage({ me: PUPIL });
    await drawn();
    fromLead({ t: 'perm', student: true });
    expect(tools().map((x) => x.dataset.testid)).toEqual(['mushaf-tool-point', 'mushaf-tool-shade']);
    expect(screen.getByText(t.mushaf.studentHint)).toBeTruthy();
    fireEvent.click(word('1:2:1'));
    expect(word('1:2:1').dataset.pointed).toBe('me');
    expect(screen.getByText(t.mushaf.pointer.me)).toBeTruthy();
    fireEvent.click(screen.getByTestId('mushaf-tool-shade'));
    fireEvent.click(word('1:2:1'));
    expect(mushaf.state.getState().shades).toEqual({ '1:2': true });
    fromLead({ t: 'perm', student: false });
    expect(tools()).toHaveLength(0);
  });

  it('sees the teacher’s pointer and marks live', async () => {
    const { fromLead } = openStage({ me: PUPIL });
    await drawn();
    fromLead({ t: 'point', w: '1:3:2' });
    fromLead({ t: 'mark', w: '1:1:3', k: 'tajweed' });
    expect(word('1:3:2').dataset.pointed).toBe('teacher');
    expect(screen.getByText(t.mushaf.pointer.teacher)).toBeTruthy();
    expect(word('1:1:3').dataset.mark).toBe('tajweed');
  });

  it('follows the teacher, browses alone with a tap, and comes back with another', async () => {
    const { mushaf, fromLead } = openStage({ me: PUPIL });
    await drawn();
    const banner = screen.getByTestId('mushaf-follow-me');
    expect(banner.textContent).toBe(t.mushaf.follow.following);
    expect(banner.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(banner);
    expect(banner.textContent).toBe(t.mushaf.follow.browsing);
    fireEvent.click(screen.getByTestId('mushaf-next'));
    await waitFor(() => expect(stage().dataset.page).toBe('2'));
    fromLead({ t: 'goto', p: 3 });
    expect(stage().dataset.page).toBe('2');
    fireEvent.click(banner);
    await waitFor(() => expect(stage().dataset.page).toBe('3'));
    expect(mushaf.state.getState().local.browsing).toBe(false);
  });
});
