/** Thrown inside the core only: the caller's own error (BytesCall.tooLarge), rethrown as is. */
export class Passthrough extends Error {
  constructor(readonly error: Error) {
    super(error.message);
  }
}
