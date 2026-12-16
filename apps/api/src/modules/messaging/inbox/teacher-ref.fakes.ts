// Test fixtures for teacher thread refs (test-only, excluded from the build by *.fakes.ts).
import type { TestingModuleBuilder } from '@nestjs/testing';
import { THREAD_REF_SECRET, ThreadRefs } from '@/common/infra/crypto/thread-ref';
import type { ChatNumber } from './send/send-line.types';
import { TeacherChatNumber } from './teacher-threads/teacher-chat-number';

/** The inbox test apps' TEACHER_THREAD_REF_SECRET (never a real secret). */
export const TEST_REF_SECRET = 'inbox-test-thread-ref-secret-0123456789';
export const testRefs = new ThreadRefs(TEST_REF_SECRET);

/** The ref a signed-in teacher uses for this phone's chat. */
export const refOf = (phone: string): string => testRefs.ref(phone);

/** `/threads/<ref><rest>`: a teacher's URL for that chat. */
export const refUrl = (phone: string, rest = ''): string => `/threads/${refOf(phone)}${rest}`;

/** teacher_chat_number_id: none chosen unless a test spies on `pinned`. */
export const teacherNumber = () => ({ pinned: async (): Promise<ChatNumber | null> => null });

/** The test secret and the chosen-number stand-in, on any inbox test module. */
export const withTeacherRefs = (
  builder: TestingModuleBuilder,
  number: ReturnType<typeof teacherNumber>,
): TestingModuleBuilder =>
  builder
    .overrideProvider(THREAD_REF_SECRET)
    .useValue(TEST_REF_SECRET)
    .overrideProvider(TeacherChatNumber)
    .useValue(number);
