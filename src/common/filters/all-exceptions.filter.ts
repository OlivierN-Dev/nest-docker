import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { type Request, type Response } from 'express';

import { type ErrorResponseDto } from '../dto/error-response.dto';
import { ValidationFailedException } from '../validation/validation-failed.exception';

/**
 * Global exception filter
 * =======================
 *
 * Every error leaves the API in the same JSON shape (see ErrorResponseDto), so
 * clients handle errors in one place.
 *
 * - Throw Nest's HTTP exceptions as usual: `throw new NotFoundException('Project not found')`.
 * - Any other error is a bug: it is logged with its stack trace, and the client
 *   only gets a generic message. Internal details never leak.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    const isHttpException = exception instanceof HttpException;
    const statusCode = isHttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    if (!isHttpException) {
      this.logger.error(
        `${request.method} ${request.url} failed`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    const body: ErrorResponseDto = {
      statusCode,
      error: toErrorCode(exception, statusCode),
      message: isHttpException ? exception.message : 'An unexpected error occurred',
      ...(exception instanceof ValidationFailedException && { details: exception.fieldErrors }),
      path: request.url,
      timestamp: new Date().toISOString(),
    };

    response.status(statusCode).json(body);
  }
}

/** 404 -> "NOT_FOUND", 409 -> "CONFLICT"... using the names of Nest's HttpStatus enum. */
function toErrorCode(exception: unknown, statusCode: number): string {
  if (exception instanceof ValidationFailedException) {
    return 'VALIDATION_FAILED';
  }

  if (!(exception instanceof HttpException)) {
    return 'INTERNAL_ERROR';
  }

  return HttpStatus[statusCode] ?? 'ERROR';
}
