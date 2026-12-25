/** Listeners of one kind of event, kept apart from the client that will emit it. */
export function channel<T>() {
  const listeners = new Set<(value: T) => void>();
  return {
    emit: (value: T): void => listeners.forEach((l) => l(value)),
    on: (listener: (value: T) => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
