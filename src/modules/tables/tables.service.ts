import { randomBytes } from 'node:crypto';
import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma, Table } from '@prisma/client';
import { appConfig, type AppConfig } from '../../config/app.config.js';
import { PrismaService } from '../../database/prisma.service.js';
import type { CreateTableDto } from './dto/create-table.dto.js';
import type { UpdateTableDto } from './dto/update-table.dto.js';

const createQrToken = () => randomBytes(16).toString('base64url');

@Injectable()
export class TablesService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(appConfig.KEY) private readonly config: AppConfig,
  ) {}

  /** Tables for the cashier screen. QR tokens are left out; only the admin reads them. */
  async findAll() {
    const tables = await this.prisma.table.findMany({
      orderBy: { number: 'asc' },
      select: {
        id: true,
        number: true,
        isActive: true,
        sessions: { where: { status: 'OPEN' }, select: { id: true, openedAt: true } },
      },
    });
    return tables.map(({ sessions, ...table }) => ({
      ...table,
      openSession: sessions[0] ?? null,
    }));
  }

  async findAllWithQr() {
    const tables = await this.prisma.table.findMany({ orderBy: { number: 'asc' } });
    return tables.map((table) => this.withQrUrl(table));
  }

  async findByQrToken(qrToken: string) {
    const table = await this.prisma.table.findUnique({
      where: { qrToken, isActive: true },
      select: { id: true, number: true },
    });
    if (!table) throw new NotFoundException('رمز الطاولة غير صالح');
    return table;
  }

  async create({ number }: CreateTableDto) {
    const data = { number, qrToken: createQrToken() };
    return this.withQrUrl(await this.prisma.table.create({ data }));
  }

  update(id: number, body: UpdateTableDto) {
    return this.save(id, body);
  }

  /** Replaces the QR token, which makes the printed code stop working. */
  renewQrToken(id: number) {
    return this.save(id, { qrToken: createQrToken() });
  }

  async remove(id: number) {
    const sessions = await this.prisma.tableSession.count({ where: { tableId: id } });
    if (sessions > 0) {
      throw new ConflictException('الطاولة عليها حسابات سابقة، عطّلها بدل الحذف');
    }
    await this.prisma.table.delete({ where: { id } });
  }

  private async save(id: number, data: Prisma.TableUpdateInput) {
    return this.withQrUrl(await this.prisma.table.update({ where: { id }, data }));
  }

  private withQrUrl(table: Table) {
    return { ...table, qrUrl: `${this.config.clientOrigin}/t/${table.qrToken}` };
  }
}
