import type { AssistantView } from '@ab/schedule';

/** The assistants not yet on the student: what the picker offers. */
export const freeAssistants = (
  all: readonly AssistantView[],
  mine: readonly AssistantView[],
): AssistantView[] => all.filter((a) => !mine.some((m) => m.profile_id === a.profile_id));
