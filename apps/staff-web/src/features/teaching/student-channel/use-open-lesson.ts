import { useNavigate } from '@tanstack/react-router';

/** The lesson's room on the web (/classroom/:lessonId), which checks the window itself. */
export function useOpenLesson(): (lessonId: string) => void {
  const navigate = useNavigate();
  return (lessonId) => void navigate({ to: '/classroom/$lessonId', params: { lessonId } });
}
