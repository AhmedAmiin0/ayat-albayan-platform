import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { PhotoBubble } from './PhotoBubble';

const photo = {
  ...{ mime: 'image/jpeg', size: 1024, name: 'p.jpg', duration_ms: null },
  url: 'https://files.example.org/p.jpg',
};

describe('a chat photo', () => {
  it('shows the photo under a button named by its caption; no viewer until a click', () => {
    render(<PhotoBubble file={photo} caption="صفحة الواجب" />);
    const button = screen.getByRole('button', { name: 'صفحة الواجب' });
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    expect(button.querySelector('img')?.getAttribute('src')).toBe(photo.url);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('without a caption the button and the viewer take the photo kind as their name', () => {
    render(<PhotoBubble file={photo} caption="" />);
    fireEvent.click(screen.getByRole('button', { name: t.studentChannel.kinds.photo }));
    expect(screen.getByRole('dialog', { name: t.studentChannel.kinds.photo })).toBeTruthy();
  });

  it('a click opens the photo at full size; closing the viewer hides it again', () => {
    render(<PhotoBubble file={photo} caption="صفحة الواجب" />);
    fireEvent.click(screen.getByRole('button', { name: 'صفحة الواجب' }));
    const dialog = screen.getByRole('dialog', { name: 'صفحة الواجب' });
    expect(dialog.querySelector('img')?.getAttribute('src')).toBe(photo.url);
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
