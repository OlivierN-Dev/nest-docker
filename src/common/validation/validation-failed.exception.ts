import { BadRequestException } from '@nestjs/common';

/** One invalid field of a request, e.g. { field: 'address.city', messages: ['city should not be empty'] }. */
export interface FieldError {
  readonly field: string;
  readonly messages: string[];
}

/**
 * Thrown by the global ValidationPipe when a request does not match its DTO.
 * Carries the list of invalid fields, returned to the client under "details".
 */
export class ValidationFailedException extends BadRequestException {
  constructor(readonly fieldErrors: FieldError[]) {
    super('Request validation failed');
  }
}
