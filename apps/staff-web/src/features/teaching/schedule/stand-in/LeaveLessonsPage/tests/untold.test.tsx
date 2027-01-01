import { counted } from '@ab/core';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { cover, HALA } from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';
import { choose, LIST, openLeave, saveButton } from './page.testing';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
  useBlocker: () => ({ status: 'idle' }),
}));

// The list was read before the lesson's hour and the decision saved after it (docs/83 §5.7).

const S = t.hr.standIn;
const pathOf = (action: string) => `/lessons/${HALA.lesson.id}/${action}`;

async function save(choice: 'cancel' | 'keep') {
  openLeave(mockApi, [HALA]);
  await choose(HALA, choice);
  mockApi.answer('GET', LIST, cover());
  fireEvent.click(saveButton());
  await screen.findByText(counted(S.web.savedCount, 1));
}

beforeEach(() => mockApi.reset());

describe('what is said after a save comes from the server', () => {
  it('a cancel nobody was told of: names the lesson and asks to phone', async () => {
    mockApi.answer('POST', pathOf('cancel'), [{ ...HALA.lesson, told: false }]);
    await save('cancel');
    const said = screen.getByRole('alert').textContent;
    expect(said).toContain('حلا ناصر');
    expect(said).toContain(S.untold.cancel);
  });

  it('«as usual» after the hour: nobody was told either', async () => {
    mockApi.answer('POST', pathOf('keep-in-leave'), { told: false });
    await save('keep');
    expect(screen.getByRole('alert').textContent).toContain(S.untold.keep);
  });

  it('everybody was told: only that it is saved', async () => {
    mockApi.answer('POST', pathOf('cancel'), [{ ...HALA.lesson, told: true }]);
    await save('cancel');
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
