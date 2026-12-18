import { systemPermissionsOf } from '@ab/catalog';
import type { CrmInboxPreviewRole, CrmInboxRow } from '@ab/shared';
import { ForbiddenException, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { can } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import { forbidden, notFound } from '@/common/http/errors';
import { ThreadRefs } from '@/common/infra/crypto/thread-ref';
import { maskDigitRuns } from '@/modules/messaging/inbox/teacher-threads/refs';
import { CrmInboxRepo } from '@/modules/messaging/numbers/crm/inbox/store';
import type { CrmViewer } from './access.types';
import { teacherName } from './teacher-name';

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
    const own = { id: user.id, role: role.data, keys: user.permissions ?? [] };
    return as
      ? { ...own, role: as, preview: as, keys: systemPermissionsOf(as), masked: false }
      : { ...own, preview: null, masked: role.data === 'teacher' };
  }

  async assertSees(viewer: CrmViewer, id: string): Promise<void> {
    const seen = await this.repo.seers({ id, profiles: [viewer.id], asRole: viewer.preview });
    if (!seen.has(viewer.id)) throw notFound('conversation_not_found');
  }

  /** A list row as this viewer may get it: a teacher's names the chat by its ref (503 without
   * TEACHER_THREAD_REF_SECRET) and drops a name that is only a number. */
  row(viewer: CrmViewer, row: CrmInboxRow): CrmInboxRow {
    if (!viewer.masked) return row;
    return {
      ...row,
      thread: this.refs.ref(row.thread),
      display_name: teacherName(row.display_name),
      last_preview: row.last_preview === null ? null : maskDigitRuns(row.last_preview),
    };
  }
}
