import prisma from '@lib/prisma'
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '@lib/jwt'
import { createAndSendOtp, verifyOtp } from '@lib/otp'
import { normalisePhone } from '@khetly/utils'
import { AppError } from '@middleware/error.middleware'
import { env } from '@config/env'
import type { UserRole } from '@khetly/types'

// ─── Send OTP ─────────────────────────────────────────────────────────────────
export async function sendOtp(rawPhone: string, role: UserRole = 'RENTER') {
  const phone = normalisePhone(rawPhone)

  const user = await prisma.user.upsert({
    where: { phone },
    update: {},
    create: { phone, role },
    select: { id: true, phone: true, role: true },
  })

  const result = await createAndSendOtp(user.id, phone)

  return {
    maskedPhone: result.maskedPhone,
    expiresInSeconds: result.expiresInSeconds,
    ...(env.NODE_ENV !== 'production' && { devOtp: result.code }),
  }
}

// ─── Verify OTP & login ───────────────────────────────────────────────────────
export async function verifyOtpAndLogin(rawPhone: string, code: string, role: UserRole) {
  const phone = normalisePhone(rawPhone)

  const user = await prisma.user.findUnique({ where: { phone } })
  if (!user) throw new AppError('User not found. Please request OTP first.', 404, 'NOT_FOUND')

  const valid = await verifyOtp(phone, code)
  if (!valid) throw new AppError('Invalid or expired OTP', 401, 'INVALID_OTP')

  const isNewUser = !user.name || user.name.trim() === ''

  const updatedUser = await prisma.user.update({
    where: { id: user.id },
    data: { role, isVerified: true },
    select: {
      id: true, phone: true, role: true, name: true,
      isVerified: true, avatarUrl: true, preferredLanguage: true, createdAt: true,
    },
  })

  const tokens = await issueTokens(updatedUser.id, updatedUser.phone, updatedUser.role as UserRole)

  // Return exactly the shape the frontend expects
  return {
    user: {
      id: updatedUser.id,
      phone: updatedUser.phone,
      role: updatedUser.role as UserRole,
      name: updatedUser.name ?? '',
      isVerified: updatedUser.isVerified,
      avatarUrl: updatedUser.avatarUrl ?? undefined,
      preferredLanguage: updatedUser.preferredLanguage as 'en' | 'hi',
      createdAt: updatedUser.createdAt.toISOString(),
    },
    tokens,
    isNewUser,
  }
}

// ─── Refresh tokens ───────────────────────────────────────────────────────────
export async function refreshTokens(token: string) {
  let payload
  try {
    payload = verifyRefreshToken(token)
  } catch {
    throw new AppError('Invalid refresh token', 401, 'INVALID_TOKEN')
  }

  if (payload.type !== 'refresh') {
    throw new AppError('Invalid token type', 401, 'INVALID_TOKEN')
  }

  const stored = await prisma.refreshToken.findUnique({ where: { token } })
  if (!stored || stored.expiresAt < new Date()) {
    throw new AppError('Refresh token expired or revoked', 401, 'TOKEN_EXPIRED')
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, phone: true, role: true },
  })
  if (!user) throw new AppError('User not found', 404, 'NOT_FOUND')

  await prisma.refreshToken.delete({ where: { token } })
  return issueTokens(user.id, user.phone, user.role as UserRole)
}

// ─── Logout ───────────────────────────────────────────────────────────────────
export async function logout(userId: string) {
  await prisma.refreshToken.deleteMany({ where: { userId } })
}

// ─── Get me ───────────────────────────────────────────────────────────────────
export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true, phone: true, role: true, name: true,
      isVerified: true, avatarUrl: true, preferredLanguage: true, createdAt: true,
    },
  })
  if (!user) throw new AppError('User not found', 404, 'NOT_FOUND')

  return {
    id: user.id,
    phone: user.phone,
    role: user.role as UserRole,
    name: user.name ?? '',
    isVerified: user.isVerified,
    avatarUrl: user.avatarUrl ?? undefined,
    preferredLanguage: user.preferredLanguage as 'en' | 'hi',
    createdAt: user.createdAt.toISOString(),
  }
}

// ─── Internal helper ──────────────────────────────────────────────────────────
async function issueTokens(userId: string, phone: string, role: UserRole) {
  const accessToken = signAccessToken({ sub: userId, phone, role })
  const refreshToken = signRefreshToken({ sub: userId, phone, role })

  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
  await prisma.refreshToken.create({
    data: { userId, token: refreshToken, expiresAt },
  })

  return { accessToken, refreshToken, expiresIn: 15 * 60 }
}
