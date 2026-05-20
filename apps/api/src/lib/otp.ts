import { generateOtp } from '@khetly/utils'
import { env } from '@config/env'
import prisma from './prisma'

// ─── Send OTP ─────────────────────────────────────────────────────────────────

export async function createAndSendOtp(userId: string, phone: string): Promise<{
  code: string
  maskedPhone: string
  expiresInSeconds: number
}> {
  // Invalidate any existing unused OTPs for this phone
  await prisma.otp.updateMany({
    where: { phone, used: false },
    data: { used: true },
  })

  const code = generateOtp()
  const expiresAt = new Date(Date.now() + env.OTP_EXPIRY_SECONDS * 1000)

  await prisma.otp.create({
    data: { userId, phone, code, expiresAt },
  })

  // Send via SMS provider
  await sendSms(phone, code)

  const masked = `+91 ${phone.slice(0, 5)} ****${phone.slice(-2)}`
  return { code, maskedPhone: masked, expiresInSeconds: env.OTP_EXPIRY_SECONDS }
}

// ─── Verify OTP ───────────────────────────────────────────────────────────────

export async function verifyOtp(phone: string, code: string): Promise<boolean> {
  const otp = await prisma.otp.findFirst({
    where: {
      phone,
      code,
      used: false,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: 'desc' },
  })

  if (!otp) return false

  // Mark as used
  await prisma.otp.update({
    where: { id: otp.id },
    data: { used: true },
  })

  return true
}

// ─── SMS dispatch ─────────────────────────────────────────────────────────────

async function sendSms(phone: string, code: string): Promise<void> {
  const message = `Your Khetly OTP is ${code}. Valid for ${Math.floor(env.OTP_EXPIRY_SECONDS / 60)} minutes. Do not share.`

  if (env.SMS_PROVIDER === 'dev' || env.NODE_ENV !== 'production') {
    // Dev mode — just log it
    console.info(`\n📱 [DEV OTP] +91${phone} → ${code}\n`)
    return
  }

  if (env.SMS_PROVIDER === 'msg91' && env.MSG91_AUTH_KEY) {
    await sendMsg91(phone, message)
    return
  }

  if (env.SMS_PROVIDER === 'fast2sms' && env.FAST2SMS_API_KEY) {
    await sendFast2Sms(phone, code)
    return
  }

  console.warn('No SMS provider configured — OTP not sent')
}

async function sendMsg91(phone: string, message: string): Promise<void> {
  const res = await fetch('https://api.msg91.com/api/v5/otp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      authkey: env.MSG91_AUTH_KEY!,
    },
    body: JSON.stringify({
      template_id: 'khetly_otp',
      mobile: `91${phone}`,
      otp: message,
    }),
  })
  if (!res.ok) throw new Error(`MSG91 error: ${res.statusText}`)
}

async function sendFast2Sms(phone: string, otp: string): Promise<void> {
  const url = `https://www.fast2sms.com/dev/bulkV2?authorization=${env.FAST2SMS_API_KEY}&variables_values=${otp}&route=otp&numbers=${phone}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Fast2SMS error: ${res.statusText}`)
}
