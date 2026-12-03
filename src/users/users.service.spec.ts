import { ConflictException } from '@nestjs/common';
import { vi } from 'vitest';
import type { PasswordHasher } from '@nestjs/authentication';
import type { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from './users.service.js';

describe('UsersService.create', () => {
  const create = vi.fn();
  const hash = vi.fn();
  const service = new UsersService(
    {
      user: { create },
    } as unknown as PrismaService,
    { hash } as unknown as PasswordHasher,
  );
  const input = {
    username: 'ana',
    displayName: 'Ana',
    email: 'ana@example.com',
    password: 'uma-senha-segura',
  };

  beforeEach(() => {
    create.mockReset();
    hash.mockReset();
    hash.mockResolvedValue('hashed-password');
  });

  it('persists the supplied user and returns the selected fields', async () => {
    const { password: _password, ...publicInput } = input;
    const user = {
      id: 1,
      ...publicInput,
      role: 'USER',
      bio: null,
      avatarUrl: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    create.mockResolvedValue(user);

    await expect(service.create(input)).resolves.toEqual(user);
    expect(hash).toHaveBeenCalledWith(input.password);
    expect(create).toHaveBeenCalledWith({
      data: {
        ...publicInput,
        passwordHash: 'hashed-password',
        bio: undefined,
        avatarUrl: undefined,
      },
      select: {
        id: true,
        username: true,
        displayName: true,
        email: true,
        role: true,
        bio: true,
        avatarUrl: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it('maps a database uniqueness violation to conflict', async () => {
    create.mockRejectedValue({ code: 'P2002' });
    await expect(service.create(input)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('does not hide unrelated database errors', async () => {
    const error = new Error('database unavailable');
    create.mockRejectedValue(error);
    await expect(service.create(input)).rejects.toBe(error);
  });
});
