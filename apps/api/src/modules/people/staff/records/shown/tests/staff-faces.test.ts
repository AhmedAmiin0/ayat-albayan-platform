import { describe, expect, it, vi } from 'vitest';
import type { StaffPhotos } from '@/common/storage/avatars/staff-photos';
import { StaffFaces } from '@/modules/people/staff/records/shown/staff-faces';
import type { StaffPeopleRepo } from '@/modules/people/staff/records/store';
import { ID } from '@/modules/people/staff/records/tests/staff-records.rows';

const TEACHER_PHOTO = 'https://files.test/teacher.jpg';
const LOGIN_PHOTO = 'https://files.test/login.jpg';
const row = (id: string, teacher_id: string | null, profile_id: string | null) => ({
  ...{ id, name: `موظف ${id.slice(-1)}`, teacher_id, profile_id },
});

function faces(named: ReturnType<typeof row>[] = []) {
  const photos = {
    ofTeachers: vi.fn(async () => new Map([[ID.teacher, TEACHER_PHOTO]])),
    ofProfiles: vi.fn(async () => new Map([[ID.login, LOGIN_PHOTO]])),
  };
  const people = { named: vi.fn(async () => named) };
  const service = new StaffFaces(
    people as unknown as StaffPeopleRepo,
    photos as unknown as StaffPhotos,
  );
  return { service, photos, people };
}

describe('the faces of staff', () => {
  it("shows a login's photo, a teacher's where there is no login, and none for the rest", async () => {
    const { service, photos } = faces();
    const rows = [
      row(ID.member, ID.teacher, ID.login),
      row(ID.other, ID.teacher, null),
      row(ID.top, null, null),
    ];
    const urls = await service.photos(rows);
    expect(rows.map((one) => urls.get(one.id) ?? null)).toEqual([
      ...[LOGIN_PHOTO, TEACHER_PHOTO, null],
    ]);
    expect(photos.ofTeachers.mock.calls).toEqual([[[ID.teacher]]]);
    expect(photos.ofProfiles.mock.calls).toEqual([[[ID.login]]]);
  });

  it('names the leaders of a page once each, with their photos', async () => {
    const { service, people } = faces([row(ID.leader, ID.teacher, null)]);
    const found = await service.named([ID.leader, null, ID.leader]);
    expect([...found]).toEqual([
      [ID.leader, { id: ID.leader, name: 'موظف 8', avatar_url: TEACHER_PHOTO }],
    ]);
    expect(people.named.mock.calls).toEqual([[[ID.leader, ID.leader]]]);
  });
});
