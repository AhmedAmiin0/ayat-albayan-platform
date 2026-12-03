import type { HttpException } from '@nestjs/common';

/** The route's own error for a bad param (404 list_not_found, 400 invalid_phone…). */
export type ParamFailure = () => HttpException;

/** A route's own query parse: its own 400 codes (invalid_range…) instead of validation_failed. */
export type QueryParse<T = unknown> = (value: unknown) => T;
