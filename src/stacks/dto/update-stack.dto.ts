import { PartialType } from '@nestjs/mapped-types';
import { CreateStackDto } from './create-stack.dto.js';

export class UpdateStackDto extends PartialType(CreateStackDto) {}
