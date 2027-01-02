import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MeetingInviteeInput } from '@ab/schedule';
import { PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { ADMIN } from '@/modules/teaching/classroom/classroom.fakes';
import {
  MEETING_ID,
  meetingRow,
  NOW,
  scheduledRow,
} from '@/modules/teaching/classroom/internal-meetings/internal-meetings.fakes';
import { MeetingInviteeRepo } from '@/modules/teaching/classroom/meetings/invites/meeting-invitee.repo';
import {
  openThread,
  stored,
} from '@/modules/teaching/classroom/meetings/invites/meeting-invites.fakes';
import { meetingServices } from '@/modules/teaching/classroom/meetings/schedule/meeting-services.fakes';

// Who is a teacher decides the links: one read for the whole list, before anything is stored.

const API = 'https://api.example.test';
const ten = Array.from({ length: 10 }, (_, i) => i);
const idOf = (group: string, i: number) => `${group}0000000-0000-4000-8000-00000000000${i}`;
const staff = ten.map((i) => ({ kind: 'staff', profileId: idOf('f', i) }) as const);
const students = ten.map((i) => ({ kind: 'student', studentId: idOf('1', i) }) as const);
const phones = ten.map((i) => ({ kind: 'phone', phone: `+20100000020${i}` }) as const);
const MIXED: MeetingInviteeInput[] = [...staff, ...students, ...phones];
const [PICKED, TYPED] = [idOf('f', 3), '+201000000204'];
/** One picked from the staff, one typed by the number on record. */
const TEACHERS: FakeResult = {
  data: [
    { id: 't1', profile_id: PICKED, phone_e164: '+201000000301' },
    { id: 't2', profile_id: idOf('a', 1), phone_e164: TYPED },
  ],
};
const DOWN: FakeResult = { error: PG_ERRORS.other };
const REQ = '00000000-0000-4000-8000-0000000000bb';

/** The teachers table answers in turn; the meeting and its rows are found again once stored. */
function services(...answers: FakeResult[]) {
  const s = meetingServices();
  const f = fakeDb({ teachers: answers });
  const repo = new MeetingInviteeRepo(f.db);
  const { picks, invitees, threads } = s.m;
  picks.teachersAmong.mockImplementation((asked: never) => repo.teachersAmong(asked));
  picks.staff.mockResolvedValue(
    staff.map((p) => ({ id: p.profileId, full_name: 'مريم', role: 'teacher', tz: 'UTC' })),
  );
  picks.students.mockResolvedValue(
    students.map(({ studentId: id }, i) => {
      const guardian = { id, name: 'أم سهيلة', phone_e164: `+20100000010${i}`, tz: 'UTC' };
      return { id, name: 'سهيلة', code: null, guardian };
    }),
  );
  threads.thread.mockImplementation(async (phone: string) => openThread(phone, NOW));
  invitees.forMeeting.mockImplementation(async () =>
    invitees.insert.mock.settledResults.flatMap((r) => (r.type === 'fulfilled' ? r.value : [])),
  );
  s.mq.byId.mockResolvedValue(scheduledRow());
  s.mq.byRequest.mockImplementation(async () =>
    s.mq.insert.mock.calls.length > 0 ? meetingRow() : null,
  );
  const add = (list = MIXED) => s.invites.add({ user: ADMIN, id: MEETING_ID, invitees: list }, NOW);
  const create = () =>
    s.create.create({ user: ADMIN, body: { clientRequestId: REQ, invitees: MIXED } }, NOW);
  return { s, reads: f.trips, add, create };
}

type Made = ReturnType<typeof services>;
const reached = ({ s }: Made) => ({
  rows: s.m.invitees.insert.mock.calls.flatMap(([rows]) => rows).length,
  bells: s.m.push.notifyProfiles.mock.calls.length,
  texts: s.m.threads.enqueue.mock.calls.length,
});
const NOBODY = { rows: 0, bells: 0, texts: 0 };
const EVERYONE = { rows: 30, bells: 10, texts: 20 };

beforeEach(() => vi.stubEnv('API_PUBLIC_URL', API));
afterEach(() => vi.unstubAllEnvs());

describe('who among the invitees is a teacher', () => {
  it('30 mixed invitees: one read, and only the two teachers get a link of the staff app', async () => {
    const made = services(...MIXED.map(() => TEACHERS));
    const results = await made.add();
    expect(made.reads).toEqual(['teachers']);
    expect(reached(made)).toEqual(EVERYONE);
    const own = results.map((r) => r.link ?? '').filter((l) => l.startsWith(`${API}/join/`));
    expect(own).toEqual([
      `${API}/join/${MEETING_ID}.meeting`,
      expect.stringMatching(/\/join\/[A-Za-z0-9_-]{43}\.meeting$/),
    ]);
    expect(results.map((r) => own.includes(r.link ?? ''))).toEqual(
      MIXED.map((i) => i === staff[3] || i === phones[4]),
    );
  });

  it('the read fails: no row, no bell, no text, and the next press reaches all', async () => {
    const made = services(DOWN, TEACHERS);
    await expect(made.add()).rejects.toThrow('boom');
    expect(reached(made)).toEqual(NOBODY);
    expect(await made.add()).toHaveLength(30);
    expect(reached(made)).toEqual(EVERYONE);
  });

  it('the read fails for a new meeting: no meeting either, and the next press reaches all', async () => {
    const made = services(DOWN, TEACHERS);
    await expect(made.create()).rejects.toThrow('boom');
    expect(made.s.mq.insert).not.toHaveBeenCalled();
    expect(reached(made)).toEqual(NOBODY);
    expect(await made.create()).toMatchObject({ replayed: false });
    expect(made.reads).toEqual(['teachers', 'teachers']);
    expect(reached(made)).toEqual(EVERYONE);
  });

  it('no public address of the api, or families alone: no read', async () => {
    const families = services();
    await families.add([...students]);
    expect(families.reads).toEqual([]);
    vi.stubEnv('API_PUBLIC_URL', '');
    const local = services();
    await local.add();
    expect([local.reads, reached(local)]).toEqual([[], EVERYONE]);
  });
});

describe('an invitation sent again', () => {
  const typed = stored({
    ...{ meeting_id: MEETING_ID, kind: 'phone', phone_e164: TYPED, display_name: TYPED },
    ...{ channel: 'whatsapp', status: 'sent' },
  });
  const resend = ({ s }: Made) => {
    s.m.invitees.byId.mockResolvedValue(typed);
    const input = { user: ADMIN, id: MEETING_ID, inviteeId: typed.id, clientRequestId: REQ };
    return s.invites.resend(input, NOW);
  };

  it('one read for that invitee, whose new link opens the staff app too', async () => {
    const made = services(TEACHERS);
    const { link } = await resend(made);
    expect(link).toMatch(/^https:\/\/api\.example\.test\/join\/[A-Za-z0-9_-]{43}\.meeting$/);
    expect(made.reads).toEqual(['teachers']);
  });

  it('the read fails: no text, and the link they hold keeps working', async () => {
    const made = services(DOWN);
    await expect(resend(made)).rejects.toThrow('boom');
    expect(made.s.m.invitees.update).not.toHaveBeenCalled();
    expect(reached(made)).toEqual(NOBODY);
  });
});
