import { ConflictException, Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service.js';
import type { CreateProductDto } from './dto/create-product.dto.js';
import type { UpdateProductSizeDto } from './dto/product-size.dto.js';
import type { UpdateProductDto } from './dto/update-product.dto.js';

const include = {
  sizes: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] },
  addOns: { orderBy: { id: 'asc' } },
} satisfies Prisma.ProductInclude;

const toIds = (ids: number[]) => ids.map((id) => ({ id }));

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.product.findMany({
      include,
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    });
  }

  create({ sizes, addOnIds = [], ...data }: CreateProductDto) {
    return this.prisma.product.create({
      data: { ...data, sizes: { create: sizes }, addOns: { connect: toIds(addOnIds) } },
      include,
    });
  }

  update(id: number, { sizes, addOnIds, ...data }: UpdateProductDto) {
    return this.prisma.$transaction(async (tx) => {
      if (sizes) await this.replaceSizes(tx, id, sizes);
      return tx.product.update({
        where: { id },
        data: { ...data, addOns: addOnIds && { set: toIds(addOnIds) } },
        include,
      });
    });
  }

  async remove(id: number) {
    const orders = await this.prisma.orderItem.count({ where: { size: { productId: id } } });
    if (orders > 0) throw new ConflictException('المنتج موجود بطلبات سابقة، عطّله بدل الحذف');

    await this.prisma.$transaction([
      this.prisma.productSize.deleteMany({ where: { productId: id } }),
      this.prisma.product.delete({ where: { id } }),
    ]);
  }

  /** Makes the product's sizes match the list: an id updates, no id creates, a missing one is deleted. */
  private async replaceSizes(
    tx: Prisma.TransactionClient,
    productId: number,
    sizes: UpdateProductSizeDto[],
  ) {
    const keptIds = sizes.flatMap((size) => size.id ?? []);
    const removed = { productId, id: { notIn: keptIds } };
    const orders = await tx.orderItem.count({ where: { size: removed } });
    if (orders > 0) {
      throw new ConflictException('الحجم اللي حذفته موجود بطلبات سابقة، عطّله بدل الحذف');
    }

    await tx.productSize.deleteMany({ where: removed });
    for (const { id, ...data } of sizes) {
      if (id) await tx.productSize.update({ where: { id, productId }, data });
      else await tx.productSize.create({ data: { ...data, productId } });
    }
  }
}
