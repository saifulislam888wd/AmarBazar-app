import { createContext, useState, useEffect, useCallback, useRef } from 'react';
import { getSocket } from '../services/socket';
import { useAuth } from './AuthContext';
import { chatAPI, orderAPI, managementAPI } from '../services/apiService';

export const NotificationContext = createContext();

const notificationStorageKey = (userId) => `amarbazar-admin-notifications:${userId}`;
const dismissedStorageKey = (userId) => `amarbazar-admin-dismissed-notifications:${userId}`;

const getOrderNotification = (order) => {
  const id = String(order?._id || order?.id || order?.order?._id || order?.order?.id || '');
  if (!id) return null;
  const details = order?.order || order;
  const orderNumber = details.order_number || details.orderNumber || id.slice(-6).toUpperCase();
  const customer = details.user?.name || details.shipping_name || details.shippingAddress?.name || 'Customer';
  const total = Number(details.total ?? details.grandTotal ?? 0);
  return {
    _id: `order-${id}`,
    type: 'order',
    orderId: id,
    title: 'New order received',
    message: `${orderNumber} · ${customer}${total ? ` · ৳${total.toLocaleString()}` : ''}`,
    createdAt: details.created_at || details.createdAt || new Date().toISOString(),
  };
};

const getMessageNotification = (message) => ({
  _id: `message-${message._id}`,
  type: 'message',
  conversationId: message.conversationId,
  title: message.customerName || 'Customer message',
  message: message.content,
  createdAt: message.createdAt || new Date().toISOString(),
});

const getProductReviewNotification = (review) => ({
  _id: `product-review-${review.reviewId || review._id}`,
  type: 'product-review',
  productId: review.productId,
  reviewId: review.reviewId,
  customerName: review.customerName || 'Customer',
  comment: review.comment || '',
  title: review.productName || 'Product review',
  message: `${review.customerName || 'Customer'} · ${review.comment || ''}`,
  createdAt: review.createdAt || new Date().toISOString(),
});

const getProductStockNotification = (stockNotice) => ({
  _id: `product-stock-${stockNotice._id}`,
  type: 'product-stock',
  productId: stockNotice.productId,
  title: 'Product out of stock',
  message: `${stockNotice.productName || 'Product'} stock has reached zero.`,
  createdAt: stockNotice.createdAt || new Date().toISOString(),
});

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);
  const [toast, setToast] = useState(null);
  const { user } = useAuth();
  const timerRef = useRef(null);
  const knownIdsRef = useRef(new Set());
  const storageKey = user?._id || user?.id ? notificationStorageKey(user._id || user.id) : '';
  const dismissedKey = user?._id || user?.id ? dismissedStorageKey(user._id || user.id) : '';

  const saveNotifications = useCallback((items) => {
    setNotifications(items);
    if (storageKey && typeof window !== 'undefined') {
      window.localStorage.setItem(storageKey, JSON.stringify(items));
    }
  }, [storageKey]);

  const showToast = useCallback((notification) => {
    setToast(notification);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setToast(null), 2000);
  }, []);

  const addNotification = useCallback((notification, shouldToast = true) => {
    if (!notification?._id || knownIdsRef.current.has(notification._id)) return;
    knownIdsRef.current.add(notification._id);
    const normalizedNotification = { ...notification, isRead: false };
    setNotifications((current) => {
      const next = [normalizedNotification, ...current].slice(0, 100);
      if (storageKey && typeof window !== 'undefined') {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      }
      return next;
    });
    if (shouldToast) showToast(normalizedNotification);
  }, [showToast, storageKey]);

  const loadAdminMessages = useCallback(async (shouldToast = false) => {
    try {
      const { data } = await chatAPI.getAdminNotifications();
      (data?.notifications || []).forEach((message) => {
        addNotification(getMessageNotification(message), shouldToast);
      });
    } catch (error) {
      console.error('Admin message notifications failed:', error);
    }
  }, [addNotification]);

  const loadAdminOrders = useCallback(async (shouldToast = false) => {
    try {
      const { data } = await orderAPI.getAllForAdmin();
      (Array.isArray(data) ? data : [])
        .filter((order) => order.orderType !== 'challan' && ['Pending', 'New'].includes(order.orderStatus))
        .forEach((order) => addNotification(getOrderNotification(order), shouldToast));
    } catch (error) {
      console.error('Admin order notifications failed:', error);
    }
  }, [addNotification]);

  const loadProductReviewNotifications = useCallback(async (shouldToast = false) => {
    try {
      const { data } = await managementAPI.getProductReviewNotifications();
      (data?.data || []).forEach((review) => addNotification(getProductReviewNotification(review), shouldToast));
    } catch (error) {
      console.error('Product review notifications failed:', error);
    }
  }, [addNotification]);

  const loadProductStockNotifications = useCallback(async (shouldToast = false) => {
    try {
      const { data } = await managementAPI.getProductStockNotifications();
      (data?.data || []).forEach((notice) => addNotification(getProductStockNotification(notice), shouldToast));
    } catch (error) {
      console.error('Product stock notifications failed:', error);
    }
  }, [addNotification]);

  useEffect(() => {
    if (user?.role !== 'admin' || !storageKey) {
      knownIdsRef.current = new Set();
      setNotifications([]);
      setToast(null);
      return undefined;
    }

    let storedNotifications = [];
    let dismissedIds = [];
    try {
      storedNotifications = JSON.parse(window.localStorage.getItem(storageKey) || '[]');
      if (!Array.isArray(storedNotifications)) storedNotifications = [];
    } catch {
      storedNotifications = [];
    }
    try {
      dismissedIds = JSON.parse(window.localStorage.getItem(dismissedKey) || '[]');
      if (!Array.isArray(dismissedIds)) dismissedIds = [];
    } catch {
      dismissedIds = [];
    }
    const dismissedSet = new Set(dismissedIds);
    storedNotifications = storedNotifications.filter((item) => !dismissedSet.has(item._id));
    knownIdsRef.current = new Set([...dismissedIds, ...storedNotifications.map((item) => item._id)]);
    setNotifications(storedNotifications);

    const socket = getSocket();
    const joinAdminRoom = () => socket.emit('join-admin-notifications');
    const handleOrder = (payload) => {
      const notification = getOrderNotification(payload);
      if (notification) addNotification(notification);
    };
    const handleMessage = () => loadAdminMessages(true);

    joinAdminRoom();
    socket.on('connect', joinAdminRoom);
    socket.on('order-created', handleOrder);
    socket.on('new_order_notification', handleOrder);
    socket.on('admin-message-notification', handleMessage);
    loadAdminMessages(false);
    loadAdminOrders(false);
    loadProductReviewNotifications(false);
    loadProductStockNotifications(false);
    const refreshTimer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      if (!socket.connected) {
        loadAdminOrders(true);
        loadAdminMessages(true);
      }
      loadProductReviewNotifications(true);
      loadProductStockNotifications(true);
    }, 60000);

    return () => {
      window.clearInterval(refreshTimer);
      socket.off('connect', joinAdminRoom);
      socket.off('order-created', handleOrder);
      socket.off('new_order_notification', handleOrder);
      socket.off('admin-message-notification', handleMessage);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [user?.role, storageKey, dismissedKey, addNotification, loadAdminMessages, loadAdminOrders, loadProductReviewNotifications, loadProductStockNotifications]);

  const markAsRead = useCallback(async (notificationId) => {
    const notification = notifications.find((item) => item._id === notificationId);
    if (!notification) return;
    if (notification?.type === 'message' && notification.conversationId) {
      try {
        await chatAPI.markAdminNotificationsRead(notification.conversationId);
      } catch (error) {
        console.error('Failed to mark message notification as read:', error);
      }
    }

    const idsToDismiss = notification.type === 'message'
      ? notifications.filter((item) => item.type === 'message' && item.conversationId === notification.conversationId).map((item) => item._id)
      : [notificationId];
    idsToDismiss.forEach((id) => knownIdsRef.current.add(id));
    const existingDismissed = (() => {
      try { return JSON.parse(window.localStorage.getItem(dismissedKey) || '[]'); } catch { return []; }
    })();
    const dismissed = [...new Set([...(Array.isArray(existingDismissed) ? existingDismissed : []), ...idsToDismiss])];
    if (dismissedKey) window.localStorage.setItem(dismissedKey, JSON.stringify(dismissed));
    saveNotifications(notifications.filter((item) => !idsToDismiss.includes(item._id)));
  }, [dismissedKey, notifications, saveNotifications]);

  const markConversationAsRead = useCallback(async (conversationId = null) => {
    try {
      await chatAPI.markAdminNotificationsRead(conversationId);
      const next = notifications.map((item) => item.type === 'message' && (!conversationId || item.conversationId === conversationId)
        ? { ...item, isRead: true }
        : item);
      saveNotifications(next);
    } catch (error) {
      console.error('Failed to mark message notifications as read:', error);
    }
  }, [notifications, saveNotifications]);

  const dismissNotification = useCallback(async (notificationId) => {
    const notification = notifications.find((item) => item._id === notificationId);
    if (!notification) return;
    if (notification.type === 'message' && notification.conversationId) {
      try {
        await chatAPI.markAdminNotificationsRead(notification.conversationId);
      } catch (error) {
        console.error('Failed to dismiss message notification:', error);
      }
    }
    const idsToDismiss = notification.type === 'message'
      ? notifications.filter((item) => item.type === 'message' && item.conversationId === notification.conversationId).map((item) => item._id)
      : [notificationId];
    idsToDismiss.forEach((id) => knownIdsRef.current.add(id));
    const existingDismissed = (() => {
      try { return JSON.parse(window.localStorage.getItem(dismissedKey) || '[]'); } catch { return []; }
    })();
    const dismissed = [...new Set([...(Array.isArray(existingDismissed) ? existingDismissed : []), ...idsToDismiss])];
    if (dismissedKey) window.localStorage.setItem(dismissedKey, JSON.stringify(dismissed));
    saveNotifications(notifications.filter((item) => !idsToDismiss.includes(item._id)));
  }, [dismissedKey, notifications, saveNotifications]);

  const dismissAllNotifications = useCallback(async () => {
    if (notifications.some((item) => item.type === 'message')) {
      try {
        await chatAPI.markAdminNotificationsRead();
      } catch (error) {
        console.error('Failed to mark all message notifications as read:', error);
      }
    }
    const idsToDismiss = notifications.map((item) => item._id);
    idsToDismiss.forEach((id) => knownIdsRef.current.add(id));
    let existingDismissed = [];
    try {
      existingDismissed = JSON.parse(window.localStorage.getItem(dismissedKey) || '[]');
    } catch {
      existingDismissed = [];
    }
    const dismissed = [...new Set([...(Array.isArray(existingDismissed) ? existingDismissed : []), ...idsToDismiss])];
    if (dismissedKey) window.localStorage.setItem(dismissedKey, JSON.stringify(dismissed));
    saveNotifications([]);
  }, [dismissedKey, notifications, saveNotifications]);

  return (
    <NotificationContext.Provider value={{ notifications, markAsRead, markConversationAsRead, dismissNotification, dismissAllNotifications }}>
      {children}
      {toast && user?.role === 'admin' && (
        <div className="fixed right-4 top-4 z-[120] w-[min(22rem,calc(100vw-2rem))] animate-in slide-in-from-top-2 fade-in duration-200" role="status" aria-live="polite">
          <div className="rounded-2xl border border-white/30 bg-slate-900/90 p-4 text-white shadow-2xl backdrop-blur-xl">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-orange-300">{toast.type === 'message' ? 'New customer message' : toast.type === 'product-review' ? 'New product review' : toast.type === 'product-stock' ? 'Product out of stock' : 'New order'}</p>
            <p className="mt-1 truncate text-sm font-semibold">{toast.title}</p>
            <p className="mt-1 line-clamp-2 text-xs text-slate-200">{toast.message}</p>
          </div>
        </div>
      )}
    </NotificationContext.Provider>
  );
};
