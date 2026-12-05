import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LinkedBody } from './linked-body';

describe('LinkedBody', () => {
  it('keeps plain text as written', () => {
    const { container } = render(<LinkedBody text="السلام عليكم" />);
    expect(container.textContent).toBe('السلام عليكم');
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('makes a link clickable in a new tab', () => {
    render(<LinkedBody text="انظر https://example.com الآن" />);
    const link = screen.getByRole('link', { name: 'https://example.com' });
    expect(link.getAttribute('href')).toBe('https://example.com');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('draws every run through the mark', () => {
    const mark = (text: string) => <mark>{text}</mark>;
    const { container } = render(<LinkedBody text="نص https://example.com" mark={mark} />);
    expect(container.querySelectorAll('mark')).toHaveLength(2);
  });
});
