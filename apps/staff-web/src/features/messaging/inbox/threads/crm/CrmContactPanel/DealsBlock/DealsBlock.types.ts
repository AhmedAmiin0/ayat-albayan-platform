export interface DealsBlockProps {
  phone: string;
}

/** One deal of the chat's contact, worded, with the link to its place on the board. */
export interface DealRowView {
  id: string;
  title: string;
  place: string;
  owner: string;
  link: {
    to: '/admin/pipeline' | '/sales/pipeline';
    search: { pipeline: string; stage: string; owner: 'all' };
  };
}
