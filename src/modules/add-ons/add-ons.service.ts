import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { CreateAddOnDto } from './dto/create-add-on.dto.js';
import type { UpdateAddOnDto } from './dto/update-add-on.dto.js';

@Injectable()
export class AddOnsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.addOn.findMany({ orderBy: { id: 'asc' } });
  }

  create(data: CreateAddOnDto) {
    return this.prisma.addOn.create({ data });
  }

  update(id: number, data: UpdateAddOnDto) {
    return this.prisma.addOn.update({ where: { id }, data });
  }

  async remove(id: number) {
    const orders = await this.prisma.orderItemAddOn.count({ where: { addOnId: id } });
    if (orders > 0) {
      throw new ConflictException('الإضافة موجودة بطلبات سابقة، عطّلها بدل الحذف');
    }
    await this.prisma.addOn.delete({ where: { id } });
  }
}
