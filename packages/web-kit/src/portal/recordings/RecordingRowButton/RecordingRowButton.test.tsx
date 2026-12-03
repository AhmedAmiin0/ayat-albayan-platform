import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { kid } from '@ab/web-kit/portal/portal.fixtures';
import { renderPortal } from '@ab/web-kit/portal/portal.render';
import { recording } from '@ab/web-kit/portal/recordings/recordings.fixtures';
import { RecordingRowButton } from './RecordingRowButton';

const FF = t.familyFiles;
type Over = Partial<Parameters<typeof RecordingRowButton>[0]>;

const show = (over: Over = {}) => {
  const onPick = vi.fn();
  renderPortal(
    <RecordingRowButton
      row={recording()}
      student={kid()}
      parts={1}
      picked={false}
      playing={false}
      marks={false}
      onPick={onPick}
      {...over}
    />,
  );
  return { onPick, button: screen.getByRole('button') };
};

describe('RecordingRowButton', () => {
  it('names the lesson, says it is new and picks it on click', () => {
    const { onPick, button } = show();
    expect(button.textContent).toMatch(/حلقة /);
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByText(t.lessonFiles.isNew)).toBeTruthy();
    fireEvent.click(button);
    expect(onPick).toHaveBeenCalledTimes(1);
  });

  it('is pressed when picked and shows the playing mark while a part sounds', () => {
    const { button } = show({ picked: true, playing: true });
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText(FF.playing)).toBeTruthy();
  });

  it('hides the playing mark and the media mark by default', () => {
    show();
    expect(screen.queryByText(FF.playing)).toBeNull();
    expect(screen.queryByText(FF.audioMark)).toBeNull();
  });

  it('marks audio and video rows when the list mixes them', () => {
    const { unmount } = renderPortal(
      <RecordingRowButton
        row={recording()}
        student={kid()}
        parts={1}
        picked={false}
        playing={false}
        marks
        onPick={vi.fn()}
      />,
    );
    expect(screen.getByText(FF.audioMark)).toBeTruthy();
    unmount();
    show({ row: recording({ media: 'video' }), marks: true });
    expect(screen.getByText(FF.videoMark)).toBeTruthy();
  });
});
