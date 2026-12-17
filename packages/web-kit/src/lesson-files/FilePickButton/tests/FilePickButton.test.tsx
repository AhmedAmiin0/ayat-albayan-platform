import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FilePickButton } from '@ab/web-kit/lesson-files/FilePickButton';
import { FilePickButtonShowcase } from '@ab/web-kit/lesson-files/FilePickButton/FilePickButton.showcase';

const pick = (input: HTMLElement, files: File[]) => fireEvent.change(input, { target: { files } });

describe('FilePickButton', () => {
  it('hands over the picked file, and is named by its label', () => {
    const onFile = vi.fn();
    render(<FilePickButton label="Add a file" accept="application/pdf" onFile={onFile} />);
    const input = screen.getByLabelText('Add a file');
    expect(input.getAttribute('accept')).toBe('application/pdf');
    const file = new File(['x'], 'a.pdf', { type: 'application/pdf' });
    pick(input, [file]);
    expect(onFile).toHaveBeenCalledWith(file);
  });

  it('a cancelled pick hands over nothing', () => {
    const onFile = vi.fn();
    render(<FilePickButton label="Add a file" accept="*/*" onFile={onFile} />);
    pick(screen.getByLabelText('Add a file'), []);
    expect(onFile).not.toHaveBeenCalled();
  });

  it('disabled while busy', () => {
    render(<FilePickButton label="Add a file" accept="*/*" onFile={vi.fn()} disabled />);
    expect(screen.getByLabelText('Add a file').hasAttribute('disabled')).toBe(true);
  });

  it('the showcase draws it in every direction and theme, enabled and disabled', () => {
    render(<FilePickButtonShowcase />);
    for (const key of ['rtl-light', 'rtl-dark', 'ltr-light', 'ltr-dark']) {
      const frame = screen.getByRole('region', { name: key });
      expect(within(frame).getAllByLabelText(/PDF/)).toHaveLength(2);
    }
  });
});
