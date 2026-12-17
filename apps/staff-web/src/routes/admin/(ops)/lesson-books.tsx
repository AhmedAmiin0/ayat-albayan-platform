import { createFileRoute } from '@tanstack/react-router';
import { BookLibraryPage } from '@/features/teaching/books-library';

/** The lesson library (docs/74): books.manage only, checked by the /admin guard (admin-access). */
export const Route = createFileRoute('/admin/(ops)/lesson-books')({ component: BookLibraryPage });
