import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowRight, Leaf, Phone, ShieldCheck, RefreshCw } from 'lucide-react'
import { useSendOtp, useVerifyOtp, useOtpCountdown } from '@modules/auth/auth.hooks'
import { useAuthStore } from '@modules/auth/auth.store'
import type { UserRole } from '@khetly/types'
import { cn } from '@lib/utils'

// ─── Zod schemas ──────────────────────────────────────────────────────────────

const phoneSchema = z.object({
  phone: z
    .string()
    .min(10, 'Enter 10-digit mobile number')
    .max(10, 'Enter 10-digit mobile number')
    .regex(/^[6-9]\d{9}$/, 'Must start with 6, 7, 8 or 9'),
})

const otpSchema = z.object({
  otp: z
    .string()
    .length(6, 'OTP is 6 digits')
    .regex(/^\d+$/, 'Digits only'),
})

type PhoneForm = z.infer<typeof phoneSchema>
type OtpForm = z.infer<typeof otpSchema>

// ─── Role options ─────────────────────────────────────────────────────────────

const ROLES: { value: UserRole; label: string; hint: string; emoji: string }[] = [
  { value: 'RENTER', label: 'Renter', hint: 'I want to rent farmland', emoji: '🏙️' },
  { value: 'FARMER', label: 'Farmer', hint: 'I want to list my land', emoji: '👨‍🌾' },
]

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function LoginPage() {
  const [step, setStep] = useState<'phone' | 'otp'>('phone')
  const [role, setRole] = useState<UserRole>('RENTER')

  const otpPhone = useAuthStore((s) => s.otpPhone)
  const sendOtp = useSendOtp()
  const verifyOtp = useVerifyOtp()
  const countdown = useOtpCountdown(30)

  const phoneForm = useForm<PhoneForm>({ resolver: zodResolver(phoneSchema) })
  const otpForm = useForm<OtpForm>({ resolver: zodResolver(otpSchema) })

  const onPhoneSubmit = phoneForm.handleSubmit(async ({ phone }) => {
    await sendOtp.mutateAsync({ phone, role })
    countdown.reset()
    setStep('otp')
  })

  const onOtpSubmit = otpForm.handleSubmit(async ({ otp }) => {
    if (!otpPhone) return
    await verifyOtp.mutateAsync({ phone: otpPhone, otp })
  })

  const handleResend = async () => {
    if (!otpPhone || !countdown.canResend) return
    await sendOtp.mutateAsync({ phone: otpPhone, role })
    countdown.reset()
    otpForm.reset()
  }

  return (
    <div className="min-h-screen flex bg-white">
      {/* ── Left panel — desktop only ── */}
      <LeftPanel />

      {/* ── Right panel — form ── */}
      <div className="flex-1 flex flex-col justify-center items-center px-6 py-12 lg:px-12">
        <div className="w-full max-w-[360px]">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-10 lg:hidden">
            <Leaf className="w-5 h-5 text-brand-600" />
            <span className="font-serif text-xl text-brand-800">Khetly</span>
          </div>

          {step === 'phone' ? (
            <PhoneStep
              form={phoneForm}
              role={role}
              onRoleChange={setRole}
              onSubmit={onPhoneSubmit}
              isPending={sendOtp.isPending}
            />
          ) : (
            <OtpStep
              form={otpForm}
              phone={otpPhone ?? ''}
              onSubmit={onOtpSubmit}
              onBack={() => setStep('phone')}
              onResend={handleResend}
              isPending={verifyOtp.isPending}
              isResending={sendOtp.isPending}
              countdown={countdown}
            />
          )}

          <p className="mt-8 text-center text-xs text-gray-400 leading-relaxed">
            By continuing, you agree to Khetly's{' '}
            <a href="/terms" className="text-brand-600 hover:underline">Terms</a>{' '}
            and{' '}
            <a href="/privacy" className="text-brand-600 hover:underline">Privacy Policy</a>
          </p>
        </div>
      </div>
    </div>
  )
}

// ─── Phone step ───────────────────────────────────────────────────────────────

function PhoneStep({
  form,
  role,
  onRoleChange,
  onSubmit,
  isPending,
}: {
  form: ReturnType<typeof useForm<PhoneForm>>
  role: UserRole
  onRoleChange: (r: UserRole) => void
  onSubmit: (e: React.FormEvent) => void
  isPending: boolean
}) {
  return (
    <>
      <h2 className="text-2xl font-medium text-gray-900 mb-1">Sign in to Khetly</h2>
      <p className="text-sm text-gray-500 mb-8">
        We'll send a 6-digit OTP to your number •{' '}
        <span className="font-hindi">हिंदी में भी काम करता है</span>
      </p>

      {/* Role selector */}
      <div className="mb-6">
        <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
          I am a
        </label>
        <div className="grid grid-cols-2 gap-3">
          {ROLES.map((r) => (
            <button
              key={r.value}
              type="button"
              onClick={() => onRoleChange(r.value)}
              className={cn(
                'flex flex-col items-start p-3 rounded-xl border text-sm transition-all',
                role === r.value
                  ? 'bg-brand-50 border-brand-400 text-brand-800'
                  : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
              )}
            >
              <span className="text-xl mb-1">{r.emoji}</span>
              <span className="font-medium">{r.label}</span>
              <span className="text-xs text-gray-500 mt-0.5">{r.hint}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Phone input */}
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
            Mobile number
          </label>
          <div className="flex gap-2">
            <span className="flex items-center justify-center w-14 h-12 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-500 font-medium flex-shrink-0">
              +91
            </span>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="98765 43210"
              className={cn(
                'input-base flex-1',
                form.formState.errors.phone && 'border-red-300 focus:border-red-400 focus:ring-red-50'
              )}
              {...form.register('phone')}
            />
          </div>
          {form.formState.errors.phone && (
            <p className="text-xs text-red-500 mt-1.5">
              {form.formState.errors.phone.message}
            </p>
          )}
        </div>

        <button type="submit" disabled={isPending} className="btn-primary w-full">
          {isPending ? (
            <Spinner />
          ) : (
            <>Get OTP <ArrowRight className="w-4 h-4" /></>
          )}
        </button>
      </form>
    </>
  )
}

// ─── OTP step ─────────────────────────────────────────────────────────────────

function OtpStep({
  form,
  phone,
  onSubmit,
  onBack,
  onResend,
  isPending,
  isResending,
  countdown,
}: {
  form: ReturnType<typeof useForm<OtpForm>>
  phone: string
  onSubmit: (e: React.FormEvent) => void
  onBack: () => void
  onResend: () => void
  isPending: boolean
  isResending: boolean
  countdown: { seconds: number; canResend: boolean; reset: () => void }
}) {
  return (
    <>
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 bg-brand-50 rounded-full flex items-center justify-center flex-shrink-0">
          <ShieldCheck className="w-5 h-5 text-brand-600" />
        </div>
        <div>
          <h2 className="text-lg font-medium text-gray-900">Enter OTP</h2>
          <p className="text-sm text-gray-500">
            Sent to <span className="font-medium">+91 {phone}</span>
          </p>
        </div>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="——————"
            autoFocus
            className={cn(
              'w-full h-16 px-4 bg-gray-50 border rounded-xl text-3xl text-center',
              'tracking-[0.6em] font-mono outline-none transition-all',
              'focus:bg-white focus:border-brand-400 focus:ring-2 focus:ring-brand-50',
              form.formState.errors.otp
                ? 'border-red-300 focus:border-red-400 focus:ring-red-50'
                : 'border-gray-200'
            )}
            {...form.register('otp')}
          />
          {form.formState.errors.otp && (
            <p className="text-xs text-red-500 mt-1.5 text-center">
              {form.formState.errors.otp.message}
            </p>
          )}
        </div>

        <button type="submit" disabled={isPending} className="btn-primary w-full">
          {isPending ? <Spinner /> : <>Verify & Continue <ArrowRight className="w-4 h-4" /></>}
        </button>
      </form>

      {/* Resend + change number */}
      <div className="mt-5 flex flex-col items-center gap-2">
        {countdown.canResend ? (
          <button
            onClick={onResend}
            disabled={isResending}
            className="flex items-center gap-1.5 text-sm text-brand-600 hover:text-brand-800 font-medium disabled:opacity-50"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {isResending ? 'Sending…' : 'Resend OTP'}
          </button>
        ) : (
          <p className="text-sm text-gray-400">
            Resend in{' '}
            <span className="tabular-nums text-brand-600 font-medium">{countdown.seconds}s</span>
          </p>
        )}

        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700"
        >
          <Phone className="w-3.5 h-3.5" /> Change number
        </button>
      </div>
    </>
  )
}

// ─── Left branding panel ──────────────────────────────────────────────────────

function LeftPanel() {
  return (
    <div className="hidden lg:flex w-[480px] flex-shrink-0 bg-brand-50 flex-col justify-between p-14">
      <div className="flex items-center gap-2.5">
        <Leaf className="w-6 h-6 text-brand-600" />
        <span className="font-serif text-2xl font-medium text-brand-800">Khetly</span>
      </div>

      <div>
        <h1 className="font-serif text-[40px] leading-[1.2] text-brand-900 mb-5">
          Rent real land.<br />Grow real food.
        </h1>
        <p className="text-brand-700 text-base leading-relaxed mb-10 max-w-[320px]">
          Connect directly with verified farmers near you. Choose your crop,
          track your yield — fresh produce at harvest.
        </p>

        <div className="grid grid-cols-2 gap-3">
          {[
            { value: '2,400+', label: 'Verified farmers' },
            { value: '8,000+', label: 'Active plots' },
            { value: '< 5 km', label: 'Avg distance' },
            { value: '40+', label: 'Crops available' },
          ].map(({ value, label }) => (
            <div key={label} className="bg-white/70 rounded-xl p-4">
              <div className="text-xl font-semibold text-brand-600">{value}</div>
              <div className="text-sm text-brand-800 mt-0.5">{label}</div>
            </div>
          ))}
        </div>
      </div>

      <p className="text-xs text-brand-600 opacity-60">
        Khetly — Empowering Indian farmers since 2024
      </p>
    </div>
  )
}

// ─── Spinner ─────────────────────────────────────────────────────────────────

function Spinner() {
  return (
    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
  )
}
