import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ImageView } from './ImageView';

const V = t.familyFiles;
const level = (n: number) => V.zoomLevel.replace('{n}', String(n));
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
const show = () => {
  render(<ImageView url="https://files.example/p.png" alt="ورقة الواجب" />);
  return screen.getByRole<HTMLImageElement>('img', { name: 'ورقة الواجب' });
};

describe('ImageView', () => {
  it('opens whole at 100 % and fits the stage width', () => {
    const img = show();
    expect(img.src).toBe('https://files.example/p.png');
    expect(screen.getByText(level(100))).toBeTruthy();
    expect(img.style.maxWidth).toBe('100%');
  });

  it('zooms in a quarter at a time, past the stage width', () => {
    const img = show();
    fireEvent.click(button(V.zoomIn));
    expect(screen.getByText(level(125))).toBeTruthy();
    expect(img.style.height).toContain('1.25');
    expect(img.style.maxWidth).toBe('none');
  });

  it('stops at the smallest zoom, with zoom out disabled there', () => {
    show();
    fireEvent.click(button(V.zoomOut));
    fireEvent.click(button(V.zoomOut));
    expect(screen.getByText(level(50))).toBeTruthy();
    expect(button(V.zoomOut).disabled).toBe(true);
    expect(button(V.zoomIn).disabled).toBe(false);
  });

  it('stops at the largest zoom, with zoom in disabled there', () => {
    show();
    for (let i = 0; i < 9; i += 1) fireEvent.click(button(V.zoomIn));
    expect(screen.getByText(level(300))).toBeTruthy();
    expect(button(V.zoomIn).disabled).toBe(true);
  });

  it('a picture the browser cannot draw says the file failed to open', () => {
    fireEvent.error(show());
    expect(screen.getByText(t.lessonFiles.fileFailed)).toBeTruthy();
    expect(screen.queryByRole('img')).toBeNull();
  });
});
