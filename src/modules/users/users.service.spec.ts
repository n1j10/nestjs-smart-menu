import { ConflictException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { verifyPassword } from '../../common/utils/password.js';
import { PrismaService } from '../../database/prisma.service.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  const user = { create: vi.fn(), update: vi.fn() };
  let service: UsersService;

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [UsersService, { provide: PrismaService, useValue: { user } }],
    }).compile();
    service = module.get(UsersService);
  });

  it('stores a hash instead of the password', async () => {
    await service.create({ name: 'سارة', username: 'sara', password: 'test-password', role: 'CASHIER' });

    const { data } = user.create.mock.calls[0][0];
    expect(data).not.toHaveProperty('password');
    expect(await verifyPassword('test-password', data.passwordHash)).toBe(true);
  });

  it('does not let admins lock themselves out', async () => {
    await expect(service.update(1, { isActive: false }, 1)).rejects.toThrow(ConflictException);
    await expect(service.update(1, { role: 'KITCHEN' }, 1)).rejects.toThrow(ConflictException);
    expect(user.update).not.toHaveBeenCalled();
  });

  it('keeps the old password when none is sent', async () => {
    await service.update(2, { name: 'علي' }, 1);
    expect(user.update.mock.calls[0][0].data.passwordHash).toBeUndefined();
  });
});
