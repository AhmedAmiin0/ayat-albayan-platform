import {
  FOLLOW_UP_STATUSES,
  publishProblems,
  type AutomationDetail,
  type AutomationDraft,
  type AutomationPublish,
  type AutomationRow,
  type AutomationSave,
  type AutomationSwitch,
} from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { conflict, httpError, notFound } from '@/common/http/errors';
import { AutomationsAccess, PassReads } from '@/modules/messaging/numbers/crm/automations/access';
import {
  AutomationsRepo,
  draftOf,
  toAutomationDetail,
  toAutomationRow,
} from '@/modules/messaging/numbers/crm/automations/store';
import type { EditorWrite } from './editor.types';
import { PublishFactsReader } from './publish-facts';

const NOT_FOUND = 'automation_not_found';

/** A start the follow-ups job would also write to (rule 13). */
const sharesLeads = ({ trigger }: AutomationDraft): boolean =>
  trigger?.kind === 'schedule' ||
  (trigger?.kind === 'stage_changed' && FOLLOW_UP_STATUSES.some((s) => s === trigger.to));

/** The editor: draft, publish and state (automation.manage; each write checked again in SQL). */
@Injectable()
export class AutomationEditorService {
  constructor(
    private readonly access: AutomationsAccess,
    private readonly repo: AutomationsRepo,
    private readonly reads: PassReads,
    private readonly facts: PublishFactsReader,
  ) {}

  async read(user: AuthUser, id: string, now = new Date()): Promise<AutomationDetail> {
    this.access.assertManage(user);
    const record = await this.repo.read(id);
    if (record === null) throw notFound(NOT_FOUND);
    const [starts, facts] = await Promise.all([
      this.repo.starts(await this.reads.dayStart(now)),
      this.facts.read(),
    ]);
    const problems = publishProblems(draftOf(record), facts);
    return toAutomationDetail({ record, startsToday: starts.get(id) ?? 0, problems, now });
  }

  async save({ user, id, body }: EditorWrite<AutomationSave>): Promise<AutomationDetail> {
    this.access.assertManage(user);
    const result = await this.repo.save({
      id,
      actor: user.id,
      version: body.version,
      body: body.draft,
    });
    this.refuse(result);
    return this.read(user, id);
  }

  async publish({ user, id, body }: EditorWrite<AutomationPublish>): Promise<AutomationDetail> {
    this.access.assertManage(user);
    const record = await this.repo.read(id);
    if (record === null) throw notFound(NOT_FOUND);
    const draft = draftOf(record);
    const problems = publishProblems(draft, await this.facts.read());
    if (problems.length > 0 || draft.trigger === null)
      throw httpError(422, 'publish_problems', { problems });
    const live = { trigger_kind: draft.trigger.kind, trigger: draft.trigger, steps: draft.steps };
    const published = {
      ...live,
      once: draft.once,
      include_families: draft.include_families,
      sender_key: draft.sender_key,
    };
    this.refuse(
      await this.repo.publish({
        id,
        actor: user.id,
        version: body.version,
        body: published,
      }),
    );
    return this.read(user, id);
  }

  async setState({ user, id, body }: EditorWrite<AutomationSwitch>): Promise<AutomationRow> {
    this.access.assertManage(user);
    const record = await this.repo.read(id);
    if (record === null) throw notFound(NOT_FOUND);
    if (body.to === 'on' && sharesLeads(draftOf(record)) && (await this.reads.followUpsOn()))
      throw conflict('follow_ups_active');
    this.refuse(await this.repo.setState({ id, actor: user.id, ...body }));
    const after = await this.repo.read(id);
    if (after === null) throw notFound(NOT_FOUND);
    return toAutomationRow(after, 0);
  }

  private refuse(result: string): void {
    if (result === 'not_found') throw notFound(NOT_FOUND);
    if (result !== 'ok') throw conflict(result);
  }
}
