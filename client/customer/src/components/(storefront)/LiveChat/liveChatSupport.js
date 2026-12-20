import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowUpToLine, MessageCircle, Pencil, Send, Share2, Trash2, X } from 'lucide-react';
import { FaCopy, FaFacebookF, FaFacebookMessenger, FaInstagram, FaTwitter, FaWhatsapp } from 'react-icons/fa';
import { useAuth } from '../../../context/AuthContext';
import { chatAPI } from '../../../services/apiService';
import { getSocket } from '../../../services/socket';

const liveChatSupport = ({ onRequireAuth }) => {
  const whatsappNumber = '8801779391888';
  const messengerUrl = 'https://m.me/AmarBazar';
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [selectedMessageIndex, setSelectedMessageIndex] = useState(null);
  const [editingMessage, setEditingMessage] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [isFloatingVisible, setIsFloatingVisible] = useState(true);
  const [floatingMode, setFloatingMode] = useState('message');
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isPointerOverWidget, setIsPointerOverWidget] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isScrollingUp, setIsScrollingUp] = useState(false);
  const messagesEndRef = useRef(null);
  const messagesScrollRef = useRef(null);
  const draftTextareaRef = useRef(null);
  const editTextareaRef = useRef(null);
  const lastUpdatedAtRef = useRef('');
  const userId = user?._id || user?.id;
  useEffect(() => {
    let hideTimer;
    const scheduleHide = () => {
      window.clearTimeout(hideTimer);
      if (isPointerOverWidget || isShareOpen || isOpen) return;
      hideTimer = window.setTimeout(() => setIsFloatingVisible(false), 4000);
    };
    scheduleHide();

    let previousScrollY = window.scrollY;
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      setIsFloatingVisible(true);
      scheduleHide();
      setIsShareOpen(false);
      setFloatingMode('message');
      const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(scrollableHeight > 0
        ? Math.min(100, Math.max(0, (currentScrollY / scrollableHeight) * 100))
        : 0);
      if (currentScrollY > previousScrollY) {
        setIsScrollingUp(false);
      } else if (currentScrollY > 50) {
        setIsScrollingUp(true);
      } else {
        setIsScrollingUp(false);
      }
      previousScrollY = currentScrollY;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    const updateProgress = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(scrollableHeight > 0
        ? Math.min(100, Math.max(0, (scrollTop / scrollableHeight) * 100))
        : 0);
      if (scrollTop <= 20) setIsScrollingUp(false);
    };
    updateProgress();
    window.addEventListener('resize', updateProgress);
    return () => {
      window.clearTimeout(hideTimer);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', updateProgress);
    };
  }, [isPointerOverWidget, isShareOpen, isOpen]);

  useEffect(() => {
    if (!isOpen || !userId || user?.role !== 'customer') return undefined;
    const loadConversation = async () => {
      try {
        const { data } = await chatAPI.getMy();
        const existing = data?.[0];
        if (existing) {
          lastUpdatedAtRef.current = existing.updatedAt || '';
          setConversation(existing);
          setMessages(existing.messages || []);
          await chatAPI.markCustomerNotificationsRead(existing._id);
          setNotifications([]);
          window.dispatchEvent(new CustomEvent('customer-support-notifications', { detail: [] }));
          return;
        }
        const { data: created } = await chatAPI.create({ title: `${user.name || 'Customer'} support` });
        lastUpdatedAtRef.current = created.updatedAt || '';
        setConversation(created);
        setMessages(created.messages || []);
      } catch (error) {
        console.error('Could not load support chat:', error);
      }
    };
    const timer = window.setTimeout(loadConversation, 0);
    return () => window.clearTimeout(timer);
  }, [isOpen, userId, user?.name, user?.role]);

  useEffect(() => {
    if (user?.role !== 'customer') return undefined;
    const openWidget = () => setIsOpen(true);
    const handleNotificationUpdate = (event) => {
      setNotifications(event.detail || []);
    };
    window.addEventListener('customer-support-notifications', handleNotificationUpdate);
    window.addEventListener('open-customer-support-widget', openWidget);
    return () => {
      window.removeEventListener('customer-support-notifications', handleNotificationUpdate);
      window.removeEventListener('open-customer-support-widget', openWidget);
    };
  }, [user?.role]);

  useEffect(() => {
    if (!isOpen || !conversation?._id) return undefined;

    const refreshConversation = async () => {
      const socket = getSocket();
      if (socket.connected) return;
      try {
        const { data } = await chatAPI.getById(conversation._id, lastUpdatedAtRef.current);
        if (data.unchanged) return;
        lastUpdatedAtRef.current = data.updatedAt || '';
        setConversation(data);
        setMessages(data.messages || []);
        const latest = data.messages?.[data.messages.length - 1];
        if (latest?.senderRole === 'admin') {
          await chatAPI.markCustomerNotificationsRead(data._id);
          setNotifications([]);
          window.dispatchEvent(new CustomEvent('customer-support-notifications', { detail: [] }));
        }
      } catch (error) {
        console.error('Could not refresh support chat:', error);
      }
    };
    const pollingId = window.setInterval(refreshConversation, 60000);

    return () => window.clearInterval(pollingId);
  }, [conversation?._id, isOpen]);

  useEffect(() => {
    if (!conversation?._id || !isOpen) return undefined;
    const socket = getSocket();
    const handleUpdate = (updatedConversation) => {
      if (updatedConversation._id !== conversation._id) return;
      lastUpdatedAtRef.current = updatedConversation.updatedAt || '';
      setConversation(updatedConversation);
      setMessages(updatedConversation.messages || []);
      const latest = updatedConversation.messages?.[updatedConversation.messages.length - 1];
      if (latest?.senderRole === 'admin' && !latest.readByCustomer) {
        chatAPI.markCustomerNotificationsRead(updatedConversation._id).catch((error) => {
          console.error('Could not mark support messages as read:', error);
        });
      }
      if (latest?.senderRole === 'admin') {
        setNotifications([]);
        window.dispatchEvent(new CustomEvent('customer-support-notifications', { detail: [] }));
      }
    };
    socket.emit('join-conversation', conversation._id);
    socket.on('conversation-updated', handleUpdate);
    return () => socket.off('conversation-updated', handleUpdate);
  }, [conversation?._id, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    // Start at the newest message. Older messages stay available above this
    // position and are revealed only when the customer scrolls up.
    const frame = window.requestAnimationFrame(() => {
      const container = messagesScrollRef.current;
      if (container) container.scrollTop = container.scrollHeight;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isOpen, messages]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const frame = window.requestAnimationFrame(() => {
      const panel = [...document.querySelectorAll('div')].find((element) =>
        typeof element.className === 'string'
        && element.className.includes('h-[min(580px')
        && element.className.includes('w-[min(390px')
      );
      if (!panel) return;
      const header = panel.firstElementChild;
      if (!header) return;
      const actionContainer = document.createElement('div');
      actionContainer.className = 'ml-auto mr-2 flex items-center gap-1.5';
      const closeButton = header.lastElementChild;
      header.insertBefore(actionContainer, closeButton);
      const root = createRoot(actionContainer);
      const openSocial = (url) => window.open(url, '_blank', 'noopener,noreferrer');
      root.render(
        <div className="flex items-center gap-1.5">
          <button type="button" title="Open Facebook" aria-label="Open Facebook" onClick={() => openSocial('https://www.facebook.com')} className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-sm text-white shadow-sm transition hover:scale-105"><FaFacebookF /></button>
          <button type="button" title="Facebook Messenger-এ মেসেজ করুন" aria-label="Facebook Messenger-এ মেসেজ করুন" onClick={() => openSocial(messengerUrl)} className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-pink-500 text-sm text-white shadow-sm transition hover:scale-105"><FaFacebookMessenger /></button>
          <button type="button" title="WhatsApp-এ মেসেজ করুন" aria-label="WhatsApp-এ মেসেজ করুন" onClick={() => openSocial(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent('Hello AmarBazar, I need support.')}`)} className="flex h-8 w-8 items-center justify-center rounded-full bg-green-500 text-sm text-white shadow-sm transition hover:scale-105"><FaWhatsapp /></button>
        </div>
      );
      actionContainer.dataset.supportSocialActions = 'true';
    });
    return () => {
      window.cancelAnimationFrame(frame);
      const containers = document.querySelectorAll('[data-support-social-actions="true"]');
      containers.forEach((container) => {
        container.replaceChildren();
        container.remove();
      });
    };
  }, [isOpen, messengerUrl, whatsappNumber]);

  useEffect(() => {
    if (!editingMessage) return;
    const frame = window.requestAnimationFrame(() => {
      const textarea = editTextareaRef.current;
      if (textarea) { textarea.style.height = 'auto'; textarea.style.height = `${textarea.scrollHeight}px`; }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [editingMessage]);

  const sendMessage = async (event) => {
    event.preventDefault();
    if (!draft.trim() || !conversation?._id) return;
    setIsSending(true);
    try {
      const { data } = await chatAPI.sendMessage(conversation._id, { content: draft.trim() });
      setConversation(data);
      setMessages(data.messages || []);
      setDraft('');
      if (draftTextareaRef.current) draftTextareaRef.current.style.height = 'auto';
    } catch (error) {
      console.error('Could not send support message:', error);
      window.alert(error.response?.data?.message || 'à¦¬à¦¾à¦°à§à¦¤à¦¾ à¦ªà¦¾à¦ à¦¾à¦¨à§‹ à¦¯à¦¾à§Ÿà¦¨à¦¿à¥¤');
    } finally { setIsSending(false); }
  };

  const updateMessage = async () => {
    if (!editingMessage || !conversation?._id || !editingMessage.content.trim()) return;
    try {
      const { data } = await chatAPI.updateMessage(conversation._id, editingMessage.index, { content: editingMessage.content.trim() });
      setConversation(data); setMessages(data.messages || []); setEditingMessage(null);
    } catch (error) { console.error('Could not edit support message:', error); }
  };

  const deleteMessage = async (messageIndex) => {
    if (!conversation?._id) return;
    try {
      const { data } = await chatAPI.deleteMessage(conversation._id, messageIndex);
      setConversation(data); setMessages(data.messages || []); setSelectedMessageIndex(null);
    } catch (error) { console.error('Could not delete support message:', error); }
  };

  const autoResize = (event) => {
    event.currentTarget.style.height = 'auto';
    event.currentTarget.style.height = `${event.currentTarget.scrollHeight}px`;
  };

  const shareHome = async (platform) => {
    const shareUrl = window.location.href;
    const shareText = 'Visit AmarBazar';
    const encodedUrl = encodeURIComponent(shareUrl);
    const encodedText = encodeURIComponent(shareText);
    if (platform === 'copy') {
      await navigator.clipboard?.writeText(shareUrl);
      setIsShareOpen(false);
      return;
    }
    if (platform === 'instagram') {
      if (navigator.share) await navigator.share({ title: 'AmarBazar', text: shareText, url: shareUrl });
      else await navigator.clipboard?.writeText(shareUrl);
      return;
    }
    const destinations = {
      whatsapp: 'https://wa.me/?text=' + encodedText + '%20' + encodedUrl,
      facebook: 'https://www.facebook.com/sharer/sharer.php?u=' + encodedUrl,
      twitter: 'https://twitter.com/intent/tweet?text=' + encodedText + '&url=' + encodedUrl,
    };
    window.open(destinations[platform], '_blank', 'noopener,noreferrer');
  };
  const openSupportChat = () => {
    if (user?.role === 'customer') {
      setIsOpen(true);
      return;
    }
    onRequireAuth?.();
  };
  const latestNotification = notifications[0];
  const shareOptions = [
    { id: 'whatsapp', label: 'Share on WhatsApp', icon: <FaWhatsapp />, className: 'bottom-16 right-0 bg-green-500' },
    { id: 'facebook', label: 'Share on Facebook', icon: <FaFacebookF />, className: 'bottom-12 right-14 bg-blue-600' },
    { id: 'instagram', label: 'Share on Instagram', icon: <FaInstagram />, className: 'bottom-1 right-16 bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400' },
    { id: 'twitter', label: 'Share on X', icon: <FaTwitter />, className: 'bottom-[-10px] right-32 bg-slate-900' },
    { id: 'copy', label: 'Copy page link', icon: <FaCopy />, className: 'bottom-[-2px] right-48 bg-slate-600' },
  ];
  return <div className="fixed bottom-5 right-5 z-[60]"><style>{'.support-message-scroll { scrollbar-width: thin; scrollbar-color: #cbd5e1 transparent; } .support-message-scroll::-webkit-scrollbar { width: 5px; } .support-message-scroll::-webkit-scrollbar-track { background: transparent; } .support-message-scroll::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 999px; }'}</style><div onMouseEnter={() => setIsPointerOverWidget(true)} onMouseLeave={() => setIsPointerOverWidget(false)} className={'relative transition-all duration-300 ' + (isFloatingVisible || isOpen || isPointerOverWidget ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0')}><div className="relative h-14 w-14">{isScrollingUp && !isOpen ? <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="relative flex h-14 w-14 items-center justify-center rounded-full bg-slate-900 text-orange-300 shadow-lg transition hover:bg-slate-800 hover:text-orange-200" title="Scroll to top" aria-label="Scroll to top"><svg className="pointer-events-none absolute inset-0 h-14 w-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="24" fill="none" stroke="#475569" strokeWidth="3" /><circle cx="28" cy="28" r="24" fill="none" stroke="#fb923c" strokeWidth="3.5" strokeLinecap="round" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - scrollProgress} /></svg><ArrowUpToLine size={21} /></button>   : <button type="button" onClick={openSupportChat} aria-label="Open support chat" className="relative flex h-14 w-14 items-center justify-center rounded-full bg-orange-500 text-white shadow-lg transition hover:scale-105 hover:bg-orange-600"><svg className="pointer-events-none absolute inset-0 h-14 w-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="24" fill="none" stroke="#fed7aa" strokeWidth="3" /><circle cx="28" cy="28" r="24" fill="none" stroke="#fb923c" strokeWidth="3.5" strokeLinecap="round" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - scrollProgress} /></svg><MessageCircle className="relative z-10" size={25} />{notifications.length > 0 && <span className="absolute -right-1 -top-1 z-20 flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-900 px-1 text-[10px] font-bold text-white">{notifications.length}</span>}</button>}{latestNotification && !isOpen && !isScrollingUp && <button type="button" onClick={() => setIsOpen(true)} className="absolute bottom-2 right-16 w-56 rounded-2xl border border-white/30 bg-slate-900/65 px-4 py-3 text-left text-xs text-white shadow-[0_16px_40px_-12px_rgba(15,23,42,0.8)] backdrop-blur-2xl transition hover:bg-slate-900/75"><span className="font-semibold text-orange-300">New support message</span><span className="mt-1 block truncate text-slate-100">{latestNotification.content}</span></button>}</div></div>{isOpen && <div className="absolute bottom-0 right-0 flex h-[min(580px,calc(100vh-2.5rem))] w-[min(390px,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"><div className="flex items-center justify-between bg-slate-900 px-5 py-4 text-white"><div><p className="font-bold">Support Chat</p></div><button type="button" onClick={() => setIsOpen(false)} aria-label="Close support chat" className="rounded-lg p-1 hover:bg-white/10"><X size={20} /></button></div><div ref={messagesScrollRef} className="support-message-scroll flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">{!conversation && <p className="py-10 text-center text-sm text-slate-400">Loading chat...</p>}{messages.map((message, index) => { const isMine = String(message.sender) === String(user._id || user.id); const isSelected = selectedMessageIndex === index; return <div key={`${message.createdAt || index}`} className={`flex ${isSelected ? 'mb-5' : ''} ${isMine ? 'justify-end' : 'justify-start'}`}><div onClick={() => setSelectedMessageIndex((current) => current === index ? null : index)} className={`relative max-w-[82%] rounded-2xl px-3 py-2 text-sm shadow-sm ${isMine ? 'cursor-pointer bg-orange-500 text-white' : 'cursor-pointer bg-white text-slate-700'}`}>{editingMessage?.index === index ? <div className="flex items-end gap-2"><textarea ref={editTextareaRef} autoFocus value={editingMessage.content} onClick={(event) => event.stopPropagation()} onInput={autoResize} onChange={(event) => setEditingMessage((current) => ({ ...current, content: event.target.value }))} className="min-w-0 flex-1 resize-none overflow-hidden rounded-lg border border-orange-200 bg-white p-2 text-sm text-slate-700 outline-none" rows="2" /><button type="button" onClick={(event) => { event.stopPropagation(); updateMessage(); }} className="rounded-lg bg-orange-500 p-2 text-white hover:bg-orange-600" aria-label="Save edited message"><Send size={16} /></button></div> : <p>{message.content}</p>}{isSelected && <p className={`absolute -bottom-5 whitespace-nowrap text-[10px] text-slate-400 ${isMine ? 'right-0' : 'left-0'}`}>{new Date(message.createdAt).toLocaleString('bn-BD')}</p>}{isMine && isSelected && <div className="absolute -left-16 top-1 flex gap-1">{editingMessage?.index !== index && <button type="button" onClick={(event) => { event.stopPropagation(); setEditingMessage({ index, content: message.content }); }} className="rounded p-1 text-slate-500 hover:bg-slate-100" aria-label="Edit message"><Pencil size={14} /></button>}{editingMessage?.index === index && <button type="button" onClick={(event) => { event.stopPropagation(); setEditingMessage(null); }} className="rounded p-1 text-slate-500 hover:bg-slate-100"><X size={15} /></button>}<button type="button" onClick={(event) => { event.stopPropagation(); deleteMessage(index); }} className="rounded p-1 text-slate-500 hover:bg-red-100 hover:text-red-600" aria-label="Delete message"><Trash2 size={14} /></button></div>}</div></div>; })}<div ref={messagesEndRef} /></div><form onSubmit={sendMessage} className="flex items-end gap-2 border-t border-slate-200 p-3"><textarea ref={draftTextareaRef} value={draft} onInput={autoResize} onChange={(event) => setDraft(event.target.value)} rows="1" placeholder="Type a message..." className="min-w-0 flex-1 resize-none overflow-hidden rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-orange-500" /><button type="submit" disabled={isSending || !draft.trim() || !conversation} className="rounded-xl bg-orange-500 px-3 py-2 text-white disabled:opacity-50"><Send size={18} /></button></form></div>}</div>;
};

export default liveChatSupport;

