export interface ContactsHeadProps {
  can: { import: boolean; tags: boolean; fields: boolean; create: boolean };
  onCreate: () => void;
}
