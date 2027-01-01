import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { hashPassword, verifyPassword } from '../../common/utils/password.js';
import { PrismaService } from '../../database/prisma.service.js';
import type { AuthUserDto } from './dto/auth-user.dto.js';
import type { LoginDto } from './dto/login.dto.js';

export interface JwtPayload {
  sub: string;
}

@Injectable()
export class AuthService {
  // Compared when the username is unknown, so both cases take the same time.
  private readonly placeholderHash = hashPassword('placeholder');

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login({ username, password }: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { username } });
    const hash = user?.passwordHash ?? (await this.placeholderHash);
    if (!(await verifyPassword(password, hash)) || !user?.isActive) {
      throw new UnauthorizedException('اسم المستخدم أو كلمة السر غير صحيحة');
    }

    const token = await this.jwt.signAsync({}, { subject: String(user.id) });
    const { id, name, role } = user;
    return { token, user: { id, name, username, role } };
  }

  /** Reads the user from the database every time, so a disabled user loses access at once. */
  async getActiveUser({ sub }: JwtPayload): Promise<AuthUserDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: Number(sub), isActive: true },
      select: { id: true, name: true, username: true, role: true },
    });
    if (!user) throw new UnauthorizedException('سجّل دخولك أولاً');
    return user;
  }

  /** For live connections, which do not pass through JwtAuthGuard. */
  async getUserFromToken(token: string) {
    const payload = await this.jwt.verifyAsync<JwtPayload>(token).catch(() => {
      throw new UnauthorizedException('انتهت جلسة الدخول، سجّل دخولك من جديد');
    });
    return this.getActiveUser(payload);
  }
}
