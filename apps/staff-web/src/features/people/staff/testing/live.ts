import { act, waitFor } from '@testing-library/react';
import { expect, vi } from 'vitest';
import { HUDA } from './people';

// Tests only: the socket, played by hand. A test puts `supabase` in place of the kit's own client.

type Hear = (message: { payload: unknown }) => void;

const heard: Hear[] = [];
const channel = {
  on: (_type: string, _filter: object, hear: Hear) => (heard.push(hear), channel),
  subscribe: () => channel,
};
export const supabase = {
  channel: vi.fn((_topic: string) => channel),
  removeChannel: vi.fn(async () => 'ok'),
  realtime: { setAuth: vi.fn(async () => undefined) },
};

export const joined = () => supabase.channel.mock.calls.map(([topic]) => topic);

/** Somebody else changed a person of the staff list. */
export async function tell(): Promise<void> {
  await waitFor(() => expect(heard).toHaveLength(1));
  const payload = { member_id: HUDA.id };
  act(() => heard[0]?.({ payload: { kind: 'staff_member.changed', payload } }));
}

export function hangUp(): void {
  heard.length = 0;
  supabase.channel.mockClear();
}
