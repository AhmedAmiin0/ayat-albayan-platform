/** App route of a thread. The + travels encoded (%2B); useLocalSearchParams decodes it. */
export const threadHref = (phone: string) => `/inbox/thread/${encodeURIComponent(phone)}`;
/** API path of a thread (GET /threads/:phone, POST …/text, POST …/template). */
export const threadPath = (phone: string) => `/threads/${encodeURIComponent(phone)}`;
