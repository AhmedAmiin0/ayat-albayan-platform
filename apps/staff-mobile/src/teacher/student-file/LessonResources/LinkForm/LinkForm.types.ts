export interface LinkFormProps {
  lessonId: string;
  onAdded: () => void;
}

export interface LinkFormView {
  title: string;
  setTitle: (title: string) => void;
  url: string;
  setUrl: (url: string) => void;
  pending: boolean;
  error: string | null;
  submit: () => void;
}
