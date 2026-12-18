import type { Readable } from 'node:stream';

// The PDF sandbox's wire (docs/09 «PDF sandbox»): an API copy (pdf-client.ts) and ayat-pdf
// (pdf-sandbox.handler.ts) speak HTTP over one unix socket on the shared pdf-sock volume, and nothing else.

/** Where ayat-pdf listens: the pdf-sock volume at /run/pdf (ayat-pdf, API copies, worker). */
export const PDF_SOCKET = '/run/pdf/pdf.sock';

/**
 * The whole body of `stream`, or null once it passes `max` bytes (the stream is then destroyed, the rest
 * never read) or closes before its end (the other side went away).
 */
export function readCapped(stream: Readable, max: number): Promise<Buffer | null> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    stream.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > max) {
        resolve(null);
        stream.destroy();
        return;
      }
      chunks.push(chunk);
    });
    // Emptied as it is joined: the 'data' listener keeps `chunks` alive until the answer goes out,
    // and ayat-pdf's 128 MB should hold the PDF twice at most (the body, its /tmp copy).
    stream.once('end', () => resolve(Buffer.concat(chunks.splice(0))));
    stream.once('close', () => resolve(null));
    stream.once('error', reject);
  });
}
