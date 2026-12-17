import { createFileRoute } from '@tanstack/react-router';
import { enterJoin } from '@/features/join';
import { WrongApp } from '@/features/shell';

/** The join link in a WhatsApp reminder; only a staff login stays here, for «wrongApp». */
export const Route = createFileRoute('/join/$lessonId')({
  beforeLoad: ({ context, params }) => enterJoin(context.queryClient, params.lessonId),
  component: WrongApp,
});
