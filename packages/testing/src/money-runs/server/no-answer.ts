/** What a request without an answer rejects with, on the web and on a phone. */
export const noAnswer = (): Error => new TypeError('no answer');
