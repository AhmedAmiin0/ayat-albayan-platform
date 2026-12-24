// The lines pg_dump 17 and pg_restore 17 put around everything else (pg_backup_archiver.c,
// RestoreArchive and _doSetFixedOutputState).
const HEAD = [
  '--',
  '-- PostgreSQL database dump',
  '--',
  '',
  String.raw`\restrict n2`,
  '',
  '-- Dumped from database version 17.11',
  '-- Dumped by pg_dump version 17.11',
  '',
  'SET statement_timeout = 0;',
  'SET lock_timeout = 0;',
  'SET idle_in_transaction_session_timeout = 0;',
  'SET transaction_timeout = 0;',
  "SET client_encoding = 'UTF8';",
  'SET standard_conforming_strings = on;',
  "SELECT pg_catalog.set_config('search_path', '', false);",
  'SET check_function_bodies = false;',
  'SET xmloption = content;',
  'SET client_min_messages = warning;',
  'SET row_security = off;',
  '\n',
].join('\n');

const TAIL = [
  '--',
  '-- PostgreSQL database dump complete',
  '--',
  '',
  String.raw`\unrestrict n2`,
  '\n',
].join('\n');

/** A whole file; `body` is what stands between the settings and the last lines. */
export const framed = (body: string): string => `${HEAD}${body}${TAIL}`;

/** The three comment lines above every object and every table's rows. */
export const header = (words: string): string => `--\n-- ${words}\n--\n\n`;
