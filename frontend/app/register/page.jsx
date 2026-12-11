"use client"
import { useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff } from 'lucide-react';
import AuthShell from '@/components/ui/AuthShell';
import SocialButtons from '@/components/ui/SocialButtons';
import * as yup from 'yup';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { userRegister } from '@/services/api';
import { toast } from 'sonner';
import useAuth from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';

export default function RegisterPage() {
  const { setUser } = useAuth();
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const registerSchema = yup.object().shape({
    name: yup.string().required('Full name is required'),
    email: yup.string().email('Invalid email address').required('Email is required'),
    mobile: yup.string().matches(/^[0-9]{10}$/, 'Invalid mobile number').required('Mobile number is required'),
    password: yup.string().min(6, 'Password must be at least 6 characters').required('Password is required'),
    confirmPassword: yup.string().oneOf([yup.ref('password'), null], 'Passwords must match').required('Confirm password is required')
  })

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: yupResolver(registerSchema),
  })
  const handleUserRegister = async (data) => {
    try {
      const res = await userRegister(data);
      if (res?.success && res?.data) {
        setUser(res.data);
        toast.success(res?.message || 'Registration successful');
        reset();
        router.replace('/profile');
      } else {
        throw new Error(res?.message || 'Registration failed');
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Registration failed. Please try again.');
    }
  }
  return (
    <AuthShell
      heading="Join MyStore and get 10% off your first order."
      points={['Exclusive member-only offers', 'Early access to new arrivals', 'Free returns within 30 days']}
    >
      <h1 className="text-3xl font-semibold">Create your account</h1>
      <p className="mt-2 text-sm text-ink-soft">It takes less than a minute.</p>

      <form className="mt-4 space-y-4" onSubmit={handleSubmit((d) => handleUserRegister(d))}>
        <div>
          <label className="field-label">Full name</label>
          <input type="text" {...register('name')} placeholder="John Doe" className="field" />
          {errors.name?.message && <p className='text-rose-500'>{errors.name?.message}</p>}
        </div>
        <div>
          <label className="field-label">Email address</label>
          <input type="email" {...register('email')} placeholder="you@example.com" className="field" />
          {errors.email?.message && <p className='text-rose-500'>{errors.email?.message}</p>}
        </div>
        <div>
          <label className="field-label">Mobile Number</label>
          <input type="tel" {...register('mobile')} placeholder="123-456-7890" className="field" />
          {errors.mobile?.message && <p className='text-rose-500'>{errors.mobile?.message}</p>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                {...register('password')}
                placeholder="••••••••"
                className="field pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-ink-mute transition hover:text-ink"
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
            {errors.password?.message && <p className='text-rose-500'>{errors.password?.message}</p>}
          </div>
          <div>
            <label className="field-label">Confirm</label>
            <div className="relative">
              <input
                type={showConfirm ? 'text' : 'password'}
                {...register('confirmPassword')}
                placeholder="••••••••"
                className="field pr-12"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-ink-mute transition hover:text-ink"
              >
                {showConfirm ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
            {errors.confirmPassword?.message && <p className='text-rose-500'>{errors.confirmPassword?.message}</p>}
          </div>
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 text-sm text-ink-soft">
          <input type="checkbox" className="mt-0.5 h-4 w-4 rounded accent-[#24543f]" />
          <span>I agree to the <Link href="/terms" className="font-medium text-ink underline underline-offset-2">Terms</Link> and <Link href="/privacy" className="font-medium text-ink underline underline-offset-2">Privacy Policy</Link>.</span>
        </label>

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-3.5">
          {isSubmitting ? 'Creating...' : 'Create account'}
        </button>
      </form>
      <SocialButtons />

      <p className="mt-8 text-center text-sm text-ink-soft">
        Already have an account? <Link href="/login" className="font-semibold text-brand-600 hover:underline">Sign in</Link>
      </p>
    </AuthShell>
  );
}