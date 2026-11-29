import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RuleSwitchInput } from './RuleSwitchInput';

const draw = (checked: boolean) =>
  render(<RuleSwitchInput checked={checked} label="rule" disabled={false} onChange={vi.fn()} />);

describe('RuleSwitchInput', () => {
  it('states its on state to assistive tech', () => {
    draw(true);
    expect(screen.getByRole('switch', { name: 'rule' }).getAttribute('aria-checked')).toBe('true');
  });

  it('states its off state to assistive tech', () => {
    draw(false);
    expect(screen.getByRole('switch', { name: 'rule' }).getAttribute('aria-checked')).toBe('false');
  });
});
