import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { UserRole } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

const userSelect = {
  id: true,
  username: true,
  displayName: true,
  email: true,
  role: true,
  bio: true,
  avatarUrl: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async create(createUserDto: CreateUserDto) {
    const passwordHash = await this.passwordHasher.hash(createUserDto.password);
    try {
      return await this.prisma.user.create({
        data: {
          username: createUserDto.username,
          displayName: createUserDto.displayName,
          email: createUserDto.email,
          passwordHash,
          bio: createUserDto.bio,
          avatarUrl: createUserDto.avatarUrl,
        },
        select: userSelect,
      });
    } catch (error: unknown) {
      this.rethrowDatabaseError(error);
    }
  }

  findAll() {
    return this.prisma.user.findMany({ select: userSelect });
  }

  profileDataPublic(username: string) {
    return this.prisma.user.findUnique({
      where: { username },
      select: { username: true, displayName: true, bio: true, avatarUrl: true },
    });
  }

  findUser(username: string){
    return this.prisma.user.findMany({
      where: {
        username: {
          startsWith: username
        }
      },
      select: {
        username: true,
        displayName: true
      }
    })
  }


  async update(id: number, dto: UpdateUserDto) {
    try {
      return await this.prisma.user.update({
        where: { id },
        data: {
          username: dto.username,
          displayName: dto.displayName,
          email: dto.email,
          bio: dto.bio,
          avatarUrl: dto.avatarUrl,
        },
        select: userSelect,
      });
    } catch (error: unknown) {
      this.rethrowDatabaseError(error);
    }
  }

  async updateRole(id: number, role: UserRole) {
    try {
      return await this.prisma.user.update({
        where: { id },
        data: { role },
        select: userSelect,
      });
    } catch (error: unknown) {
      this.rethrowDatabaseError(error);
    }
  }

  async remove(id: number) {
    try {
      return await this.prisma.user.delete({ where: { id }, select: userSelect });
    } catch (error: unknown) {
      this.rethrowDatabaseError(error);
    }
  }

  private rethrowDatabaseError(error: unknown): never {
    if (typeof error === 'object' && error !== null && 'code' in error) {
      if (error.code === 'P2002') {
        throw new ConflictException('Username ou email já está em uso');
      }
      if (error.code === 'P2025') throw new NotFoundException('Usuário não encontrado');
    }
    throw error;
  }

}
