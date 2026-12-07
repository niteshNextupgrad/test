'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { submitPasswordReset } from '@/services/api';

const schema = yup.object({ password: yup.string().min(8, 'Use at least 8 characters').matches(/[A-Z]/, 'Include an uppercase letter').matches(/[a-z]/, 'Include a lowercase letter').matches(/[0-9]/, 'Include a number').required('New password is required'), confirmPassword: yup.string().oneOf([yup.ref('password')], 'Passwords do not match').required('Confirm your password') });
export default function ResetPasswordPage() {
  const { token } = useParams();
  const router = useRouter();
  const [done, setDone] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: yupResolver(schema) });
  const submit = async ({ password }) => {
    try {
      const response = await submitPasswordReset(token, { password });
      if (!response?.success) throw new Error(response?.message || 'Password reset failed');
      setDone(true); toast.success('Password updated. Please sign in again.');
      setTimeout(() => router.replace('/login'), 1200);
    } catch (error) { toast.error(error.response?.data?.message || error.message || 'Invalid or expired reset link'); }
  };
  return <div className="flex min-h-[70vh] items-center justify-center px-4 py-12"><div className="card w-full max-w-md p-8 sm:p-10"><h1 className="text-3xl font-semibold">Create a new password</h1><p className="mt-2 text-sm text-ink-soft">Choose a strong password for your account.</p>
    {done ? <p className="mt-8 rounded-xl bg-brand-50 p-4 text-sm text-brand-800">Your password has been changed. Redirecting to sign in...</p> : <form onSubmit={handleSubmit(submit)} className="mt-8 space-y-5"><div><label className="field-label">New password</label><input type="password" autoComplete="new-password" {...register('password')} className="field"/>{errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}</div><div><label className="field-label">Confirm password</label><input type="password" autoComplete="new-password" {...register('confirmPassword')} className="field"/>{errors.confirmPassword && <p className="mt-1 text-xs text-red-600">{errors.confirmPassword.message}</p>}</div><button disabled={isSubmitting} className="btn-primary w-full py-3.5 disabled:opacity-50">{isSubmitting ? 'Updating...' : 'Update password'}</button></form>}
    <Link href="/login" className="mt-6 block text-center text-sm font-medium text-brand-700 hover:underline">Back to sign in</Link></div></div>;
}
