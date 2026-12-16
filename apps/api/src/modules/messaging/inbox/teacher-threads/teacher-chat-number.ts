import { id } from '@ab/core';
import { Injectable } from '@nestjs/common';
import type { ChatNumber } from '@/modules/messaging/inbox/send/send-line.types';
import { TeacherChatNumberSettings } from './teacher-chat.settings';
import { TeacherThreadsRepo } from './teacher-threads.repo';

const numberId = id();

/**
 * teacher_chat_number_id (docs/71 Part 2): the number a teacher's chat sends leave from. '' or a
 * row that is gone, disabled or not a messaging line: null, so the usual pick decides.
 */
@Injectable()
export class TeacherChatNumber {
  constructor(
    private readonly settings: TeacherChatNumberSettings,
    private readonly repo: TeacherThreadsRepo,
  ) {}

  async pinned(): Promise<ChatNumber | null> {
    const { teacher_chat_number_id: raw } = await this.settings.read();
    const chosen = numberId.safeParse(raw);
    return chosen.success ? this.repo.chatNumber(chosen.data) : null;
  }
}
