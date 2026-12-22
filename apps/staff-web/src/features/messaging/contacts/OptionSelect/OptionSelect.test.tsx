import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OptionSelect } from './OptionSelect';

describe('a select of value and label pairs', () => {
  it('never grows past its row with a long option', () => {
    const label = 'وسم طويل جدا '.repeat(5).slice(0, 60);
    render(
      <OptionSelect
        label="الوسم"
        options={[{ value: 'a', label }]}
        value="a"
        onChange={() => undefined}
      />,
    );
    expect(screen.getByRole('combobox', { name: 'الوسم' }).className).toContain('max-w-full');
  });
});
