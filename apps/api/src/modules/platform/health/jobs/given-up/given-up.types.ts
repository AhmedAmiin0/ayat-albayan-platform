/** A domain event the transport stopped trying (domain_events.parked_at). */
export interface GivenUpEvent {
  kind: string;
  parked_at: string;
}
