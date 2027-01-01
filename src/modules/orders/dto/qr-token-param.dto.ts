import { Matches } from 'class-validator';

/** The :qrToken part of a customer address; it decides the table. */
export class QrTokenParamDto {
  @Matches(/^[\w-]{22}$/)
  qrToken: string;
}
