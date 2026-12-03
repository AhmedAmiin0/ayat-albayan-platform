/** An HTTP reply as a status and its parsed body; 0 and null for an opaque `no-cors` reply. */
export interface HttpAnswer {
  status: number;
  body: unknown;
}
