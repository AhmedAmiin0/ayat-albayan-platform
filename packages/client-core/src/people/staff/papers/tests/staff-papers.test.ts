import { aPaper, aPaperKind } from '@ab/shared/testing';
import { describe, expect, it, type Mock, vi } from 'vitest';
import { callWith, signedUploader } from '../../../../core/http';
import {
  myPaperCalls,
  myPapersQuery,
  paperMutations,
  staffKeys as keys,
  staffPaperCalls,
  staffPaperKindMutations,
  staffPaperKindsQuery,
  staffPapersQuery,
} from '../..';

const ID = 'a1000000-0000-4000-8000-000000000001';
const SIGNED = {
  bucket: 'staff-papers',
  path: 'x/y.pdf',
  token: 't',
  signed_url: 'https://files.example.org/put',
};
const FILE = { body: new Uint8Array([1, 2, 3]), contentType: 'application/pdf' };
const DRAFT = { kind_id: aPaperKind('identity').build().id, valid_until: '2031-05-18' };

type Send = (sent: { method?: string | undefined; path: string }) => Promise<unknown>;
const answering = (...answers: unknown[]) => {
  const request = vi.fn<Send>(async () => answers.shift());
  return { request, call: callWith({ request }) };
};
const sentBy = (request: Mock<Send>) =>
  request.mock.calls.map(([{ method = 'GET', path }]) => `${method} ${path}`);

describe('adding a paper', () => {
  it.each([
    [
      "somebody's",
      `/hr/staff/${ID}/papers`,
      (call: ReturnType<typeof callWith>) => staffPaperCalls(call, ID),
    ],
    ['the own', '/hr/me/papers', myPaperCalls],
  ])('%s: signs a slot, uploads the file, then registers it', async (_label, root, callsOf) => {
    const paper = aPaper().build();
    const { call, request } = answering(SIGNED, paper);
    const upload = vi.fn(async () => ({ error: null }));
    const { add } = paperMutations(callsOf(call), signedUploader(upload));
    const draft = { ...DRAFT, file: FILE, mime: 'application/pdf' as const, size: 3 };
    await expect(add.mutationFn(draft)).resolves.toEqual(paper);
    expect(sentBy(request)).toEqual([`POST ${root}/upload-url`, `POST ${root}`]);
    expect(upload).toHaveBeenCalledWith(SIGNED, FILE);
    expect(request).toHaveBeenLastCalledWith(
      expect.objectContaining({ body: { ...DRAFT, path: SIGNED.path } }),
    );
    expect(add.staleKeys()).toEqual([keys.people(), keys.me()]);
  });

  it('registers nothing when the file did not arrive', async () => {
    const { call, request } = answering(SIGNED);
    const upload = signedUploader(async () => ({ error: new Error('refused') }));
    const { add } = paperMutations(myPaperCalls(call), upload);
    const draft = { ...DRAFT, file: FILE, mime: 'application/pdf' as const, size: 3 };
    await expect(add.mutationFn(draft)).rejects.toThrow('refused');
    expect(request).toHaveBeenCalledTimes(1);
  });
});

describe('opening and removing a paper', () => {
  it('opens with a write, so the log line comes first, and refreshes nothing', async () => {
    const { call, request } = answering({ url: 'https://files.example.org/x' });
    const { open } = paperMutations(staffPaperCalls(call, ID), vi.fn());
    await expect(open.mutationFn(ID)).resolves.toEqual({ url: 'https://files.example.org/x' });
    expect(sentBy(request)).toEqual([`POST /hr/staff/${ID}/papers/${ID}/open`]);
    expect(open.staleKeys()).toEqual([]);
  });

  it('removes one of somebody', async () => {
    const { call, request } = answering(undefined);
    await staffPaperCalls(call, ID).remove(ID);
    expect(sentBy(request)).toEqual([`DELETE /hr/staff/${ID}/papers/${ID}`]);
  });
});

describe('the reads', () => {
  it('sit under the person, the own page and the kinds', () => {
    const { call } = answering();
    expect(staffPapersQuery(call, ID).queryKey.slice(0, 2)).toEqual(keys.people());
    expect(myPapersQuery(call).queryKey.slice(0, 2)).toEqual(keys.me());
    expect(staffPaperKindsQuery(call).queryKey.slice(0, 2)).toEqual(keys.paperKinds());
  });

  it('a changed kind repaints the kinds and every chip', () => {
    const { edit } = staffPaperKindMutations(answering().call);
    expect(edit.staleKeys()).toEqual([keys.paperKinds(), keys.people(), keys.me()]);
  });
});
