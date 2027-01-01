import { counted } from '@ab/core';
import { mockCall } from '@ab/testing/mock-call';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import {
  cover,
  HALA,
  LAYAN,
  MARYAM,
  OMAR,
  STAND_INS,
  YUSUF,
} from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';
import { refusal } from '@/test/leave-harness';
import { accept, buttonIn, choose, LIST, openLeave, rowOf, saveButton } from './page.testing';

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

const S = t.hr.standIn;
const W = S.web;
const pathOf = (row: typeof YUSUF, action: string) => `/lessons/${row.lesson.id}/${action}`;
const never = new Promise<never>(() => undefined);
const [SARA] = STAND_INS.items;

beforeEach(() => {
  mockApi.reset();
  mockApi.answer('GET', `/lessons/${YUSUF.lesson.id}/stand-ins`, STAND_INS);
  mockApi.answer('GET', '/students/teacher-options', []);
});

describe('a row that is on its way cannot change', () => {
  it('its teacher button waits with it', async () => {
    openLeave(mockApi, [YUSUF]);
    mockApi.answer('POST', pathOf(YUSUF, 'reschedule'), never);
    await accept(YUSUF);
    const row = await rowOf(YUSUF);
    fireEvent.click(saveButton());
    await within(row).findByText(W.rowSaving);
    expect(buttonIn(row, W.changeTeacher)).toHaveProperty('disabled', true);
    fireEvent.click(buttonIn(row, W.changeTeacher));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('a list of teachers that was open already changes nothing in it', async () => {
    openLeave(mockApi, [YUSUF]);
    mockApi.answer('POST', pathOf(YUSUF, 'reschedule'), never);
    await accept(YUSUF);
    const row = await rowOf(YUSUF);
    const save = saveButton();
    fireEvent.click(buttonIn(row, W.changeTeacher));
    const dialog = await screen.findByRole('dialog');
    const sara = await within(dialog).findByRole('button', {
      name: `${W.picker.use} ${SARA?.name ?? ''}`,
    });
    fireEvent.click(save);
    await within(row).findByText(W.rowSaving);
    fireEvent.click(sara);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(within(row).getByText(OMAR.name)).toBeTruthy();
    expect(within(row).getByText(W.rowSaving)).toBeTruthy();
  });

  it('the bar says that it saves, not that nothing is ready', async () => {
    openLeave(mockApi, [YUSUF]);
    mockApi.answer('POST', pathOf(YUSUF, 'reschedule'), never);
    await accept(YUSUF);
    const row = await rowOf(YUSUF);
    fireEvent.click(saveButton());
    await within(row).findByText(W.rowSaving);
    expect(screen.queryByText(W.noneReady)).toBeNull();
    expect(screen.getAllByText(W.rowSaving)).toHaveLength(2);
  });
});

describe('a saved row is not saved again when the list could not be read after it', () => {
  it('only the refused one is counted and sent', async () => {
    openLeave(mockApi, [YUSUF, HALA]);
    mockApi.answer('POST', pathOf(YUSUF, 'keep-in-leave'), undefined);
    mockApi.answer('POST', pathOf(HALA, 'cancel'), refusal(503));
    await choose(YUSUF, 'keep');
    await choose(HALA, 'cancel');
    mockApi.answer('GET', LIST, refusal(503));
    fireEvent.click(saveButton());
    await within(await rowOf(YUSUF)).findByText(W.rowSaved);
    await waitFor(() => expect(saveButton()).toHaveProperty('disabled', false));
    expect(screen.getByText(counted(W.ready, 1))).toBeTruthy();
    mockApi.clear('write');
    mockApi.answer('POST', pathOf(HALA, 'cancel'), []);
    fireEvent.click(saveButton());
    await within(await rowOf(HALA)).findByText(W.rowSaved);
    expect(mockApi.writes().map(({ path }) => path)).toEqual([pathOf(HALA, 'cancel')]);
    expect(within(await rowOf(YUSUF)).getByText(W.rowSaved)).toBeTruthy();
  });
});

describe('a saved lesson that is in the list again', () => {
  it('waits for an answer like any other, and can be sent', async () => {
    const client = openLeave(mockApi, [YUSUF]);
    mockApi.answer('POST', pathOf(YUSUF, 'keep-in-leave'), undefined);
    await choose(YUSUF, 'keep');
    mockApi.answer('GET', LIST, cover());
    fireEvent.click(saveButton());
    await screen.findByText(W.allDecided);
    mockApi.answer('GET', LIST, cover(YUSUF));
    await act(async () => client.invalidateQueries({ queryKey: ['lessons'] }));
    const row = await rowOf(YUSUF);
    expect(within(row).queryByText(W.rowSaved)).toBeNull();
    await choose(YUSUF, 'keep');
    expect(saveButton()).toHaveProperty('disabled', false);
  });
});

describe('the bar counts what is left (docs/83 §5.3)', () => {
  it('says how many of the lessons will be saved', async () => {
    openLeave(mockApi, [YUSUF, MARYAM, HALA, LAYAN]);
    await accept(YUSUF, MARYAM);
    await choose(HALA, 'stand_in');
    await choose(LAYAN, 'stand_in');
    expect(screen.getByText(counted(W.readyOf, 2).replace('{of}', '4'))).toBeTruthy();
  });

  it('a stand-in with nobody chosen does not say that anybody is told', async () => {
    openLeave(mockApi, [HALA, LAYAN]);
    const nobody = await choose(HALA, 'stand_in');
    expect(within(nobody).getByText(W.missing.person)).toBeTruthy();
    const asked = await choose(LAYAN, 'stand_in');
    expect(within(asked).getByText(W.missing.answer)).toBeTruthy();
    expect(screen.queryByText(S.told.stand_in)).toBeNull();
  });
});
