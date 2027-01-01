import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service.js';

const byOrder = [
  { sortOrder: 'asc' },
  { id: 'asc' },
] satisfies Prisma.CategoryOrderByWithRelationInput[];

@Injectable()
export class MenuService {
  constructor(private readonly prisma: PrismaService) {}

  /** The customer menu: only what can be ordered right now. */
  getMenu() {
    return this.prisma.category.findMany({
      where: { isActive: true },
      orderBy: byOrder,
      select: {
        id: true,
        name: true,
        products: {
          where: { isAvailable: true, sizes: { some: { isAvailable: true } } },
          orderBy: byOrder,
          select: {
            id: true,
            name: true,
            description: true,
            imageUrl: true,
            sizes: {
              where: { isAvailable: true },
              orderBy: byOrder,
              select: { id: true, name: true, price: true },
            },
            addOns: {
              where: { isAvailable: true },
              orderBy: { id: 'asc' },
              select: { id: true, name: true, price: true },
            },
          },
        },
      },
    });
  }
}
