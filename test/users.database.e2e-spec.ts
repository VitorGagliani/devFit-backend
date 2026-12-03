import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

// Opt in only when DATABASE_URL points to a database intended for integration tests.
describe.skipIf(process.env.TEST_DATABASE !== '1')(
  'POST /users with PostgreSQL',
  () => {
    let app: INestApplication<App>;
    let prisma: PrismaService;
    const suffix = randomUUID();
    const user = {
      username: `test-${suffix}`,
      displayName: 'Test User',
      email: `test-${suffix}@example.com`,
      password: 'strong-test-password',
    };

    beforeAll(async () => {
      process.env.JWT_SECRET = 'test-secret-for-users-e2e-at-least-32-bytes';
      const { AppModule } = await import('../src/app.module.js');
      const { PasswordHasher } = await import('@nestjs/authentication');
      const module = await Test.createTestingModule({
        imports: [AppModule],
      })
        .overrideProvider(PasswordHasher)
        .useValue(new PasswordHasher({ logN: 10 }))
        .compile();
      app = module.createNestApplication();
      app.useGlobalPipes(
        new ValidationPipe({ whitelist: true, transform: true }),
      );
      prisma = app.get(PrismaService);
      await app.init();
    });

    afterAll(async () => {
      if (prisma)
        await prisma.user.deleteMany({
          where: { username: user.username, email: user.email },
        });
      if (app) await app.close();
    });

    it('persists a user and rejects duplicate email or username', async () => {
      const response = await request(app.getHttpServer())
        .post('/users')
        .send(user)
        .expect(201);
      const { password: _password, ...publicUser } = user;
      expect(response.body).toMatchObject({
        ...publicUser,
        id: expect.any(Number),
        bio: null,
        avatarUrl: null,
      });
      expect(response.body).not.toHaveProperty('password');
      expect(response.body).not.toHaveProperty('passwordHash');
      expect(
        await prisma.user.findUnique({ where: { id: response.body.id } }),
      ).toMatchObject(publicUser);

      await request(app.getHttpServer())
        .post('/users')
        .send({ ...user, username: `other-${suffix}` })
        .expect(409);
      await request(app.getHttpServer())
        .post('/users')
        .send({ ...user, email: `other-${suffix}@example.com` })
        .expect(409);
    });
  },
);
