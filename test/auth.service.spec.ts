import type { PasswordHasher, TokenService } from '@nestjs/authentication';
import { UnauthorizedException } from '@nestjs/common';
import { vi } from 'vitest';
import { AuthService } from '../src/auth/auth.service.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';

describe('AuthService.login', () => {
  const findUnique = vi.fn();
  const verify = vi.fn();
  const issue = vi.fn();
  const service = new AuthService(
    { user: { findUnique } } as unknown as PrismaService,
    { verify } as unknown as PasswordHasher,
    { issue } as unknown as TokenService,
  );
  const credentials = { email: 'user@example.com', password: 'password-123' };

  beforeEach(() => {
    vi.resetAllMocks();
    verify.mockResolvedValue(false);
  });

  it.each([
    ['unknown user', null],
    ['user without a password', { id: 1, passwordHash: null }],
  ])('checks a dummy hash and rejects an %s', async (_name, user) => {
    findUnique.mockResolvedValue(user);
    await expect(service.login(credentials)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(verify).toHaveBeenCalledWith(credentials.password, undefined);
    expect(issue).not.toHaveBeenCalled();
  });

  it('issues a token only after a successful password check', async () => {
    findUnique.mockResolvedValue({ id: 1, passwordHash: 'stored-hash' });
    verify.mockResolvedValue(true);
    issue.mockResolvedValue({ accessToken: 'signed-token' });
    await expect(service.login(credentials)).resolves.toEqual({
      accessToken: 'signed-token',
    });
    expect(verify).toHaveBeenCalledWith(credentials.password, 'stored-hash');
    expect(issue).toHaveBeenCalledWith('1', { method: 'password' });
  });
});
