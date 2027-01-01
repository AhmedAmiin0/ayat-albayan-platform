/** One row of public.work_items. */
export interface Item {
  id: string;
  kind: string;
  subject: string;
  key: string;
  payload: unknown;
  state: string;
  tries: number;
  waits: number;
  token: string | null;
  code: string | null;
  due_at: Date;
  first_due_at: Date;
  useful_until: Date;
}

export interface Asked {
  subject: string;
  key: string;
  kind?: string;
  dueAt?: string;
}

export interface Claim {
  kinds?: string[];
  atOnce?: number;
  take?: number;
  holdMs?: number;
  /** Only this item. */
  id?: string | null;
}

/** finish_work's answer of a taker: {state, code, wait_ms}. */
export type Result = Record<'state', string> & Record<string, string | number>;
