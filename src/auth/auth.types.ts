export interface AuthenticatedUser {
  id: number;
  username: string;
  email: string;
  role: 'USER' | 'ADMIN';
}

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthenticatedUser;
    refreshTokens: false;
  }
}
