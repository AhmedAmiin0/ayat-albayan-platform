import type {
  CrmKnowledgeAdd,
  CrmKnowledgeEdit,
  CrmKnowledgeItem,
  CrmKnowledgeList,
} from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { AuditService } from '@/common/audit/audit.service';
import { httpError, notFound } from '@/common/http/errors';
import { KnowledgeRepo } from '@/modules/messaging/numbers/crm/ai/store';

/**
 * The academy's texts (docs/77 §8). Every change names the version it read: a save by someone
 * else since then is 409 knowledge_version_conflict, a deleted text 404. Audits keep titles only.
 */
@Injectable()
export class KnowledgeService {
  constructor(
    private readonly repo: KnowledgeRepo,
    private readonly audit: AuditService,
  ) {}

  async list(): Promise<CrmKnowledgeList> {
    return { items: await this.repo.list() };
  }

  async add(body: CrmKnowledgeAdd, by: string): Promise<CrmKnowledgeItem> {
    const added = await this.repo.add({ ...body, by });
    await this.note(by, added.id, 'knowledge_add', { title: added.title });
    return added;
  }

  async edit(id: string, body: CrmKnowledgeEdit, by: string): Promise<CrmKnowledgeItem> {
    const { version, ...change } = body;
    const saved = await this.repo.edit(id, { version, change, by });
    if (!saved) throw await this.lost(id);
    await this.note(by, id, 'knowledge_edit', { title: saved.title, version: saved.version });
    return saved;
  }

  async remove(id: string, version: number, by: string): Promise<void> {
    if (!(await this.repo.remove(id, version))) throw await this.lost(id);
    await this.note(by, id, 'knowledge_remove', { version });
  }

  private async lost(id: string) {
    return (await this.repo.exists(id))
      ? httpError(409, 'knowledge_version_conflict')
      : notFound('knowledge_not_found');
  }

  private note(by: string, id: string, action: string, after: Record<string, string | number>) {
    return this.audit.record({
      actorId: by,
      entity: 'crm_ai_knowledge',
      entityId: id,
      action,
      after,
    });
  }
}
