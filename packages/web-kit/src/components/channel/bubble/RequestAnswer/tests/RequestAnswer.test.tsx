import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RequestAnswer } from '@ab/web-kit/components/channel/bubble/RequestAnswer';

const w = t.studentChannel.cards;
const draw = (pending = false) => {
  const onAccept = vi.fn();
  const onDecline = vi.fn();
  render(<RequestAnswer onAccept={onAccept} onDecline={onDecline} pending={pending} />);
  return { onAccept, onDecline };
};
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('the answer to a reschedule request on the web', () => {
  it('accept asks once before it moves the lesson', () => {
    const { onAccept } = draw();
    press(w.accept);
    expect(onAccept).not.toHaveBeenCalled();
    expect(screen.getByRole('group', { name: w.confirmAccept })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('group', { name: w.rescheduleRequest }));
    press(w.accept);
    expect(onAccept).toHaveBeenCalledOnce();
  });

  it('cancelling the confirm sends nothing and returns to both answers', () => {
    const { onAccept } = draw();
    press(w.accept);
    press(t.common.cancel);
    expect(onAccept).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: w.decline })).toBeTruthy();
  });

  it('decline takes an optional note, trimmed', () => {
    const { onDecline } = draw();
    press(w.decline);
    fireEvent.change(screen.getByLabelText(w.declineNote), { target: { value: '  مشغول  ' } });
    press(w.declineSend);
    expect(onDecline).toHaveBeenCalledWith('مشغول');
  });

  it('decline without a note sends an empty one', () => {
    const { onDecline } = draw();
    press(w.decline);
    press(w.declineSend);
    expect(onDecline).toHaveBeenCalledWith('');
  });

  it('an answer on its way disables both answers', () => {
    draw(true);
    expect(screen.getByRole('button', { name: w.accept }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByRole('button', { name: w.decline }).hasAttribute('disabled')).toBe(true);
  });
});
