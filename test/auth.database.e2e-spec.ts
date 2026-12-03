import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

// Run only with DATABASE_URL pointing to a dedicated test database.
describe.skipIf(process.env.TEST_DATABASE !== '1')(
  'Authentication and permissions (PostgreSQL)',
  () => {
    let app: INestApplication<App>;
    let prisma: PrismaService;
    let userId: number;
    let adminId: number;
    let otherId: number;
    let userToken: string;
    let adminToken: string;
    const suffix = randomUUID();
    const password = 'senha-de-teste-segura';
    const user = {
      username: `user-${suffix}`,
      displayName: 'Test User',
      email: `user-${suffix}@example.com`,
      password,
    };
    const admin = {
      username: `admin-${suffix}`,
      displayName: 'Test Admin',
      email: `admin-${suffix}@example.com`,
      password,
    };
    const other = {
      username: `other-${suffix}`,
      displayName: 'Other User',
      email: `other-${suffix}@example.com`,
      password,
    };
    const legacy = {
      username: `legacy-${suffix}`,
      displayName: 'Legacy User',
      email: `legacy-${suffix}@example.com`,
    };

    beforeAll(async () => {
      process.env.JWT_SECRET = 'test-secret-for-auth-e2e-at-least-32-bytes';
      const { AppModule } = await import('../src/app.module.js');
      const { PasswordHasher } = await import('@nestjs/authentication');
      const module = await Test.createTestingModule({ imports: [AppModule] })
        .overrideProvider(PasswordHasher)
        .useValue(new PasswordHasher({ logN: 10 }))
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
        .compile();
      app = module.createNestApplication();
      app.useGlobalPipes(
        new ValidationPipe({ whitelist: true, transform: true }),
      );
      prisma = app.get(PrismaService);
      await app.init();

      const registeredUser = await request(app.getHttpServer())
        .post('/users')
        .send({ ...user, role: 'ADMIN' })
        .expect(201);
      expect(registeredUser.body.role).toBe('USER');
      expect(registeredUser.body).not.toHaveProperty('password');
      expect(registeredUser.body).not.toHaveProperty('passwordHash');
      userId = registeredUser.body.id;
      const registeredAdmin = await request(app.getHttpServer())
        .post('/users')
        .send(admin)
        .expect(201);
      adminId = registeredAdmin.body.id;
      const registeredOther = await request(app.getHttpServer())
        .post('/users')
        .send(other)
        .expect(201);
      otherId = registeredOther.body.id;
      await prisma.user.create({ data: legacy });
      await prisma.user.update({
        where: { id: adminId },
        data: { role: 'ADMIN' },
      });
      const userLogin = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: user.email, password })
        .expect(200);
      userToken = userLogin.body.accessToken;
      const adminLogin = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: admin.email, password })
        .expect(200);
      adminToken = adminLogin.body.accessToken;
    });

    afterAll(async () => {
      if (prisma) {
        await prisma.user.deleteMany({
          where: {
            email: { in: [user.email, admin.email, other.email, legacy.email] },
          },
        });
      }
      if (app) await app.close();
    });

    it('stores a password hash and never grants ADMIN in public registration', async () => {
      const stored = await prisma.user.findUniqueOrThrow({
        where: { id: userId },
      });
      expect(stored.role).toBe('USER');
      expect(stored.passwordHash).toBeTruthy();
      expect(stored.passwordHash).not.toBe(password);
      const response = await request(app.getHttpServer())
        .get(`/users/${user.username}`)
        .expect(200);
      expect(response.body).not.toHaveProperty('password');
      expect(response.body).not.toHaveProperty('passwordHash');
    });

    it('logs in with valid credentials without exposing the password hash', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: user.email, password })
        .expect(200);
      expect(response.body.accessToken).toEqual(expect.any(String));
      expect(response.body).not.toHaveProperty('password');
      expect(response.body).not.toHaveProperty('passwordHash');
    });

    it('rejects incorrect passwords, unknown users and legacy accounts without passwords', async () => {
      const wrong = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: user.email, password: 'wrong-password' })
        .expect(401);
      const unknown = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: `unknown-${suffix}@example.com`,
          password: 'wrong-password',
        })
        .expect(401);
      const noPassword = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: legacy.email, password: 'wrong-password' })
        .expect(401);
      expect(unknown.body).toEqual(wrong.body);
      expect(noPassword.body).toEqual(wrong.body);
    });

    it('requires valid authentication and restricts user listing to admins', async () => {
      await request(app.getHttpServer()).get('/users').expect(401);
      await request(app.getHttpServer())
        .get('/users')
        .set('Authorization', 'Bearer invalid')
        .expect(401);
      await request(app.getHttpServer())
        .get('/users')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
      const response = await request(app.getHttpServer())
        .get('/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      expect(JSON.stringify(response.body)).not.toContain('passwordHash');
    });

    it('allows users to edit only their own profile and prevents role escalation', async () => {
      await request(app.getHttpServer())
        .patch(`/users/${otherId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ displayName: 'Forbidden' })
        .expect(403);
      await request(app.getHttpServer())
        .patch(`/users/${userId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ displayName: 'Updated', role: 'ADMIN' })
        .expect(200);
      const stored = await prisma.user.findUniqueOrThrow({
        where: { id: userId },
      });
      expect(stored.displayName).toBe('Updated');
      expect(stored.role).toBe('USER');
    });

    it('allows only admins to change roles and honors role changes on existing tokens', async () => {
      await request(app.getHttpServer())
        .patch(`/users/${userId}/role`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ role: 'ADMIN' })
        .expect(403);
      await request(app.getHttpServer())
        .patch(`/users/${userId}/role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'ADMIN' })
        .expect(200);
      await request(app.getHttpServer())
        .get('/users')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
      await request(app.getHttpServer())
        .patch(`/users/${userId}/role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'USER' })
        .expect(200);
      await request(app.getHttpServer())
        .get('/users')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });

    it('prevents users from deleting other users and permits admins to do so', async () => {
      await request(app.getHttpServer())
        .delete(`/users/${otherId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
      await request(app.getHttpServer())
        .delete(`/users/${otherId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });
  },
);
