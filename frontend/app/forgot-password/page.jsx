'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, MailCheck } from 'lucide-react';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { requestPasswordReset } from '@/services/api';

const schema = yup.object({ email: yup.string().trim().email('Enter a valid email address').required('Email is required') });
export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: yupResolver(schema) });
  const submit = async (values) => {
    try {
      const response = await requestPasswordReset(values);
      if (!response?.success) throw new Error(response?.message || 'Could not request password reset');
      setSent(true);
      toast.success('If the account exists, reset instructions have been sent.');
    } catch (error) { toast.error(error.response?.data?.message || error.message || 'Unable to request password reset'); }
  };
  return <div className="flex min-h-[70vh] items-center justify-center px-4 py-12"><div className="card w-full max-w-md p-8 sm:p-10">
    <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-700"><MailCheck className="h-6 w-6"/></div>
    <h1 className="text-3xl font-semibold">Reset password</h1><p className="mt-2 text-sm text-ink-soft">Enter your account email and we&apos;ll send a secure reset link.</p>
    {sent ? <div className="mt-8 rounded-xl bg-brand-50 p-4 text-sm text-brand-800">If an account matches that email, reset instructions have been sent. Check your inbox and spam folder.</div> : <form onSubmit={handleSubmit(submit)} className="mt-8 space-y-5"><div><label className="field-label">Email</label><input type="email" {...register('email')} placeholder="you@example.com" className="field"/>{errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}</div><button disabled={isSubmitting} className="btn-primary w-full py-3.5 disabled:opacity-50">{isSubmitting ? 'Sending...' : 'Send reset link'}</button></form>}
    <Link href="/login" className="mt-6 flex items-center justify-center gap-2 text-sm font-medium text-ink-soft hover:text-ink"><ArrowLeft className="h-4 w-4"/>Back to sign in</Link>
  </div></div>;
}
