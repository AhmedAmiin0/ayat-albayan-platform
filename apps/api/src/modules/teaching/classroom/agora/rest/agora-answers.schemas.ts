import { z } from 'zod';

/** Agora's error body; its text goes to the log, never to a client. */
export const agoraFailureSchema = z.looseObject({ message: z.string() });

/** A rule was written: a 200 that says anything else was not carried out. */
export const ruleAnswerSchema = z.object({ status: z.literal('success') });

const uids = z.array(z.number()).default([]);

/** A call lists `users`; a live stream lists `broadcasters` and `audience` instead. */
export const channelUsersSchema = z.object({
  success: z.literal(true),
  data: z
    .object({
      channel_exist: z.boolean(),
      users: uids,
      broadcasters: uids,
      audience: uids,
    })
    .transform(({ channel_exist: exists, users, broadcasters, audience }) => ({
      exists,
      people: users.length + broadcasters.length + audience.length,
    })),
});
