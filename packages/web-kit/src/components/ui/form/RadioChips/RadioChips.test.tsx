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

  it('a detail line joins the label in the name; an act chip is told apart by edge and wash', () => {
    const times = [
      { value: '13:00', label: '1:00 م' },
      { value: '13:30', label: '1:30 م', detail: '▲ أسبوعان', tone: 'act' as const },
    ];
    render(<RadioChips name="t" legend="ظهرًا" options={times} value={null} onChange={vi.fn()} />);
    const busy = screen.getByRole('radio', { name: '1:30 م ▲ أسبوعان' });
    const chip = busy.nextElementSibling;
    expect(chip?.className).toMatch(/border-act/);
    expect(chip?.className).toMatch(/bg-act-soft/);
    expect(chip?.className).toMatch(/flex-col/);
    const free = screen.getByRole('radio', { name: '1:00 م' }).nextElementSibling;
    expect(free?.className).toMatch(/border-input/);
    expect(free?.className).not.toMatch(/flex-col/);
  });

  it('one name for every chip: one tab stop, the arrow keys move between them natively', () => {
    render(<RadioChips name="t" legend="ظهرًا" options={OPTIONS} value="male" onChange={vi.fn()} />);
    const names = screen.getAllByRole('radio').map((r) => r.getAttribute('name'));
    expect(new Set(names)).toEqual(new Set(['t']));
  });

  it('a legend that is said elsewhere on the screen is read and not drawn again', () => {
    render(
      <RadioChips
        name="g"
        legend="الجنس"
        legendHidden
        options={OPTIONS}
        value={null}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByRole('group', { name: 'الجنس' })).toBeTruthy();
    expect(screen.getByText('الجنس').className).toContain('sr-only');
  });
});
