import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthenticatedUser } from './auth.types.js';

@Injectable()
export class JwtAuthProvider extends JwtBearerProvider<AuthenticatedUser> {
  constructor(
    private readonly prisma: PrismaService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  async validate({ sub }: JwtClaims): Promise<AuthenticatedUser | null> {
    if (!sub || !/^[1-9]\d*$/.test(sub)) return null;
    const id = Number(sub);
    if (!Number.isSafeInteger(id)) return null;
    return this.prisma.user.findUnique({
      where: { id },
      select: { id: true, username: true, email: true, role: true },
    });
  }
}
