import type { EventOf } from '@ab/shared';
import { Injectable, type OnModuleInit } from '@nestjs/common';
import { EventListeners } from '@/common/infra/domain-events/event-listeners';
import { CrmAutomationsJob } from '@/modules/messaging/numbers/crm/automations/job';
import { AutomationJobRepo } from '@/modules/messaging/numbers/crm/automations/store';
import { CrmSectionGate } from '@/modules/messaging/numbers/crm/gate';

/**
 * The automations' listeners (docs/77-crm-automations-plan, Jobs), each one SQL call keyed by
 * the event, so a delivery twice changes nothing, then a kick of the job. With the section off
 * nothing is called (the SQL writes nothing either).
 *   contact.tag_added → the tag start ('tag:' || event id; an import's tag starts nothing);
 *   message.received → ends the runs the message came after ('replied'), then the message start;
 *   contact.merged → the merged contact's runs move to the kept one.
 */
@Injectable()
export class AutomationStartsListener implements OnModuleInit {
  constructor(
    private readonly listeners: EventListeners,
    private readonly gate: CrmSectionGate,
    private readonly repo: AutomationJobRepo,
    private readonly job: CrmAutomationsJob,
  ) {}

  onModuleInit(): void {
    this.listeners.register({
      'contact.tag_added': (e) => this.tagAdded(e),
      'message.received': (e) => this.received(e),
      'contact.merged': (e) => this.merged(e),
    });
  }

  async tagAdded(event: EventOf<'contact.tag_added'>): Promise<void> {
    if (!(await this.gate.on('automations'))) return;
    const { contact_id: contactId, tag_id: tagId } = event.payload;
    const started = await this.repo.startOnTag({ eventKey: `tag:${event.id}`, contactId, tagId });
    if (started > 0) void this.job.kick();
  }

  async received(event: EventOf<'message.received'>): Promise<void> {
    if (!(await this.gate.on('automations'))) return;
    if ((await this.repo.onMessage(event.payload.message_id)) > 0) void this.job.kick();
  }

  async merged(event: EventOf<'contact.merged'>): Promise<void> {
    if (!(await this.gate.on('automations'))) return;
    await this.repo.merge(event.payload.contact_id, event.payload.merged_id);
  }
}
