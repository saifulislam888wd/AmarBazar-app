'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { campaignBannerAPI } from '../../../services/apiService';

export default function CampaignBannerModal({ navigateTo }) {
  const [banner, setBanner] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    campaignBannerAPI.getActive()
      .then(({ data }) => {
        if (!cancelled && data.data) setBanner(data.data);
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!banner) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleEscape = (event) => {
      if (event.key === 'Escape') close();
    };
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleEscape);
    };
  }, [banner]);

  const close = () => {
    setBanner(null);
  };

  if (loading || !banner) return null;

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center overflow-hidden bg-slate-950/75 p-0 backdrop-blur-sm sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
      <section role="dialog" aria-modal="true" aria-label={banner.title} className="relative h-[100dvh] w-screen max-w-full overflow-hidden bg-slate-950 sm:h-[90vh] sm:w-[90vw] sm:max-w-5xl sm:rounded-2xl lg:h-[82vh] lg:w-[50vw] lg:rounded-3xl">
        {banner.media_type === 'video' ? (
          <video src={banner.image_url} aria-label={banner.title} autoPlay muted loop playsInline controls className="absolute inset-0 h-full w-full object-contain" />
        ) : (
          <img src={banner.image_url} alt={banner.title} className="absolute inset-0 h-full w-full object-contain" />
        )}
        <button type="button" onClick={close} aria-label="Close promotion" className="absolute right-3 top-3 z-10 rounded-full bg-slate-950/75 p-2 text-white shadow-lg transition hover:bg-slate-950"><X size={22} /></button>
        {banner.button_text && banner.action_link && <button type="button" onClick={() => { const destination = banner.action_link; close(); navigateTo(destination.startsWith('product:') ? `product-details-${destination.slice('product:'.length)}` : destination); }} className="absolute bottom-5 left-1/2 z-10 -translate-x-1/2 rounded-full bg-orange-600 px-7 py-3 text-sm font-bold text-white shadow-xl transition hover:bg-orange-700 sm:bottom-7">{banner.button_text}</button>}
      </section>
    </div>
  );
}
