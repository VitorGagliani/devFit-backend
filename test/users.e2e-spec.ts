import {
  ConflictException,
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { vi } from 'vitest';
import { UsersController } from '../src/users/users.controller.js';
import { UsersService } from '../src/users/users.service.js';

vi.mock('../src/users/users.service.js', () => ({
  UsersService: class UsersService {},
}));

describe('POST /users', () => {
  let app: INestApplication<App>;
  const create = vi.fn();
  const validUser = {
    username: 'ana.dev',
    displayName: 'Ana Silva',
    email: 'ana@example.com',
    password: 'uma-senha-segura',
    bio: 'Corredora',
    avatarUrl: 'https://example.com/avatar.png',
  };

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: { create } }],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();
  });

  beforeEach(() => {
    create.mockReset();
  });
  afterAll(async () => app.close());

  it('creates a user and returns the service response', async () => {
    const { password: _password, ...publicUser } = validUser;
    const created = { id: 'user-1', ...publicUser };
    create.mockResolvedValue(created);

    const response = await request(app.getHttpServer())
      .post('/users')
      .send(validUser)
      .expect(201);

    expect(response.body).toEqual(created);
    expect(response.body).not.toHaveProperty('password');
    expect(response.body).not.toHaveProperty('passwordHash');
    expect(create).toHaveBeenCalledWith(expect.objectContaining(validUser));
  });

  it.each([
    ['missing required fields', {}],
    ['missing password', { ...validUser, password: undefined }],
    ['short password', { ...validUser, password: 'short' }],
    ['invalid email', { ...validUser, email: 'not-an-email' }],
    ['username containing only whitespace', { ...validUser, username: '   ' }],
    [
      'display name containing only whitespace',
      { ...validUser, displayName: '   ' },
    ],
    ['null bio', { ...validUser, bio: null }],
    ['null avatar URL', { ...validUser, avatarUrl: null }],
  ])('rejects %s', async (_description, body) => {
    await request(app.getHttpServer()).post('/users').send(body).expect(400);
    expect(create).not.toHaveBeenCalled();
  });

  it('removes extra fields before calling the service', async () => {
    const { password: _password, ...publicUser } = validUser;
    create.mockResolvedValue({ id: 'user-1', ...publicUser });

    await request(app.getHttpServer())
      .post('/users')
      .send({ ...validUser, role: 'admin' })
      .expect(201);

    expect(create).toHaveBeenCalledOnce();
    expect(create.mock.calls[0][0]).not.toHaveProperty('role');
  });

  it('trims names and normalizes the email', async () => {
    create.mockResolvedValue({ id: 1 });
    await request(app.getHttpServer())
      .post('/users')
      .send({
        username: ' ana ',
        displayName: ' Ana Silva ',
        email: ' ANA@EXAMPLE.COM ',
        password: validUser.password,
      })
      .expect(201);
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        username: 'ana',
        displayName: 'Ana Silva',
        email: 'ana@example.com',
      }),
    );
  });

  it('returns a conflict when the service detects a duplicate', async () => {
    create.mockRejectedValue(new ConflictException('Usuário já cadastrado'));

    await request(app.getHttpServer())
      .post('/users')
      .send(validUser)
      .expect(409);
  });
});
