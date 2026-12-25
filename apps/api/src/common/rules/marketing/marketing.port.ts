// The marketing stop list's ports. The list lives in modules/messaging/messaging-jobs/opt-outs;
// the tokens sit in common/ so the sender, the webhook and the CRM routes reach it without
// importing that module (it imports the follow-ups, which import the sender).

/** MarketingAllowed (marketing.types.ts): may a marketing message reach these addresses? */
export const MARKETING_ALLOWED = Symbol('MarketingAllowed');

/** MarketingStops (marketing.types.ts): read, stop and allow, every write audited. */
export const MARKETING_STOPS = Symbol('MarketingStops');
