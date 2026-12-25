/** A call Agora's REST API did not carry out; `status` is its HTTP status (502 = no answer). */
export class AgoraError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(`agora ${status} ${code}`);
  }
}
