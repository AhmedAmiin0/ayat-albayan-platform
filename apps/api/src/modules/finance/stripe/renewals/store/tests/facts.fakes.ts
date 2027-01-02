import type { StudentBalanceView, SubscriptionView } from '@ab/money';
import { vi } from 'vitest';
import type { PackagesService } from '@/modules/finance/subscriptions';
import type { FamilyReadsRepo } from '@/modules/finance/stripe/renewals/store/family-reads.repo';
import { RenewalFactsService } from '@/modules/finance/stripe/renewals/store/renewal-facts';
import type { RenewalReadsRepo } from '@/modules/finance/stripe/renewals/store/renewal-reads.repo';
import type {
  FamilyMessage,
  RenewalStudent,
} from '@/modules/finance/stripe/renewals/store/store.types';
import { aPackage } from '@/modules/finance/stripe/renewals/tests/renewal.builder';
import { PHONE } from './family-message.builder';

/** A family of one child with one finished package, on one number. */
export const STORED = {
  student: {
    id: 'student-1',
    name: 'سارة أحمد',
    status: 'active',
    guardian: { id: 'guardian-1', tz: 'Asia/Riyadh', phone_e164: PHONE },
  } as RenewalStudent,
  packages: [aPackage()] as SubscriptionView[],
  ownId: null as string | null,
  phones: [PHONE],
  children: [{ id: 'student-1', name: 'سارة أحمد', guardian_id: 'guardian-1' }],
  messages: [] as FamilyMessage[],
  paymentTimes: [] as string[],
  stopped: [] as string[],
  paused: [] as string[],
  openLessons: [] as string[],
};

/** RenewalFactsService over what is stored; every read is a spy. */
export function storedFacts(over: Partial<typeof STORED> = {}) {
  const s = { ...STORED, ...over };
  const balance = (id: string): StudentBalanceView => ({
    student_id: id,
    remaining: 0,
    current: null,
    packages: s.packages,
  });
  const reads = {
    students: vi.fn<RenewalReadsRepo['students']>(async () => new Map([['finished', s.student]])),
    ownPackages: vi.fn<RenewalReadsRepo['ownPackages']>(
      async () => new Map(s.ownId ? [['finished', s.ownId]] : []),
    ),
    pausedStudents: vi.fn<RenewalReadsRepo['pausedStudents']>(async () => new Set(s.paused)),
    openLessonStudents: vi.fn<RenewalReadsRepo['openLessonStudents']>(
      async () => new Set(s.openLessons),
    ),
  };
  const families = {
    phones: vi.fn<FamilyReadsRepo['phones']>(async () => new Map([['guardian-1', s.phones]])),
    children: vi.fn<FamilyReadsRepo['children']>(async () => s.children),
    messages: vi.fn<FamilyReadsRepo['messages']>(async () => s.messages),
    paymentTimes: vi.fn<FamilyReadsRepo['paymentTimes']>(
      async () => new Map([['guardian-1', s.paymentTimes]]),
    ),
    stoppedPhones: vi.fn<FamilyReadsRepo['stoppedPhones']>(async () => new Set(s.stopped)),
  };
  const packages = {
    studentBalances: vi.fn(async (students: readonly { id: string }[]) =>
      students.map((student) => [student, balance(student.id)] as const),
    ),
  };
  const service = new RenewalFactsService(
    reads as unknown as RenewalReadsRepo,
    families as unknown as FamilyReadsRepo,
    packages as unknown as PackagesService,
  );
  return { service, reads, families, packages };
}
