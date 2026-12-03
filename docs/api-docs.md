# API documentation (Swagger)

Interactive documentation is generated from your controllers and DTOs, with
nothing to write by hand.

| URL | Content |
|---|---|
| https://localhost/api/docs | Swagger UI: browse and call every route |
| https://localhost/api/docs-json | Raw OpenAPI document, to generate clients or import into Postman |

## How it is generated

The `@nestjs/swagger` compiler plugin (enabled in `nest-cli.json`) reads your code at build time:

- routes, parameters and return types come from the controllers;
- DTO properties, types and optionality come from classes in `*.dto.ts` files;
- class-validator rules become constraints (`@MaxLength(50)` shows as `maxLength: 50`);
- JSDoc comments become descriptions.

So a well-commented DTO is already documented:

```ts
export class CreateUserDto {
  /** Used to sign in. Must be unique. */
  @IsEmail()
  readonly email!: string;
}
```

Group routes with `@ApiTags('users')` on a controller. Decorators such as
`@ApiOperation` or `@ApiResponse` are only needed for details the plugin cannot infer.

## Settings

In `config/app.config.ts`, section `docs`:

| Option | Default | Effect |
|---|---|---|
| `enabled` | `true` | Serve the docs |
| `enabledInProduction` | `false` | Also serve them in production (they map every route of the API) |
| `path` | `docs` | Path under the global prefix |
| `description` | | Text shown at the top of the page |

The title is the application `name`, and the version comes from `package.json`.
