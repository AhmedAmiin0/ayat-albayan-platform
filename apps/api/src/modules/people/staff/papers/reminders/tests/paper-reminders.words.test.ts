import ar from '@ab/shared/i18n/ar.json';
import { describe, expect, it } from 'vitest';
import { ID, identity } from '@/modules/people/staff/papers/tests/staff-papers.rows';
import {
  bellKey,
  given,
  KEY,
  OFFICE,
  one,
  paper,
} from '@/modules/people/staff/papers/reminders/tests/paper-reminders.fakes';

describe('StaffPaperReminders: what a notice says and to whom', () => {
  it('opens the papers and names neither the person nor the kind', async () => {
    const { reminders, push } = given({});
    await reminders.run();
    const events = push.notifyProfiles.mock.calls.map(([event]) => event);
    const body =
      'ورقة أو عقد واحد آخر يوم فيه السبت 20 فبراير. افتح قائمة الموظفين لمعرفة التفاصيل.';
    const opens = { kind: 'meeting_invite', vars: {}, data: { open: 'staff_papers' } };
    expect(events).toMatchObject([
      { ...opens, wording: { title: ar.hr.papers.officeReminder.title, body } },
      { ...opens, wording: ar.hr.papers.reminder },
    ]);
    expect(JSON.stringify(events)).not.toContain(identity.name_ar);
  });

  it('tells the office once of all that ends on one day, with the number', async () => {
    const others = Array.from({ length: 3 }, (_, n) =>
      one({ profile_id: null, papers: [{ ...paper, id: `${ID.paper.slice(0, -1)}${n}` }] }),
    );
    const { reminders, push } = given({ people: others });
    await reminders.run();
    expect(push.notifyProfiles).toHaveBeenCalledTimes(1);
    const [event] = push.notifyProfiles.mock.calls[0] ?? [];
    expect(event?.wording?.body).toMatch(/^3 أوراق أو عقود آخر يوم فيها السبت 20 فبراير/);
    const told = given({ people: others.slice(1), told: [bellKey(`${OFFICE}:30`, ID.admin)] });
    expect(await told.rung()).toEqual([]);
  });

  it('keeps what ends on different days apart', async () => {
    const people = [
      one({ profile_id: null }),
      one({ papers: [{ ...paper, valid_until: '2027-02-19' }] }),
    ];
    const subjects = (await given({ people }).rung()).map(([subject]) => subject);
    expect(subjects.slice(0, 2)).toEqual([`${OFFICE}:30`, 'staff_ends:2027-02-19:30']);
  });

  it('rings a holder once for their own paper', async () => {
    const people = [one({ profile_id: ID.admin })];
    expect(await given({ people }).rung()).toEqual([[`${OFFICE}:30`, [ID.admin]]]);
  });

  it('leaves out who was told, and asks for all of them at once', async () => {
    const asked = [bellKey(`${OFFICE}:30`, ID.admin), bellKey(`${KEY}:30`, ID.login)];
    const told = given({ told: asked.slice(0, 1) });
    expect(await told.rung()).toEqual([[`${KEY}:30`, [ID.login]]]);
    expect(told.notices.told).toHaveBeenCalledExactlyOnceWith(asked);
    const everybody = given({ told: asked });
    expect(await everybody.rung()).toEqual([]);
  });

  it('waits for the morning of the academy and reads nothing before it', async () => {
    const night = given({ at: '2027-01-21T07:59' });
    expect(await night.rung()).toEqual([]);
    for (const asked of [night.notices.ending, night.notices.holders, night.kinds.all])
      expect(asked).not.toHaveBeenCalled();
    expect(await given({ at: '2027-01-21T08:00' }).rung()).toHaveLength(2);
  });
});
