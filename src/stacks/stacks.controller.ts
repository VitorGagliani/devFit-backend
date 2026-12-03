import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { StacksService } from './stacks.service.js';
import { CreateStackDto } from './dto/create-stack.dto.js';
import { UpdateStackDto } from './dto/update-stack.dto.js';
import { Public } from '@nestjs/authentication';

import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';

@Controller('stacks')
export class StacksController {
  constructor(private readonly stacksService: StacksService) {}

  @Post()
  @Can.Anyone()
  create(
    @Body() createStackDto: CreateStackDto,
    @CurrentUser('id') userId: number,
  ) {
    return this.stacksService.create(createStackDto, userId);
  }

  @Public()
  @Get(':id')
  findByUser(@Param('id') id: number) {
    return this.stacksService.findByUser(id);
  }

  // @Get(':id')
  // findOne(@Param('id') id: string) {
  //   return this.stacksService.findOne(+id);
  // }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateStackDto: UpdateStackDto) {
    return this.stacksService.update(+id, updateStackDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.stacksService.remove(+id);
  }
}
