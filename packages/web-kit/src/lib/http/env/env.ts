import { parsePublicEnv } from '@ab/client-core';
import { webEnvSchema } from './env.schemas';

export const env = parsePublicEnv(webEnvSchema, import.meta.env);
