'use client';

import { useState } from 'react';
import { Mail, Send, ShieldCheck } from 'lucide-react';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import PageHeader from '@/components/ui/PageHeader';
import { sendContactMessage } from '@/services/api';

const schema = yup.object({
  firstName: yup.string().trim().min(2, 'Enter at least 2 characters').required('First name is required'),
  lastName: yup.string().trim().min(1, 'Last name is required').required('Last name is required'),
  email: yup.string().trim().email('Enter a valid email').required('Email is required'),
  topic: yup.string().required('Select a topic'),
  message: yup.string().trim().min(10, 'Message must be at least 10 characters').max(5000, 'Message is too long').required('Message is required'),
});

export default function ContactPage() {
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ resolver: yupResolver(schema), defaultValues: { topic: 'Order enquiry' } });
  const submit = async (values) => {
    try {
      const response = await sendContactMessage({ name: `${values.firstName} ${values.lastName}`.trim(), email: values.email, topic: values.topic, message: values.message });
      if (!response?.success) throw new Error(response?.message || 'Could not send your message');
      setSent(true); reset({ topic: 'Order enquiry' }); toast.success('Your message has been sent');
    } catch (error) { toast.error(error.response?.data?.message || error.message || 'Unable to send your message'); }
  };

  return <>
    <PageHeader title="Contact us" subtitle="Have a question or need help with an order? Send our team a message." crumbs={[{ label: 'Contact' }]} />
    <div className="container-x py-16"><div className="grid gap-8 lg:grid-cols-5">
      <div className="relative overflow-hidden rounded-3xl bg-[#0f2a1f] dark:bg-[#0b120e] p-8 text-white sm:p-10 lg:col-span-2"><div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand-500/40 blur-3xl"/><h2 className="relative text-2xl font-semibold">How can we help?</h2><p className="relative mt-3 text-sm leading-relaxed text-white/70">Use this form for order enquiries, product questions, returns questions or anything else related to your MyStore account.</p><div className="relative mt-8 space-y-5"><div className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10"><Mail className="h-5 w-5 text-gold"/></span><div><p className="text-sm font-semibold">Email support</p><p className="text-xs text-white/60">Reply will be sent to the email you provide</p></div></div><div className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10"><ShieldCheck className="h-5 w-5 text-gold"/></span><div><p className="text-sm font-semibold">Private message</p><p className="text-xs text-white/60">Your details are used to respond to your enquiry</p></div></div></div></div>
      <div className="card p-8 sm:p-10 lg:col-span-3"><h2 className="text-2xl font-semibold">Send us a message</h2><p className="mt-2 text-sm text-ink-soft">All fields are required.</p>
        {sent && <div className="mt-5 rounded-xl bg-brand-50 p-3 text-sm text-brand-800">Your message was sent. Thank you for contacting us.</div>}
        <form onSubmit={handleSubmit(submit)} className="mt-6 space-y-5"><div className="grid gap-5 sm:grid-cols-2"><label><span className="field-label">First name</span><input {...register('firstName')} className="field"/>{errors.firstName && <span className="mt-1 block text-xs text-red-600">{errors.firstName.message}</span>}</label><label><span className="field-label">Last name</span><input {...register('lastName')} className="field"/>{errors.lastName && <span className="mt-1 block text-xs text-red-600">{errors.lastName.message}</span>}</label></div>
          <label className="block"><span className="field-label">Email</span><input type="email" {...register('email')} placeholder="you@example.com" className="field"/>{errors.email && <span className="mt-1 block text-xs text-red-600">{errors.email.message}</span>}</label>
          <label className="block"><span className="field-label">Topic</span><select {...register('topic')} className="field"><option>Order enquiry</option><option>Returns & refunds</option><option>Product question</option><option>Account support</option><option>Something else</option></select>{errors.topic && <span className="mt-1 block text-xs text-red-600">{errors.topic.message}</span>}</label>
          <label className="block"><span className="field-label">Message</span><textarea rows={5} {...register('message')} className="field resize-none" placeholder="How can we help?"/>{errors.message && <span className="mt-1 block text-xs text-red-600">{errors.message.message}</span>}</label>
          <button disabled={isSubmitting} className="btn-primary px-8 py-3.5 disabled:opacity-50"><Send className="h-4 w-4"/>{isSubmitting ? 'Sending...' : 'Send message'}</button>
        </form>
      </div>
    </div></div>
  </>;
}
