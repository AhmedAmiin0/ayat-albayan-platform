// Mocks of the money HTTP harness (test-only, excluded from the build): split from test-app.ts (max-lines).
import { SETTING_DEFAULTS } from '@ab/settings';
import { vi } from 'vitest';
import { V1 } from '@/modules/finance/price-lists/tests/price-tables.fakes';

export function mocks() {
  return {
    subs: {
      list: vi.fn(),
      get: vi.fn(),
      forStudent: vi.fn(),
      forStudents: vi.fn(),
      insert: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
      hasPayments: vi.fn(),
      paid: vi.fn(),
      studentForQuote: vi.fn(),
      byRequest: vi.fn(),
      withStudentFor: vi.fn(),
    },
    cancels: {
      lessonCounts: vi.fn(),
      laterCommission: vi.fn(),
      pausedRules: vi.fn(),
      cancel: vi.fn(),
    },
    leads: { afterPackage: vi.fn() },
    activation: { afterPayment: vi.fn(), afterPackage: vi.fn() },
    commissionBell: { notify: vi.fn() },
    received: { adminIds: vi.fn(), ownerIds: vi.fn() },
    courseDue: { unbooked: vi.fn(), overdue: vi.fn() },
    drafts: { get: vi.fn(), held: vi.fn() }, // course drafts: none unless a test sets one
    statuses: {
      student: vi.fn(),
      students: vi.fn(),
      lastStatusChange: vi.fn(),
      hasPositivePayment: vi.fn(),
      move: vi.fn(),
    },
    trials: { studentsOfTrialLessons: vi.fn(), lessonsOf: vi.fn() },
    balances: { forSubscriptions: vi.fn(), forStudents: vi.fn(), courseEnds: vi.fn() },
    alerts: {
      studentsOfLessons: vi.fn(),
      sweepStudents: vi.fn(),
      raiseTask: vi.fn(),
      recipient: vi.fn(),
      queueRenewal: vi.fn(),
      closeTasks: vi.fn(),
      openTasks: vi.fn(),
      closeKeys: vi.fn(),
    },
    tasks: { list: vi.fn(), done: vi.fn() },
    payments: {
      list: vi.fn(),
      get: vi.fn(),
      insert: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
      subscription: vi.fn(),
      recorders: vi.fn(),
      byRequest: vi.fn(),
      byInvoice: vi.fn(),
      totals: vi.fn(),
      netPaid: vi.fn(),
      setAmount: vi.fn(),
    },
    payouts: {
      teachers: vi.fn(),
      lessons: vi.fn(),
      forMonth: vi.fn(),
      forTeacher: vi.fn(),
      get: vi.fn(),
      insert: vi.fn(),
      update: vi.fn(),
      removeDraft: vi.fn(),
      pendingReports: vi.fn(),
      editedSince: vi.fn(),
    },
    earnings: {
      teacher: vi.fn(),
      money: vi.fn(),
      sessions: vi.fn(),
      forPayment: vi.fn(),
      payments: vi.fn(),
      payment: vi.fn(),
      byRequest: vi.fn(),
      record: vi.fn(),
      settlePayout: vi.fn(),
      resync: vi.fn(),
      paidOnLessons: vi.fn(),
    },
    corrections: {
      voidPayment: vi.fn(),
      payPayout: vi.fn(),
      unpayPayout: vi.fn(),
      reopenPayout: vi.fn(),
      summary: vi.fn(),
    },
    expenses: {
      between: vi.fn(),
      get: vi.fn(),
      insert: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
      categories: vi.fn(),
      addCategory: vi.fn(),
      createRecurringDrafts: vi.fn(),
      byRequest: vi.fn(),
    },
    fx: { rateSarAt: vi.fn(), rateSarTo: vi.fn() },
    invoices: { get: vi.fn(), byRules: vi.fn(), ruleIdsOf: vi.fn() },
    teachers: { idByProfile: vi.fn() },
    access: { check: vi.fn() },
    audit: { record: vi.fn() },
    settings: { all: vi.fn() },
    storage: {
      signedUpload: vi.fn(),
      signedDownload: vi.fn(),
      exists: vi.fn(),
      remove: vi.fn(),
      info: vi.fn(),
      copy: vi.fn(async (c: { to: { path: string } }) => c.to.path),
      head: vi.fn(),
    },
    pricing: { quote: vi.fn(), catalog: vi.fn() },
    tables: {
      current: vi.fn(),
      byId: vi.fn(),
      forStudent: vi.fn(),
      pinFirst: vi.fn(),
      reset: vi.fn(),
    },
    attachments: { forPayment: vi.fn(), save: vi.fn(), owners: vi.fn() }, // payment_attachments
    // The salesperson's money routes (sales-money): her ownership, her families, the chat files.
    sales: { ownership: vi.fn() },
    family: {
      studentsOfPhone: vi.fn(),
      familyPhone: vi.fn(),
      phoneOf: vi.fn(),
      phonesOf: vi.fn(),
      studentStatus: vi.fn(),
      linkPackages: vi.fn(),
    },
    media: { load: vi.fn(), cache: vi.fn(), ensure: vi.fn() },
    mediaQueries: { receipts: vi.fn(), message: vi.fn(), setRefusal: vi.fn(), setPath: vi.fn() },
  };
}
export type Mocks = ReturnType<typeof mocks>;

/** Registry defaults with sales_require_assignee on, so the assistant ownership rule enforces. */
export const ENFORCED_SETTINGS = { ...SETTING_DEFAULTS, sales_require_assignee: true };

/** Defaults: an empty student, no payments, ENFORCED_SETTINGS. Call in beforeEach. */
export function resetMocks(m: Mocks): void {
  for (const group of Object.values(m)) for (const fn of Object.values(group)) fn.mockReset();
  m.subs.forStudent.mockResolvedValue([]);
  m.tables.current.mockResolvedValue(V1); // every student priced from v1 unless a test pins one
  m.tables.forStudent.mockResolvedValue(V1);
  m.tables.pinFirst.mockResolvedValue(undefined);
  m.received.adminIds.mockResolvedValue([]);
  m.received.ownerIds.mockResolvedValue([]);
  m.courseDue.unbooked.mockResolvedValue(null);
  m.courseDue.overdue.mockResolvedValue([]);
  m.drafts.get.mockResolvedValue(null);
  m.drafts.held.mockResolvedValue(false);
  m.subs.forStudents.mockImplementation(async (ids: string[]) =>
    (await Promise.all(ids.map((id) => m.subs.forStudent(id)))).flat(),
  );
  const ownRows = async (id: string) =>
    ((await m.subs.forStudent(id)) ?? []).map((r: { student: object | null }) => ({
      ...r,
      student_id: id,
      student: r.student && { ...r.student, id },
    }));
  m.subs.withStudentFor.mockImplementation(async (ids: string[]) =>
    (await Promise.all(ids.map(ownRows))).flat(),
  );
  m.family.linkPackages.mockResolvedValue([]);
  m.subs.paid.mockResolvedValue(new Map());
  m.balances.forSubscriptions.mockResolvedValue(new Map());
  m.balances.forStudents.mockResolvedValue([]);
  m.balances.courseEnds.mockResolvedValue(new Map());
  m.payments.recorders.mockResolvedValue(new Map());
  m.payouts.pendingReports.mockResolvedValue(0);
  m.payouts.editedSince.mockResolvedValue(0);
  m.payments.byRequest.mockResolvedValue(null);
  // payment_amount_set writes the amount and clears the fx fields: the update mock stands in.
  const noFx = { original_amount: null, original_currency: null, fx_rate: null };
  m.payments.setAmount.mockImplementation((id: string, c: { amount: number }) =>
    m.payments.update(id, { amount: c.amount, ...noFx }),
  );
  m.payments.totals.mockResolvedValue([]);
  m.payments.byInvoice.mockResolvedValue(null);
  m.earnings.byRequest.mockResolvedValue(null);
  m.earnings.settlePayout.mockResolvedValue(null);
  m.earnings.paidOnLessons.mockResolvedValue(new Map());
  m.subs.byRequest.mockResolvedValue(null);
  m.cancels.lessonCounts.mockResolvedValue({ booked: 0, held: 0 });
  m.cancels.laterCommission.mockResolvedValue(false);
  m.cancels.pausedRules.mockResolvedValue(false);
  m.cancels.cancel.mockResolvedValue({ cancelled: [] });
  m.settings.all.mockResolvedValue(ENFORCED_SETTINGS);
  m.storage.remove.mockResolvedValue(undefined);
  m.attachments.forPayment.mockResolvedValue([]);
  m.attachments.owners.mockResolvedValue([]); // no path held by another payment
  m.statuses.student.mockResolvedValue(null); // no student row: the status rules change nothing
  m.statuses.lastStatusChange.mockResolvedValue(null);
  m.statuses.students.mockImplementation(async (ids: string[]) => {
    const rows = await Promise.all(
      ids.map(async (id) => [id, await m.statuses.student(id)] as const),
    );
    return new Map(rows.filter(([, s]) => s !== null));
  });
  m.alerts.openTasks.mockResolvedValue([]);
  m.trials.studentsOfTrialLessons.mockResolvedValue([]);
  m.trials.lessonsOf.mockResolvedValue([]); // no trial lesson
}
