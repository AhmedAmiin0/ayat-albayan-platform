import { render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { FreePlaceMark } from '.';

const held = vi.hoisted(() => ({ list: ['booking.write'] }));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: held.list, can: (p: string) => held.list.includes(p) }),
}));
afterEach(() => {
  held.list = ['booking.write'];
});

it('says in words that the place is not on the package, to whoever may book', () => {
  render(<FreePlaceMark />);
  expect(screen.getByText(t.lessons.place.freeMark)).toBeTruthy();
});

it('nobody else reads it', () => {
  held.list = [];
  render(<FreePlaceMark />);
  expect(screen.queryByText(t.lessons.place.freeMark)).toBeNull();
});
