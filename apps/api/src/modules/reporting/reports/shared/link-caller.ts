/**
 * A teacher acting through the signed per-lesson report link (no login, docs/19 «Teacher report
 * link»): the lesson's teacher, and their auth user when they have one (the audit actor; null =
 * none).
 */
export class LinkCaller {
  constructor(
    readonly teacherId: string,
    readonly profileId: string | null,
  ) {}
}
