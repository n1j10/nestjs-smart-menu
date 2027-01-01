import { Role } from '@prisma/client';
import { IsByteLength, IsEnum, IsString, Matches, MinLength } from 'class-validator';
import { IsName, Trim } from '../../../common/decorators/validation.decorators.js';

export class CreateUserDto {
  @IsName()
  name: string;

  @Trim()
  @IsString()
  @Matches(/^[a-z0-9._-]{3,50}$/)
  username: string;

  // bcrypt ignores everything after 72 bytes, so longer passwords are refused.
  @IsString()
  @MinLength(8)
  @IsByteLength(0, 72)
  password: string;

  @IsEnum(Role)
  role: Role;
}
