/** Whose reply sheet a chat offers: a teacher none, sales its own, everyone else the admin one. */
export function replyFlow(teacher: boolean, sales: boolean): 'sales' | 'admin' | null {
  if (teacher) return null;
  return sales ? 'sales' : 'admin';
}
