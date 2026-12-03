import { Module } from '@nestjs/common';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthProvider } from './jwt-auth.provider.js';
import { UserAccessPolicy } from './user-access.policy.js';

@Module({
  imports: [
    PrismaModule,
    ThrottlerModule.forRoot({ throttlers: [{ ttl: 60_000, limit: 5 }] }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthProvider, UserAccessPolicy, ThrottlerGuard],
  exports: [UserAccessPolicy],
})
export class AuthModule {}
