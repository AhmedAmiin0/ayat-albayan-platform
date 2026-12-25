import { z } from 'zod';

export const roomEngine = z.enum(['livekit', 'agora']);
