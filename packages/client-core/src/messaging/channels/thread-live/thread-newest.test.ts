import { expect, it, vi } from 'vitest';
import { onShowNewest, showNewest } from './thread-newest.store';

const ref = (studentId: string) => ({ audience: 'portal', studentId }) as const;

it('each ask moves that open thread, and no other student’s or reader’s', () => {
  const [mine, sibling, staff] = [vi.fn(), vi.fn(), vi.fn()];
  onShowNewest(ref('n1'), mine);
  onShowNewest(ref('n2'), sibling);
  onShowNewest({ audience: 'teacher', studentId: 'n1' }, staff);
  showNewest(ref('n1'));
  expect(mine).toHaveBeenCalledTimes(1);
  showNewest(ref('n1'));
  expect(mine).toHaveBeenCalledTimes(2);
  expect(sibling).not.toHaveBeenCalled();
  expect(staff).not.toHaveBeenCalled();
});

it('an ask before the thread opened, or after it closed, moves nothing', () => {
  const go = vi.fn();
  showNewest(ref('n3'));
  const close = onShowNewest(ref('n3'), go);
  expect(go).not.toHaveBeenCalled();
  close();
  showNewest(ref('n3'));
  expect(go).not.toHaveBeenCalled();
});
