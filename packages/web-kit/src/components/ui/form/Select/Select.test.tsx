import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Select } from './Select';

describe('Select', () => {
  it('is a native select styled like the input with room for the chevron at the inline-end', () => {
    render(
      <Select aria-label="المنطقة الزمنية" className="w-48">
        <option value="Africa/Cairo">القاهرة</option>
      </Select>,
    );
    const select = screen.getByRole('combobox', { name: 'المنطقة الزمنية' });
    expect(select.tagName).toBe('SELECT');
    expect(select.className.split(' ')).toEqual(
      expect.arrayContaining(['ab-select', 'cursor-pointer', 'pe-8', 'w-48']),
    );
  });

  it('reports a choice and forwards the ref', () => {
    const onChange = vi.fn();
    const ref = createRef<HTMLSelectElement>();
    render(
      <Select ref={ref} aria-label="المدة" onChange={onChange}>
        <option value="30">30</option>
        <option value="45">45</option>
      </Select>,
    );
    const select = screen.getByRole('combobox', { name: 'المدة' });
    fireEvent.change(select, { target: { value: '45' } });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(ref.current).toBe(select);
  });
});
