import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RecordingBar } from './RecordingBar';

const m = t.studentChannel.media;

describe('the recording bar', () => {
  it('shows the clock so far and announces the recording', () => {
    render(<RecordingBar seconds={75} onCancel={() => undefined} />);
    expect(screen.getByText('1:15')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe(m.recording);
  });

  it('its cancel drops the note', () => {
    const onCancel = vi.fn();
    render(<RecordingBar seconds={0} onCancel={onCancel} />);
    expect(screen.getByText('0:00')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: m.cancel }));
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
