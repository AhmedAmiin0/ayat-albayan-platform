import { slotUploader } from '@ab/client-core';
import type { BookSlotUpload } from '@ab/client-core/books';
import { supabase } from '@ab/web-kit/lib/http/supabase';

/** The teacher's PDF to the slot the API signed, over this app's storage client. */
export const webBookUpload: BookSlotUpload = slotUploader((bucket) =>
  supabase.storage.from(bucket),
);
