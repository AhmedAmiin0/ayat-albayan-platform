import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { AudioStrip } from '@ab/web-kit/classroom/flow/AudioStrip';

describe('AudioStrip', () => {
  it('says the sound is held back on this device and plays it from its button', () => {
    const onPlay = vi.fn();
    render(<AudioStrip blocked failed={false} onPlay={onPlay} />);
    expect(screen.getByRole('status').textContent).toBe(t.classroom.audioBlocked);
    fireEvent.click(screen.getByRole('button', { name: t.classroom.enableAudio }));
    expect(onPlay).toHaveBeenCalledOnce();
  });

  it('after a refused try asks for another tap in the same line, not a second band', () => {
    render(<AudioStrip blocked failed onPlay={vi.fn()} />);
    expect(screen.getByRole('status').textContent).toBe(t.classroom.error.audio_failed);
    expect(screen.queryByText(t.classroom.audioBlocked)).toBeNull();
  });

  it('while the sound plays keeps only an empty status line, for the next announcement', () => {
    render(<AudioStrip blocked={false} failed={false} onPlay={vi.fn()} />);
    expect(screen.getByRole('status').textContent).toBe('');
    expect(screen.queryByRole('button')).toBeNull();
  });
});
