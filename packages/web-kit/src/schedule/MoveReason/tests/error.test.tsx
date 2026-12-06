import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { MoveReason } from '@ab/web-kit/schedule/MoveReason';

function describedText(field: HTMLElement) {
  const ids = (field.getAttribute('aria-describedby') ?? '').split(' ');
  return ids.map((id) => document.getElementById(id)?.textContent ?? '').join(' ');
}

it('shows an issue under the reason and marks it invalid', () => {
  render(<MoveReason value="" onChange={vi.fn()} label="why" error="too long" />);
  const field = screen.getByLabelText('why');
  expect(field.getAttribute('aria-invalid')).toBe('true');
  expect(describedText(field)).toContain('too long');
});

it('stays valid with no issue', () => {
  render(<MoveReason value="" onChange={vi.fn()} label="why" />);
  expect(screen.getByLabelText('why').getAttribute('aria-invalid')).not.toBe('true');
});
