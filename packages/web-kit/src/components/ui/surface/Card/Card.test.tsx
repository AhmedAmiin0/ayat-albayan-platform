import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Card, cardClass } from '.';

describe('Card', () => {
  it('is the raised surface with the rule edge, padding from the caller', () => {
    render(<Card className="p-4">x</Card>);
    const card = screen.getByText('x');
    expect(card.className).toContain(cardClass);
    expect(card.className).toContain('p-4');
    expect(card.className).not.toContain('ab-press');
  });

  it('lends its look to the child element, pressable when it is one tap', () => {
    render(
      <Card asChild pressable>
        <button type="button">open</button>
      </Card>,
    );
    const button = screen.getByRole('button', { name: 'open' });
    expect(button.className).toContain('ab-press');
    expect(button.className).toContain('bg-raised');
  });
});
