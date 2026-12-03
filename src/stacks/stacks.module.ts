import { Module } from '@nestjs/common';
import { StacksService } from './stacks.service.js';
import { StacksController } from './stacks.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';


@Module({
  controllers: [StacksController],
  providers: [StacksService],
  imports: [PrismaModule],
})
export class StacksModule {}
