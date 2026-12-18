import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { Pencil, Send, Trash2, X, Share2, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { chatAPI } from '../../services/apiService';
import { getSocket } from '../../services/socket';

const AdminChatPanel = ({ initialConversationId = '', isActive = true }) => {
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState('');
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [forwardingMessage, setForwardingMessage] = useState(null);
  const [selectedMessageIndex, setSelectedMessageIndex] = useState(null);
  const [editingMessage, setEditingMessage] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  
  // à¦®à§‹à¦¬à¦¾à¦‡à¦² à¦¸à§à¦•à§à¦°à¦¿à¦¨à§‡à¦° à¦œà¦¨à§à¦¯ à¦šà§à¦¯à¦¾à¦Ÿ à¦“à¦ªà§‡à¦¨ à¦†à¦›à§‡ à¦•à¦¿ à¦¨à¦¾ à¦¤à¦¾ à¦Ÿà§à¦°à§à¦¯à¦¾à¦• à¦•à¦°à¦¾à¦° à¦¸à§à¦Ÿà§‡à¦Ÿ
  const [isMobileChatOpen, setIsMobileChatOpen] = useState(false);
  
  const messagesEndRef = useRef(null);
  const lastUpdatedAtRef = useRef('');
  const draftTextareaRef = useRef(null);
  const editTextareaRef = useRef(null);

  const fetchConversations = useCallback(async (preferredConversationId = '', { silent = false } = {}) => {
    setChatError('');
    if (!silent) setIsLoading(true);
    try {
      const { data } = await chatAPI.getAll();
      setConversations(data || []);
      if (data?.length) {
        setActiveConversationId((currentActiveId) => {
          const targetId = preferredConversationId || currentActiveId;
          const currentConversation = targetId
            ? data.find((conv) => conv._id === targetId)
            : data[0];

          if (currentConversation) {
            lastUpdatedAtRef.current = currentConversation.updatedAt || '';
            setMessages(currentConversation.messages || []);
            return currentConversation._id;
          }
          return currentActiveId;
        });
      } else {
        setActiveConversationId('');
        setMessages([]);
      }
    } catch (error) {
      console.error('Admin chat load failed:', error);
      setChatError(error.response?.data?.message || 'à¦šà§à¦¯à¦¾à¦Ÿ à¦²à§‹à¦¡ à¦•à¦°à¦¾ à¦¯à¦¾à§Ÿà¦¨à¦¿à¥¤');
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isActive) return undefined;
    const timer = window.setTimeout(() => fetchConversations(initialConversationId), 0);
    return () => window.clearTimeout(timer);
  }, [isActive, initialConversationId, fetchConversations]);

  useEffect(() => {
    if (!isActive || !activeConversationId) return undefined;

    const refreshActiveConversation = async (initial = false) => {
      const socket = getSocket();
      if (!initial && socket.connected) return;
      try {
        const { data } = await chatAPI.getById(activeConversationId, lastUpdatedAtRef.current);
        if (data.unchanged) return;
        lastUpdatedAtRef.current = data.updatedAt || '';
        setConversations((current) => current.map((conversation) => (
          conversation._id === data._id ? data : conversation
        )));
        setMessages(data.messages || []);
      } catch (error) {
        console.error('Admin chat refresh failed:', error);
        setChatError(error.response?.data?.message || 'à¦¨à¦¤à§à¦¨ à¦¬à¦¾à¦°à§à¦¤à¦¾ à¦²à§‹à¦¡ à¦•à¦°à¦¾ à¦¯à¦¾à§Ÿà¦¨à¦¿à¥¤');
      }
    };
    refreshActiveConversation(true);
    const pollingId = window.setInterval(refreshActiveConversation, 60000);

    return () => window.clearInterval(pollingId);
  }, [isActive, activeConversationId]);

  useEffect(() => {
    if (!isActive) return undefined;
    const socket = getSocket();
    const pollingId = window.setInterval(() => {
      if (!socket.connected) fetchConversations(activeConversationId, { silent: true });
    }, 60000);

    return () => window.clearInterval(pollingId);
  }, [isActive, activeConversationId, fetchConversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!editingMessage) return;
    const frame = window.requestAnimationFrame(() => {
      const textarea = editTextareaRef.current;
      if (textarea) { 
        textarea.style.height = 'auto'; 
        textarea.style.height = `${textarea.scrollHeight}px`; 
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [editingMessage]);

  useEffect(() => {
    if (!activeConversationId) return undefined;

    const socket = getSocket();
    const handleConversationUpdate = (updatedConversation) => {
      setConversations((current) => {
        const exists = current.some((conv) => conv._id === updatedConversation._id);
        return exists
          ? current.map((conv) => conv._id === updatedConversation._id ? updatedConversation : conv)
          : [updatedConversation, ...current];
      });

      if (updatedConversation._id === activeConversationId) {
        lastUpdatedAtRef.current = updatedConversation.updatedAt || '';
        setMessages(updatedConversation.messages || []);
        const latestMessage = updatedConversation.messages?.[updatedConversation.messages.length - 1];
        if (latestMessage?.senderRole === 'customer' && !latestMessage.readByAdmin) {
          chatAPI.markAdminNotificationsRead(updatedConversation._id).catch((error) => 
            console.error('Could not mark chat as read:', error)
          );
        }
      }
    };

    socket.emit('join-conversation', activeConversationId);
    socket.on('conversation-updated', handleConversationUpdate);

    const handleAdminMessageNotification = () => {
      fetchConversations(activeConversationId);
    };
    
    socket.on('admin-message-notification', handleAdminMessageNotification);
    
    return () => {
      socket.off('conversation-updated', handleConversationUpdate);
      socket.off('admin-message-notification', handleAdminMessageNotification);
    };
  }, [activeConversationId, fetchConversations]);

  const activeConversation = useMemo(() => {
    return conversations.find((conversation) => conversation._id === activeConversationId) || null;
  }, [activeConversationId, conversations]);

  const selectConversation = (conversation) => {
    setActiveConversationId(conversation._id);
    lastUpdatedAtRef.current = conversation.updatedAt || '';
    setMessages([]);
    setSelectedMessageIndex(null);
    setEditingMessage(null);
    setForwardingMessage(null);
    setIsMobileChatOpen(true);
    chatAPI.markAdminNotificationsRead(conversation._id).catch((error) => 
      console.error('Could not mark chat as read:', error)
    );
  };

  const handleSend = async (event) => {
    event.preventDefault();
    if (!draft.trim() || !activeConversationId) return;

    try {
      const { data } = await chatAPI.sendMessage(activeConversationId, { content: draft.trim() });
      setConversations((prev) => prev.map((conv) => conv._id === data._id ? data : conv));
      setMessages(data.messages || []);
      setDraft('');
      setChatError('');
      if (draftTextareaRef.current) draftTextareaRef.current.style.height = 'auto';
    } catch (error) {
      console.error('Admin message send failed:', error);
      setChatError(error.response?.data?.message || 'à¦¬à¦¾à¦°à§à¦¤à¦¾ à¦ªà¦¾à¦ à¦¾à¦¨à§‹ à¦¯à¦¾à§Ÿà¦¨à¦¿à¥¤');
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSend(event);
    }
  };

  const handleDeleteMessage = async (messageIndex) => {
    if (!activeConversationId || !window.confirm('Delete this message?')) return;

    try {
      const { data } = await chatAPI.deleteMessage(activeConversationId, messageIndex);
      setConversations((previous) => previous.map((conv) => conv._id === data._id ? data : conv));
      setMessages(data.messages || []);
      setSelectedMessageIndex(null);
    } catch (error) {
      alert(error.response?.data?.message || 'Could not delete the message.');
    }
  };

  const handleUpdateMessage = async () => {
    if (!editingMessage || !activeConversationId || !editingMessage.content.trim()) return;
    try {
      const { data } = await chatAPI.updateMessage(activeConversationId, editingMessage.index, { content: editingMessage.content.trim() });
      setConversations((previous) => previous.map((conv) => conv._id === data._id ? data : conv));
      setMessages(data.messages || []);
      setEditingMessage(null);
    } catch (error) {
      alert(error.response?.data?.message || 'Could not edit the message.');
    }
  };

  const handleForwardMessage = async (targetConversationId) => {
    if (!forwardingMessage || !activeConversationId) return;

    try {
      await chatAPI.forwardMessage(activeConversationId, forwardingMessage.index, targetConversationId);
      setForwardingMessage(null);
      await fetchConversations(activeConversationId);
    } catch (error) {
      alert(error.response?.data?.message || 'Could not forward the message.');
    }
  };

  const autoResize = (event) => {
    event.currentTarget.style.height = 'auto';
    event.currentTarget.style.height = `${event.currentTarget.scrollHeight}px`;
  };

  return (
    <>
    {chatError && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{chatError}</div>}
    <div className="grid gap-4 lg:grid-cols-[320px_1fr] h-[calc(90vh-theme(spacing.24))] min-h-[400px]">
      {/* Conversation Sidebar */}
      <div className={`rounded-3xl border border-slate-200 bg-white shadow-sm flex flex-col h-full overflow-hidden ${isMobileChatOpen ? 'hidden lg:flex' : 'flex'}`}>
        <div className="border-b border-slate-100 p-4 flex-shrink-0">
          <h2 className="text-xl font-bold text-slate-800">à¦¸à¦•à¦² à¦•à¦¾à¦¸à§à¦Ÿà¦®à¦¾à¦°à§‡à¦° à¦šà§à¦¯à¦¾à¦Ÿ</h2>
          <p className="text-sm text-slate-500">à¦šà§à¦¯à¦¾à¦Ÿ à¦¦à§‡à¦–à¦¤à§‡ à¦•à¦¾à¦¸à§à¦Ÿà¦®à¦¾à¦°à§‡ à¦•à§à¦²à¦¿à¦• à¦•à¦°à§à¦¨</p>
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          {isLoading ? (
            <p className="text-sm text-slate-500 p-2">à¦²à§‹à¦¡ à¦¹à¦šà§à¦›à§‡...</p>
          ) : conversations.length === 0 ? (
            <p className="text-sm text-slate-500 p-2">à¦•à§‹à¦¨à§‹ à¦•à¦¾à¦¸à§à¦Ÿà¦®à¦¾à¦° à¦šà§à¦¯à¦¾à¦Ÿ à¦¨à§‡à¦‡</p>
          ) : (
            conversations.map((conversation) => {
              const customerName = conversation.customer?.name || 'Unknown';
              const lastMessage = conversation.lastMessage?.content || 'No messages yet';
              const avatarLetter = customerName.charAt(0).toUpperCase();

              return (
                <button
                  key={conversation._id}
                  type="button"
                  onClick={() => selectConversation(conversation)}
                  className={`mb-2 w-full rounded-2xl border p-3 text-left transition flex items-center gap-3 ${
                    activeConversationId === conversation._id 
                      ? 'border-orange-400 bg-orange-50' 
                      : 'border-slate-200 bg-white hover:border-orange-300'
                  }`}
                >
                  <div className="h-10 w-10 flex-shrink-0 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center font-bold text-sm shadow-inner">
                    {avatarLetter}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-800 truncate">{customerName}</p>
                    <p className="mt-0.5 truncate text-sm text-slate-500">{lastMessage}</p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Main Chat Window */}
      <div className={`rounded-3xl border border-slate-200 bg-white shadow-sm flex flex-col h-full overflow-hidden ${!isMobileChatOpen ? 'hidden lg:flex' : 'flex'}`}>
        {/* Active Chat Header */}
        <div className="border-b border-slate-100 p-4 flex items-center gap-3 flex-shrink-0 bg-white">
          <button 
            type="button" 
            onClick={() => setIsMobileChatOpen(false)} 
            className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Back to list"
          >
            <ArrowLeft size={20} />
          </button>

          {activeConversation ? (
            <>
              <div className="h-11 w-11 flex-shrink-0 rounded-full bg-orange-500 text-white flex items-center justify-center font-bold text-base shadow-sm">
                {(activeConversation.customer?.name || 'C').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg md:text-xl font-bold text-slate-800 truncate">
                  {activeConversation.customer?.name || 'à¦•à¦¾à¦¸à§à¦Ÿà¦®à¦¾à¦°'}
                </h2>
                <p className="text-xs md:text-sm text-slate-500 truncate">{activeConversation.customer?.email || 'à¦šà§à¦¯à¦¾à¦Ÿà§‡à¦° à¦¤à¦¥à§à¦¯'}</p>
              </div>
            </>
          ) : (
            <div>
              <h2 className="text-xl font-bold text-slate-800">à¦•à¦¾à¦¸à§à¦Ÿà¦®à¦¾à¦° à¦¸à¦¿à¦²à§‡à¦•à§à¦Ÿ à¦•à¦°à§à¦¨</h2>
              <p className="text-sm text-slate-500">à¦šà§à¦¯à¦¾à¦Ÿà§‡à¦° à¦¤à¦¥à§à¦¯</p>
            </div>
          )}
        </div>

        {/* Message Section (Occupies all available height between header and input box) */}
        <div className="flex-1 overflow-y-auto bg-slate-50 p-4 min-h-0">
          {messages.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">à¦à¦‡ à¦•à¦¾à¦¸à§à¦Ÿà¦®à¦¾à¦°à§‡à¦° à¦¸à¦¾à¦¥à§‡ à¦à¦–à¦¨à§‹ à¦•à§‹à¦¨à§‹ à¦¬à¦¾à¦°à§à¦¤à¦¾ à¦¨à§‡à¦‡</div>
          ) : (
            messages.map((message, index) => {
              const isMine = String(message.sender) === String(user?._id || user?.id);
              const isSelected = selectedMessageIndex === index;
              return (
                <div key={`${message.createdAt || index}`} className={`flex ${isSelected ? 'mb-8' : 'mb-3'} ${isMine ? 'justify-end' : 'justify-start'}`}>
                  <div 
                    onClick={() => setSelectedMessageIndex((current) => current === index ? null : index)} 
                    className={`relative max-w-[85%] md:max-w-[80%] rounded-2xl px-3 py-2 shadow-sm cursor-pointer ${
                      isMine ? 'bg-slate-900 text-white' : 'bg-white text-slate-700'
                    }`}
                  >
                    <p className="text-xs font-semibold opacity-80">{message.senderName || (isMine ? 'à¦†à¦ªà¦¨à¦¿' : 'à¦•à¦¾à¦¸à§à¦Ÿà¦®à¦¾à¦°')}</p>
                    
                    {editingMessage?.index === index ? (
                      <div className="mt-1 flex items-end gap-2">
                        <textarea 
                          ref={editTextareaRef} 
                          autoFocus 
                          value={editingMessage.content} 
                          onClick={(event) => event.stopPropagation()} 
                          onInput={autoResize} 
                          onChange={(event) => setEditingMessage((current) => ({ ...current, content: event.target.value }))} 
                          className="min-w-0 flex-1 resize-none overflow-hidden rounded-lg border border-slate-500 bg-slate-800 p-2 text-sm text-white outline-none" 
                          rows="2" 
                        />
                        <button 
                          type="button" 
                          onClick={(event) => { event.stopPropagation(); handleUpdateMessage(); }} 
                          className="rounded-lg bg-orange-500 p-2 text-white hover:bg-orange-600" 
                          aria-label="Save edited message"
                        >
                          <Send size={16} />
                        </button>
                      </div>
                    ) : (
                      <p className="mt-1 text-sm leading-6 break-words">{message.content}</p>
                    )}

                    {isSelected && (
                      <p className={`absolute -bottom-5 whitespace-nowrap text-[11px] text-slate-400 ${isMine ? 'right-0' : 'left-0'}`}>
                        {new Date(message.createdAt).toLocaleString('bn-BD')}
                      </p>
                    )}

                    {isSelected && (
                      <div className={`absolute top-1 flex gap-1 ${isMine ? '-left-24' : '-right-24'}`}>
                        {isMine && editingMessage?.index !== index && (
                          <button 
                            type="button" 
                            onClick={(event) => { event.stopPropagation(); setEditingMessage({ index, content: message.content }); }} 
                            className="rounded p-1 bg-white shadow text-slate-600 hover:bg-slate-100 hover:text-slate-900" 
                            aria-label="Edit message"
                          >
                            <Pencil size={14} />
                          </button>
                        )}
                        {editingMessage?.index === index && (
                          <button 
                            type="button" 
                            onClick={(event) => { event.stopPropagation(); setEditingMessage(null); }} 
                            className="rounded p-1 bg-white shadow text-slate-600 hover:bg-slate-100"
                          >
                            <X size={15} />
                          </button>
                        )}
                        <button 
                          type="button" 
                          onClick={(event) => { event.stopPropagation(); setForwardingMessage({ index, content: message.content }); }} 
                          className="rounded p-1 bg-white shadow text-slate-600 hover:bg-orange-100 hover:text-orange-600" 
                          aria-label="Forward message"
                        >
                          <Share2 size={14} />
                        </button>
                        {isMine && (
                          <button 
                            type="button" 
                            onClick={(event) => { event.stopPropagation(); handleDeleteMessage(index); }} 
                            className="rounded p-1 bg-white shadow text-slate-600 hover:bg-red-100 hover:text-red-600" 
                            aria-label="Delete message"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input & Footer Area */}
        <div className="flex-shrink-0 bg-white">
          <form onSubmit={handleSend} className="border-t border-slate-100 p-3 md:p-4">
            <div className="flex items-end gap-2">
              <textarea
                ref={draftTextareaRef}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onInput={autoResize}
                onKeyDown={handleKeyDown}
                rows={1}
                className="min-w-0 flex-1 resize-none overflow-hidden rounded-2xl border border-slate-200 p-3 text-sm outline-none focus:border-orange-400 max-h-32"
                placeholder="à¦…à§à¦¯à¦¾à¦¡à¦®à¦¿à¦¨à§‡à¦° à¦‰à¦¤à§à¦¤à¦° à¦²à¦¿à¦–à§à¦¨..."
              />
              <button
                type="submit"
                className="flex-shrink-0 h-11 px-4 rounded-2xl bg-orange-500 text-lg font-semibold text-white hover:bg-orange-600 flex items-center justify-center gap-1.5 transition"
                aria-label="Send message"
              >
                <Send size={16} />
              </button>
            </div>
          </form>

          {forwardingMessage && (
            <div className="border-t border-slate-100 bg-orange-50 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-800">Forward message</p>
                  <p className="mt-1 max-w-xl truncate text-xs text-slate-500">{forwardingMessage.content}</p>
                </div>
                <button type="button" onClick={() => setForwardingMessage(null)} className="text-xs font-semibold text-slate-500 hover:text-slate-800">Cancel</button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {conversations
                  .filter((conv) => conv._id !== activeConversationId)
                  .map((conv) => (
                    <button 
                      key={conv._id} 
                      type="button" 
                      onClick={() => handleForwardMessage(conv._id)} 
                      className="rounded-full border border-orange-300 bg-white px-3 py-1.5 text-xs font-semibold text-orange-700 hover:bg-orange-100"
                    >
                      {conv.customer?.name || 'Customer'}
                    </button>
                  ))}
                {conversations.length < 2 && <p className="text-xs text-slate-500">Another customer conversation is needed to forward this message.</p>}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
    </>
  );
};

export default AdminChatPanel;
