import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { vi } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Login rate limit', () => {
  let app: INestApplication<App>;
  const findUnique = vi.fn().mockResolvedValue(null);

  beforeAll(async () => {
    process.env.JWT_SECRET = 'test-secret-for-rate-limit-at-least-32-bytes';
    const { AppModule } = await import('../src/app.module.js');
    const { PasswordHasher } = await import('@nestjs/authentication');
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({ user: { findUnique } })
      .overrideProvider(PasswordHasher)
      .useValue(new PasswordHasher({ logN: 10 }))
      .compile();
    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  it('rejects the sixth login attempt from the same IP', async () => {
    for (let attempt = 0; attempt < 5; attempt++) {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'unknown@example.com', password: 'incorrect' })
        .expect(401);
    }
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'unknown@example.com', password: 'incorrect' })
      .expect(429);
    expect(findUnique).toHaveBeenCalledTimes(5);
  });
});
