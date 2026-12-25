import { aPaper, aPaperKind } from '@ab/shared/testing';
import { describe, expect, it, type Mock, vi } from 'vitest';
import { callWith, signedUploader } from '../../../../core/http';
import {
  myPaperCalls,
  myPapersQuery,
  paperMutations,
  staffFileQuery,
  staffKeys as keys,
  staffMeQuery,
  staffPageQuery,
  staffPaperCalls,
  staffPaperKindMutations,
  staffPaperKindsQuery,
  staffPaperMutations,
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

  it('accepts what the person sent, and removes one', async () => {
    const accepted = aPaper().until('2027-01-03', 12).build();
    const { call, request } = answering(accepted, undefined);
    const { accept, remove } = staffPaperMutations(staffPaperCalls(call, ID));
    const body = { valid_until: '2027-01-03' };
    await expect(accept.mutationFn({ paperId: ID, body })).resolves.toEqual(accepted);
    expect(request).toHaveBeenLastCalledWith(expect.objectContaining({ body }));
    await remove.mutationFn({ id: ID, state: 'ended' });
    const path = `/hr/staff/${ID}/papers/${ID}`;
    expect(sentBy(request)).toEqual([`POST ${path}/accept`, `DELETE ${path}?seen=accepted`]);
    expect(accept.staleKeys()).toEqual([keys.people(), keys.me()]);
    expect(remove.staleKeys()).toEqual([keys.people(), keys.me()]);
  });
});

describe('removing a paper', () => {
  it.each([
    ['waiting', 'waiting'],
    ['valid', 'accepted'],
    ['ending', 'accepted'],
    ['ended', 'accepted'],
  ] as const)('one shown as %s is asked for as %s', async (state, seen) => {
    const { call, request } = answering(undefined);
    await staffPaperMutations(staffPaperCalls(call, ID)).remove.mutationFn({ id: ID, state });
    expect(sentBy(request)).toEqual([`DELETE /hr/staff/${ID}/papers/${ID}?seen=${seen}`]);
  });
});

describe('the reads', () => {
  it('sit under the person, the own page and the kinds', () => {
    const { call } = answering();
    expect(staffPapersQuery(call, ID).queryKey.slice(0, 2)).toEqual(keys.people());
    expect(myPapersQuery(call).queryKey.slice(0, 2)).toEqual(keys.me());
    expect(staffPaperKindsQuery(call).queryKey.slice(0, 2)).toEqual(keys.paperKinds());
  });

  it('keeps nothing of a paper on the phone', () => {
    const { call } = answering();
    const reads = [
      staffPapersQuery(call, ID),
      myPapersQuery(call),
      staffPageQuery(call, {}),
      staffFileQuery(call, ID),
      staffMeQuery(call),
    ];
    expect(reads.map(({ meta }) => meta)).toEqual(reads.map(() => ({ noPersist: true })));
  });
});

describe('the kinds of papers', () => {
  const kind = aPaperKind('identity').build();

  it('adds one, and changes one by its id', async () => {
    const { call, request } = answering(kind, kind);
    const { add, edit } = staffPaperKindMutations(call);
    const audience = 'teachers' as const;
    const names = { name_ar: 'شهادة خبرة', name_en: null };
    const body = { ...names, audience, required: false, keep_months: 12, remind_days: [30] };
    await expect(add.mutationFn(body)).resolves.toEqual(kind);
    await expect(edit.mutationFn({ id: kind.id, patch: { active: false } })).resolves.toEqual(kind);
    expect(sentBy(request)).toEqual(['POST /hr/paper-kinds', `PATCH /hr/paper-kinds/${kind.id}`]);
    expect(request).toHaveBeenLastCalledWith(expect.objectContaining({ body: { active: false } }));
  });

  it('a new or changed one repaints the kinds and every chip', () => {
    const { add, edit } = staffPaperKindMutations(answering().call);
    for (const { staleKeys } of [add, edit]) {
      expect(staleKeys()).toEqual([keys.paperKinds(), keys.people(), keys.me()]);
    }
  });
});
