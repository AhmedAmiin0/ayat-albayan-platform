/** The base roles that have pages of their own here. */
export type Area = 'admin' | 'teacher' | 'sales' | 'assistant';

/** What a bell row carries: JSON nobody has checked yet. */
export type Data = Readonly<Record<string, unknown>> | null | undefined;
