import type { Comment, GateFacts, Message } from '../gate/index.ts';

export const REVIEWER = 'reviewer[bot]';
export const STARTED = '2026-12-25T02:00:00Z';

type Block = NonNullable<Message['message']>['content'][number];

const say = (block: Block): Message => ({ message: { content: [block] } });

export const aCommand = (command: string, id = 'c1'): Message =>
  say({ type: 'tool_use', id, input: { command } });

export const aFailure = (id = 'c1'): Message =>
  say({ type: 'tool_result', tool_use_id: id, is_error: true });

export const anAgent = (status: string): Message => ({
  tool_use_result: { status, agentId: 'a1' },
});

export const workingTasks = (count: number): Message => ({
  subtype: 'background_tasks_changed',
  tasks: Array.from({ length: count }, (_, n) => ({ task_id: String(n) })),
});

export const aComment = (over: Partial<Comment> = {}): Comment => ({
  login: REVIEWER,
  created_at: '2026-12-25T02:04:00Z',
  body: '## Code review\n\nNo issues found.',
  ...over,
});

/** A whole review that found nothing: it read the diff, a reviewer reported, it said so. */
export const aReview = (over: Partial<GateFacts> = {}): GateFacts => ({
  log: [aCommand('gh pr diff 7'), anAgent('completed')],
  issues: [aComment()],
  pulls: [],
  started: STARTED,
  reviewer: REVIEWER,
  ...over,
});
