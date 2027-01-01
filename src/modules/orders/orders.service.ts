import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { OrderStatus, Prisma, Role } from '@prisma/client';
import { toPage } from '../../common/dto/pagination.dto.js';
import { PrismaService } from '../../database/prisma.service.js';
import { TablesService } from '../tables/tables.service.js';
import type { CreateOrderDto, CreateOrderItemDto } from './dto/create-order.dto.js';
import type { ListOrdersDto } from './dto/list-orders.dto.js';
import { NEXT_STATUSES, ROLE_STATUSES, UNFINISHED_STATUSES } from './order-status.js';

const MAX_TOTAL = 100_000_000;

const include = {
  items: { include: { addOns: true }, orderBy: { id: 'asc' } },
  session: { select: { table: { select: { id: true, number: true } } } },
} satisfies Prisma.OrderInclude;

type OrderWithSession = Prisma.OrderGetPayload<{ include: typeof include }>;

const toOrder = ({ session, ...order }: OrderWithSession) => ({ ...order, table: session.table });

interface PricedItem {
  unitPrice: number;
  quantity: number;
  addOns: { price: number }[];
}

const sumItems = (items: PricedItem[]) =>
  items.reduce((total, { unitPrice, quantity, addOns }) => {
    const addOnsPrice = addOns.reduce((sum, addOn) => sum + addOn.price, 0);
    return total + (unitPrice + addOnsPrice) * quantity;
  }, 0);

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tablesService: TablesService,
  ) {}

  async create(qrToken: string, { items: requestedItems, note }: CreateOrderDto) {
    const table = await this.tablesService.findByQrToken(qrToken);
    const items = await this.buildItems(requestedItems);
    const total = sumItems(items);
    if (total > MAX_TOTAL) throw new BadRequestException('مجموع الطلب أكبر من المسموح');

    const order = await this.prisma.$transaction(async (tx) => {
      // The shared lock makes closing the session wait until this order is saved.
      const [session] = await tx.$queryRaw<{ id: number }[]>`
        SELECT id FROM "TableSession"
        WHERE "tableId" = ${table.id} AND status = 'OPEN'
        FOR SHARE`;
      if (!session) throw new ConflictException('الطاولة بعدها ما مفتوحة، راجع الكاشير');

      return tx.order.create({
        data: {
          sessionId: session.id,
          total,
          note,
          items: { create: items.map((item) => ({ ...item, addOns: { create: item.addOns } })) },
        },
        include,
      });
    });
    return toOrder(order);
  }

  /** What the customer sees: the table and the orders of its current sitting. */
  async findByTable(qrToken: string) {
    const table = await this.tablesService.findByQrToken(qrToken);
    const session = await this.prisma.tableSession.findFirst({
      where: { tableId: table.id, status: 'OPEN' },
      select: { orders: { include, orderBy: { id: 'asc' } } },
    });
    return { table, isOpen: Boolean(session), orders: session?.orders.map(toOrder) ?? [] };
  }

  /** Without a status: every unfinished order, oldest first, for the kitchen. */
  async findAll({ status, ...pagination }: ListOrdersDto) {
    const oldestFirst = !status || UNFINISHED_STATUSES.includes(status);
    const orders = await this.prisma.order.findMany({
      where: { status: status ?? { in: UNFINISHED_STATUSES } },
      include,
      orderBy: { id: oldestFirst ? 'asc' : 'desc' },
      ...toPage(pagination),
    });
    return orders.map(toOrder);
  }

  async updateStatus(id: number, status: OrderStatus, role: Role) {
    if (!ROLE_STATUSES[role].includes(status)) {
      throw new ForbiddenException('ما عندك صلاحية لهذا الإجراء');
    }

    const order = await this.prisma.order.findUnique({ where: { id }, select: { status: true } });
    if (!order) throw new NotFoundException('الطلب غير موجود');
    if (!NEXT_STATUSES[order.status].includes(status)) {
      throw new ConflictException('ما يصير تغيير الطلب من حالته الحالية لهذه الحالة');
    }

    // Matching on the old status too means two staff members cannot both change it.
    const { count } = await this.prisma.order.updateMany({
      where: { id, status: order.status },
      data: { status },
    });
    if (count === 0) throw new ConflictException('حالة الطلب تغيّرت، حدّث الصفحة');

    return toOrder(await this.prisma.order.findUniqueOrThrow({ where: { id }, include }));
  }

  /** Names and prices come from the database, never from the customer's request. */
  private async buildItems(items: CreateOrderItemDto[]) {
    const sizes = await this.prisma.productSize.findMany({
      where: {
        id: { in: items.map((item) => item.sizeId) },
        isAvailable: true,
        product: { isAvailable: true, category: { isActive: true } },
      },
      include: { product: { include: { addOns: { where: { isAvailable: true } } } } },
    });
    const sizesById = new Map(sizes.map((size) => [size.id, size]));

    return items.map(({ sizeId, quantity, note, addOnIds }) => {
      const size = sizesById.get(sizeId);
      if (!size) throw new ConflictException('واحد من المنتجات ما متوفر حالياً، حدّث المنيو');

      const addOns = size.product.addOns.filter((addOn) => addOnIds.includes(addOn.id));
      if (addOns.length !== addOnIds.length) {
        throw new ConflictException(`واحدة من الإضافات ما متوفرة مع ${size.product.name}`);
      }

      return {
        sizeId,
        productName: size.product.name,
        sizeName: size.name,
        unitPrice: size.price,
        quantity,
        note,
        addOns: addOns.map(({ id, name, price }) => ({ addOnId: id, name, price })),
      };
    });
  }
}
