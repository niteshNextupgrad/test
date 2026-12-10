'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { trackBannerEvent } from '@/services/api';

export default function TrackedBanner({ banner, compact = false }) {
  useEffect(() => {
    if (banner?._id && banner?.campaignId) {
      trackBannerEvent(banner._id, 'impression').catch(() => { });
    }
  }, [banner?._id, banner?.campaignId]);

  if (!banner) return null;

  const visibilityClass = banner.device === 'Desktop'
    ? 'hidden md:block'
    : banner.device === 'Mobile'
      ? 'md:hidden'
      : '';
  const external = /^https?:\/\//i.test(banner.link || '');
  const className = `group relative block overflow-hidden rounded-3xl bg-[#0f2a1f] dark:bg-[#0b120e] text-white ${compact ? 'min-h-[210px]' : 'min-h-[260px]'} ${visibilityClass}`; const content = (
    <>
      <img src={banner.image} alt={banner.title || 'Store promotion'} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-[1.025]" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/10" />
      <div className={`relative max-w-2xl ${compact ? 'px-6 py-9 md:px-10' : 'px-8 py-14 md:px-16 md:py-20'}`}>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">{banner.placement === 'Category Banner' ? 'Explore the collection' : 'Featured promotion'}</p>
        <h2 className={`mt-3 font-semibold leading-tight ${compact ? 'text-3xl md:text-4xl' : 'text-4xl md:text-5xl'}`}>{banner.title}</h2>
        {banner.subtitle && <p className="mt-4 max-w-lg text-sm text-white/85 md:text-base">{banner.subtitle}</p>}
        <span className="btn-light mt-7 inline-flex items-center gap-2 px-7 py-3.5">Explore now {external ? <ExternalLink className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}</span>
      </div>
    </>
  );

  const handleClick = () => {
    if (!banner.campaignId) return;
    try { localStorage.setItem('mystore_campaign_id', String(banner.campaignId)); } catch { }
    trackBannerEvent(banner._id, 'click').catch(() => { });
  };

  return external
    ? <a href={banner.link} target="_blank" rel="noopener noreferrer" onClick={handleClick} className={className}>{content}</a>
    : <Link href={banner.link || '/shop'} onClick={handleClick} className={className}>{content}</Link>;
}
