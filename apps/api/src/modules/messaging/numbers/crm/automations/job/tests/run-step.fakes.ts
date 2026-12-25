import { vi } from 'vitest';
import type { QueueChatResult } from '@/modules/messaging/whatsapp';
import { RunStep } from '@/modules/messaging/numbers/crm/automations/job/run-step';

interface Setup {
  queued?: QueueChatResult;
  halted?: boolean;
  turns?: { id: string; available: boolean; lastAssignedAt: string | null }[];
}

/** RunStep over in-memory doubles of the job repo, the queue door and the bells (tests only). */
export function runStepSetup(opts: Setup = {}) {
  const repo = {
    advance: vi.fn(async (_run: string, _version: number, _step: unknown) => true),
    tag: vi.fn(async () => true),
    halt: vi.fn(async () => opts.halted ?? true),
    turns: vi.fn(async () => opts.turns ?? []),
    assign: vi.fn(async () => undefined),
  };
  const queue = {
    queue: vi.fn(
      async (): Promise<QueueChatResult> =>
        opts.queued ?? { ok: true, messageId: MESSAGE, already: false },
    ),
  };
  const bells = { stopped: vi.fn(async () => undefined) };
  const runner = new RunStep({ repo, queue, bells });
  return { runner, repo, queue, bells };
}

export const MESSAGE = 'b7100000-0000-4000-8000-000000000001';
