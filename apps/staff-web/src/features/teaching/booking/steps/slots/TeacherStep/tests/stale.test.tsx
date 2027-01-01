import { byPath, mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { showStep } from './teacher-step.fixture';
import { ALI, byPart, cardsOf, MAN, SARA, WOMAN } from './teacher-step-data.fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const START = '2026-10-04T14:00:00.000Z';
const LATER = '2026-10-07T14:00:00.000Z';
const teacher = (name: string) => screen.findByRole('radio', { name: new RegExp(name) });

afterEach(cleanup);

describe('a teacher picked before the list changed', () => {
  it('is picked no more, nor his start, when the list of the child does not hold him', async () => {
    mockApi.onRead(() => Promise.resolve(cardsOf({ girl_list: 'women_only' }, WOMAN)));
    const seen = showStep({
      draft: { students: [SARA], teacher: MAN, startsAt: START, extra: [LATER] },
    });
    expect(await teacher('أبرار')).toHaveProperty('checked', false);
    expect(seen.draft).toMatchObject({ teacher: null, startsAt: null, extra: [] });
  });

  it('the first of the children who leaves him out decides', async () => {
    mockApi.onRead(byPart({ [ALI.id]: [MAN, WOMAN], [SARA.id]: [WOMAN] }));
    const seen = showStep({ draft: { students: [ALI, SARA], teacher: MAN, startsAt: START } });
    await teacher('أبرار');
    expect(seen.draft.teacher).toBeNull();
  });

  it('stays when the list holds him, and while no list could be read', async () => {
    mockApi.onRead(() => Promise.resolve([MAN, WOMAN]));
    const listed = showStep({ draft: { students: [ALI], teacher: MAN, startsAt: START } });
    expect(await teacher('عمر')).toHaveProperty('checked', true);
    expect(listed.draft.startsAt).toBe(START);
    cleanup();
    mockApi.onRead(() => Promise.reject(new Error('offline')));
    const unread = showStep({ draft: { students: [ALI], teacher: MAN } });
    await screen.findByRole('alert');
    expect(unread.draft.teacher?.id).toBe(MAN.id);
  });

  it('a suggested teacher missing from the first list is not picked by itself later', async () => {
    mockApi.onRead(
      byPath((path: string) => Promise.resolve(path.includes('program=quran') ? [WOMAN] : [MAN])),
    );
    const hint = { teacherId: MAN.id, startsAt: null };
    showStep({ draft: { students: [ALI], program: 'quran' }, hint });
    await teacher('أبرار');
    fireEvent.click(screen.getByRole('button', { name: t.enums.program.arabic }));
    expect(await teacher('عمر')).toHaveProperty('checked', false);
  });
});
