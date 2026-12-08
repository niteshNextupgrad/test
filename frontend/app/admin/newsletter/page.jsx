'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Mail, RefreshCw, Send, Trash2, Users } from 'lucide-react';
import AdminDataTable from '@/components/admin/AdminDataTable';
import { getAdminNewsletter, deleteAdminNewsletter, sendAdminNewsletter } from '@/services/api';

export default function NewsletterAdminPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getAdminNewsletter();
      if (!response?.success) throw new Error(response?.message || 'Could not load subscribers');
      setItems(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message || 'Could not load subscribers');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const remove = async (item) => {
    if (!window.confirm(`Delete the subscriber record for ${item.email}?`)) return;
    try {
      const response = await deleteAdminNewsletter(item._id);
      if (!response?.success) throw new Error(response?.message || 'Could not delete subscriber');
      setItems((current) => current.filter((entry) => entry._id !== item._id));
      toast.success('Subscriber record deleted');
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message || 'Could not delete subscriber');
    }
  };

  const active = items.filter((item) => item.status === 'subscribed');

  const send = async (event) => {
    event.preventDefault();
    if (!active.length) return toast.error('There are no active subscribers.');
    if (!window.confirm(`Send this newsletter to ${active.length} active subscribers?`)) return;
    setSending(true);
    try {
      const response = await sendAdminNewsletter({ subject: subject.trim(), message: message.trim() });
      if (!response?.success) throw new Error(response?.message || 'Newsletter send failed');
      toast.success(`Sent ${response.data.sent} of ${response.data.total} emails; ${response.data.failed} failed`);
      setSubject('');
      setMessage('');
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message || 'Newsletter send failed');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Customer engagement</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Newsletter</h1><p className="mt-1 text-sm text-slate-500">Manage real subscribers and send email campaigns to opted-in contacts.</p></div><button onClick={load} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"><RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Refresh</button></div>
      <div className="grid gap-4 sm:grid-cols-2"><div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><p className="text-sm text-slate-500">Subscriber records</p><span className="rounded-xl bg-blue-50 p-2.5 text-blue-700"><Users size={19} /></span></div><p className="mt-3 text-3xl font-bold text-slate-950">{items.length}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><p className="text-sm text-slate-500">Active subscribers</p><span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700"><Mail size={19} /></span></div><p className="mt-3 text-3xl font-bold text-slate-950">{active.length}</p></div></div>
      <form onSubmit={send} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div><h2 className="font-semibold text-slate-950">Compose newsletter</h2><p className="mt-1 text-xs text-slate-500">Only active, opted-in subscribers receive this email. Configure SMTP_USER and SMTP_PASS on the backend. Each email includes an unsubscribe link.</p></div><label className="block text-sm font-medium text-slate-700">Subject<input required minLength={3} maxLength={150} value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Your newsletter subject" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500" /></label><label className="block text-sm font-medium text-slate-700">Message<textarea required minLength={10} maxLength={10000} rows={5} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Write your update for subscribers..." className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500" /></label><button disabled={sending || active.length === 0} className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"><Send size={15} />{sending ? 'Sending...' : `Send to ${active.length} subscribers`}</button></form>
      <AdminDataTable data={items} loading={loading} rowKey="_id" searchPlaceholder="Search subscriber email or source..." emptyMessage="No newsletter subscribers have registered yet." filters={[{ key: 'status', label: 'Status', options: [{ value: 'subscribed', label: 'Subscribed' }, { value: 'unsubscribed', label: 'Unsubscribed' }] }]} columns={[
        { key: 'email', label: 'Email', render: (item) => <span className="font-semibold text-slate-800">{item.email}</span> },
        { key: 'status', label: 'Status', render: (item) => <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.status === 'subscribed' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{item.status || '—'}</span> },
        { key: 'source', label: 'Source' },
        { key: 'subscribedAt', label: 'Subscribed', value: (item) => item.subscribedAt ? new Date(item.subscribedAt).getTime() : 0, render: (item) => <span className="whitespace-nowrap text-xs text-slate-500">{item.subscribedAt ? new Date(item.subscribedAt).toLocaleDateString('en-IN') : '—'}</span> },
        { key: 'actions', label: 'Actions', sortable: false, searchable: false, render: (item) => <button onClick={() => remove(item)} title="Delete subscriber record" className="rounded-lg border border-rose-100 p-2 text-rose-600 hover:bg-rose-50"><Trash2 size={15} /></button> },
      ]} />
    </div>
  );
}
