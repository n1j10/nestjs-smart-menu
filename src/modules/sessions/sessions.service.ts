import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, type Order, type SessionStatus } from '@prisma/client';
import { toPage } from '../../common/dto/pagination.dto.js';
import { PrismaService } from '../../database/prisma.service.js';
import { UNFINISHED_STATUSES } from '../orders/order-status.js';
import type { ListSessionsDto } from './dto/list-sessions.dto.js';

const table = { select: { id: true, number: true } };
const openedBy = { select: { id: true, name: true } };

const sumOrders = (orders: Pick<Order, 'status' | 'total'>[]) =>
  orders
    .filter((order) => order.status !== 'CANCELLED')
    .reduce((total, order) => total + order.total, 0);

@Injectable()
export class SessionsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll({ status, ...pagination }: ListSessionsDto) {
    const sessions = await this.prisma.tableSession.findMany({
      where: { status },
      include: { table, openedBy, orders: { select: { status: true, total: true } } },
      orderBy: { id: 'desc' },
      ...toPage(pagination),
    });
    return sessions.map(({ orders, ...session }) => ({ ...session, total: sumOrders(orders) }));
  }

  /** One sitting with its orders and the amount to pay. */
  async findOne(id: number) {
    const session = await this.prisma.tableSession.findUnique({
      where: { id },
      include: {
        table,
        openedBy,
        orders: { include: { items: { include: { addOns: true } } }, orderBy: { id: 'asc' } },
      },
    });
    if (!session) throw new NotFoundException('الجلسة غير موجودة');
    return { ...session, total: sumOrders(session.orders) };
  }

  async open(tableId: number, openedById: number) {
    const activeTable = await this.prisma.table.findUnique({
      where: { id: tableId, isActive: true },
    });
    if (!activeTable) throw new NotFoundException('الطاولة غير موجودة أو معطّلة');

    try {
      return await this.prisma.tableSession.create({
        data: { tableId, openedById },
        include: { table },
      });
    } catch (error) {
      // The one_open_session index refuses a second open session.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('الطاولة مفتوحة من قبل');
      }
      throw error;
    }
  }

  /** Closes the sitting after the customer pays. The lock keeps new orders out meanwhile. */
  async close(id: number) {
    await this.prisma.$transaction(async (tx) => {
      const [session] = await tx.$queryRaw<{ status: SessionStatus }[]>`
        SELECT status::text FROM "TableSession" WHERE id = ${id} FOR UPDATE`;
      if (!session) throw new NotFoundException('الجلسة غير موجودة');
      if (session.status === 'CLOSED') throw new ConflictException('الجلسة مغلقة من قبل');

      const unfinished = await tx.order.count({
        where: { sessionId: id, status: { in: UNFINISHED_STATUSES } },
      });
      if (unfinished > 0) {
        throw new ConflictException('بعد اكو طلبات ما مسلّمة على هذه الطاولة');
      }

      await tx.tableSession.update({
        where: { id },
        data: { status: 'CLOSED', closedAt: new Date() },
      });
    });
    return this.findOne(id);
  }
}
