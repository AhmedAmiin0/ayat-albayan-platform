import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Dot } from './Dot';

describe('Dot', () => {
  it('a dot is a coloured mark beside plain ink-2 text; live pops in once', () => {
    const { container } = render(
      <Dot tone="ok" live>
        الدخول متاح الآن
      </Dot>,
    );
    const mark = container.querySelector('[aria-hidden="true"]');
    expect(mark?.className).toContain('bg-ok');
    expect(mark?.className).toContain('animate-pop-in');
    expect(screen.getByText('الدخول متاح الآن').className).toContain('text-ink-2');
  });
});
