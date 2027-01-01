import { SetMetadata } from '@nestjs/common';
import type { Role } from '@prisma/client';

export const ROLES = 'roles';

/** Only these roles may use the route. Without it, any signed-in user may. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES, roles);
