import { ForbiddenException, Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { httpError, notFound } from '@/common/http/errors';
import { TeacherThreadsRepo } from './teacher-threads.repo';
import { TeacherChatNumber } from './teacher-chat-number';
import type { ChatNumber } from '@/modules/messaging/inbox/send/send-line.types';
import { isAdmin } from '@/common/auth/roles';

/**
 * What a signed-in teacher may see in the inbox (R-TCH-03, R-MSG-05):
 * the chats of guardians whose children they teach, plus their own chat with the academy. The family
 * of a student not subscribed yet (new, trial, pending_subscription) is not in it
 * (sales or the system manages between them).
 */
export interface TeacherScope {
  teacherId: string;
  teacherName: string;
  /** teacher_thread_phones (migrations 164, 165, 20261007000001, 20261015000441), E.164. */
  phones: ReadonlySet<string>;
  /** The teacher's own number: visible, read-only. */
  ownPhone: string | null;
  /** teacher_chat_number_id, read when a send needs it (docs/71 Part 2); absent: none chosen. */
  chatNumber?: () => Promise<ChatNumber | null>;
}

/** 403 not_your_thread for any phone outside the teacher's scope (rule 9, server-side). */
export function assertPhone(scope: TeacherScope, phone: string): void {
  if (!scope.phones.has(phone)) throw httpError(403, 'not_your_thread');
}

/** A send also stays off the teacher's own chat with the academy (403 own_thread_read_only). */
export function assertCanSend(scope: TeacherScope, phone: string): void {
  assertPhone(scope, phone);
  if (phone === scope.ownPhone) throw httpError(403, 'own_thread_read_only');
}

/**
 * Resolves the caller's scope once per request: the auth guard builds a new req.user per
 * request, so a memo keyed by it lets the ref interceptor and the route share one read.
 */
@Injectable()
export class TeacherScopes {
  private readonly memo = new WeakMap<AuthUser, Promise<TeacherScope | null>>();

  constructor(
    private readonly queries: TeacherThreadsRepo,
    private readonly number: TeacherChatNumber,
  ) {}

  /** null for an admin (everything); a teacher's scope, 404 teacher_not_linked without a row. */
  of(user: AuthUser): Promise<TeacherScope | null> {
    const scope = this.memo.get(user) ?? this.read(user);
    this.memo.set(user, scope);
    return scope;
  }

  private async read(user: AuthUser): Promise<TeacherScope | null> {
    if (isAdmin(user)) return null;
    if (user.role !== 'teacher') throw new ForbiddenException();
    const teacher = await this.queries.teacher(user.id);
    if (!teacher) throw notFound('teacher_not_linked');
    const phones = await this.queries.phones(teacher.id);
    return {
      teacherId: teacher.id,
      teacherName: teacher.display_name_ar,
      phones: new Set(phones),
      ownPhone: teacher.phone_e164,
      chatNumber: () => this.number.pinned(),
    };
  }
}
