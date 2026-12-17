import type { MushafStorage } from '../store';

/** A synchronous key-value storage in memory, as localStorage behaves. */
export function memoryMushafStorage() {
  const items = new Map<string, string>();
  const storage: MushafStorage = {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
  };
  return {
    ...storage,
    read: (key: string): string | null => items.get(key) ?? null,
    write: (key: string, value: string) => void items.set(key, value),
  };
}
