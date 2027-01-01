import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

/** The signed-in user, as returned by JwtStrategy. */
export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest().user,
);
