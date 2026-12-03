# Input validation and error format

## Validating requests

Every body, query string and route parameter typed with a DTO class is checked
automatically by a global `ValidationPipe` (see `src/common/validation/`).
Declare the rules with [class-validator](https://github.com/typestack/class-validator) decorators:

```ts
// src/modules/users/dto/create-user.dto.ts
import { IsEmail, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateUserDto {
  @IsEmail()
  readonly email!: string;

  @IsString()
  @MaxLength(50)
  readonly firstName!: string;

  @IsOptional()
  @IsString()
  readonly company?: string;
}
```

```ts
// src/modules/users/users.controller.ts
@Post()
create(@Body() dto: CreateUserDto) {
  return this.usersService.create(dto);
}
```

What the pipe guarantees:

| Rule | Effect |
|---|---|
| `whitelist` | Properties without a decorator are removed |
| `forbidNonWhitelisted` | A request with an unknown property is rejected, so `"role": "admin"` cannot sneak in |
| `transform` | The handler receives a real `CreateUserDto` instance, with declared type conversions |

`test/validation.e2e-spec.ts` is a complete, runnable example.

## Error format

Every error leaves the API in the same shape, whatever its origin:

```json
{
  "statusCode": 400,
  "error": "VALIDATION_FAILED",
  "message": "Request validation failed",
  "details": [
    { "field": "email", "messages": ["email must be an email"] },
    { "field": "address.city", "messages": ["city should not be empty"] }
  ],
  "path": "/api/users",
  "timestamp": "2026-12-03T10:00:00.000Z"
}
```

| Field | Content |
|---|---|
| `error` | Stable code for clients to branch on: `VALIDATION_FAILED`, `NOT_FOUND`, `UNAUTHORIZED`, `CONFLICT`, `INTERNAL_ERROR`... |
| `message` | Human-readable text. It may change, so never branch on it |
| `details` | Invalid fields, on `VALIDATION_FAILED` only |

## Throwing errors

Use Nest's built-in HTTP exceptions. The `error` code is derived from the status:

```ts
throw new NotFoundException(`Project ${id} not found`);    // 404, NOT_FOUND
throw new ConflictException('Email already used');         // 409, CONFLICT
throw new ForbiddenException('Only owners can do this');   // 403, FORBIDDEN
```

Any other error (a `TypeError`, a database driver error...) is treated as a bug:
it is logged with its full stack trace, and the client only receives:

```json
{ "statusCode": 500, "error": "INTERNAL_ERROR", "message": "An unexpected error occurred", "...": "..." }
```

Internal details never reach the client.

The filter lives in `src/common/filters/all-exceptions.filter.ts`.
