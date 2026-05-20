import jwt from 'jsonwebtoken'
import { env } from '@config/env'
import type { UserRole } from '@khetly/types'

export interface JwtPayload {
  sub: string       // userId
  phone: string
  role: UserRole
  type: 'access' | 'refresh'
}

export function signAccessToken(payload: Omit<JwtPayload, 'type'>): string {
  return jwt.sign({ ...payload, type: 'access' }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  } as jwt.SignOptions)
}

export function signRefreshToken(payload: Omit<JwtPayload, 'type'>): string {
  return jwt.sign({ ...payload, type: 'refresh' }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
  } as jwt.SignOptions)
}

export function verifyAccessToken(token: string): JwtPayload {
  return jwt.verify(token, env.JWT_SECRET) as JwtPayload
}

export function verifyRefreshToken(token: string): JwtPayload {
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as JwtPayload
}

export function decodeToken(token: string): JwtPayload | null {
  try {
    return jwt.decode(token) as JwtPayload
  } catch {
    return null
  }
}

/** Convert "15m", "30d" etc to milliseconds for cookie maxAge */
export function parseDurationMs(duration: string): number {
  const match = duration.match(/^(\d+)([smhd])$/)
  if (!match) return 15 * 60 * 1000
  const [, num, unit] = match
  const n = parseInt(num ?? '0')
  const multipliers: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  }
  return n * (multipliers[unit ?? 's'] ?? 1000)
}
