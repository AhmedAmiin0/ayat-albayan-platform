import { mediaBody } from '@/modules/messaging/whatsapp/messages/wa-components';
import type {
  FileUpload,
  GraphPost,
  UploadFile,
} from '@/modules/messaging/whatsapp/media-upload.types';
import { capsOf } from '@/modules/messaging/whatsapp/drivers/driver-caps';
import { graphHttp, type GraphConn } from './graph';
import { uploadedMediaSchema } from './meta-shapes';

// Meta's POST /{phone_number_id}/media, the same path, body and credential on Kapso's Meta proxy
// (graphHttp: bearer or x-api-key). Sent by link instead, Meta fetches the file after the send
// and fails it later with 131053 when that fetch fails.

/** multipart: messaging_product, the bare mime as `type`, and the file part with its name. */
export function mediaForm(file: UploadFile): FormData {
  const form = new FormData();
  form.set('messaging_product', 'whatsapp');
  form.set('type', file.mime);
  form.set('file', new Blob([new Uint8Array(file.bytes)], { type: file.mime }), file.filename);
  return form;
}

/** The upload alone: the media id. Nobody is messaged yet. */
export async function uploadMedia(conn: GraphConn, file: UploadFile): Promise<string> {
  const path = `${conn.env.phoneNumberId}/media`;
  const call = {
    path,
    method: 'POST',
    form: mediaForm(file),
    schema: uploadedMediaSchema,
  } as const;
  const res = await graphHttp(conn).json(call);
  return res.id;
}

/** The line's chat file uploader: the upload, then the send by id through the client's post. */
export function graphFiles(conn: GraphConn, post: GraphPost): FileUpload {
  return {
    upload: (file) => uploadMedia(conn, file),
    send: (input) => post(input.to, () => mediaBody(input, { id: input.id })),
  };
}

/** Only a line whose driver uploads media (capsOf: meta, kapso); null = it sends by link. */
export const uploader = <T>(conn: GraphConn | null, make: (conn: GraphConn) => T): T | null =>
  conn && capsOf(conn.env).mediaUpload ? make(conn) : null;
