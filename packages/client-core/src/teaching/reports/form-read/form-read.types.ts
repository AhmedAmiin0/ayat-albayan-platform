export interface FreshForm<T> {
  /** Undefined until this opening has read the form. */
  data: T | undefined;
  /** This opening could not read it. */
  failed: boolean;
  error: Error | null;
  retry: () => void;
}
