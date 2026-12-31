// Test harness for the family's meeting join (test-only, excluded from the build by *.fakes.ts).
import { joinWindowConfig } from '@ab/schedule';
import { SETTING_DEFAULTS, type AcademySettings } from '@ab/settings';
import type { PortalStudent } from '@ab/shared';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { bootWith } from '@/common/auth/auth.fakes';
import { MeZoneRepo } from '@/common/auth/me-zone.repo';
import type { AuthUser } from '@/common/auth/verify-token';
import { messagingRoot } from '@/common/infra/test-root';
import { fakeSettings } from '@/common/settings/settings.fakes';
import { SettingsService } from '@/common/settings/settings.service';
import { PortalModule } from '@/modules/people/portal/portal.module';
import { PortalScopeRepo } from '@/modules/people/portal/scope/portal-scope.repo';
import { CONFIG, queries } from '@/modules/teaching/classroom/classroom.fakes';
import { meetingQueries } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.fakes';
import { InternalMeetingsRepo } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.repo';
import { RoomAdmission } from '@/modules/teaching/classroom/join/room-admission';
import { admissionOf } from '@/modules/teaching/classroom/moderation/moderation.fakes';
import { PortalMeetingsRepo } from '@/modules/people/portal/meetings/portal-meetings.repo';
import type { OpenMeetingRow } from '@/modules/people/portal/meetings/portal-meetings.types';

export const S1 = '51000000-0000-4000-8000-000000000001';
/** Another family's child. */
export const S3 = '51000000-0000-4000-8000-000000000003';
export { MEETING_ID } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.fakes';

const kid = (id: string, name: string): PortalStudent => ({
  id,
  code: 'AB-0201',
  name,
  tz: 'Africa/Cairo',
  contact_is_self: false,
});
const FAMILIES: Record<string, PortalStudent[]> = {
  'g-a': [kid(S1, 'سلمى أحمد')],
  's-1': [kid(S1, 'سلمى أحمد')],
  'g-b': [kid(S3, 'مريم')],
};
const USERS: Record<string, AuthUser> = {
  guardianA: { id: 'g-a', email: null, role: 'guardian' },
  student1: { id: 's-1', email: null, role: 'student' },
  guardianB: { id: 'g-b', email: null, role: 'guardian' },
  admin: { id: 'ad', email: null, role: 'admin' },
};
type Who = keyof typeof USERS;

/** `over`: the academy's settings, which the read and the join both take. */
export async function portalMeetingsApp(over: Partial<AcademySettings> = {}) {
  const scope = {
    studentsOf: vi.fn(async (id: string) => FAMILIES[id] ?? []),
    testIdsOf: vi.fn(async () => new Set<string>()),
  };
  const invites = {
    invited: vi.fn(async () => true),
    open: vi.fn(async (): Promise<OpenMeetingRow[]> => []),
  };
  const meetings = meetingQueries();
  meetings.joinWindow.mockResolvedValue(joinWindowConfig({ ...SETTING_DEFAULTS, ...over }));
  const builder = Test.createTestingModule({ imports: [messagingRoot(PortalModule)] })
    .overrideProvider(PortalScopeRepo)
    .useValue(scope)
    .overrideProvider(PortalMeetingsRepo)
    .useValue(invites)
    .overrideProvider(InternalMeetingsRepo)
    .useValue(meetings)
    .overrideProvider(RoomAdmission)
    .useValue(admissionOf({ q: queries(), config: CONFIG }))
    .overrideProvider(MeZoneRepo)
    .useValue({ zoneOf: async () => null, localeOf: async () => 'ar' })
    .overrideProvider(SettingsService)
    .useValue(fakeSettings(over));
  const app = await bootWith(builder, USERS);
  const ask = (method: 'GET' | 'POST') => (url: string, who?: Who) =>
    app.inject({
      method,
      url,
      headers: who ? { authorization: `Bearer ${who}` } : {},
    });
  return { app, call: ask('POST'), read: ask('GET'), scope, invites, meetings };
}
