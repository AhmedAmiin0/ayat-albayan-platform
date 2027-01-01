import { HEADERS_METADATA, REDIRECT_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { appControllers, handlersOf } from '@/route-map/route-map.test-util';
import type { RouteHandler } from '@/route-map/route-map.types';

const headersSchema = z
  .array(z.object({ name: z.string(), value: z.string() }))
  .default([])
  .transform((all) => all.map(({ name, value }) => `${name}: ${value}`));
const redirectSchema = z
  .object({ url: z.string().optional(), statusCode: z.number().optional() })
  .transform(({ url, statusCode }) => [`redirect ${statusCode ?? 302} ${url || 'by the handler'}`])
  .or(z.undefined().transform((): string[] => []));

const answerOf = ({ method, path, handler }: RouteHandler): string[] =>
  [
    ...headersSchema.parse(Reflect.getMetadata(HEADERS_METADATA, handler)),
    ...redirectSchema.parse(Reflect.getMetadata(REDIRECT_METADATA, handler)),
  ].map((part) => `${method} ${path} ${part}`);

// Path, access, guards and status of every route stand in routes.snap.txt.
describe('the answers of the routes (R-GND-01)', () => {
  it('keep their fixed headers and which of them send the reader on', async () => {
    const lines = (await appControllers()).flatMap(handlersOf).flatMap(answerOf).toSorted();
    await expect(`${lines.join('\n')}\n`).toMatchFileSnapshot('./__snapshots__/answers.txt');
  }, 60_000);
});
