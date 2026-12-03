import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { UserAccessPolicy } from '../auth/user-access.policy.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UpdateUserRoleDto } from './dto/update-user-role.dto.js';
import { UsersService } from './users.service.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Public()
  @Post()
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Can(UserAccessPolicy, 'admin')
  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  @Public()
  @Get('find/:username')
  searchUser(@Param('username') username: string){
    return this.usersService.findUser(username);
  }

  @Public()
  @Get(':username')
  findOne(@Param('username') username: string) {
    return this.usersService.profileDataPublic(username);
  }

  @Can(UserAccessPolicy, 'admin')
  @Patch(':id/role')
  updateRole(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateUserRoleDto) {
    return this.usersService.updateRole(id, dto.role);
  }

  @Can(UserAccessPolicy, 'selfOrAdmin', (context) => [
    context.switchToHttp().getRequest<{ params: { id: string } }>().params.id,
  ])
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateUserDto) {
    return this.usersService.update(id, dto);
  }

  @Can(UserAccessPolicy, 'selfOrAdmin', (context) => [
    context.switchToHttp().getRequest<{ params: { id: string } }>().params.id,
  ])
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.remove(id);
  }
}
