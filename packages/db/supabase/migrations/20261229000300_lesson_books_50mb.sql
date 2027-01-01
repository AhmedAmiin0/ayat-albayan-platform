-- Lesson books up to 50 MiB (docs/74 «PDF to pages»): ayat-pdf now keeps a book on disk once
-- instead of receiving it with every page, so the bucket's cap follows BOOK_MAX_MB_CEILING (50).
-- Only a bucket still at the old 15 MiB moves: a cap someone changed by hand is left as it is.
-- books_max_mb has no settings row unless an admin saved one; its new default comes from code.
--
-- MANUAL ROLLBACK (after the code rollback):
--   update storage.buckets set file_size_limit = 15728640
--     where id = 'lesson-books' and file_size_limit = 52428800;

set local lock_timeout = '5s';

update storage.buckets set file_size_limit = 52428800
where id = 'lesson-books' and file_size_limit = 15728640;
