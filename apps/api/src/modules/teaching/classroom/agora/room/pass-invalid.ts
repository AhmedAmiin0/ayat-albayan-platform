import { type HttpException, HttpStatus } from '@nestjs/common';
import { httpError } from '@/common/http/errors';

/** 401 pass_invalid: not our pass, ended, or its seat is not there: the person joins again. */
export const passInvalid = (): HttpException => httpError(HttpStatus.UNAUTHORIZED, 'pass_invalid');
