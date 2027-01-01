import type { Role } from '@prisma/client';

/** The signed-in user, available in controllers through @CurrentUser(). */
export class AuthUserDto {
  id: number;
  name: string;
  username: string;
  role: Role;
}
