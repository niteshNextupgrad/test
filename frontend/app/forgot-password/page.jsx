import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-12">
      <div className="card w-full max-w-md p-8 sm:p-10">
        <h1 className="text-3xl font-semibold">Reset password</h1>
        <p className="mt-2 text-sm text-ink-soft">Enter your email and we&apos;ll send you a link to reset it.</p>
        <form className="mt-8 space-y-5">
          <div><label className="field-label">Email</label><input type="email" placeholder="you@example.com" className="field" /></div>
          <button type="button" className="btn-primary w-full py-3.5">Send reset link</button>
        </form>
        <Link href="/login" className="mt-6 flex items-center justify-center gap-2 text-sm font-medium text-ink-soft hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> Back to sign in
        </Link>
      </div>
    </div>
  );
}
