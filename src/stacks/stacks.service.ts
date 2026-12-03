import { Injectable } from '@nestjs/common';
import { CreateStackDto } from './dto/create-stack.dto.js';
import { UpdateStackDto } from './dto/update-stack.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CurrentUser } from '@nestjs/authentication';

@Injectable()
export class StacksService {
  constructor(private readonly prisma: PrismaService) {}
  create(createStackDto: CreateStackDto, userId: number) {
    return this.prisma.stack.create({
      data: {
        name: createStackDto.name,
        userId,
      },
    });
  }

  findByUser(id: number) {
    return this.prisma.stack.findMany({
      where: {
        userId: id
      }
    });
  }

  findOne(id: number) {
    return `This action returns a #${id} stack`;
  }

  update(id: number, updateStackDto: UpdateStackDto) {
    return `This action updates a #${id} stack`;
  }

  remove(id: number) {
    return `This action removes a #${id} stack`;
  }
}
