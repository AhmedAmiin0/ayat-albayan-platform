/**
 * The header in which a client names a newer answer key it reads. An installed app may refuse a
 * whole answer over a key it does not know, so the API adds such a key only when it is named here.
 */
export const ANSWER_KEYS_HEADER = 'X-AB-Answers';
/** `replayed` in the answers of POST /payments and POST /sales/payments. */
export const REPLAYED_KEY = 'replayed';
