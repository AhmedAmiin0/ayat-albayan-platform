import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { VoiceNote } from '@/features/teaching/teacher-students/file/LessonResources/VoiceNote';

const rec = vi.hoisted(() => ({
  state: 'idle',
  seconds: 0,
  start: vi.fn(async () => undefined),
  stop: vi.fn(async () => null),
  cancel: vi.fn(),
}));
vi.mock('@ab/web-kit', async (orig) => ({
  ...(await orig<object>()),
  canRecord: () => true,
  useRecorder: () => rec,
}));

const r = t.teacherLessonPanel.resources;
const draw = () => render(<VoiceNote disabled={false} onNote={vi.fn()} />);

describe('the voice note on the teacher file', () => {
  it('the running seconds are shown but not announced', () => {
    Object.assign(rec, { state: 'recording', seconds: 7 });
    draw();
    const clock = screen.getByText(r.recording.replace('{s}', '7'));
    expect(clock.getAttribute('aria-live')).toBe('off');
    expect(clock.getAttribute('role')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe(r.recordStarted);
  });

  it('nothing is announced before a recording; the stop is announced once it ends', async () => {
    Object.assign(rec, { state: 'idle', seconds: 0 });
    const { rerender } = draw();
    expect(screen.getByRole('status').textContent).toBe('');
    Object.assign(rec, { state: 'recording' });
    rerender(<VoiceNote disabled={false} onNote={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: r.stop }));
    Object.assign(rec, { state: 'idle' });
    await act(async () => rerender(<VoiceNote disabled={false} onNote={vi.fn()} />));
    expect(screen.getByRole('status').textContent).toBe(r.recordStopped);
  });
});
