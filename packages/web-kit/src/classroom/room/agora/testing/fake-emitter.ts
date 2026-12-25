type Listener = (...args: never[]) => void;

/** The SDK's `on`, with `emit` for the test. */
export class FakeEmitter {
  private listeners = new Map<string, Set<Listener>>();

  on = (event: string, listener: Listener): void => {
    const known = this.listeners.get(event) ?? new Set();
    this.listeners.set(event, known.add(listener));
  };

  removeAllListeners = (): void => this.listeners.clear();

  emit(event: string, ...args: unknown[]): void {
    this.listeners.get(event)?.forEach((listener) => Reflect.apply(listener, null, args));
  }
}
