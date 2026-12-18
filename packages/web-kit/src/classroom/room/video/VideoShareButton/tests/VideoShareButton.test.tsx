import { createVideoStore } from '@ab/client-core/video';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { VideoShareButton } from '@ab/web-kit/classroom/room/video/VideoShareButton/VideoShareButton';

const V = t.classroom.video;
const teacher = () => createVideoStore({ identity: 't', role: 'teacher' }, () => 0);

describe('VideoShareButton', () => {
  it('is hidden while the switch is off, and for a student without permission', () => {
    const { rerender } = render(
      <VideoShareButton room={{ video: teacher(), open: false, enabled: false }} />,
    );
    expect(screen.queryByRole('button', { name: V.share })).toBeNull();
    const student = createVideoStore({ identity: 'g', role: 'guest' }, () => 0);
    rerender(<VideoShareButton room={{ video: student, open: false, enabled: true }} />);
    expect(screen.queryByRole('button', { name: V.share })).toBeNull();
  });

  it('a pasted YouTube link shows a preview and plays for everyone', () => {
    const video = teacher();
    render(<VideoShareButton room={{ video, open: false, enabled: true }} />);
    fireEvent.click(screen.getByRole('button', { name: V.share }));
    const start = screen.getByRole('button', { name: V.start });
    expect(start).toHaveProperty('disabled', true);
    fireEvent.change(screen.getByLabelText(V.linkLabel), {
      target: { value: '  https://youtu.be/dQw4w9WgXcQ?t=30  ' },
    });
    expect(screen.getByTestId('video-preview').textContent).toContain(V.previewYoutube);
    fireEvent.click(start);
    expect(video.state.getState().source).toEqual({ k: 'yt', id: 'dQw4w9WgXcQ' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('refuses an http or javascript: link with «الرابط غير مدعوم»', () => {
    render(<VideoShareButton room={{ video: teacher(), open: false, enabled: true }} />);
    fireEvent.click(screen.getByRole('button', { name: V.share }));
    const box = screen.getByLabelText(V.linkLabel);
    fireEvent.change(box, { target: { value: 'javascript:alert(1)' } });
    expect(screen.queryByText(V.unsupported)).toBeNull();
    fireEvent.blur(box);
    expect(screen.getByText(V.unsupported)).toBeTruthy();
    fireEvent.change(box, { target: { value: 'http://cdn.example.com/a.mp4' } });
    expect(screen.getByText(V.unsupported)).toBeTruthy();
    expect(screen.getByRole('button', { name: V.start })).toHaveProperty('disabled', true);
  });

  it('names the site of a direct link', () => {
    render(<VideoShareButton room={{ video: teacher(), open: false, enabled: true }} />);
    fireEvent.click(screen.getByRole('button', { name: V.share }));
    fireEvent.change(screen.getByLabelText(V.linkLabel), {
      target: { value: 'https://cdn.example.com/lesson.mp4' },
    });
    expect(screen.getByTestId('video-preview').textContent).toContain('cdn.example.com');
  });
});
