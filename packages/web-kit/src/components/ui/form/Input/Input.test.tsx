import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Input } from './Input';

describe('Input', () => {
  it('passes its props to the text box and reports typing', () => {
    const onChange = vi.fn();
    render(<Input aria-label="الاسم" placeholder="اكتب الاسم" onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'الاسم' });
    expect(input.getAttribute('placeholder')).toBe('اكتب الاسم');
    fireEvent.change(input, { target: { value: 'أحمد' } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('adds the caller class to the control class and forwards the ref', () => {
    const ref = createRef<HTMLInputElement>();
    render(<Input ref={ref} aria-label="الهاتف" className="w-40" />);
    const input = screen.getByRole('textbox', { name: 'الهاتف' });
    expect(input.className).toContain('w-40');
    expect(input.className.split(' ').length).toBeGreaterThan(1);
    expect(ref.current).toBe(input);
  });
});
