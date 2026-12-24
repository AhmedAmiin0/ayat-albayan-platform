import { slotUploader } from '@ab/client-core';
import type { BookSlotUpload } from '@ab/client-core/books';
import { supabase } from '../../../lib/http/supabase';

/** A book's PDF to its signed slot over the phone's storage client. */
export const nativeBookUpload: BookSlotUpload = slotUploader((bucket) =>
  supabase.storage.from(bucket),
);
