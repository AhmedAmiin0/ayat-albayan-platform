import { isWaLine } from '@ab/catalog';
import { teacherChatSwitches } from '@ab/settings';
import type {
  TeacherChatError,
  TeacherChatSettings as TeacherChatBody,
  TeacherChatView,
} from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { AuditService } from '@/common/audit/audit.service';
import { SINGLETON_ENTITY_ID } from '@/common/audit/singleton-entity';
import { httpError } from '@/common/http/errors';
import { ThreadRefs } from '@/common/infra/crypto/thread-ref';
import { TeacherChatRepo } from './teacher-chat.repo';
import { TeacherChatModeStore } from './teacher-chat.settings';
import type { PickerNumber } from './teacher-chat.types';

const refuse = (code: TeacherChatError) => httpError(409, code);

/** 409 number_not_found for a row that is gone or no messaging line, number_disabled when off. */
type NumberCheck = readonly [(n: PickerNumber | null) => boolean, TeacherChatError];
const NUMBER_CHECKS: readonly NumberCheck[] = [
  [(n) => n === null || !isWaLine(n.purpose), 'number_not_found'],
  [(n) => n?.enabled !== true, 'number_disabled'],
];

/**
 * GET / PUT /admin/teacher-chat (docs/71 Part 2): the one writer of teacher_student_chat_mode and
 * teacher_chat_number_id. A save also sets the two page switches old phone bundles read
 * (teacherChatSwitches) in the same settings write, and is audited like PATCH /settings. WhatsApp
 * mode needs TEACHER_THREAD_REF_SECRET: without it teachers could not be given refs.
 */
@Injectable()
export class TeacherChatService {
  constructor(
    private readonly settings: TeacherChatModeStore,
    private readonly repo: TeacherChatRepo,
    private readonly refs: ThreadRefs,
    private readonly audit: AuditService,
  ) {}

  async view(): Promise<TeacherChatView> {
    const [saved, numbers] = await Promise.all([this.saved(), this.repo.enabled()]);
    return { ...saved, ref_ready: this.refs.ready(), numbers };
  }

  async save(body: TeacherChatBody, actorId: string): Promise<TeacherChatView> {
    if (body.mode === 'whatsapp' && !this.refs.ready()) throw refuse('thread_ref_secret_missing');
    if (body.number_id !== null) await this.checkNumber(body.number_id);
    const before = await this.saved();
    const values = {
      teacher_student_chat_mode: body.mode,
      teacher_chat_number_id: body.number_id ?? '',
      ...teacherChatSwitches(body.mode),
    };
    await this.settings.write(values, actorId);
    await this.audit.record({
      actorId,
      entity: 'settings',
      entityId: SINGLETON_ENTITY_ID,
      action: 'teacher_chat',
      before,
      after: { mode: body.mode, number_id: body.number_id },
    });
    return this.view();
  }

  private async checkNumber(id: string): Promise<void> {
    const n = await this.repo.number(id);
    const failed = NUMBER_CHECKS.find(([fails]) => fails(n));
    if (failed) throw refuse(failed[1]);
  }

  private async saved(): Promise<TeacherChatBody> {
    const s = await this.settings.read();
    const numberId = s.teacher_chat_number_id === '' ? null : s.teacher_chat_number_id;
    return { mode: s.teacher_student_chat_mode, number_id: numberId };
  }
}
