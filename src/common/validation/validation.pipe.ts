import { ValidationPipe, type ValidationError } from '@nestjs/common';

import { type FieldError, ValidationFailedException } from './validation-failed.exception';

/**
 * Global validation, applied to every body, query string and route param that
 * is typed with a DTO class. Declare the rules with class-validator decorators:
 *
 *   export class CreateUserDto {
 *     @IsEmail()
 *     readonly email!: string;
 *   }
 */
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    // Drop properties that have no decorator in the DTO...
    whitelist: true,
    // ...and reject the request if the client sent any (e.g. "role": "admin").
    forbidNonWhitelisted: true,
    // Turn the plain JSON into a real DTO instance, converting types where declared.
    transform: true,
    exceptionFactory: (errors) => new ValidationFailedException(flattenErrors(errors)),
  });
}

/** class-validator returns a tree for nested objects; clients get a flat list instead. */
function flattenErrors(errors: ValidationError[], parentPath = ''): FieldError[] {
  return errors.flatMap((error) => {
    const field = parentPath ? `${parentPath}.${error.property}` : error.property;
    const own = error.constraints ? [{ field, messages: Object.values(error.constraints) }] : [];

    return [...own, ...flattenErrors(error.children ?? [], field)];
  });
}
