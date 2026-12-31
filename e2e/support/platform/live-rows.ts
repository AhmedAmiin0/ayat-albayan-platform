import { seedUser } from '../core/db';
import { family } from '../core/rls';
import { withSql } from '../core/schedule';

// Rows of student chats for the live specs of our own database set; invented people only.

/** The student's channel, open to this teacher. */
export const openChannel = async (studentId: string, teacherId: string): Promise<string> =>
  withSql(async (sql) => {
    await sql`update public.students set teacher_id = ${teacherId}, status = 'active'
      where id = ${studentId}`;
    const [row] = await sql<{ id: string }[]>`
      select id from public.student_channels where student_id = ${studentId}`;
    if (!row) throw new Error('channel not opened by the trigger');
    return row.id;
  });

export const writeRow = async (channelId: string, body: string): Promise<void> =>
  withSql(async (sql) => {
    await sql`insert into public.channel_messages (channel_id, sender_role, body)
      values (${channelId}, 'guardian', ${body})`;
  });

/** A child's open channel with one meeting invite card named `body`; its guardian's phone. */
export const invitedChannel = async (input: {
  phone: string;
  teacherId: string;
  body: string;
}): Promise<string> => {
  const student = await withSql((sql) =>
    sql.begin((tx) => family(tx, { phone: input.phone, teacherId: input.teacherId })),
  );
  const channelId = await openChannel(student, input.teacherId);
  await withSql(async (sql) => {
    const card = { type: 'meeting_invite', meeting_id: crypto.randomUUID(), starts_at: null };
    await sql`insert into public.channel_messages (channel_id, sender_role, kind, card, body)
      values (${channelId}, 'system', 'card', ${sql.json(card)}, ${input.body})`;
  });
  return channelId;
};

/** The guardian's own login, as sign-in leaves it. */
export const guardianLogin = async (phone: string) => {
  const user = {
    email: `guardian-${phone.slice(-9)}@e2e.local`,
    password: 'Guardian-e2e-123',
    role: 'guardian',
    fullName: 'ولي أمر',
  } as const;
  const id = await seedUser(user);
  await withSql(async (sql) => {
    await sql`update public.guardians set profile_id = ${id} where phone_e164 = ${phone}`;
  });
  return user;
};

/** Saves a channel's cards again with the values they have, as meeting.changed does. */
export const saveCardsAgain = async (channelId: string): Promise<void> =>
  withSql(async (sql) => {
    await sql`update public.channel_messages set card = card
      where channel_id = ${channelId} and kind = 'card'`;
  });

/** While `run` runs the family chat is on, then as it was: off without a row. */
export const withFamilyChat = async (run: () => Promise<void>): Promise<void> => {
  await withSql(
    (sql) => sql`insert into public.settings (key, value) values ('family_chat_enabled', 'true')
      on conflict (key) do update set value = 'true'`,
  );
  try {
    await run();
  } finally {
    await withSql((sql) => sql`delete from public.settings where key = 'family_chat_enabled'`);
  }
};
