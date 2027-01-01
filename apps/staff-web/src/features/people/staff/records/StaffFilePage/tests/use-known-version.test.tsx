import { aStaffMember } from '@ab/shared/testing';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, test } from 'vitest';
import { ApiError } from '@ab/web-kit';
import { staffFile } from '@/features/people/staff/api';
import { useKnownVersion } from '@/features/people/staff/records/StaffFilePage/use-known-version';

const FILE = aStaffMember().file();
const NEWER = { ...FILE, version: 5 };
const changed = new ApiError(409, { code: 'changed' });
const stays = FILE.version;

test.each([
  { what: 'moves on to what the server holds', error: changed, held: NEWER, expected: 5 },
  { what: 'stays when the file is gone', error: changed, held: undefined, expected: stays },
  { what: 'stays otherwise', error: new ApiError(500, {}), held: NEWER, expected: stays },
])('$what', ({ error, held, expected }) => {
  const client = new QueryClient();
  client.setQueryData(staffFile(FILE.id).queryKey, held);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useKnownVersion(FILE), { wrapper });
  act(() => result.current.moveOn(error));
  expect(result.current.known).toBe(expected);
});
