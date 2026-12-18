import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { chatAPI } from '../services/apiService';
import { NotificationContext } from '../context/NotificationContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import FrostedNotificationCard from './FrostedNotificationCard';

const dropdownContent = {
  orders: {
    icon: '🔔', label: 'Order notifications', badge: '3', title: 'New orders',
    items: [['Order #1048', 'New order received'], ['Order #1047', 'Payment confirmed'], ['Order #1046', 'Ready for review']],
  },
  messages: { icon: '💬', label: 'Message notifications', title: 'Customer messages' },
};

const AdminHeaderDropdown = ({ type, onNavigate, user, activeTab = '', isFullscreen = false, onToggleFullscreen }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [sendingConversationId, setSendingConversationId] = useState('');
  const menuRef = useRef(null);
  const content = dropdownContent[type];
  const { notifications, markConversationAsRead } = useContext(NotificationContext);
  const messageNotifications = useMemo(() => notifications
    .filter((notification) => notification.type === 'message' && !notification.isRead && notification.conversationId)
    .map((notification) => ({
      conversationId: notification.conversationId,
      customerName: notification.title || 'Customer message',
      content: notification.message || '',
      createdAt: notification.createdAt,
    })), [notifications]);
  const { isDark, toggleTheme } = useTheme();
  const { language, setLanguage } = useLanguage();

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setIsOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, []);

  const openAdminChat = async () => {
    setIsOpen(false);
    onNavigate('admin-chat');
    if (type === 'messages') {
      try {
        await markConversationAsRead();
      } catch (error) {
        console.error('Could not mark message notifications as read:', error);
      }
    }
  };

  const sendInlineReply = async (event, conversationId) => {
    event.preventDefault();
    const contentToSend = replyDrafts[conversationId]?.trim();
    if (!contentToSend) return;

    setSendingConversationId(conversationId);
    try {
      await chatAPI.sendMessage(conversationId, { content: contentToSend });
      await markConversationAsRead(conversationId);
      setReplyDrafts((current) => ({ ...current, [conversationId]: '' }));
    } catch (error) {
      console.error('Inline admin reply failed:', error);
    } finally {
      setSendingConversationId('');
    }
  };

  const openConversation = async (conversationId) => {
    setIsOpen(false);
    try {
      await markConversationAsRead(conversationId);
    } catch (error) {
      console.error('Could not mark conversation notifications as read:', error);
    }
    onNavigate(`admin-chat-${conversationId}`);
  };

  if (type === 'more') {
    const navigateFromMenu = (tab) => {
      setIsOpen(false);
      onNavigate(tab);
    };

    return (
      <div ref={menuRef} className="relative">
        <button type="button" onClick={() => setIsOpen((open) => !open)} aria-label="Admin quick menu" aria-expanded={isOpen} aria-haspopup="menu" className="rounded-full p-2 text-slate-300 transition hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"><span className="text-xl leading-none" aria-hidden="true">⋮</span></button>
        {isOpen && <div role="menu" aria-label="Quick settings" className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-slate-700 bg-slate-800/95 py-1 shadow-2xl backdrop-blur-sm"><button type="button" role="menuitemcheckbox" aria-checked={isFullscreen} onClick={() => { setIsOpen(false); onToggleFullscreen?.(); }} className="w-full px-4 py-2.5 text-left text-sm text-slate-200 transition hover:bg-slate-700">{isFullscreen ? '⛶  Exit fullscreen' : '⛶  Fullscreen'}</button><div className="mx-3 border-t border-slate-700" />{user?.role === 'admin' && <><p className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Quick actions</p><button type="button" role="menuitem" onClick={() => navigateFromMenu('admin-dashboard')} className="w-full px-4 py-2.5 text-left text-sm text-slate-200 transition hover:bg-slate-700">Dashboard</button><button type="button" role="menuitem" onClick={() => navigateFromMenu('admin-orders')} className="w-full px-4 py-2.5 text-left text-sm text-slate-200 transition hover:bg-slate-700">Orders</button><button type="button" role="menuitem" onClick={() => navigateFromMenu('admin-challans')} className="w-full px-4 py-2.5 text-left text-sm text-slate-200 transition hover:bg-slate-700">Challan list</button><button type="button" role="menuitem" onClick={() => navigateFromMenu('admin-create-challan')} className="w-full px-4 py-2.5 text-left text-sm text-slate-200 transition hover:bg-slate-700">Create challan</button><button type="button" role="menuitem" onClick={() => navigateFromMenu('Product Add')} className="w-full px-4 py-2.5 text-left text-sm text-slate-200 transition hover:bg-slate-700">Add product</button><button type="button" role="menuitem" onClick={() => navigateFromMenu('CategoryAdd')} className="w-full px-4 py-2.5 text-left text-sm text-slate-200 transition hover:bg-slate-700">Manage categories</button><div className="mx-3 border-t border-slate-700" /></>}<div className="px-4 py-2.5"><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Language</p><div className="mt-2 grid grid-cols-2 gap-2"><button type="button" role="menuitemradio" aria-checked={language === 'en'} onClick={() => setLanguage('en')} className={`rounded-lg px-2 py-1.5 text-sm font-medium transition ${language === 'en' ? 'bg-orange-500 text-white' : 'bg-slate-700 text-slate-200 hover:bg-slate-600'}`}>English</button><button type="button" role="menuitemradio" aria-checked={language === 'bn'} onClick={() => setLanguage('bn')} className={`rounded-lg px-2 py-1.5 text-sm font-medium transition ${language === 'bn' ? 'bg-orange-500 text-white' : 'bg-slate-700 text-slate-200 hover:bg-slate-600'}`}>বাংলা</button></div></div><div className="mx-3 border-t border-slate-700" /><button type="button" role="menuitemcheckbox" aria-checked={isDark} onClick={toggleTheme} className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-sm text-slate-200 transition hover:bg-slate-700`}><span>{isDark ? 'Light mode' : 'Dark mode'}</span><span className={`h-5 w-9 rounded-full p-0.5 transition ${isDark ? 'bg-orange-500' : 'bg-slate-600'}`}><span className={`block h-4 w-4 rounded-full bg-white transition ${isDark ? 'translate-x-4' : ''}`} /></span></button></div>}
      </div>
    );
  }

  const unreadNotifications = notifications.filter((notification) => !notification.isRead);
  const badge = type === 'messages' ? messageNotifications.length : unreadNotifications.length;

  // Keep the header uncluttered: notification controls only exist while there
  // is unread data for their respective feed. The component stays mounted in
  // Header, so its initial fetch and socket listener can make it appear when
  // a new notification arrives.
  // The chat panel itself receives and refreshes new customer messages while
  // it is open, so a second header notification is unnecessary.
  if ((type === 'orders' && notifications.length === 0) || (type === 'messages' && (badge === 0 || activeTab.startsWith('admin-chat')))) return null;

  return (
    <div ref={menuRef} className="relative">
      <button type="button" onClick={() => setIsOpen((open) => !open)} aria-label={content.label} aria-expanded={isOpen} aria-haspopup="menu" className="relative rounded-full p-2 text-slate-300 transition hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"><span className="text-base" aria-hidden="true">{content.icon}</span>{badge > 0 ? <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-500 px-1 text-[9px] font-bold text-white">{badge}</span> : null}</button>
      {isOpen && (
        (
          <div role="menu" aria-label={content.label} className="absolute right-0 mt-3 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-3xl border border-white/25 bg-slate-900/65 shadow-[0_24px_70px_-20px_rgba(15,23,42,0.75)] backdrop-blur-2xl">
            <div className="border-b border-white/15 bg-white/10 px-5 py-4"><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange-300">Notification centre</p><p className="mt-1 text-sm font-semibold text-white">{content.title}</p></div>
            <div className="max-h-[min(65vh,28rem)] overflow-y-auto p-2">
              {type === 'messages' ? (messageNotifications.length ? messageNotifications.map((notification, index) => <div key={`${notification.conversationId}-${notification.createdAt}-${index}`} className="my-2"><FrostedNotificationCard icon={<span className="text-lg">💬</span>} source="AMARBAZAR · CUSTOMER MESSAGE" title={notification.customerName} message={notification.content} time={new Date(notification.createdAt).toLocaleTimeString()} onClick={() => openConversation(notification.conversationId)} /><form onSubmit={(event) => sendInlineReply(event, notification.conversationId)} className="ml-3 mt-2 flex gap-2"><input value={replyDrafts[notification.conversationId] || ''} onChange={(event) => setReplyDrafts((current) => ({ ...current, [notification.conversationId]: event.target.value }))} aria-label={`Reply to ${notification.customerName}`} placeholder="Write a reply..." className="min-w-0 flex-1 rounded-xl border border-white/20 bg-slate-950/35 px-3 py-2 text-xs text-white placeholder:text-slate-300/60 outline-none focus:border-orange-300/70" /><button type="submit" disabled={sendingConversationId === notification.conversationId} className="rounded-xl bg-orange-500 px-3 py-2 text-xs font-semibold text-white shadow-lg shadow-orange-950/25 transition hover:bg-orange-400 disabled:opacity-60">{sendingConversationId === notification.conversationId ? '...' : 'Reply'}</button></form></div>) : <p className="px-4 py-5 text-sm text-slate-300">No new customer messages</p>) : content.items.map(([heading, detail]) => <div key={heading} className="my-2"><FrostedNotificationCard icon={<span className="text-lg">{content.icon}</span>} source="AMARBAZAR · NOTIFICATION" title={heading} message={detail} /></div>)}
            </div>
            <button type="button" role="menuitem" onClick={type === 'messages' ? openAdminChat : () => { setIsOpen(false); onNavigate('admin-orders'); }} className="w-full border-t border-white/15 bg-white/5 px-5 py-3 text-left text-xs font-semibold text-orange-300 transition hover:bg-white/10">View all</button>
          </div>
        )
      )}
    </div>
  );
};

export default AdminHeaderDropdown;
