import type { Prisma, Role } from '@prisma/client';

/** A user as the admin sees it: everything except the password hash. */
export class UserResponseDto {
  id: number;
  name: string;
  username: string;
  role: Role;
  isActive: boolean;
  createdAt: Date;
}

export const userResponseSelect = {
  id: true,
  name: true,
  username: true,
  role: true,
  isActive: true,
  createdAt: true,
} satisfies Prisma.UserSelect;
