import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { CallButtonState } from '@ab/client-core';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { LessonCallButton } from '@ab/web-kit/components/channel/head/LessonCallButton';

const w = t.lessonLive.call;
const LESSON = 'a1111111-1111-4111-8111-111111111111';
const draw = (state: CallButtonState, busy = false) => {
  const onCall = vi.fn();
  render(<LessonCallButton state={state} tz="Asia/Riyadh" onCall={onCall} busy={busy} />);
  return onCall;
};
const button = () => screen.getByRole('button', { name: new RegExp(w.call) });

describe('the lesson call button on the web', () => {
  it('inside the window it opens the lesson room, and says until when', () => {
    const onCall = draw({ kind: 'enabled', lessonId: LESSON, endsAt: '2026-12-18T14:45:00.000Z' });
    expect(screen.getByText(/5:45|٥:٤٥/).textContent).toContain(w.openUntil.split(' ')[0]);
    fireEvent.click(button());
    expect(onCall).toHaveBeenCalledWith(LESSON);
  });

  it('before the window it is disabled with the next lesson time in the viewer zone', () => {
    const onCall = draw({
      ...{ kind: 'disabled', reason: 'before_window', lessonId: LESSON },
      ...{ startsAt: '2026-12-18T14:00:00.000Z', opensAt: '2026-12-18T13:45:00.000Z' },
    });
    expect(button().hasAttribute('disabled')).toBe(true);
    const note = screen.getByText(/5:00|٥:٠٠/);
    expect(note.textContent).toContain(w.nextLesson.split(' ')[0]);
    expect(button().getAttribute('aria-describedby')).toBe(note.id);
    fireEvent.click(button());
    expect(onCall).not.toHaveBeenCalled();
  });

  it('with no lesson ahead it is disabled and says so', () => {
    draw({ kind: 'disabled', reason: 'no_lesson' });
    expect(button().hasAttribute('disabled')).toBe(true);
    expect(screen.getByText(w.noLesson)).toBeTruthy();
  });

  it('a join on its way waits even inside the window', () => {
    draw({ kind: 'enabled', lessonId: LESSON, endsAt: '2026-12-18T14:45:00.000Z' }, true);
    expect(button().hasAttribute('disabled')).toBe(true);
  });
});
