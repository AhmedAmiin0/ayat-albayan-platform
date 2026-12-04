interface NamedStudent {
  id: string;
  name: string;
}

/** The admin reads the student's name; a teacher finds it among her own students. */
export const recordingsName = (
  adminName: string | undefined,
  own: readonly NamedStudent[] | undefined,
  id: string,
): string | undefined => adminName ?? own?.find((s) => s.id === id)?.name;
