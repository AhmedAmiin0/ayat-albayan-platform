import { CHANNEL_BODY_MAX } from '@ab/shared';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ChannelEditForm } from './ChannelEditForm';

const a = t.studentChannel.actions;

const onOuterKey = vi.fn();

afterEach(() => {
  document.removeEventListener('keydown', onOuterKey);
  onOuterKey.mockReset();
});

const show = (over: { pending?: boolean } = {}) => {
  const onSave = vi.fn();
  const onCancel = vi.fn();
  document.addEventListener('keydown', onOuterKey);
  render(
    <ChannelEditForm
      initial=" See you tomorrow "
      pending={over.pending ?? false}
      onSave={onSave}
      onCancel={onCancel}
    />,
  );
  return { onSave, onCancel };
};
const box = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: a.editTitle });
const save = () => screen.getByRole<HTMLButtonElement>('button', { name: a.save });
const type = (value: string) => fireEvent.change(box(), { target: { value } });

describe('ChannelEditForm', () => {
  it('opens on the message text with the cursor in it, and saves only once it changes', () => {
    show();
    expect(box().value).toBe(' See you tomorrow ');
    expect(document.activeElement).toBe(box());
    expect(save().disabled).toBe(true);
    type('See you tomorrow  ');
    expect(save().disabled).toBe(true);
  });

  it('saves the trimmed new text', () => {
    const { onSave } = show();
    type('  See you on Sunday ');
    fireEvent.click(save());
    expect(onSave).toHaveBeenCalledWith('See you on Sunday');
  });

  it('an empty or too long text cannot be saved', () => {
    const { onSave } = show();
    type('   ');
    expect(save().disabled).toBe(true);
    type('x'.repeat(CHANNEL_BODY_MAX + 1));
    expect(save().disabled).toBe(true);
    fireEvent.submit(box());
    expect(onSave).not.toHaveBeenCalled();
  });

  it('while saving: the button says so and a submit sends nothing', () => {
    const { onSave } = show({ pending: true });
    type('See you on Sunday');
    expect(screen.getByRole<HTMLButtonElement>('button', { name: a.saving }).disabled).toBe(true);
    fireEvent.submit(box());
    expect(onSave).not.toHaveBeenCalled();
  });

  it('Esc closes this box only, never the panel around it; cancel closes it too', () => {
    const { onCancel } = show();
    fireEvent.keyDown(box(), { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onOuterKey).not.toHaveBeenCalled();
    fireEvent.keyDown(box(), { key: 'a' });
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onOuterKey).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: t.common.cancel }));
    expect(onCancel).toHaveBeenCalledTimes(2);
  });
});
