/**
 * Validation and error format (e2e)
 * =================================
 *
 * Shows, and guarantees, how the API reacts to invalid input. The controller
 * below exists only in this test: it is the smallest possible example of a DTO.
 */

import { Body, Controller, Module, Post } from '@nestjs/common';
import { type NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { IsInt, IsOptional, IsString, Max, Min, MinLength } from 'class-validator';
import request from 'supertest';

import { appConfig } from '../config/app.config';
import { type ErrorResponseDto } from '../src/common/dto/error-response.dto';
import { configureApp } from '../src/main';

class CreateNoteDto {
  @IsString()
  @MinLength(3)
  readonly title!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  readonly priority?: number;
}

@Controller('notes')
class NotesController {
  @Post()
  create(@Body() dto: CreateNoteDto): CreateNoteDto {
    return dto;
  }
}

@Module({ controllers: [NotesController] })
class NotesTestModule {}

const notesPath = `${appConfig.http.globalPrefix ? `/${appConfig.http.globalPrefix}` : ''}/notes`;

describe('Validation and error format (e2e)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [NotesTestModule] }).compile();

    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('accepts a valid body', () => {
    return request(app.getHttpServer())
      .post(notesPath)
      .send({ title: 'Buy milk', priority: 2 })
      .expect(201)
      .expect({ title: 'Buy milk', priority: 2 });
  });

  it('lists every invalid field', async () => {
    const response = await request(app.getHttpServer())
      .post(notesPath)
      .send({ title: 'no', priority: 9 })
      .expect(400);
    const body = response.body as ErrorResponseDto;

    expect(body).toMatchObject({ statusCode: 400, error: 'VALIDATION_FAILED', path: notesPath });
    expect(body.details?.map((detail) => detail.field).sort()).toEqual(['priority', 'title']);
  });

  it('rejects properties that are not declared in the DTO', async () => {
    const response = await request(app.getHttpServer())
      .post(notesPath)
      .send({ title: 'Buy milk', role: 'admin' })
      .expect(400);
    const body = response.body as ErrorResponseDto;

    expect(body.details).toEqual([{ field: 'role', messages: [expect.any(String)] }]);
  });

  it('returns unknown routes in the same error format', async () => {
    const response = await request(app.getHttpServer()).get('/nothing-here').expect(404);

    expect(response.body).toMatchObject({ statusCode: 404, error: 'NOT_FOUND', path: '/nothing-here' });
  });
});
