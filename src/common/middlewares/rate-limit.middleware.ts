import type { Request, Response } from 'express';
import { rateLimit, type Options } from 'express-rate-limit';

const MINUTE = 60_000;

const createLimiter = (options: Partial<Options>) =>
  rateLimit({
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_: Request, response: Response) => {
      response
        .status(429)
        .json({ success: false, message: 'محاولات كثيرة، انتظر شوية وحاول مرة ثانية' });
    },
    ...options,
  });

/** Counts failed logins only, so staff sharing one network are not locked out. */
export const loginLimiter = createLimiter({
  windowMs: 15 * MINUTE,
  limit: 10,
  skipSuccessfulRequests: true,
});

/** Counted per table, because all customers share the restaurant's network address. */
export const orderLimiter = createLimiter({
  windowMs: MINUTE,
  limit: 10,
  keyGenerator: (request) => String(request.params.qrToken),
});
