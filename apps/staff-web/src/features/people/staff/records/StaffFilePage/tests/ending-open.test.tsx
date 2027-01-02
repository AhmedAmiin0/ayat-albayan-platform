import { aStaffMember } from '@ab/shared/testing';
import { createEvent, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import { button, fileTitle, openFile } from '@/features/people/staff/testing/file-host';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/people/staff/testing/fake-link')).FakeLink,
}));
afterEach(() => mockApi.reset());

const TEACHER = aStaffMember().file();
const ENDING = {
  teacher_id: TEACHER.teacher_id,
  profile_id: TEACHER.profile_id,
  open: [{ item: 'papers' as const, count: 2 }],
};

async function papersLink() {
  openFile(mockApi, { file: TEACHER, ending: ENDING });
  await fileTitle(TEACHER.name);
  fireEvent.click(button(t.hr.file.ending.open));
  return screen.findByRole('link', { name: new RegExp(t.hr.staff.openItems.papers) });
}
/** jsdom follows no link, so the browser's own part is stopped. */
function click(link: HTMLElement, keys: MouseEventInit = {}) {
  const event = createEvent.click(link, keys);
  event.preventDefault();
  fireEvent(link, event);
}

describe('following what is still open', () => {
  it('closes the dialog, since the papers are on this very page', async () => {
    click(await papersLink());
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('a link opened in a new tab leaves the dialog as it is', async () => {
    click(await papersLink(), { ctrlKey: true });
    await waitFor(() => expect(screen.getByRole('dialog')).toBeTruthy());
  });

  it('cannot be followed while the end is on its way, and can again once it is refused', async () => {
    const G = t.hr.file.ending;
    const link = await papersLink();
    let refuse: (error: Error) => void = () => undefined;
    mockApi.onWrite(() => new Promise((_, reject) => (refuse = reject)));
    fireEvent.change(screen.getByLabelText(new RegExp(`^${G.lastDay}`)), {
      target: { value: '2026-12-31' },
    });
    fireEvent.click(screen.getByRole('radio', { name: t.hr.staff.endKinds.resigned }));
    expect(link.closest('[inert]')).toBeNull();
    fireEvent.click(button(G.submit));
    await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
    expect(link.closest('[inert]')).not.toBeNull();
    refuse(new ApiError(409, { code: 'changed' }));
    const words = t.hr.file.changed.end.replace('{button}', G.submit);
    expect(await screen.findByText(words)).toBeTruthy();
    await waitFor(() => expect(link.closest('[inert]')).toBeNull());
  });
});
