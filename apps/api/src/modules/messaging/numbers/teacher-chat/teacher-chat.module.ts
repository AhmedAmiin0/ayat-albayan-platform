import { Module } from '@nestjs/common';
import { threadRefsProviders } from '@/common/infra/crypto/thread-ref';
import { TeacherChatController } from './teacher-chat.controller';
import { TeacherChatRepo } from './teacher-chat.repo';
import { TeacherChatService } from './teacher-chat.service';
import { TeacherChatSettings } from './teacher-chat.settings';

/** GET / PUT /admin/teacher-chat; DB, settings and audit come from the global modules. */
@Module({
  controllers: [TeacherChatController],
  providers: [TeacherChatRepo, TeacherChatService, TeacherChatSettings, ...threadRefsProviders],
})
export class TeacherChatModule {}
