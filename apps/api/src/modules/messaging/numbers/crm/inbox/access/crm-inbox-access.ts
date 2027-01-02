import { systemPermissionsOf } from '@ab/catalog';
import type { CrmInboxPreviewRole, CrmInboxRow } from '@ab/shared';
import { ForbiddenException, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { can } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import { forbidden, notFound } from '@/common/http/errors';
import { ThreadRefs } from '@/common/infra/crypto/thread-ref';
import { visibleToTeacher } from '@/common/rules/teacher-money';
import { CrmInboxRepo } from '@/modules/messaging/numbers/crm/inbox/store';
import type { CrmViewer } from './access.types';
import { ownerFor } from './crm-inbox-owner';
import { teacherName, teacherPreview } from './teacher-name';

const inboxRoleSchema = z.enum(['admin', 'sales', 'teacher']);

/**
 * Who may ask what of the gated inbox (docs/77-crm-inbox-plan, read path). Visibility is the
 * SQL's (crm_inbox_seers, the page's rules); a chat the caller cannot see is 404, never 403, so
 * an id reveals nothing. A teacher's rows carry thread refs, never a phone.
 */
@Injectable()
export class CrmInboxAccess {
  constructor(
    private readonly repo: CrmInboxRepo,
    private readonly refs: ThreadRefs,
  ) {}

  viewer(user: AuthUser, as?: CrmInboxPreviewRole): CrmViewer {
    const role = inboxRoleSchema.safeParse(user.role);
    if (!role.success) throw new ForbiddenException();
    if (as && !can(user, 'inbox.preview_as')) throw forbidden('preview_not_allowed');
    const own = { role: role.data, preview: null, keys: user.permissions ?? [] };
    const seen = as ? { role: as, preview: as, keys: systemPermissionsOf(as) } : own;
    return { id: user.id, ...seen, masked: [role.data, seen.role].includes('teacher') };
  }

  async sees(viewer: CrmViewer, id: string): Promise<boolean> {
    const seen = await this.repo.seers({ id, profiles: [viewer.id], asRole: viewer.preview });
    return seen.has(viewer.id);
  }

  async assertSees(viewer: CrmViewer, id: string): Promise<void> {
    if (!(await this.sees(viewer, id))) throw notFound('conversation_not_found');
  }

  /** A list row as this viewer may get it: a teacher's names the chat by its ref (503 without
   * TEACHER_THREAD_REF_SECRET), says that a colleague holds it but not who, drops a name that is
   * only a number and masks every number in the last message's free text (its text, file type and
   * template key). A text about a payment is not hers to read at all. */
  row(viewer: CrmViewer, row: CrmInboxRow): CrmInboxRow {
    if (!viewer.masked) return row;
    const last = { template_key: row.last_template_key ?? null, body: row.last_preview };
    const isHers = visibleToTeacher(last);
    return {
      ...row,
      ...ownerFor(viewer, row.assignee),
      thread: this.refs.ref(row.thread),
      display_name: teacherName(row.display_name),
      last_preview: isHers ? teacherPreview(row.last_preview) : null,
      last_media_mime: teacherPreview(row.last_media_mime ?? null),
      last_template_key: teacherPreview(row.last_template_key ?? null),
    };
  }
}
