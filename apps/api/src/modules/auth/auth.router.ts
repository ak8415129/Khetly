import { Router } from 'express'
import { z } from 'zod'
import { validate } from '@middleware/validate.middleware'
import { requireAuth } from '@middleware/auth.middleware'
import * as ctrl from './auth.controller'

export const authRouter: Router = Router()

const phoneSchema = z.object({
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Invalid Indian mobile number'),
  role: z.enum(['RENTER', 'FARMER', 'ADMIN']).optional().default('RENTER'),
})

const verifySchema = z.object({
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Invalid Indian mobile number'),
  otp: z.string().length(6).regex(/^\d+$/, 'OTP must be 6 digits'),
  role: z.enum(['RENTER', 'FARMER', 'ADMIN']).optional().default('RENTER'),
})

const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token required'),
})

// POST /v1/auth/otp/send
authRouter.post('/otp/send', validate({ body: phoneSchema }), ctrl.sendOtp)

// POST /v1/auth/otp/verify
authRouter.post('/otp/verify', validate({ body: verifySchema }), ctrl.verifyOtp)

// POST /v1/auth/token/refresh
authRouter.post('/token/refresh', validate({ body: refreshSchema }), ctrl.refreshToken)

// POST /v1/auth/logout  (requires auth)
authRouter.post('/logout', requireAuth, ctrl.logout)

// GET /v1/auth/me  (requires auth)
authRouter.get('/me', requireAuth, ctrl.me)
