import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Pill } from './Pill';

describe('Pill', () => {
  it('a pill is tinted in its tone', () => {
    render(<Pill tone="act">يحتاج تأكيد</Pill>);
    expect(screen.getByText('يحتاج تأكيد').className).toContain('bg-act-soft text-act');
  });
});
