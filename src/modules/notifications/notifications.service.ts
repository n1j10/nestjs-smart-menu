import { Injectable } from '@nestjs/common';
import type { Server } from 'socket.io';

export const STAFF_ROOM = 'staff';
export const userRoom = (id: number) => `user:${id}`;
export const tableRoom = (id: number) => `table:${id}`;

/** Sends live events. RealtimeGateway gives it the server and puts connections in rooms. */
@Injectable()
export class NotificationsService {
  private server?: Server;

  setServer(server: Server) {
    this.server = server;
  }

  /** Sends an event to all staff and to the customers of one table. */
  notifyTable(tableId: number, event: string, data: unknown) {
    this.server?.to([STAFF_ROOM, tableRoom(tableId)]).emit(event, data);
  }

  notifyStaff(event: string) {
    this.server?.to(STAFF_ROOM).emit(event);
  }

  disconnectUser(userId: number) {
    this.server?.in(userRoom(userId)).disconnectSockets(true);
  }

  disconnectTable(tableId: number) {
    this.server?.in(tableRoom(tableId)).disconnectSockets(true);
  }
}
