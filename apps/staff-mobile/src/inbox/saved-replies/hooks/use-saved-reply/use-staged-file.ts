import type { SavedReply } from '@ab/shared';
import { useState } from 'react';
import { requestId } from '@/core/lib/http/request-id';
import type { StagedFile } from './use-saved-reply.types';

/** The file a picked reply carries, staged beside the box until the send. */
export function useStagedFile() {
  const [staged, setStaged] = useState<StagedFile | null>(null);
  return {
    staged,
    clearStaged: () => setStaged(null),
    stage: (picked: SavedReply) => {
      const file = picked.attachment;
      // The same reply again keeps its id; a different reply is a new request.
      if (file)
        setStaged((now) =>
          now?.replyId === picked.id
            ? { ...now, file }
            : { replyId: picked.id, file, requestId: requestId() },
        );
    },
  };
}
