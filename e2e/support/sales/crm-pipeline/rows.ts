import type { Tx } from '../../core/rls';

// SQL helpers for the pipeline specs (docs/77-crm-pipeline-plan, migrations 20261230000100-120),
// called with the service role's rights (the spec's owner connection).

interface CardRow {
  lead_id: string;
  status: string;
  name: string | null;
  phone: string | null;
  owner_id: string | null;
  goal: string | null;
  last_body: string | null;
  family: string;
  subscribed: boolean;
  other_lead: boolean;
  stage_count: number;
  last_at: string;
}

interface CardsQuery {
  viewer: string;
  mode?: 'all' | 'mine' | 'none' | 'person';
  owner?: string | null;
  stage?: string | null;
  after?: { at: string | null; id: string | null };
  limit?: number;
}

const NO_FILTER = {
  mode: 'all',
  owner: null,
  stage: null,
  after: { at: null, id: null },
  limit: 10,
};

/** crm_pipeline_cards as the API calls it: the board when no stage is given. */
export async function cardsOf(tx: Tx, query: CardsQuery): Promise<CardRow[]> {
  const q = { ...NO_FILTER, ...query };
  return tx<CardRow[]>`select lead_id, status::text, name, phone, owner_id, goal, last_body,
    family, subscribed, other_lead, stage_count, last_at::text
    from public.crm_pipeline_cards(${q.viewer}::uuid, ${q.mode}, ${q.owner}::uuid,
      ${q.stage}::public.lead_status, ${q.after.at}::timestamptz, ${q.after.id}::uuid,
      ${q.limit}, null)`;
}

/** The pipeline switch, written as a JSON literal: a parameter would reach jsonb as a string. */
export async function pipelineOn(tx: Tx, on: boolean): Promise<void> {
  await (on
    ? tx`insert into public.settings (key, value) values ('crm_pipeline_enabled', 'true')
        on conflict (key) do update set value = excluded.value`
    : tx`insert into public.settings (key, value) values ('crm_pipeline_enabled', 'false')
        on conflict (key) do update set value = excluded.value`);
}

/** A teacher of its own, for lessons. */
export async function teacherId(tx: Tx, phone: string): Promise<string> {
  const [t] = await tx<{ id: string }[]>`insert into public.teachers (display_name_ar, gender,
    phone_e164) values ('معلمة المسار', 'female', ${phone}) returning id`;
  if (!t) throw new Error('teacher not written');
  return t.id;
}

/** A child of the guardian. */
export async function child(tx: Tx, input: { guardian: string; teacher: string }): Promise<string> {
  const [s] = await tx<{ id: string }[]>`insert into public.students (guardian_id, name,
    name_normalized, tz, teacher_id, status)
    values (${input.guardian}, 'طالب المسار', 'طالب المسار', 'Asia/Riyadh', ${input.teacher},
      'trial') returning id`;
  if (!s) throw new Error('student not written');
  return s.id;
}

interface LessonInput {
  teacher: string;
  student: string;
  hoursFromNow: number;
  status?: string;
  trial?: boolean;
}

/** A lesson of 45 minutes; trial = the imported trial shape (no rule, not chargeable). */
export async function lessonAt(tx: Tx, input: LessonInput): Promise<string> {
  const [l] = await tx<{ id: string }[]>`insert into public.lessons (teacher_id, starts_at,
    ends_at, status)
    values (${input.teacher}, now() + make_interval(hours => ${input.hoursFromNow}),
      now() + make_interval(hours => ${input.hoursFromNow}) + interval '45 minutes',
      ${input.status ?? 'scheduled'}::public.lesson_status) returning id`;
  if (!l) throw new Error('lesson not written');
  await tx`insert into public.lesson_students (lesson_id, student_id, chargeable)
    values (${l.id}, ${input.student}, ${!(input.trial ?? true)})`;
  return l.id;
}

/** A subscription of the given status for the student. */
export async function subscription(
  tx: Tx,
  input: { student: string; status: string },
): Promise<void> {
  await tx`insert into public.subscriptions (student_id, status, price, currency, price_source,
    duration, lessons_total, starts_on, package)
    values (${input.student}, ${input.status}::public.subscription_status, 100, 'SAR', '{}'::jsonb,
      30, 8, current_date, '8')`;
}

/** The status a lead holds now. */
export async function statusOf(tx: Tx, lead: string): Promise<string | undefined> {
  const [l] = await tx<{ s: string }[]>`select status::text as s from public.leads
    where id = ${lead}`;
  return l?.s;
}
