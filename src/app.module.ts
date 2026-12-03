import 'dotenv/config';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { UsersModule } from './users/users.module.js';
import { StacksModule } from './stacks/stacks.module.js';

@Module({
  imports: [
    AuthenticationModule.forRoot({
      accessToken: { key: process.env.JWT_SECRET!, ttl: '15m' },
      refreshToken: false,
    }),
    AuthorizationModule.forRoot(),
    AuthModule,
    UsersModule,
    StacksModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
