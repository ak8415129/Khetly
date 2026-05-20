import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Leaf } from 'lucide-react'
import { apiClient } from '@lib/api-client'
import { useAuthStore } from '@modules/auth/auth.store'
import { Input } from '@components/ui/Input'
import { Button } from '@components/ui/Button'
import type { AuthUser } from '@khetly/types'

const schema = z.object({
  name: z.string().min(2, 'Please enter your full name'),
  preferredLanguage: z.enum(['en', 'hi']),
})
type Form = z.infer<typeof schema>

export default function OnboardingPage() {
  const navigate = useNavigate()
  const { updateUser } = useAuthStore()

  const { register, handleSubmit, formState: { errors } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { preferredLanguage: 'en' },
  })

  const setup = useMutation({
    mutationFn: (data: Form) =>
      apiClient.patch<AuthUser>('/users/me', data) as Promise<AuthUser>,
    onSuccess: (user) => {
      updateUser(user)
      toast.success('Welcome to Khetly! 🌾')
      navigate('/explore', { replace: true })
    },
    onError: (err: Error) => toast.error(err.message),
  })

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-brand-50">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-card p-8">
        <div className="flex items-center gap-2 mb-8">
          <Leaf className="w-6 h-6 text-brand-600" />
          <span className="font-serif text-xl text-brand-800">Khetly</span>
        </div>

        <h1 className="text-2xl font-medium text-gray-900 mb-1">Welcome!</h1>
        <p className="text-sm text-gray-500 mb-8">
          Tell us your name to get started.
        </p>

        <form onSubmit={handleSubmit((d) => setup.mutate(d))} className="space-y-4">
          <Input
            label="Your full name"
            placeholder="Rahul Sharma"
            autoFocus
            error={errors.name?.message}
            {...register('name')}
          />

          <div>
            <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-1.5">
              Preferred language
            </label>
            <select className="input-base" {...register('preferredLanguage')}>
              <option value="en">English</option>
              <option value="hi">हिंदी (Hindi)</option>
            </select>
          </div>

          <Button type="submit" variant="primary" fullWidth loading={setup.isPending}>
            Get started →
          </Button>
        </form>
      </div>
    </div>
  )
}
