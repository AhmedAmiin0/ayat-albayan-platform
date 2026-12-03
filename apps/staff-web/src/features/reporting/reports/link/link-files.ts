import { teacherLinkFileRoutes } from '@ab/shared';
import { publicCall } from '@ab/web-kit';
import { signedUpload } from '@/lib/storage/upload-slot';
import type { AttachmentCalls } from '@/features/reporting/reports/report-api';

/**
 * The teacher's attachments on the no-login report page, bound to the link's token, never the
 * browser's session. The upload goes to the signed slot the API hands out (Supabase or MinIO by
 * its path, docs/45).
 */
export function linkFileCalls(token: string): AttachmentCalls {
  return {
    upload: async ({ id, file }) => {
      const meta = teacherLinkFileRoutes.uploadUrl.body.parse({ mime: file.type, size: file.size });
      const params = { token, id };
      const sign = () => publicCall({ route: teacherLinkFileRoutes.uploadUrl, params, body: meta });
      const path = await signedUpload({ sign, file: { body: file, contentType: file.type } });
      const body = { ...meta, path };
      return publicCall({ route: teacherLinkFileRoutes.register, params, body });
    },
    remove: ({ id, attachmentId }) =>
      publicCall({ route: teacherLinkFileRoutes.remove, params: { token, id, attachmentId } }),
    url: ({ id, attachmentId }) =>
      publicCall({ route: teacherLinkFileRoutes.url, params: { token, id, attachmentId } }),
  };
}
