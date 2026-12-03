import { Policy } from '@nestjs/authorization';
import type { AuthenticatedUser } from './auth.types.js';

@Policy()
export class UserAccessPolicy {
  admin(user: AuthenticatedUser | null): boolean {
    return user?.role === 'ADMIN';
  }

  selfOrAdmin(user: AuthenticatedUser | null, id: string): boolean {
    if (!user) return false;
    return (
      user.role === 'ADMIN' || (/^[1-9]\d*$/.test(id) && Number(id) === user.id)
    );
  }
}
