import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PresenceStatus } from './PresenceStatus';

describe('PresenceStatus: the quiet presence line', () => {
  it('no text: renders nothing, online or not', () => {
    expect(render(<PresenceStatus online text="" />).container.textContent).toBe('');
    expect(render(<PresenceStatus online={false} text="" />).container.innerHTML).toBe('');
  });

  it('online: the hidden dot, then the text in the success tone', () => {
    const { container } = render(<PresenceStatus online text="online now" className="mx-2" />);
    const text = screen.getByText('online now');
    expect(text.className).toContain('text-ok');
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
    expect(container.firstElementChild?.className).toContain('mx-2');
  });

  it('offline: the text alone, no dot and no success tone', () => {
    const { container } = render(<PresenceStatus online={false} text="seen at 10:00" />);
    expect(screen.getByText('seen at 10:00').className).not.toContain('text-ok');
    expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
  });
});
