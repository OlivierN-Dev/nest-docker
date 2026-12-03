import { type FieldError } from '../validation/validation-failed.exception';

/**
 * Body of every error returned by the API.
 *
 *   {
 *     "statusCode": 400,
 *     "error": "VALIDATION_FAILED",
 *     "message": "Request validation failed",
 *     "details": [{ "field": "email", "messages": ["email must be an email"] }],
 *     "path": "/api/users",
 *     "timestamp": "2026-12-03T10:00:00.000Z"
 *   }
 */
export class ErrorResponseDto {
  /** HTTP status code, repeated in the body for convenience. */
  readonly statusCode!: number;

  /**
   * Stable, machine-readable code: VALIDATION_FAILED, NOT_FOUND, UNAUTHORIZED,
   * CONFLICT, INTERNAL_ERROR... Clients should branch on this, not on the message.
   */
  readonly error!: string;

  /** Human-readable explanation. May change between versions. */
  readonly message!: string;

  /** Invalid fields, present on VALIDATION_FAILED only. */
  readonly details?: FieldError[];

  /** Path of the request that failed. */
  readonly path!: string;

  /** When the error happened, ISO 8601. */
  readonly timestamp!: string;
}
