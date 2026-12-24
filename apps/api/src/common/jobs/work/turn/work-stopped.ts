/** Why a turn's signal was cut: the process must stop, so the try does not count. */
export class WorkStopped extends Error {
  constructor() {
    super('the process is stopping');
  }
}
