import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { meQuery, t, type Me } from '@ab/web-kit';
import { fakeClient } from '@ab/web-kit/testing';
import { bySend, mockCall } from '@ab/testing/mock-call';
import { StaffClassroomPage } from './StaffClassroomPage';

const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const C = t.classroom;
const press = async (name: string) =>
  void fireEvent.click(await screen.findByRole('button', { name }));

/** The room once and again after «ادخل مرة أخرى»: each opening is a client of its own. */
function open() {
  const query = new QueryClient();
  const me: Me = { id: 'u1', email: null, role: 'teacher', permissions: [] };
  query.setQueryData(meQuery.queryKey, me);
  const [first, second] = [fakeClient({ micOn: true, camOn: true }), fakeClient()];
  const make = vi.fn().mockReturnValueOnce(first).mockReturnValueOnce(second);
  const view = render(
    <QueryClientProvider client={query}>
      <StaffClassroomPage lessonId="l-9" make={make} />
    </QueryClientProvider>,
  );
  return { first, second, view };
}

describe('StaffClassroomPage: joining again', () => {
  beforeEach(() => {
    let token = 0;
    apiSend.mockImplementation(async () => {
      token += 1;
      return { url: 'wss://lk', token: `t${token}`, room: 'lesson-9', role: 'teacher' };
    });
  });

  it('keeps the camera closed that was closed before leaving', async () => {
    const { first, second } = open();
    await press(C.camOff);
    await press(C.leave);
    await press(C.rejoin);
    await waitFor(() => expect(second.connect).toHaveBeenCalledOnce());
    expect(first.connect.mock.calls[0]?.[2]).toBeUndefined();
    expect(second.connect.mock.calls[0]?.[2]).toEqual({ mic: true, cam: false });
  });

  it('without a press it starts with the page’s own choice, as the first time', async () => {
    const { second } = open();
    await press(C.leave);
    await press(C.rejoin);
    await waitFor(() => expect(second.connect).toHaveBeenCalledOnce());
    expect(second.connect.mock.calls[0]?.[2]).toBeUndefined();
  });

  it('a fresh visit forgets the last one’s presses', async () => {
    const before = open();
    await press(C.camOff);
    before.view.unmount();
    const { first } = open();
    await waitFor(() => expect(first.connect).toHaveBeenCalledOnce());
    expect(first.connect.mock.calls[0]?.[2]).toBeUndefined();
  });
});
