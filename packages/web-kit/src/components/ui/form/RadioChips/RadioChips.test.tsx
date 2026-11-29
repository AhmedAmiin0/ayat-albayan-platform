import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RadioChips } from './RadioChips';

const OPTIONS = [
  { value: 'male', label: 'ذكر' },
  { value: 'female', label: 'أنثى' },
  { value: 'other', label: 'غير ذلك', disabled: true },
] as const;

describe('RadioChips', () => {
  it('a group under its legend, the current value checked, a pick reported', () => {
    const onChange = vi.fn();
    render(
      <RadioChips
        name="gender"
        legend="الجنس"
        options={OPTIONS}
        value="male"
        onChange={onChange}
      />,
    );
    expect(screen.getByRole('group', { name: 'الجنس' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'ذكر' })).toHaveProperty('checked', true);
    fireEvent.click(screen.getByRole('radio', { name: 'أنثى' }));
    expect(onChange).toHaveBeenCalledWith('female');
  });

  it('a disabled option and a disabled group cannot be picked', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <RadioChips name="g" legend="الجنس" options={OPTIONS} value={null} onChange={onChange} />,
    );
    expect(screen.getByRole('radio', { name: 'غير ذلك' })).toHaveProperty('disabled', true);
    rerender(
      <RadioChips
        name="g"
        legend="الجنس"
        options={OPTIONS}
        value={null}
        onChange={onChange}
        disabled
      />,
    );
    expect(screen.getByRole('group', { name: 'الجنس' })).toHaveProperty('disabled', true);
  });

  it('invalid marks the group and links its message; required adds the mark', () => {
    render(
      <RadioChips
        name="g"
        legend="الجنس"
        options={OPTIONS}
        value={null}
        onChange={vi.fn()}
        invalid
        required
        describedBy="g-error"
      />,
    );
    const group = screen.getByRole('group');
    expect(group.getAttribute('aria-invalid')).toBe('true');
    expect(group.getAttribute('aria-describedby')).toBe('g-error');
    expect(group.querySelector('legend')?.textContent).toBe('الجنس *');
  });

  it('a valid group carries no aria-invalid', () => {
    render(
      <RadioChips name="g" legend="الجنس" options={OPTIONS} value={null} onChange={vi.fn()} />,
    );
    expect(screen.getByRole('group').hasAttribute('aria-invalid')).toBe(false);
    expect(screen.getByRole('group').querySelector('legend')?.textContent).toBe('الجنس');
  });
});
