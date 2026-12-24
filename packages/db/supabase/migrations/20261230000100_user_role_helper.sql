-- The login role of a teacher's helper. A new enum value cannot be used in the transaction that
-- adds it, so it sits alone. No login holds it and no permission row names it yet; every policy
-- names the roles it lets in, so such a login would read only its own profile through RLS.
-- MANUAL ROLLBACK: none needed, an unused enum value changes nothing.
alter type public.user_role add value if not exists 'helper';
