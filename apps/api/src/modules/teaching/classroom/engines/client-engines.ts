import { type ClientEngine, ROOM_ENGINES_HEADER, roomEnginesHeaderSchema } from '@ab/schedule';
import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { z } from 'zod';
import { headersOf } from '@/common/http/zod-inputs/zod-headers';
import type { JoinCaller } from './client-engines.types';

const engineHeaders = z.object({ [ROOM_ENGINES_HEADER]: roomEnginesHeaderSchema });
const callerSchema = z.object({ ip: z.string() });

/** What the calling client can run besides LiveKit; an unknown or missing header is nothing. */
export const enginesOf = (ctx: ExecutionContext): ClientEngine[] =>
  headersOf(engineHeaders, ctx)[ROOM_ENGINES_HEADER];

/** `@ClientEngines() engines` of a signed-in join (x-ab-engines, docs/81 §2). */
export const ClientEngines = createParamDecorator((_data: unknown, ctx: ExecutionContext) =>
  enginesOf(ctx),
);

/** `@PublicCaller() caller` of a join without a login: its address, for the limit, and engines. */
export const PublicCaller = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): JoinCaller => ({
    ip: callerSchema.parse(ctx.switchToHttp().getRequest()).ip,
    engines: enginesOf(ctx),
  }),
);
