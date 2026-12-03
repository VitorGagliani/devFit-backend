import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { LoginDto } from './dto/login.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async login({ email, password }: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, passwordHash: true },
    });
    const valid = await this.passwordHasher.verify(
      password,
      user?.passwordHash ?? undefined,
    );
    if (!user?.passwordHash || !valid) {
      throw new UnauthorizedException('Email ou senha inválidos');
    }
    return this.tokens.issue(String(user.id), { method: 'password' });
  }
}
