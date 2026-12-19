/** The empty option hands the chat back to nobody. */
export const pickedId = (value: string): string | null => (value === '' ? null : value);
