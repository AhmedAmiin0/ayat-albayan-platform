import { lessonResourceKindSchema } from '@ab/shared';
import type { IconName } from '@ab/web-kit';
import { z } from 'zod';

export const ROW =
  'flex min-h-11 items-center gap-3 rounded-md px-2 py-1.5 hover:bg-sunk ' +
  'focus-visible:outline-2 focus-visible:outline-lapis';

export const ICON = z.record(lessonResourceKindSchema, z.custom<IconName>()).readonly().decode({
  file: 'paperclip',
  link: 'link',
  voice: 'mic',
});
