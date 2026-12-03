/** A form's own texts by issue message (domain codes, `account.errors.*`); a miss reads common. */
export type FormMessages = Readonly<Partial<Record<string, string>>>;
