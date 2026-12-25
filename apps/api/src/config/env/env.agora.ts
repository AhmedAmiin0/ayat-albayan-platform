import { agoraCustomerId, agoraHexKey } from '@ab/catalog';
import { z } from 'zod';
import type { Env } from './env';
import { blankIsUnset, optionalSecret } from './env.blank';

/** Agora (docs/81), optional: all five or none; unset = every room opens on LiveKit. */
export const AGORA_SHAPE = {
  AGORA_APP_ID: z.preprocess(blankIsUnset, agoraHexKey.optional()),
  AGORA_APP_CERTIFICATE: z.preprocess(blankIsUnset, agoraHexKey.optional()),
  /** The REST API's user name and password: removing someone, and ending a room for everyone. */
  AGORA_CUSTOMER_ID: z.preprocess(blankIsUnset, agoraCustomerId.optional()),
  AGORA_CUSTOMER_SECRET: optionalSecret,
  /** Signs Agora's notifications: without them no hours are counted. */
  AGORA_WEBHOOK_SECRET: optionalSecret,
};

const agoraEnvSchema = z
  .object({
    AGORA_APP_ID: z.string(),
    AGORA_APP_CERTIFICATE: z.string(),
    AGORA_CUSTOMER_ID: z.string(),
    AGORA_CUSTOMER_SECRET: z.string(),
    AGORA_WEBHOOK_SECRET: z.string(),
  })
  .transform((env) => ({
    appId: env.AGORA_APP_ID,
    appCertificate: env.AGORA_APP_CERTIFICATE,
    customerId: env.AGORA_CUSTOMER_ID,
    customerSecret: env.AGORA_CUSTOMER_SECRET,
    webhookSecret: env.AGORA_WEBHOOK_SECRET,
  }));
export type AgoraEnv = z.infer<typeof agoraEnvSchema>;

/** The Agora project; null unless all five of its keys are set. */
export const agoraEnv = (env: Env): AgoraEnv | null => agoraEnvSchema.safeParse(env).data ?? null;
