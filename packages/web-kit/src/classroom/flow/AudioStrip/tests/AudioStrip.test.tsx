import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { AudioStrip } from '@ab/web-kit/classroom/flow/AudioStrip';

describe('AudioStrip', () => {
  it('says the sound is held back on this device and plays it from its button', () => {
    const onPlay = vi.fn();
    render(<AudioStrip blocked onPlay={onPlay} />);
    expect(screen.getByRole('status').textContent).toBe(t.classroom.audioBlocked);
    fireEvent.click(screen.getByRole('button', { name: t.classroom.enableAudio }));
    expect(onPlay).toHaveBeenCalledOnce();
  });

  it('draws nothing while the sound plays', () => {
    const { container } = render(<AudioStrip blocked={false} onPlay={vi.fn()} />);
    expect(container.innerHTML).toBe('');
  });
});
