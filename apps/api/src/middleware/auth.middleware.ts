import type { Request, Response, NextFunction } from 'express'
import { verifyAccessToken } from '@lib/jwt'
import prisma from '@lib/prisma'
import type { UserRole } from '@khetly/types'

// Extend Express Request with user info
declare global {
  namespace Express {
    interface Request {
      userId: string
      userRole: UserRole
      userPhone: string
    }
  }
}

// ─── Require auth ─────────────────────────────────────────────────────────────

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers['authorization']
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false, error: 'No token provided', code: 'UNAUTHORIZED', statusCode: 401,
      })
    }

    const token = authHeader.slice(7)
    const payload = verifyAccessToken(token)

    if (payload.type !== 'access') {
      return res.status(401).json({
        success: false, error: 'Invalid token type', code: 'UNAUTHORIZED', statusCode: 401,
      })
    }

    // Confirm user still exists
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, role: true, phone: true },
    })

    if (!user) {
      return res.status(401).json({
        success: false, error: 'User not found', code: 'UNAUTHORIZED', statusCode: 401,
      })
    }

    req.userId = user.id
    req.userRole = user.role as UserRole
    req.userPhone = user.phone

    return next()
  } catch {
    return res.status(401).json({
      success: false, error: 'Invalid or expired token', code: 'UNAUTHORIZED', statusCode: 401,
    })
  }
}

// ─── Require role ─────────────────────────────────────────────────────────────

export function requireRole(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!roles.includes(req.userRole)) {
      return res.status(403).json({
        success: false, error: 'Insufficient permissions', code: 'FORBIDDEN', statusCode: 403,
      })
    }
    return next()
  }
}
