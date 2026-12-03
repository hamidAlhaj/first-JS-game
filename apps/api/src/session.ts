import { UnauthorizedException } from '@nestjs/common';
import jwt from 'jsonwebtoken';

const DAYS = 60;

function secret(): string {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) throw new Error('JWT_SECRET must be set (32+ random characters)');
  return s;
}

/** Our own session token (the Google token is only used once, at sign-in). */
export function signSession(userId: string): string {
  return jwt.sign({ uid: userId }, secret(), { expiresIn: `${DAYS}d` });
}

/** `Authorization: Bearer <token>` → user id, or 401. */
export function userFromHeader(header: string | undefined): string {
  const token = header?.startsWith('Bearer ') ? header.slice(7) : '';
  try {
    const p = jwt.verify(token, secret());
    if (typeof p === 'object' && typeof p.uid === 'string') return p.uid;
  } catch {
    // fall through
  }
  throw new UnauthorizedException();
}
