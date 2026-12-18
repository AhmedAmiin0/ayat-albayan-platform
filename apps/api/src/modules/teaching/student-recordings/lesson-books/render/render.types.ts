/** A book the job holds: its version and where its PDF was stored. */
export interface RenderClaim {
  id: string;
  version: string;
  sourcePath: string;
}

export interface RenderInput {
  claim: RenderClaim;
  /** books_max_pages at the time of the render. */
  maxPages: number;
  /** The job's ticker is stopping (a deploy): no next page. */
  stopping: () => boolean;
}

/** How a render ends; a sandbox that did not answer throws instead (the job retries later). */
export type RenderOutcome =
  | { status: 'ready'; pageCount: number; filesPath: string }
  | { status: 'failed'; reason: string };
