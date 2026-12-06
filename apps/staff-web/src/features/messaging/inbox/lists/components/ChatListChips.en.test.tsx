import en from '@ab/shared/i18n/en.json';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ChatListChips } from './ChatListChips';

vi.mock('@ab/web-kit/lib/i18n/i18n', async (orig) => ({ ...(await orig<object>()), t: en }));

const SUBSCRIBED = {
  id: '0c000000-0000-4000-8000-000000000001',
  name: 'مشترك',
  count: 4,
  auto_rule: 'subscribed' as const,
};
const TYPED = {
  id: '0c000000-0000-4000-8000-000000000002',
  name: 'دفعات',
  count: 2,
  auto_rule: null,
};

function show(active?: string) {
  const noop = vi.fn();
  render(
    <ChatListChips
      lists={[SUBSCRIBED, TYPED]}
      active={active}
      onPick={noop}
      onNew={noop}
      onEdit={noop}
    />,
  );
}

describe('ChatListChips in the English page (docs/65 UX-11)', () => {
  it('names the automatic list in English and keeps a typed name as typed', () => {
    show();
    expect(screen.getByRole('button', { name: /Subscribed/ })).toBeTruthy();
    expect(screen.queryByText('مشترك')).toBeNull();
    expect(screen.getByRole('button', { name: /دفعات/ })).toBeTruthy();
  });

  it('wraps the chips instead of scrolling them sideways', () => {
    show();
    const row = screen.getByRole('list', { name: en.inbox.lists.rowLabel });
    expect(row.className).toContain('flex-wrap');
    expect(row.className).not.toContain('overflow-x-auto');
  });

  it('names the edit button after the shown list name', () => {
    show(SUBSCRIBED.id);
    const name = en.inbox.lists.editNamed.replace('{name}', 'Subscribed');
    expect(screen.getByRole('button', { name })).toBeTruthy();
  });
});
