"use client"
import Link from 'next/link';
import AuthShell from '@/components/ui/AuthShell';
import SocialButtons from '@/components/ui/SocialButtons';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup'
import { useForm } from 'react-hook-form';
import { userLogin } from '@/services/api';
import { toast } from 'sonner';
import useAuth from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const { setUser } = useAuth()
  const router = useRouter();

  const loginSchema = yup.object().shape({
    email: yup.string().email('Invalid email address').required('Email is required'),
    password: yup.string().min(6, 'Password must be at least 6 characters').required('Password is required'),
  })

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ resolver: yupResolver(loginSchema) })


  const handleUserLogin = async (data) => {
    try {
      const res = await userLogin(data)
      if (res?.success) {
        setUser(res?.data || null)
        toast.success(res?.message || 'User login successfull')
        reset()
        router.replace("/profile");
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Login failed. Please try again.');
      console.error(error?.message || 'failed to login')
    }
  }
  return (
    <AuthShell
      heading="Welcome back. Your favourites are waiting."
      points={['Track orders in real time', 'Save your wishlist and addresses', 'Faster checkout every time']}
    >
      <h1 className="text-3xl font-semibold">Sign in</h1>
      <p className="mt-2 text-sm text-ink-soft">Enter your details to access your account.</p>

      <div className="mt-8">
        <SocialButtons />
      </div>

      <form className="space-y-5" onSubmit={handleSubmit(handleUserLogin)}>
        <div>
          <label className="field-label">Email</label>
          <input type="email" {...register("email")} placeholder="you@example.com" className="field" />
          {errors.email?.message && <p className='text-rose-500'>{errors.email?.message}</p>}
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="field-label !mb-0">Password</label>
            <Link href="/forgot-password" className="text-xs font-medium text-brand-600 hover:underline">Forgot password?</Link>
          </div>
          <input type="password" {...register("password")} placeholder="••••••••" className="field" />
          {errors.password?.message && <p className='text-rose-500'>{errors.password?.message}</p>}
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-soft">
          <input type="checkbox" className="h-4 w-4 rounded accent-[#24543f]" /> Keep me signed in
        </label>

        <button
          type="submit"
          disabled={isSubmitting}
          className="btn-primary w-full py-3.5 disabled:opacity-50"
        >
          {isSubmitting ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-ink-soft">
        New to MyStore? <Link href="/register" className="font-semibold text-brand-600 hover:underline">Create an account</Link>
      </p>
    </AuthShell>
  );
}
