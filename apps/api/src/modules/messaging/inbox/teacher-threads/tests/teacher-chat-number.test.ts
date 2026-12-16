import { describe, expect, it, vi } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { readerOf } from '@/common/settings/settings.fakes';
import { TeacherChatNumberSettings } from '@/modules/messaging/inbox/teacher-threads/teacher-chat.settings';
import { TeacherChatNumber } from '@/modules/messaging/inbox/teacher-threads/teacher-chat-number';
import { TeacherThreadsRepo } from '@/modules/messaging/inbox/teacher-threads/teacher-threads.repo';
import type { TeacherMeRepo } from '@/modules/teaching/lessons/teacher-me/teacher-me.repo';

const ID = 'a0000000-0000-4000-8000-0000000000aa';
const settingsWith = (id: string) =>
  readerOf(TeacherChatNumberSettings, { teacher_chat_number_id: id });
const repoOf = (row: object | null) => {
  const db = fakeDb({ wa_numbers: [{ data: row }] }).db;
  return new TeacherThreadsRepo(db, {} as unknown as TeacherMeRepo);
};

describe('TeacherThreadsRepo.chatNumber: the chosen wa_numbers row, when it can carry a chat', () => {
  it('an enabled chat or notifications number: its id and purpose', async () => {
    const row = { id: ID, purpose: 'notifications', enabled: true };
    expect(await repoOf(row).chatNumber(ID)).toEqual({ id: ID, purpose: 'notifications' });
  });

  it.each([
    ['disabled', { id: ID, purpose: 'chat', enabled: false }],
    ['the calls number', { id: ID, purpose: 'calls', enabled: true }],
    ['gone', null],
  ])('%s: null', async (_name, row) => {
    expect(await repoOf(row).chatNumber(ID)).toBeNull();
  });
});

describe('TeacherChatNumber.pinned', () => {
  it("'' (none chosen) or not a uuid: null, no database read", async () => {
    const repo = { chatNumber: vi.fn() } as unknown as TeacherThreadsRepo;
    expect(await new TeacherChatNumber(settingsWith(''), repo).pinned()).toBeNull();
    expect(await new TeacherChatNumber(settingsWith('junk'), repo).pinned()).toBeNull();
    expect(repo.chatNumber).not.toHaveBeenCalled();
  });

  it('a chosen id: the repo row', async () => {
    const row = { id: ID, purpose: 'chat', enabled: true };
    expect(await new TeacherChatNumber(settingsWith(ID), repoOf(row)).pinned()).toEqual({
      id: ID,
      purpose: 'chat',
    });
  });
});
