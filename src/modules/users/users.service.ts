import { ConflictException, Injectable } from '@nestjs/common';
import { hashPassword } from '../../common/utils/password.js';
import { PrismaService } from '../../database/prisma.service.js';
import type { CreateUserDto } from './dto/create-user.dto.js';
import type { UpdateUserDto } from './dto/update-user.dto.js';
import { userResponseSelect, type UserResponseDto } from './dto/user-response.dto.js';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(): Promise<UserResponseDto[]> {
    return this.prisma.user.findMany({ select: userResponseSelect, orderBy: { id: 'asc' } });
  }

  async create({ password, ...data }: CreateUserDto): Promise<UserResponseDto> {
    return this.prisma.user.create({
      data: { ...data, passwordHash: await hashPassword(password) },
      select: userResponseSelect,
    });
  }

  async update(
    id: number,
    { password, ...data }: UpdateUserDto,
    currentUserId: number,
  ): Promise<UserResponseDto> {
    const losesAccess = data.isActive === false || (data.role && data.role !== 'ADMIN');
    if (id === currentUserId && losesAccess) {
      throw new ConflictException('ما تگدر تعطّل حسابك أو تغيّر صلاحيتك بنفسك');
    }

    return this.prisma.user.update({
      where: { id },
      data: { ...data, passwordHash: password && (await hashPassword(password)) },
      select: userResponseSelect,
    });
  }
}
