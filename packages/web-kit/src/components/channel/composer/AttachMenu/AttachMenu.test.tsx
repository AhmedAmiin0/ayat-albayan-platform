import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { AttachMenu } from './AttachMenu';

const m = t.studentChannel.media;

const menu = () => {
  const onFile = vi.fn();
  const onClose = vi.fn();
  const view = render(<AttachMenu onFile={onFile} onClose={onClose} />);
  return { onFile, onClose, view };
};

const input = (label: string) => screen.getByLabelText(label);

describe('the attach menu', () => {
  it('offers a photo and a pdf, each limited to its own file kinds', () => {
    menu();
    expect(screen.getByRole('group', { name: m.attach })).toBeTruthy();
    expect(input(m.photo).getAttribute('accept')).toBe('image/jpeg,image/png');
    expect(input(m.pdf).getAttribute('accept')).toBe('application/pdf');
    expect(screen.getByText(m.hint)).toBeTruthy();
  });

  it('hands over the picked file', () => {
    const { onFile } = menu();
    const file = new File(['x'], 'page.pdf', { type: 'application/pdf' });
    fireEvent.change(input(m.pdf), { target: { files: [file] } });
    expect(onFile).toHaveBeenCalledWith(file);
  });

  it('sends nothing when the picker closes without a file', () => {
    const { onFile } = menu();
    fireEvent.change(input(m.photo), { target: { files: [] } });
    expect(onFile).not.toHaveBeenCalled();
  });

  it('closes on escape and not on other keys', () => {
    const { onClose } = menu();
    fireEvent.keyDown(input(m.photo), { key: 'a' });
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.keyDown(input(m.photo), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
  });
});
