/** App route of a thread. The + travels encoded (%2B); useLocalSearchParams decodes it. */
export const threadHref = (phone: string) => `/inbox/thread/${encodeURIComponent(phone)}`;
