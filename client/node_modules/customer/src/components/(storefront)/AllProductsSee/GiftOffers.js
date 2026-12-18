import { useEffect, useState } from 'react';
import { giftAPI } from '../../../services/apiService';
import { cacheGiftOffer, loadGiftOffers } from '../GiftHeroSlider/giftOffersCache';

import { useCart } from '../../../context/CartContext';

const tabs = ['Description', 'Specifications', 'Ratings & reviews'];

function GiftMedia({ gift, className = '' }) {
  const gallery = Array.isArray(gift?.gallery) ? gift.gallery : [];
  const media = gallery[0] || (gift?.image ? { url: gift.image, type: 'image' } : null);
  if (!media?.url) return <div className={`flex items-center justify-center bg-slate-100 text-slate-400 ${className}`}>No media</div>;
  if (media.type === 'video') {
    return <video src={media.url} muted loop autoPlay playsInline preload="metadata" className={className} />;
  }
  if (media.type === 'audio') {
    return (
      <div className={`flex items-center justify-center bg-slate-900/5 p-4 ${className}`}>
        <audio src={media.url} controls className="w-full" />
      </div>
    );
  }
  return <img src={media.url} alt={gift.title} className={className} />;
}

export function GiftDetails({ gift, onClose, addToCart, onGiftUpdated }) {
  const [tab, setTab] = useState('Description');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  const submitReview = async (event) => {
    event.preventDefault(); setReviewError(''); setIsSubmittingReview(true);
    try {
      const { data } = await giftAPI.addReview(gift._id, { rating, comment });
      cacheGiftOffer(data);
      onGiftUpdated(data); setComment(''); setRating(5);
    } catch (error) { setReviewError(error.response?.data?.message || 'Could not submit your review. Please sign in and try again.'); } finally { setIsSubmittingReview(false); }
  };

  return <div className="p-6 sm:p-8"><div className="grid gap-8 md:grid-cols-2"><div className="overflow-hidden rounded-2xl bg-slate-100"><GiftMedia gift={gift} className="h-full min-h-72 w-full object-cover" /></div><div className="flex min-h-72 flex-col"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-500">Gift offer</p><h2 className="mt-2 text-3xl font-black text-slate-800">{gift.title}</h2><p className="mt-3 text-sm font-semibold text-yellow-500">★ {Number(gift.rating || 0).toFixed(1)} <span className="ml-1 text-slate-500">({gift.reviewsCount || 0} reviews)</span></p></div><button type="button" onClick={onClose} aria-label="Close gift details" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xl text-slate-600 transition hover:bg-slate-200">×</button></div><div className="mt-6 flex items-center justify-between rounded-xl bg-orange-50 px-4 py-3"><span className="text-2xl font-black text-orange-600">BDT {gift.price}</span><span className="text-sm font-semibold text-slate-600">Stock: {gift.stock}</span></div><button type="button" disabled={gift.stock < 1} onClick={() => addToCart({ ...gift, name: gift.title, images: [gift.image], itemType: 'gift', gift: gift._id }, 1)} className="mt-auto w-full rounded-xl bg-orange-500 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-slate-300">{gift.stock < 1 ? 'Out of stock' : 'Add to cart'}</button></div></div><section className="mt-8 border-t border-slate-100 pt-6"><div className="flex flex-wrap border-b border-slate-200">{tabs.map((item) => <button key={item} type="button" onClick={() => setTab(item)} className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold transition ${tab === item ? 'border-orange-500 text-orange-600' : 'border-transparent text-slate-500 hover:text-orange-600'}`}>{item}</button>)}</div><div className="min-h-44 rounded-b-xl border border-t-0 border-slate-100 p-5">{tab === 'Description' && <><h3 className="text-lg font-bold text-slate-800">Description</h3><p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">{gift.description || 'No description added.'}</p></>}{tab === 'Specifications' && <><h3 className="text-lg font-bold text-slate-800">Specifications</h3>{gift.specifications?.length ? <dl className="mt-3 grid gap-px overflow-hidden rounded-xl border bg-slate-100 sm:grid-cols-2">{gift.specifications.map((item, index) => <div key={`${item.label}-${index}`} className="bg-white p-3"><dt className="text-xs text-slate-500">{item.label}</dt><dd className="mt-1 font-semibold text-slate-800">{item.value}</dd></div>)}</dl> : <p className="mt-3 text-sm text-slate-500">No specifications added.</p>}</>}{tab === 'Ratings & reviews' && <div className="space-y-6"><div><h3 className="text-lg font-bold text-slate-800">Customer reviews</h3>{gift.reviews?.length ? <div className="mt-4 space-y-4">{gift.reviews.map((review) => <article key={review._id} className="border-b border-slate-100 pb-3"><div className="flex flex-wrap items-center gap-2"><span className="font-semibold text-orange-600">{review.name}</span><span className="text-yellow-500">{'★'.repeat(review.rating)}</span></div><p className="mt-1 text-sm text-slate-600">{review.comment}</p></article>)}</div> : <p className="mt-3 text-sm text-slate-500">No reviews yet. Be the first to write one.</p>}</div><form onSubmit={submitReview} className="rounded-xl bg-slate-50 p-4"><h3 className="font-bold text-slate-800">Write a review</h3>{reviewError && <p className="mt-2 text-sm text-red-600">{reviewError}</p>}<div className="mt-3"><label className="text-xs font-semibold text-slate-600">Rating<select value={rating} onChange={(event) => setRating(Number(event.target.value))} className="ml-3 rounded-lg border bg-white p-2 text-sm">{[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} stars</option>)}</select></label></div><textarea required value={comment} onChange={(event) => setComment(event.target.value)} rows="3" placeholder="Share your experience about this gift..." className="mt-3 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm" /><button disabled={isSubmittingReview} className="mt-3 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{isSubmittingReview ? 'Submitting...' : 'Submit review'}</button></form></div>}</div></section></div>;
}

export function GiftOfferDetailsPage({ gift: initialGift, giftId, addToCart, onBack, onGiftUpdated }) {
  const [gift, setGift] = useState(initialGift || null);
  const [loading, setLoading] = useState(!initialGift);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialGift) {
      setGift(initialGift);
      setLoading(false);
      return;
    }

    let isCurrent = true;
    loadGiftOffers()
      .then((offers) => {
        const foundGift = offers.find((offer) => String(offer._id || offer.id) === String(giftId));
        if (!isCurrent) return;
        setGift(foundGift || null);
        if (!foundGift) setError('This gift offer is no longer available.');
      })
      .catch(() => { if (isCurrent) setError('Gift offer could not be loaded.'); })
      .finally(() => { if (isCurrent) setLoading(false); });

    return () => { isCurrent = false; };
  }, [initialGift, giftId]);

  const updateGift = (updatedGift) => {
    cacheGiftOffer(updatedGift);
    setGift(updatedGift);
    onGiftUpdated?.(updatedGift);
  };

  if (loading) return <div className="py-16 text-center text-slate-500">Loading gift offer...</div>;
  if (error || !gift) return <div className="py-16 text-center text-red-600">{error || 'Gift offer could not be loaded.'}</div>;
  return <GiftDetails gift={gift} addToCart={addToCart} onClose={onBack} onGiftUpdated={updateGift} />;
}

export default function GiftOffers({ onOpenGift }) {
  const { addToCart } = useCart();
  const [gifts, setGifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadGiftOffers()
      .then(setGifts)
      .catch((loadError) => setError(loadError.response?.data?.message || 'Gift offers could not be loaded.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="py-16 text-center text-slate-500">Loading gift offers...</div>;
  if (error) return <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</div>;
  if (!gifts.length) return <div className="rounded-2xl border border-dashed p-12 text-center text-slate-500">No gift offers are available right now.</div>;

  return (
    <section className="grid grid-cols-1  gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {gifts.map((gift) => (
        <article
          key={gift._id}
          className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-transparent"
        >
          <button
            type="button"
            onClick={() => onOpenGift?.(gift)}
            className="absolute inset-0 h-full w-full border-0 bg-transparent p-0 text-left focus:outline-none"
            aria-label={`View ${gift.title} details`}
          >
            <GiftMedia gift={gift} className="h-full w-full object-cover" />
          </button>
          <button
            type="button"
            disabled={gift.stock < 1}
            onClick={() => addToCart({ ...gift, name: gift.title, images: [gift.image], itemType: 'gift', gift: gift._id }, 1)}
            className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-full bg-orange-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-orange-950/20 disabled:cursor-not-allowed disabled:bg-slate-400"
          >
            {gift.stock < 1 ? 'Out of stock' : 'Order Now'}
          </button>
        </article>
      ))}
    </section>
  );
}
