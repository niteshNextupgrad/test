'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {useParams} from 'next/navigation';
import {confirmNewsletterUnsubscribe} from '@/services/api';
export default function UnsubscribePage(){const {token}=useParams();const [state,setState]=useState('loading'),[message,setMessage]=useState('Processing your unsubscribe request...');useEffect(()=>{if(!token)return;confirmNewsletterUnsubscribe(token).then(r=>{if(!r.success)throw Error(r.message);setState('success');setMessage(`The email address ${r.data.email} has been unsubscribed.`);}).catch(e=>{setState('error');setMessage(e.response?.data?.message||e.message||'This unsubscribe link is invalid.');});},[token]);return <main className="container-x flex min-h-[60vh] items-center justify-center py-16"><div className="card max-w-lg p-10 text-center"><h1 className="text-2xl font-semibold">{state==='success'?'You are unsubscribed':state==='error'?'Unable to unsubscribe':'One moment...'}</h1><p className="mt-3 text-sm text-ink-soft">{message}</p><Link href="/" className="btn-primary mt-6 inline-flex">Return to store</Link></div></main>}
