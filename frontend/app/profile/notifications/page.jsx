'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck, Smartphone } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '@/components/ui/PageHeader';
import AccountSidebar from '@/components/ui/AccountSidebar';
import { getMyNotifications, markAllNotificationsRead, markNotificationRead, savePushSubscription } from '@/services/api';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  return Uint8Array.from([...raw].map((char) => char.charCodeAt(0)));
}

export default function NotificationsPage() {
  const [data, setData] = useState({ items: [], unreadCount: 0 });
  const [loading, setLoading] = useState(true);
  const [enabling, setEnabling] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const load = useCallback(async () => {
    try { const response = await getMyNotifications(); if (response?.success) setData(response.data); }
    catch (error) { toast.error(error.response?.data?.message || 'Could not load notifications'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); const handler = (event) => { event.preventDefault(); setInstallPrompt(event); }; window.addEventListener('beforeinstallprompt', handler); return () => window.removeEventListener('beforeinstallprompt', handler); }, [load]);
  const enablePush = async () => {
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return toast.error('Push notifications are not supported by this browser.');
    if (!publicKey) return toast.error('Push notifications need the VAPID public key configured by the store administrator.');
    setEnabling(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') throw new Error('Notification permission was not granted.');
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) });
      const response = await savePushSubscription(subscription.toJSON());
      if (!response?.success) throw new Error(response?.message || 'Could not enable notifications');
      toast.success('Order push notifications enabled on this device.');
    } catch (error) { toast.error(error.message || 'Could not enable notifications'); }
    finally { setEnabling(false); }
  };
  const installApp = async () => { if (!installPrompt) return; await installPrompt.prompt(); setInstallPrompt(null); };
  const markAll = async () => { try { await markAllNotificationsRead(); await load(); } catch { toast.error('Could not update notifications'); } };
  const openNotification = async (item) => { if (!item.readAt) { try { await markNotificationRead(item._id); } catch {} } };
  return <><PageHeader title="Notifications" crumbs={[{ label: 'Account', href: '/profile' }, { label: 'Notifications' }]} /><div className="container-x py-10"><div className="flex flex-col gap-8 md:flex-row"><AccountSidebar active="/profile/notifications"/><main className="min-w-0 flex-1 space-y-5"><section className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-semibold">Stay updated on your orders</h2><p className="mt-1 text-sm text-ink-soft">Get a notification when your order is confirmed, shipped, delivered or cancelled.</p>{installPrompt && <button onClick={installApp} className="mt-3 text-sm font-semibold text-brand-700 hover:underline">Install MyStore app</button>}</div><button onClick={enablePush} disabled={enabling} className="btn-primary shrink-0"><Smartphone className="h-4 w-4"/>{enabling ? 'Enabling...' : 'Enable push notifications'}</button></section><section className="card overflow-hidden"><div className="flex items-center justify-between border-b border-line p-5"><div><h2 className="font-semibold">Recent notifications</h2><p className="mt-1 text-xs text-ink-mute">{data.unreadCount || 0} unread</p></div><button onClick={markAll} disabled={!data.unreadCount} className="inline-flex items-center gap-2 text-xs font-semibold text-brand-700 disabled:opacity-40"><CheckCheck className="h-4 w-4"/>Mark all read</button></div>{loading ? <p className="p-8 text-center text-sm text-ink-mute">Loading notifications...</p> : !data.items.length ? <div className="p-12 text-center"><Bell className="mx-auto h-9 w-9 text-ink-mute"/><p className="mt-3 font-semibold">You're all caught up</p><p className="mt-1 text-sm text-ink-mute">Your order updates will appear here.</p></div> : <div className="divide-y divide-line">{data.items.map((item) => <Link key={item._id} href={item.link || '/profile/notifications'} onClick={() => openNotification(item)} className={`block p-5 transition hover:bg-paper ${!item.readAt ? 'bg-brand-50/50' : ''}`}><div className="flex gap-3"><span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${!item.readAt ? 'bg-brand-600' : 'bg-transparent'}`}/><div className="min-w-0 flex-1"><p className="font-semibold">{item.title}</p><p className="mt-1 text-sm text-ink-soft">{item.message}</p><p className="mt-2 text-xs text-ink-mute">{new Date(item.createdAt).toLocaleString('en-IN')}</p></div></div></Link>)}</div>}</section></main></div></div></>;
}
