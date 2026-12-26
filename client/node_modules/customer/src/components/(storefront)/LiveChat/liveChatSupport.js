import { useEffect, useRef, useState } from "react";
import { MessageCircle, Pencil, Send, Trash2, X } from "lucide-react";
import UpDownButton from "../../../../../shared/ui/components/buttons/UpDown-btn";
import { useAuth } from "../../../context/AuthContext";
import { chatAPI } from "../../../services/apiService";
import { getSocket } from "../../../services/socket";

const liveChatSupport = ({ onRequireAuth }) => {
  const whatsappNumber = "8801779391888";
  const messengerUrl = "https://m.me/AmarBazar";
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [selectedMessageIndex, setSelectedMessageIndex] = useState(null);
  const [editingMessage, setEditingMessage] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [isFloatingVisible, setIsFloatingVisible] = useState(true);
  const [isPointerOverWidget, setIsPointerOverWidget] = useState(false);
  const [activeSupportTab, setActiveSupportTab] = useState("chat");
  const [socialDraft, setSocialDraft] = useState("");
  const [socialMessages, setSocialMessages] = useState(() => {
    try {
      return (
        JSON.parse(localStorage.getItem("amarbazar-social-support-messages")) ||
        {}
      );
    } catch {
      return {};
    }
  });
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isScrollingUp, setIsScrollingUp] = useState(false);
  const [isPageScrolled, setIsPageScrolled] = useState(
    (window.scrollY || document.documentElement.scrollTop) > 20,
  );
  const messagesEndRef = useRef(null);
  const messagesScrollRef = useRef(null);
  const draftTextareaRef = useRef(null);
  const editTextareaRef = useRef(null);
  const lastUpdatedAtRef = useRef("");
  const scrollStopTimerRef = useRef(null);
  const hideAfterStopTimerRef = useRef(null);
  const userId = user?._id || user?.id;
  useEffect(() => {
    let previousScrollY = window.scrollY;
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      window.clearTimeout(scrollStopTimerRef.current);
      window.clearTimeout(hideAfterStopTimerRef.current);
      setIsFloatingVisible(true);
      setIsPageScrolled(currentScrollY > 20);
      scrollStopTimerRef.current = window.setTimeout(() => {
        setIsPageScrolled(false);
        hideAfterStopTimerRef.current = window.setTimeout(() => {
          if (!isPointerOverWidget && !isOpen) setIsFloatingVisible(false);
        }, 10000);
      }, 3000);
      const scrollableHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(
        scrollableHeight > 0
          ? Math.min(
              100,
              Math.max(0, (currentScrollY / scrollableHeight) * 100),
            )
          : 0,
      );
      setIsPageScrolled(currentScrollY > 20);
      if (currentScrollY > previousScrollY) {
        setIsScrollingUp(false);
      } else if (currentScrollY > 50) {
        setIsScrollingUp(true);
      } else {
        setIsScrollingUp(false);
      }
      previousScrollY = currentScrollY;
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    const updateProgress = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const scrollableHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(
        scrollableHeight > 0
          ? Math.min(100, Math.max(0, (scrollTop / scrollableHeight) * 100))
          : 0,
      );
      if (scrollTop <= 20) setIsScrollingUp(false);
    };
    updateProgress();
    window.addEventListener("resize", updateProgress);
    scrollStopTimerRef.current = window.setTimeout(() => {
      setIsPageScrolled(false);
      hideAfterStopTimerRef.current = window.setTimeout(() => {
        if (!isPointerOverWidget && !isOpen) setIsFloatingVisible(false);
      }, 10000);
    }, 3000);
    return () => {
      window.clearTimeout(scrollStopTimerRef.current);
      window.clearTimeout(hideAfterStopTimerRef.current);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", updateProgress);
    };
  }, [isPointerOverWidget, isOpen]);

  useEffect(() => {
    if (!isOpen || !userId || user?.role !== "customer") return undefined;
    const loadConversation = async () => {
      try {
        const { data } = await chatAPI.getMy();
        const existing = data?.[0];
        if (existing) {
          lastUpdatedAtRef.current = existing.updatedAt || "";
          setConversation(existing);
          setMessages(existing.messages || []);
          await chatAPI.markCustomerNotificationsRead(existing._id);
          setNotifications([]);
          window.dispatchEvent(
            new CustomEvent("customer-support-notifications", { detail: [] }),
          );
          return;
        }
        const { data: created } = await chatAPI.create({
          title: `${user.name || "Customer"} support`,
        });
        lastUpdatedAtRef.current = created.updatedAt || "";
        setConversation(created);
        setMessages(created.messages || []);
      } catch (error) {
        console.error("Could not load support chat:", error);
      }
    };
    const timer = window.setTimeout(loadConversation, 0);
    return () => window.clearTimeout(timer);
  }, [isOpen, userId, user?.name, user?.role]);

  useEffect(() => {
    if (user?.role !== "customer") return undefined;
    const openWidget = () => setIsOpen(true);
    const handleNotificationUpdate = (event) => {
      setNotifications(event.detail || []);
    };
    window.addEventListener(
      "customer-support-notifications",
      handleNotificationUpdate,
    );
    window.addEventListener("open-customer-support-widget", openWidget);
    return () => {
      window.removeEventListener(
        "customer-support-notifications",
        handleNotificationUpdate,
      );
      window.removeEventListener("open-customer-support-widget", openWidget);
    };
  }, [user?.role]);

  useEffect(() => {
    if (!isOpen || !conversation?._id) return undefined;

    const refreshConversation = async () => {
      const socket = getSocket();
      if (socket.connected) return;
      try {
        const { data } = await chatAPI.getById(
          conversation._id,
          lastUpdatedAtRef.current,
        );
        if (data.unchanged) return;
        lastUpdatedAtRef.current = data.updatedAt || "";
        setConversation(data);
        setMessages(data.messages || []);
        const latest = data.messages?.[data.messages.length - 1];
        if (latest?.senderRole === "admin") {
          await chatAPI.markCustomerNotificationsRead(data._id);
          setNotifications([]);
          window.dispatchEvent(
            new CustomEvent("customer-support-notifications", { detail: [] }),
          );
        }
      } catch (error) {
        console.error("Could not refresh support chat:", error);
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
      lastUpdatedAtRef.current = updatedConversation.updatedAt || "";
      setConversation(updatedConversation);
      setMessages(updatedConversation.messages || []);
      const latest =
        updatedConversation.messages?.[updatedConversation.messages.length - 1];
      if (latest?.senderRole === "admin" && !latest.readByCustomer) {
        chatAPI
          .markCustomerNotificationsRead(updatedConversation._id)
          .catch((error) => {
            console.error("Could not mark support messages as read:", error);
          });
      }
      if (latest?.senderRole === "admin") {
        setNotifications([]);
        window.dispatchEvent(
          new CustomEvent("customer-support-notifications", { detail: [] }),
        );
      }
    };
    socket.emit("join-conversation", conversation._id);
    socket.on("conversation-updated", handleUpdate);
    return () => socket.off("conversation-updated", handleUpdate);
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
    document
      .querySelectorAll('[data-support-tabs="true"]')
      .forEach((tabContainer) => tabContainer.remove());
    const frame = window.requestAnimationFrame(() => {
      const panel = [...document.querySelectorAll("div")].find(
        (element) =>
          typeof element.className === "string" &&
          element.className.includes("h-[min(580px") &&
          element.className.includes("w-[min(390px"),
      );
      if (!panel) return;
      const header = panel.firstElementChild;
      if (!header || header.querySelector('[data-support-tabs="true"]')) return;
      const closeButton = header.lastElementChild;
      const supportText = {
        chat: { title: "Live Chat" },
        whatsapp: { title: "WhatsApp" },
        messenger: { title: "Messenger" },
      }[activeSupportTab];
      const headerText = header.firstElementChild;
      if (headerText) {
        const titleElement = headerText.querySelector("p:first-child");
        const subtitleElement = headerText.querySelector("p:last-child");
        if (titleElement) titleElement.textContent = supportText.title;
        if (subtitleElement) subtitleElement.remove();
      }
      const tabs = document.createElement("div");
      tabs.dataset.supportTabs = "true";
      tabs.className = "ml-auto mr-2 flex items-center gap-1.5";

      const tabOptions = [
        {
          id: "chat",
          label: "Live Chat",
          icon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="#f97316" aria-hidden="true"><path d="M12 3C6.48 3 2 6.94 2 11.8c0 2.75 1.44 5.2 3.67 6.79L5.1 22l3.58-1.97c1.04.29 2.16.45 3.32.45 5.52 0 10-3.94 10-8.68S17.52 3 12 3z"/><path d="M7.2 13.2l3.1-3.3 2.3 2.5 3.9-4.1" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
          className: "ring-2 ring-orange-400/80",
        },
        {
          id: "whatsapp",
          label: "WhatsApp",
          icon: '<svg viewBox="0 0 32 32" width="19" height="19" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="#25D366"/><path d="M16 7.2a8.7 8.7 0 0 0-7.45 13.16l-1.1 4.04 4.16-1.09A8.7 8.7 0 1 0 16 7.2z" fill="#25D366" stroke="#fff" stroke-width="1.5"/><path d="M12.2 11.2c-.27-.59-.56-.6-.82-.61h-.7c-.24 0-.63.09-.96.45-.33.36-1.25 1.22-1.25 2.98s1.28 3.46 1.46 3.7c.18.24 2.52 3.85 6.12 5.24 3.03 1.17 3.65.94 4.31.88.66-.06 2.13-.87 2.43-1.71.3-.84.3-1.56.21-1.71-.09-.15-.33-.24-.69-.42-.36-.18-2.13-1.05-2.46-1.17-.33-.12-.57-.18-.81.18-.24.36-.93 1.17-1.14 1.41-.21.24-.42.27-.78.09-.36-.18-1.52-.56-2.9-1.79-1.07-.95-1.79-2.13-2-2.49-.21-.36-.02-.55.16-.73.16-.16.36-.42.54-.63.18-.21.24-.36.36-.6.12-.24.06-.45-.03-.63-.09-.18-.81-1.95-1.11-2.67z" fill="#fff"/></svg>',
          className: "ring-2 ring-green-400/80",
        },
        {
          id: "messenger",
          label: "Messenger",
          icon: '<svg viewBox="0 0 32 32" width="19" height="19" aria-hidden="true"><defs><linearGradient id="messengerGrad" x1="4" y1="28" x2="28" y2="4" gradientUnits="userSpaceOnUse"><stop stop-color="#0084FF"/><stop offset=".5" stop-color="#A033FF"/><stop offset="1" stop-color="#FF5C9A"/></linearGradient></defs><circle cx="16" cy="16" r="15" fill="url(#messengerGrad)"/><path d="M7.2 18.2l5.1-5.4 4 3.2 5.5-4.7-5.1 5.4-4-3.2-5.5 4.7z" fill="#fff"/></svg>',
          className: "ring-2 ring-pink-400/80",
        },
      ];

      tabOptions.forEach((tab) => {
        const button = document.createElement("button");
        button.type = "button";
        button.title = tab.label;
        button.setAttribute("aria-label", tab.label);
        button.className = `flex h-8 w-8 items-center justify-center rounded-full transition hover:scale-110 ${
          activeSupportTab === tab.id
            ? tab.className
            : "opacity-90 hover:opacity-100"
        }`;
        button.innerHTML = tab.icon;
        button.addEventListener("click", () => {
          setActiveSupportTab(tab.id);
        });
        tabs.appendChild(button);
      });

      header.insertBefore(tabs, closeButton);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isOpen, activeSupportTab, messengerUrl, whatsappNumber]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const frame = window.requestAnimationFrame(() => {
      const panel = [...document.querySelectorAll("div")].find(
        (element) =>
          typeof element.className === "string" &&
          element.className.includes("h-[min(580px") &&
          element.className.includes("w-[min(390px"),
      );
      if (!panel) return;

      const existing = panel.querySelector(
        '[data-social-support-panel="true"]',
      );
      if (existing) existing.remove();
      const body = panel.children[1];
      const form = panel.children[2];

      if (activeSupportTab === "chat") {
        if (body) body.style.display = "";
        if (form) form.style.display = "";
        return;
      }

      if (body) body.style.display = "none";
      if (form) form.style.display = "none";

      const socialPanel = document.createElement("div");
      socialPanel.dataset.socialSupportPanel = "true";
      socialPanel.className = "flex min-h-0 flex-1 flex-col bg-slate-50";

      const thread = document.createElement("div");
      thread.className =
        "support-message-scroll flex-1 space-y-3 overflow-y-auto p-4";
      const messagesForTab = Array.isArray(socialMessages[activeSupportTab])
        ? socialMessages[activeSupportTab]
        : [];

      if (messagesForTab.length === 0) {
        const empty = document.createElement("p");
        empty.className = "py-10 text-center text-sm text-slate-400";
        empty.textContent = `${activeSupportTab === "whatsapp" ? "WhatsApp" : "Messenger"} মেসেজিং সেশন শুরু করুন।`;
        thread.appendChild(empty);
      }

      messagesForTab.forEach((message) => {
        const row = document.createElement("div");
        row.className = "flex justify-end";
        const bubble = document.createElement("div");
        bubble.className =
          "max-w-[82%] rounded-2xl bg-orange-500 px-3 py-2 text-sm text-white";
        bubble.textContent = message.content;
        row.appendChild(bubble);
        thread.appendChild(row);
      });

      const sendRow = document.createElement("form");
      sendRow.className = "flex items-end gap-2 border-t border-slate-200 p-3";
      const input = document.createElement("textarea");
      input.rows = 1;
      input.value = socialDraft;
      input.placeholder = `${activeSupportTab === "whatsapp" ? "WhatsApp" : "Messenger"}-এ মেসেজ লিখুন...`;
      input.className =
        "min-w-0 flex-1 resize-none rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-orange-500";
      input.addEventListener("input", (event) =>
        setSocialDraft(event.target.value),
      );
      const submit = document.createElement("button");
      submit.type = "submit";
      submit.className = "rounded-xl bg-orange-500 px-3 py-2 text-white";
      submit.textContent = "Send";
      sendRow.appendChild(input);
      sendRow.appendChild(submit);
      sendRow.addEventListener("submit", (event) => {
        event.preventDefault();
        const content = socialDraft.trim();
        if (!content) return;
        setSocialMessages((current) => {
          const next = {
            ...current,
            [activeSupportTab]: [
              ...(Array.isArray(current[activeSupportTab])
                ? current[activeSupportTab]
                : []),
              {
                content,
                createdAt: new Date().toISOString(),
              },
            ],
          };
          localStorage.setItem(
            "amarbazar-social-support-messages",
            JSON.stringify(next),
          );
          return next;
        });
        setSocialDraft("");
      });

      socialPanel.appendChild(thread);
      socialPanel.appendChild(sendRow);
      panel.insertBefore(socialPanel, form);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isOpen, activeSupportTab, socialDraft, socialMessages]);

  useEffect(() => {
    if (!editingMessage) return;
    const frame = window.requestAnimationFrame(() => {
      const textarea = editTextareaRef.current;
      if (textarea) {
        textarea.style.height = "auto";
        textarea.style.height = `${textarea.scrollHeight}px`;
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [editingMessage]);

  const sendMessage = async (event) => {
    event.preventDefault();
    if (!draft.trim() || !conversation?._id) return;
    setIsSending(true);
    try {
      const { data } = await chatAPI.sendMessage(conversation._id, {
        content: draft.trim(),
      });
      setConversation(data);
      setMessages(data.messages || []);
      setDraft("");
      if (draftTextareaRef.current)
        draftTextareaRef.current.style.height = "auto";
    } catch (error) {
      console.error("Could not send support message:", error);
      window.alert(
        error.response?.data?.message ||
          "à¦¬à¦¾à¦°à§à¦¤à¦¾ à¦ªà¦¾à¦ à¦¾à¦¨à§‹ à¦¯à¦¾à§Ÿà¦¨à¦¿à¥¤",
      );
    } finally {
      setIsSending(false);
    }
  };

  const updateMessage = async () => {
    if (!editingMessage || !conversation?._id || !editingMessage.content.trim())
      return;
    try {
      const { data } = await chatAPI.updateMessage(
        conversation._id,
        editingMessage.index,
        { content: editingMessage.content.trim() },
      );
      setConversation(data);
      setMessages(data.messages || []);
      setEditingMessage(null);
    } catch (error) {
      console.error("Could not edit support message:", error);
    }
  };

  const deleteMessage = async (messageIndex) => {
    if (!conversation?._id || !window.confirm("এই মেসেজটি ডিলিট করবেন?"))
      return;
    try {
      const { data } = await chatAPI.deleteMessage(
        conversation._id,
        messageIndex,
      );
      setConversation(data);
      setMessages(data.messages || []);
      setSelectedMessageIndex(null);
    } catch (error) {
      console.error("Could not delete support message:", error);
      window.alert(error.response?.data?.message || "মেসেজটি ডিলিট করা যায়নি।");
    }
  };

  const autoResize = (event) => {
    event.currentTarget.style.height = "auto";
    event.currentTarget.style.height = `${event.currentTarget.scrollHeight}px`;
  };

  const openSupportChat = () => {
    if (user?.role === "customer") {
      setIsOpen(true);
      return;
    }
    onRequireAuth?.();
  };
  const latestNotification = notifications[0];
  return (
    <div className="fixed bottom-5 right-5 z-[60]">
      <style>
        {
          ".support-message-scroll { scrollbar-width: thin; scrollbar-color: #cbd5e1 transparent; } .support-message-scroll::-webkit-scrollbar { width: 5px; } .support-message-scroll::-webkit-scrollbar-track { background: transparent; } .support-message-scroll::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 999px; }"
        }
      </style>
      <div
        onMouseEnter={() => setIsPointerOverWidget(true)}
        onMouseLeave={() => setIsPointerOverWidget(false)}
        className={
          "relative transition-all duration-300 " +
          (isFloatingVisible || isOpen || isPointerOverWidget
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-4 opacity-0")
        }
      >
        <div className="relative h-14 w-14">
          {isPageScrolled && !isOpen ? (
            <UpDownButton embedded />
          ) : (
            <button
              type="button"
              onClick={openSupportChat}
              aria-label="Open support chat"
              className="relative flex h-14 w-14 items-center justify-center rounded-full bg-orange-500 text-white shadow-lg transition hover:scale-105 hover:bg-orange-600"
            >
              <svg
                className="pointer-events-none absolute inset-0 h-14 w-14 -rotate-90"
                viewBox="0 0 56 56"
                aria-hidden="true"
              >
                <circle
                  cx="28"
                  cy="28"
                  r="24"
                  fill="none"
                  stroke="#fed7aa"
                  strokeWidth="3"
                />
                <circle
                  cx="28"
                  cy="28"
                  r="24"
                  fill="none"
                  stroke="#fb923c"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  pathLength="100"
                  strokeDasharray="100"
                  strokeDashoffset={100 - scrollProgress}
                />
              </svg>
              <MessageCircle className="relative z-10" size={25} />
              {notifications.length > 0 && (
                <span className="absolute -right-1 -top-1 z-20 flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-900 px-1 text-[10px] font-bold text-white">
                  {notifications.length}
                </span>
              )}
            </button>
          )}
          {latestNotification && !isOpen && !isPageScrolled && (
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="absolute bottom-2 right-16 w-56 rounded-2xl border border-white/30 bg-slate-900/65 px-4 py-3 text-left text-xs text-white shadow-[0_16px_40px_-12px_rgba(15,23,42,0.8)] backdrop-blur-2xl transition hover:bg-slate-900/75"
            >
              <span className="font-semibold text-orange-300">
                New support message
              </span>
              <span className="mt-1 block truncate text-slate-100">
                {latestNotification.content}
              </span>
            </button>
          )}
        </div>
      </div>
      {isOpen && (
        <div className="absolute bottom-0 right-0 flex h-[min(580px,calc(100vh-2.5rem))] w-[min(390px,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between bg-slate-900 px-5 py-4 text-white">
            <div>
              <p className="font-bold">Support Chat</p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close support chat"
              className="rounded-lg p-1 hover:bg-white/10"
            >
              <X size={20} />
            </button>
          </div>
          <div
            ref={messagesScrollRef}
            className="support-message-scroll flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4"
          >
            {!conversation && (
              <p className="py-10 text-center text-sm text-slate-400">
                Loading chat...
              </p>
            )}
            {messages.map((message, index) => {
              const isMine =
                String(message.sender) === String(user._id || user.id);
              const isSelected = selectedMessageIndex === index;
              return (
                <div
                  key={`${message.createdAt || index}`}
                  className={`flex ${isSelected ? "mb-5" : ""} ${isMine ? "justify-end" : "justify-start"}`}
                >
                  <div
                    onClick={() =>
                      setSelectedMessageIndex((current) =>
                        current === index ? null : index,
                      )
                    }
                    className={`relative max-w-[82%] rounded-2xl px-3 py-2 text-sm shadow-sm ${isMine ? "cursor-pointer bg-orange-500 text-white" : "cursor-pointer bg-white text-slate-700"}`}
                  >
                    {editingMessage?.index === index ? (
                      <div className="flex items-end gap-2">
                        <textarea
                          ref={editTextareaRef}
                          autoFocus
                          value={editingMessage.content}
                          onClick={(event) => event.stopPropagation()}
                          onInput={autoResize}
                          onChange={(event) =>
                            setEditingMessage((current) => ({
                              ...current,
                              content: event.target.value,
                            }))
                          }
                          className="min-w-0 flex-1 resize-none overflow-hidden rounded-lg border border-orange-200 bg-white p-2 text-sm text-slate-700 outline-none"
                          rows="2"
                        />
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            updateMessage();
                          }}
                          className="rounded-lg bg-orange-500 p-2 text-white hover:bg-orange-600"
                          aria-label="Save edited message"
                        >
                          <Send size={16} />
                        </button>
                      </div>
                    ) : (
                      <p>{message.content}</p>
                    )}
                    {isSelected && (
                      <p
                        className={`absolute -bottom-5 whitespace-nowrap text-[10px] text-slate-400 ${isMine ? "right-0" : "left-0"}`}
                      >
                        {new Date(message.createdAt).toLocaleString("bn-BD")}
                      </p>
                    )}
                    {isMine && isSelected && (
                      <div className="absolute -left-16 top-1 flex gap-1">
                        {editingMessage?.index !== index && (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              setEditingMessage({
                                index,
                                content: message.content,
                              });
                            }}
                            className="rounded p-1 text-slate-500 hover:bg-slate-100"
                            aria-label="Edit message"
                          >
                            <Pencil size={14} />
                          </button>
                        )}
                        {editingMessage?.index === index && (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              setEditingMessage(null);
                            }}
                            className="rounded p-1 text-slate-500 hover:bg-slate-100"
                          >
                            <X size={15} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            deleteMessage(index);
                          }}
                          className="rounded p-1 text-slate-500 hover:bg-red-100 hover:text-red-600"
                          aria-label="Delete message"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
          <form
            onSubmit={sendMessage}
            className="flex items-end gap-2 border-t border-slate-200 p-3"
          >
            <textarea
              ref={draftTextareaRef}
              value={draft}
              onInput={autoResize}
              onChange={(event) => setDraft(event.target.value)}
              rows="1"
              placeholder="Type a message..."
              className="min-w-0 flex-1 resize-none overflow-hidden rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-orange-500"
            />
            <button
              type="submit"
              disabled={isSending || !draft.trim() || !conversation}
              className="rounded-xl bg-orange-500 px-3 py-2 text-white disabled:opacity-50"
            >
              <Send size={18} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default liveChatSupport;
