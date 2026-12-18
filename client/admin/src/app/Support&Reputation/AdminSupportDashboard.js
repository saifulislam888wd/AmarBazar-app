'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, Headset, MessageCircle, MessageSquareText, Star } from 'lucide-react';
import { chatAPI, productAPI } from '../../services/apiService';

export default function AdminSupportDashboard({ navigateTo }) {
  const [conversations, setConversations] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([chatAPI.getAll(), productAPI.getAllForAdmin()])
      .then(([chatResponse, productResponse]) => {
        setConversations(chatResponse.data || []);
        const allReviews = (productResponse.data || []).flatMap((product) => (
          (Array.isArray(product.reviews) ? product.reviews : []).map((review, index) => ({
            ...review,
            key: String(review._id || review.id || `${product.id}-${index}`),
            productId: product.id || product._id,
            productName: product.name,
          }))
        ));
        setReviews(allReviews.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)));
      })
      .catch((requestError) => setError(requestError.response?.data?.message || 'Support dashboard data could not be loaded.'))
      .finally(() => setLoading(false));
  }, []);

  const needsReply = conversations.filter((item) => item.lastMessage?.senderRole === 'customer').length;
  const noReply = reviews.filter((review) => !review.reply).length;
  const actions = [
    { id: 'ProductReviews', title: 'Product ratings & reviews', text: 'Review customer feedback and reply to product reviews.', count: reviews.length, icon: Star },
    { id: 'admin-chat', title: 'Live chat inbox', text: 'Open customer conversations and respond to support requests.', count: conversations.length, icon: MessageCircle },
  ];

  return <section className="mx-auto max-w-7xl space-y-6">
    <header><p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-700">Customer care</p><h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">Support & Reviews</h1><p className="mt-2 text-sm text-slate-500">Handle customer conversations and product feedback from one workspace.</p></header>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
    <div className="grid gap-3 sm:grid-cols-3"><Stat icon={MessageSquareText} title="Conversations" value={loading ? 'â€¦' : conversations.length} /><Stat icon={Headset} title="Latest message from customer" value={loading ? 'â€¦' : needsReply} /><Stat icon={Star} title="Reviews without a reply" value={loading ? 'â€¦' : noReply} /></div>
    <section className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
      <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="flex items-center justify-between border-b px-5 py-4"><div><h2 className="font-bold text-slate-900">Recent customer conversations</h2><p className="mt-1 text-xs text-slate-500">Select a conversation to open the live chat inbox.</p></div><button type="button" onClick={() => navigateTo('admin-chat')} className="text-sm font-semibold text-violet-700">Open inbox</button></div>{loading ? <p className="p-8 text-center text-sm text-slate-500">Loading conversationsâ€¦</p> : conversations.length ? <div className="divide-y">{conversations.slice(0, 6).map((conversation) => <button key={conversation._id} type="button" onClick={() => navigateTo(`admin-chat-${conversation._id}`)} className="w-full px-5 py-3 text-left transition hover:bg-slate-50"><span className="flex items-center justify-between gap-3"><span className="font-semibold text-slate-800">{conversation.customer?.name || conversation.title || 'Customer'}</span><span className="text-xs text-slate-400">{conversation.lastMessageAt ? new Date(conversation.lastMessageAt).toLocaleString() : ''}</span></span><span className="mt-1 block truncate text-sm text-slate-500">{conversation.lastMessage?.content || 'No messages yet'}</span></button>)}</div> : <p className="p-8 text-center text-sm text-slate-500">No customer conversations yet.</p>}</article>
      <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="flex items-center justify-between border-b px-5 py-4"><div><h2 className="font-bold text-slate-900">Recent product reviews</h2><p className="mt-1 text-xs text-slate-500">Customer feedback from product pages.</p></div><button type="button" onClick={() => navigateTo('ProductReviews')} className="text-sm font-semibold text-violet-700">All reviews</button></div>{loading ? <p className="p-8 text-center text-sm text-slate-500">Loading reviewsâ€¦</p> : reviews.length ? <div className="divide-y">{reviews.slice(0, 6).map((review) => <article key={review.key} className="px-5 py-3"><div className="flex items-center justify-between gap-3"><p className="truncate text-sm font-semibold text-slate-800">{review.productName}</p><span className="shrink-0 rounded-full bg-amber-50 px-2 py-1 text-xs font-bold text-amber-700">{review.rating || 'â€”'} / 5</span></div><p className="mt-1 line-clamp-2 text-sm text-slate-500">{review.comment || review.text || 'No written comment'}</p></article>)}</div> : <p className="p-8 text-center text-sm text-slate-500">No product reviews yet.</p>}</article>
    </section>
    <div className="grid gap-3 sm:grid-cols-2">{actions.map(({ id, title, text, count, icon: Icon }) => <button key={id} type="button" onClick={() => navigateTo(id)} className="flex items-center gap-4 rounded-2xl border bg-white p-5 text-left transition hover:border-violet-300 hover:shadow-sm"><span className="rounded-xl bg-violet-50 p-3 text-violet-700"><Icon size={20} /></span><span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-3"><b className="text-slate-900">{title}</b><b className="text-lg text-violet-700">{loading ? 'â€¦' : count}</b></span><span className="mt-1 block text-sm text-slate-500">{text}</span></span><ArrowRight size={16} className="shrink-0 text-violet-500" /></button>)}</div>
  </section>;
}

function Stat({ icon: Icon, title, value }) {
  return <article className="flex items-center gap-3 rounded-2xl border bg-white p-4"><span className="rounded-xl bg-violet-50 p-2.5 text-violet-700"><Icon size={19} /></span><div><p className="text-xs font-semibold text-slate-500">{title}</p><p className="mt-0.5 text-2xl font-bold text-slate-900">{value}</p></div></article>;
}
