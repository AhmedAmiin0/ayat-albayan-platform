// The public report page is read without a session, apart from every staff key.
export const reportPageKeys = {
  page: (publicId: string) => ['report-page', publicId, 'public'] as const,
  access: (publicId: string) => ['report-page', publicId, 'access'] as const,
};
