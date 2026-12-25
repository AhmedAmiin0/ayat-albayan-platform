import { isCodeBound, type PublishFacts, type TriggerKind } from '@ab/shared';
import { forwardRef, Inject, Injectable } from '@nestjs/common';
import { AUTOMATIC_KEYS, TemplatesRepo } from '@/modules/messaging/whatsapp';

/** The starts built today; stage_changed waits for the sales pipeline, schedule for campaigns. */
const READY_STARTS: readonly TriggerKind[] = ['tag_added', 'message'];

const usable = (key: string): boolean =>
  !isCodeBound(key) && !AUTOMATIC_KEYS.some((automatic) => automatic === key);

/**
 * What publishProblems needs from the server (rule 5): approved chat-line templates that neither
 * the automatic messages nor code own. Whether one is approved on the very number is asked again
 * by queueChatMessage at the send (template_not_ready), never a second copy of the rule.
 */
@Injectable()
export class PublishFactsReader {
  // forwardRef: whatsapp imports the numbers module, which holds this one.
  constructor(@Inject(forwardRef(() => TemplatesRepo)) private readonly templates: TemplatesRepo) {}

  async read(): Promise<PublishFacts> {
    const rows = await this.templates.sendable();
    const keys = rows.filter((t) => t.line === 'chat' && usable(t.key)).map((t) => t.key);
    return { templates: keys, readyStarts: READY_STARTS };
  }
}
