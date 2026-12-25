import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  staffApp,
  USERS,
  type StaffApp,
} from '@/modules/people/staff/records/tests/staff-records.fakes';
import { ID } from '@/modules/people/staff/records/tests/staff-records.rows';

const PHOTO = 'https://files.test/photo.jpg';
const teacher = { teacher_id: ID.teacher, profile_id: null, name: 'هدى سمير', role: 'teacher' };
const login = { teacher_id: null, profile_id: ID.login, name: 'نورة سالم', role: 'sales' };

describe('adding the people who are there already', () => {
  let t: StaffApp;
  beforeAll(async () => {
    t = await staffApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => t.reset());

  const candidates = (token: 'admin' | 'person' = 'admin') =>
    t.call({ method: 'GET', url: '/hr/staff/candidates', token });
  const add = (body: object, token: 'admin' | 'person' = 'admin') =>
    t.call({ method: 'POST', url: '/hr/staff/import', body, token });

  it('lists who is not entered yet, with their photos', async () => {
    t.imports.candidates.mockResolvedValue([
      { ...teacher, role: 'teacher', active: true },
      { ...login, role: 'sales', active: true },
    ]);
    t.photos.ofProfiles.mockResolvedValue(new Map([[ID.login, PHOTO]]));
    expect(await candidates()).toEqual({
      status: 200,
      body: {
        items: [
          { ...teacher, avatar_url: null, active: true, same_name_file: null },
          { ...login, avatar_url: PHOTO, active: true, same_name_file: null },
        ],
      },
    });
  });

  it('names the file without an account that has the same name, however it is written', async () => {
    const file = { id: ID.member, name: 'هُدي  سمير' };
    t.imports.candidates.mockResolvedValue([
      { ...teacher, role: 'teacher', active: true },
      { ...login, role: 'sales', active: true },
    ]);
    t.imports.withoutAccount.mockResolvedValue([file, { id: ID.leader, name: 'نورة سالم علي' }]);
    const { body } = await candidates();
    expect(body).toMatchObject({
      items: [
        { name: 'هدى سمير', same_name_file: file },
        { name: 'نورة سالم', same_name_file: null },
      ],
    });
    expect(t.imports.withoutAccount).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['عبد الرحمن علي', 'عبدالرحمن علي'],
    ['عبدالرحمن علي', 'عبد الرحمن علي'],
  ])('names the file «%s» for the account «%s»: a space more or less', async (own, account) => {
    const file = { id: ID.member, name: own };
    const active = { ...login, name: account, role: 'sales', active: true } as const;
    t.imports.candidates.mockResolvedValue([active]);
    t.imports.withoutAccount.mockResolvedValue([file]);
    expect((await candidates()).body).toMatchObject({ items: [{ same_name_file: file }] });
  });

  it('adds the chosen in one call and says why somebody was left out', async () => {
    const skipped = [{ teacher_id: null, profile_id: ID.login, reason: 'already_there' as const }];
    t.imports.add.mockResolvedValue({ added: [ID.member], skipped });
    const people = [{ teacher_id: ID.teacher }, { profile_id: ID.login }];
    const { status, body } = await add({ people });
    expect([status, body]).toEqual([201, { added: [ID.member], skipped }]);
    expect(t.imports.add.mock.calls).toEqual([[people, USERS.admin.id]]);
  });

  it('refuses an empty list, somebody without an id and more than 200', async () => {
    const many = Array.from({ length: 201 }, () => ({ teacher_id: ID.teacher }));
    for (const people of [[], [{}], many]) expect((await add({ people })).status).toBe(400);
    expect(t.imports.add).not.toHaveBeenCalled();
  });

  it('needs staff.write', async () => {
    t.holds('staff.read', 'staff.papers');
    expect((await candidates('person')).status).toBe(403);
    expect((await add({ people: [{ teacher_id: ID.teacher }] }, 'person')).status).toBe(403);
    expect(t.imports.candidates).not.toHaveBeenCalled();
    expect(t.imports.add).not.toHaveBeenCalled();
  });
});
