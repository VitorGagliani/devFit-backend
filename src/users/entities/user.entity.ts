import type { Stack } from '../../stacks/entities/stack.entity.js';

export class User {
  id!: number;
  username!: string;
  displayName!: string;
  email!: string;
  bio!: string | null;
  avatarUrl!: string | null;
  createdAt!: Date;
  updatedAt!: Date;
  stacks!: Stack[];
}
