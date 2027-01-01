import { HttpException, Logger, UnauthorizedException } from '@nestjs/common';
import { WebSocketGateway, type OnGatewayInit } from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { AuthService } from '../auth/auth.service.js';
import {
  NotificationsService,
  STAFF_ROOM,
  tableRoom,
  userRoom,
} from '../notifications/notifications.service.js';
import { TablesService } from '../tables/tables.service.js';

/** Accepts live connections: staff send { token }, customers send { qrToken }. */
@WebSocketGateway()
export class RealtimeGateway implements OnGatewayInit {
  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    private readonly authService: AuthService,
    private readonly tablesService: TablesService,
    private readonly notifications: NotificationsService,
  ) {}

  afterInit(server: Server) {
    this.notifications.setServer(server);
    server.use((socket, next) => {
      this.joinRooms(socket).then(
        () => next(),
        (error: unknown) => next(this.toClientError(error)),
      );
    });
  }

  private async joinRooms(socket: Socket) {
    const { token, qrToken } = socket.handshake.auth;
    if (typeof token === 'string') {
      const user = await this.authService.getUserFromToken(token);
      await socket.join([STAFF_ROOM, userRoom(user.id)]);
    } else if (typeof qrToken === 'string') {
      const table = await this.tablesService.findByQrToken(qrToken);
      await socket.join(tableRoom(table.id));
    } else {
      throw new UnauthorizedException('سجّل دخولك أولاً');
    }
  }

  private toClientError(error: unknown) {
    if (error instanceof HttpException) return new Error(error.message);
    this.logger.error('Socket connection failed', error);
    return new Error('تعذّر الاتصال');
  }
}
