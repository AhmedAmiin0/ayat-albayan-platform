/** One request's view of a teacher's chats: the scope phones by ref, any phone to its ref. */
export interface ThreadKeys {
  /** The scope phone a ref stands for; null for a raw phone, junk or a ref outside the scope. */
  phone(ref: string): string | null;
  ref(phone: string): string;
}
