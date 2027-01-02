import { aContract, aStaffMember } from '@ab/shared/testing';
import { describe, expect, it, vi } from 'vitest';
import { callWith } from '../../../../core/http';
import {
  staffCandidatesQuery,
  staffDepartmentsQuery,
  staffEndingQuery,
  staffFileQuery,
  staffKeys as keys,
  staffMeQuery,
  staffPageQuery,
  staffRecordMutations,
} from '../..';

const ID = 'a1000000-0000-4000-8000-000000000001';
const CONTRACT = 'a1000000-0000-4000-8000-000000000002';

const answering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  return { request, call: callWith({ request }) };
};
const startsWith = (key: readonly unknown[], prefix: readonly unknown[]) =>
  prefix.every((part, at) => key[at] === part);

describe('the reads of the staff file', () => {
  const { call } = answering({});

  it('asks for a page with its filters and reads it strictly', async () => {
    const page = {
      items: [aStaffMember().row()],
      next_cursor: 'c2',
      counts: { working: 1 },
      server_now: '2026-12-22T09:00:00.000Z',
    };
    const client = answering(page);
    const options = staffPageQuery(client.call, { q: 'هدى', department: 'none' });
    await expect(options.queryFn()).resolves.toEqual(page);
    const path = `/hr/staff?q=${encodeURIComponent('هدى')}&department=none`;
    expect(client.request).toHaveBeenCalledWith(expect.objectContaining({ method: 'GET', path }));
    await expect(staffPageQuery(answering({}).call, {}).queryFn()).rejects.toThrow();
  });

  it('keeps every read of a person under the people key', () => {
    const reads = [
      staffPageQuery(call, {}),
      staffFileQuery(call, ID),
      staffEndingQuery(call, ID),
      staffCandidatesQuery(call),
    ];
    expect(reads.every(({ queryKey }) => startsWith(queryKey, keys.people()))).toBe(true);
    expect(new Set(reads.map(({ queryKey }) => JSON.stringify(queryKey))).size).toBe(4);
  });

  it('keeps departments and the own page under their own keys', () => {
    expect(startsWith(staffDepartmentsQuery(call).queryKey, keys.departments())).toBe(true);
    expect(startsWith(staffMeQuery(call).queryKey, keys.me())).toBe(true);
  });
});

describe('the writes of the staff file', () => {
  const file = aStaffMember().contracts(aContract().build()).file();

  it('sends a change with the version it read', async () => {
    const { call, request } = answering(file);
    const { edit } = staffRecordMutations(call);
    const patch = { version: 3, job_title: 'مشرفة' };
    await expect(edit.mutationFn({ id: ID, patch })).resolves.toEqual(file);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'PATCH', path: `/hr/staff/${ID}`, body: patch }),
    );
    expect(edit.staleKeys()).toEqual([keys.people(), keys.departments(), keys.me()]);
  });

  it('renews and corrects a contract under its person', async () => {
    const { call, request } = answering(aContract().build());
    const writes = staffRecordMutations(call);
    const patch = { until_day: '2027-01-03' };
    await writes.editContract.mutationFn({ id: ID, contractId: CONTRACT, patch });
    const path = `/hr/staff/${ID}/contracts/${CONTRACT}`;
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ path, body: patch }));
    expect(writes.addContract.staleKeys()).toEqual([keys.people()]);
  });

  it('deletes a row entered by mistake', async () => {
    const { call, request } = answering(undefined);
    const { remove } = staffRecordMutations(call);
    await remove.mutationFn(ID);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'DELETE', path: `/hr/staff/${ID}` }),
    );
    expect(remove.staleKeys()).toEqual([keys.people(), keys.departments(), keys.me()]);
  });

  it('ends the work and takes the end back on one path', async () => {
    const { call, request } = answering(file);
    const writes = staffRecordMutations(call);
    const body = { ended_on: '2026-12-31', end_kind: 'resigned' as const, version: 1 };
    await writes.end.mutationFn({ id: ID, body });
    await writes.undoEnd.mutationFn({ id: ID, version: 2 });
    const sent = request.mock.calls.map((args: unknown[]) => args[0]);
    expect(sent).toEqual([
      expect.objectContaining({ method: 'POST', path: `/hr/staff/${ID}/end`, body }),
      expect.objectContaining({ method: 'DELETE', path: `/hr/staff/${ID}/end?version=2` }),
    ]);
  });
});
