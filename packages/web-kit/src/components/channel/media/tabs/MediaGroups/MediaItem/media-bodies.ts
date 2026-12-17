import { channelMediaTabSchema } from '@ab/shared';
import type { ComponentType } from 'react';
import { z } from 'zod';
import { MediaPhoto } from './MediaPhoto';
import { MediaRow } from './MediaRow';
import { MediaVoice } from './MediaVoice';
import type { MediaItemProps } from './MediaItem.types';

const body = z.custom<ComponentType<MediaItemProps>>();

/** Each tab's item: a photo thumbnail, a file or link row, a voice note with its player. */
export const MEDIA_BODIES = z.record(channelMediaTabSchema, body).readonly().decode({
  photos: MediaPhoto,
  files: MediaRow,
  links: MediaRow,
  voices: MediaVoice,
});
