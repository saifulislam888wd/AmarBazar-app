import { useEffect, useRef, useState, useCallback } from 'react';
import { chatAPI } from '../services/apiService';
import { getSocket } from '../services/socket';
import { useAuth } from '../hooks/useAuth';
import FrostedNotificationCard from './FrostedNotificationCard';

const CustomerMessageNotifications = ({ activeTab = '' }) => {
  const { user } = useAuth();
  const userId = user?._id || user?.id;
  const userRole = user?.role;
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [sendingConversationId, setSendingConversationId] = useState('');
  const menuRef = useRef(null);

  const loadNotifications = useCallback(async () => {
    if (!userId || userRole !== 'customer') return;
    try {
      const { data } = await chatAPI.getCustomerNotifications();
      const nextNotifications = data?.notifications || [];
      setNotifications(nextNotifications);
      window.dispatchEvent(new CustomEvent('customer-support-notifications', {
        detail: nextNotifications,
      }));
    } catch (error) {
      console.error('Customer message notifications failed:', error);
    }
  }, [userId, userRole]);

  useEffect(() => {
    if (!userId || user.role !== 'customer') return undefined;

    const initialLoadTimer = window.setTimeout(loadNotifications, 0);
    const socket = getSocket();
    const pollingId = window.setInterval(() => {
      if (!socket.connected) loadNotifications();
    }, 60000);
    const joinCustomerNotificationRoom = () => socket.emit('join-user-notifications', userId);
    const handleCustomerMessageNotification = () => loadNotifications();
    const handleNotificationUpdate = (event) => {
      setNotifications(event.detail || []);
    };

    joinCustomerNotificationRoom();
    socket.on('connect', joinCustomerNotificationRoom);
    socket.on('customer-message-notification', handleCustomerMessageNotification);
    window.addEventListener('customer-support-notifications', handleNotificationUpdate);

    return () => {
      window.clearTimeout(initialLoadTimer);
      window.clearInterval(pollingId);
      socket.off('connect', joinCustomerNotificationRoom);
      socket.off('customer-message-notification', handleCustomerMessageNotification);
      window.removeEventListener('customer-support-notifications', handleNotificationUpdate);
    };
  }, [userId, user?.role, loadNotifications]);

  useEffect(() => {
    const closeMenu = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setIsOpen(false);
    };
    document.addEventListener('mousedown', closeMenu);
    return () => document.removeEventListener('mousedown', closeMenu);
  }, []);

  const openSupport = async () => {
    setIsOpen(false);
    window.dispatchEvent(new Event('open-customer-support-widget'));
    try {
      await chatAPI.markCustomerNotificationsRead();
      setNotifications([]);
      window.dispatchEvent(new CustomEvent('customer-support-notifications', { detail: [] }));
    } catch (error) {
      console.error('Could not mark customer message notifications as read:', error);
    }
  };

  const sendInlineReply = async (event, conversationId) => {
    event.preventDefault();
    const content = replyDrafts[conversationId]?.trim();
    if (!content) return;

    setSendingConversationId(conversationId);
    try {
      await chatAPI.sendMessage(conversationId, { content });
      await chatAPI.markCustomerNotificationsRead(conversationId);
      setReplyDrafts((current) => ({ ...current, [conversationId]: '' }));
      setNotifications((current) => current.filter((item) => item.conversationId !== conversationId));
      window.dispatchEvent(new CustomEvent('customer-support-notifications', {
        detail: notifications.filter((item) => item.conversationId !== conversationId),
      }));
    } catch (error) {
      console.error('Customer inline reply failed:', error);
    } finally {
      setSendingConversationId('');
    }
  };

  if (notifications.length === 0 || activeTab === 'customer-support') return null;

  return (
    <div ref={menuRef} className="relative">
      <button 
        type="button" 
        onClick={() => setIsOpen((open) => !open)} 
        aria-label="New support messages" 
        aria-expanded={isOpen} 
        aria-haspopup="menu" 
        className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-300 transition hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
      >
        <span className="text-xl" aria-hidden="true">💬</span>
        <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-500 px-1 text-[9px] font-bold text-white">
          {notifications.length}
        </span>
      </button>

      {isOpen && (
        <div 
          role="menu" 
          aria-label="New support messages" 
          className="absolute right-0 mt-3 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-3xl border border-white/25 bg-slate-900/65 shadow-[0_24px_70px_-20px_rgba(15,23,42,0.75)] backdrop-blur-2xl"
        >
          <p className="border-b border-white/15 bg-white/10 px-5 py-4 text-sm font-semibold text-white">
            <span className="block text-[10px] uppercase tracking-[0.2em] text-orange-300">Notification centre</span>
            <span className="mt-1 block">New support messages</span>
          </p>

          <div className="max-h-[min(65vh,28rem)] overflow-y-auto p-2">
          {notifications.map((notification, index) => {
            const uniqueKey = notification._id || `${notification.conversationId}-${notification.createdAt}-${index}`;
            
            return (
              <div key={uniqueKey} className="my-2">
                <FrostedNotificationCard
                  icon={<span className="text-lg">💬</span>}
                  source="AMARBAZAR · TEXT MESSAGE"
                  title="Customer support"
                  message={notification.content}
                  time={new Date(notification.createdAt).toLocaleTimeString()}
                  onClick={openSupport}
                />

                <form onSubmit={(event) => sendInlineReply(event, notification.conversationId)} className="mt-3 flex gap-2">
                  <input 
                    value={replyDrafts[notification.conversationId] || ''} 
                    onChange={(event) => setReplyDrafts((current) => ({ ...current, [notification.conversationId]: event.target.value }))} 
                    aria-label="Reply to support message" 
                    placeholder="উত্তর লিখুন..." 
                    className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/20 px-3 py-2 text-xs text-white placeholder:text-slate-300/60 outline-none focus:border-orange-300/70" 
                  />
                  <button 
                    type="submit" 
                    disabled={sendingConversationId === notification.conversationId} 
                    className="rounded-xl bg-orange-500 px-3 py-2 text-xs font-semibold text-white shadow-lg shadow-orange-950/25 transition hover:bg-orange-400 disabled:opacity-60"
                  >
                    {sendingConversationId === notification.conversationId ? '...' : 'রিপ্লাই'}
                  </button>
                </form>
              </div>
            );
          })}
          </div>

          <button 
            type="button" 
            role="menuitem" 
            onClick={openSupport} 
            className="w-full border-t border-white/15 bg-white/5 px-5 py-3 text-left text-xs font-semibold text-orange-300 transition hover:bg-white/10"
          >
            Open support chat
          </button>
        </div>
      )}
    </div>
  );
};

export default CustomerMessageNotifications;
