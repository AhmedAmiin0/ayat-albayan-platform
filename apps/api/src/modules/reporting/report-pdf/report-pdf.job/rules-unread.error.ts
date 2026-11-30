/**
 * The notification rules could not be read: hold the report (back to pending), never fail or send
 * it.
 */
export class RulesUnreadError extends Error {
  constructor() {
    super('notification rules unread: report_ready held for the next run');
  }
}
