import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { SubPageHead } from './SubPageHead';

vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/contacts/testing/fake-link')).FakeLink,
}));

describe('the head of a page under the contacts list', () => {
  it('the way back is a 44px target on a phone, as on a contact page', () => {
    render(<SubPageHead title="الوسوم" />);
    const back = screen.getByRole('link', { name: t.crm.contacts.common.title });
    expect(back.className).toContain('inline-flex');
    expect(back.className).toContain('min-h-11');
    expect(back.className).toContain('sm:min-h-8');
  });
});
