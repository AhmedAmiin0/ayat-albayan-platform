import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { IconButton } from './IconButton';

describe('IconButton', () => {
  it('is a plain button named by its label, and a press reaches the handler', () => {
    const onClick = vi.fn();
    render(<IconButton label="حذف الصف" onClick={onClick} />);
    const button = screen.getByRole('button', { name: 'حذف الصف' });
    expect(button.getAttribute('type')).toBe('button');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('keeps a given type, adds the caller class and forwards the ref', () => {
    const ref = createRef<HTMLButtonElement>();
    render(<IconButton ref={ref} label="إرسال" type="submit" className="size-7" />);
    const button = screen.getByRole('button', { name: 'إرسال' });
    expect(button.getAttribute('type')).toBe('submit');
    expect(button.className).toContain('size-7');
    expect(ref.current).toBe(button);
  });

  it('a disabled button ignores presses', () => {
    const onClick = vi.fn();
    render(<IconButton label="تعديل" disabled onClick={onClick} />);
    fireEvent.click(screen.getByRole('button', { name: 'تعديل' }));
    expect(onClick).not.toHaveBeenCalled();
  });
});
