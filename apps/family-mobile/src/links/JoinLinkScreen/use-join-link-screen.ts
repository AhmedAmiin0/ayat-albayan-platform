import { meetingLinkOf } from '@ab/shared';
import { useLocalSearchParams } from 'expo-router';
import { z } from 'zod';
import type { JoinLinkScreenView } from './JoinLinkScreen.types';

const text = z.string().catch('');
const paramsSchema = z.object({ id: text, m: text, s: text });

/** The route's params through the one reader of the link's shape. */
export function useJoinLinkScreen(): JoinLinkScreenView {
  const { id, m, s } = paramsSchema.parse(useLocalSearchParams());
  return { link: meetingLinkOf(`/join/${id}?m=${m}&s=${s}`) };
}
