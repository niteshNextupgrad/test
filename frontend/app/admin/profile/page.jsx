'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { toast } from 'sonner';
import { Save, UserRound, ShieldCheck } from 'lucide-react';
import useAuth from '@/hooks/useAuth';
import { getprofileData, updateProfile } from '@/services/api';

const schema = yup.object({
  name: yup.string().trim().min(2, 'Name must contain at least 2 characters').max(60).required('Name is required'),
  email: yup.string().trim().lowercase().email('Enter a valid email').required('Email is required'),
  mobile: yup.string().trim().matches(/^[0-9+\-() ]{7,20}$/, 'Enter a valid phone number').nullable().transform((v) => v === '' ? null : v),
});

const inputClass = 'mt-1.5 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100';

export default function AdminProfilePage() {
  const { user, setUser, updateUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { name: user?.name || '', email: user?.email || '', mobile: user?.mobile || '' },
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await getprofileData();
        const profile = response?.data?.user || response?.data;
        if (active && profile) {
          setUser(profile);
          reset({ name: profile.name || '', email: profile.email || '', mobile: profile.mobile || '' });
        }
      } catch (error) {
        toast.error(error?.response?.data?.message || 'Unable to load admin profile');
      } finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [reset, setUser]);

  const onSubmit = async (values) => {
    setSaving(true);
    try {
      const response = await updateProfile(values);
      const updated = response?.data?.user || response?.data;
      if (!response?.success || !updated) throw new Error(response?.message || 'Profile update failed');
      updateUser(updated);
      reset({ name: updated.name || '', email: updated.email || '', mobile: updated.mobile || '' });
      toast.success('Admin profile updated successfully');
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message || 'Unable to update profile');
    } finally { setSaving(false); }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Admin Profile</h1>
        <p className="mt-1 text-sm text-gray-500">Manage your administrator account details.</p>
      </div>
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-7 flex items-center gap-4 border-b border-gray-100 pb-6">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700"><UserRound size={27} /></div>
          <div className="min-w-0">
            <h2 className="font-semibold text-gray-900">{user?.name || 'Administrator'}</h2>
            <p className="text-sm text-gray-500">{user?.email || ''}</p>
            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold capitalize text-emerald-700"><ShieldCheck size={13} /> {(user?.role || 'admin').replaceAll('_', ' ')}</span>
          </div>
        </div>
        {loading ? <p className="py-8 text-center text-sm text-gray-500">Loading profile...</p> : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-medium text-gray-700">Full name<input {...register('name')} className={inputClass} placeholder="Your name" />{errors.name && <span className="mt-1 block text-xs text-red-600">{errors.name.message}</span>}</label>
              <label className="block text-sm font-medium text-gray-700">Email address<input type="email" {...register('email')} className={inputClass} placeholder="you@example.com" />{errors.email && <span className="mt-1 block text-xs text-red-600">{errors.email.message}</span>}</label>
              <label className="block text-sm font-medium text-gray-700 sm:col-span-2">Mobile number<input {...register('mobile')} className={inputClass} placeholder="Optional phone number" />{errors.mobile && <span className="mt-1 block text-xs text-red-600">{errors.mobile.message}</span>}</label>
            </div>
            <div className="flex justify-end border-t border-gray-100 pt-5">
              <button disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-5 py-3 text-sm font-semibold text-white hover:bg-gray-700 disabled:opacity-60"><Save size={16} />{saving ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
