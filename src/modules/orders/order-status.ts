import type { OrderStatus, Role } from '@prisma/client';

export const UNFINISHED_STATUSES: OrderStatus[] = ['NEW', 'PREPARING', 'READY'];

/** Where an order may go from each status. */
export const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  NEW: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY', 'CANCELLED'],
  READY: ['SERVED', 'CANCELLED'],
  SERVED: [],
  CANCELLED: [],
};

/** Which statuses each role may set. */
export const ROLE_STATUSES: Record<Role, OrderStatus[]> = {
  ADMIN: ['PREPARING', 'READY', 'SERVED', 'CANCELLED'],
  CASHIER: ['SERVED', 'CANCELLED'],
  KITCHEN: ['PREPARING', 'READY'],
};
