'use client';

import { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from 'react';
import { Search, Send, Paperclip, ArrowLeft, Check, CheckCheck, Clock, MessageCircle, User, RefreshCw, AlertCircle, ArrowDown } from 'lucide-react';
import { useSocket } from '@/hooks/useSocket';
import { StarRating, RatingModal, UserRatingDisplay } from '@/components/RatingComponents';
import { useToast } from '@/hooks/useToast';
export const dynamic = 'force-dynamic';
export const runtime = 'edge';

// ---------- Auth utility ----------
const getAuthData = () => {
  if (typeof window === 'undefined') return null;
  try {
    const authData = localStorage.getItem('authData');
    return authData ? JSON.parse(authData) : null;
  } catch (error) {
    console.error('Auth data error:', error);
    return null;
  }
};
const getAuthToken = () => getAuthData()?.token || null;
const getCurrentUserId = () => getAuthData()?.userId || null;
const getCurrentUserName = () => getAuthData()?.name || 'You';

// ---------- Types ----------
interface Conversation {
  id: string;
  participant: { id: string; name: string; role: string; avatar: string; location: string; online: boolean };
  lastMessage: { text: string; timestamp: string; sender: string };
  relatedRequest: { id: string; partName: string; vehicle: string; status: string };
  unreadCount: number;
}

interface Message {
  id: string;
  text: string;
  sender: 'buyer' | 'seller';
  timestamp: string;
  status: string;
  senderName: string;
  senderId: string;
}

// ---------- Settings ----------
const POLL_LIVE_MS = 15000;      // safety refresh while the socket is connected
const POLL_FALLBACK_MS = 3000;   // faster refresh when the socket is down
const NEAR_BOTTOM_PX = 120;      // closer than this to the bottom = "following" the chat
const MAX_INPUT_HEIGHT = 120;
const QUICK_REPLIES = ['Is this still available?', 'What is your best price?', 'Can I pick it up today?', 'Do you deliver?'];

// ---------- Helpers ----------
const sameId = (a: unknown, b: unknown) => a != null && b != null && String(a) === String(b);
const isTemp = (id: string) => id.startsWith('temp-');
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

const formatTime = (timestamp: string) => {
  try {
    const d = new Date(timestamp);
    if (isNaN(d.getTime())) return 'Just now';
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  } catch {
    return 'Just now';
  }
};

// Today / Yesterday / weekday / date (the old version called today's messages "Yesterday")
const dayLabel = (timestamp: string) => {
  const d = new Date(timestamp);
  if (isNaN(d.getTime())) return 'Recently';
  const now = new Date();
  const yesterday = new Date();
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(d, now)) return 'Today';
  if (sameDay(d, yesterday)) return 'Yesterday';
  if ((now.getTime() - d.getTime()) / 86400000 < 7) return d.toLocaleDateString('en-US', { weekday: 'long' });
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined });
};

const listTime = (timestamp: string) => {
  const d = new Date(timestamp);
  if (isNaN(d.getTime())) return '';
  if (sameDay(d, new Date())) return formatTime(timestamp);
  const label = dayLabel(timestamp);
  return label === 'Yesterday' ? label : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

// Merge server messages into what is on screen without flicker:
// keeps unsent/failed messages, drops them once the server has them, and returns the SAME
// array when nothing changed so React does not re-render or move the scroll position.
function mergeMessages(prev: Message[], incoming: Message[], myId: string | null): Message[] {
  const incomingIds = new Set(incoming.map(m => m.id));
  const lastIncomingTs = incoming.length ? new Date(incoming[incoming.length - 1].timestamp).getTime() : 0;
  const used = new Set<string>();

  const stillPending = prev.filter(m => isTemp(m.id)).filter(t => {
    const match = incoming.find(m =>
      !used.has(m.id) && sameId(m.senderId, myId) && m.text === t.text &&
      Math.abs(new Date(m.timestamp).getTime() - new Date(t.timestamp).getTime()) < 120000
    );
    if (match) { used.add(match.id); return false; }
    return true;
  });

  // a socket message that arrived a moment after the fetch started
  const newerLocal = prev.filter(m => !isTemp(m.id) && !incomingIds.has(m.id) && new Date(m.timestamp).getTime() > lastIncomingTs);

  const next = [...incoming, ...newerLocal, ...stillPending];
  const unchanged = next.length === prev.length && next.every((m, i) => m.id === prev[i].id && m.status === prev[i].status && m.text === prev[i].text);
  return unchanged ? prev : next;
}

export default function MessagesPage() {
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const [lastUpdate, setLastUpdate] = useState<number>(Date.now());
  const [height, setHeight] = useState<number | null>(null);
  const [showJump, setShowJump] = useState(false);
  const [unseen, setUnseen] = useState(0);
  const { successmsg, errormsg, infomsg } = useToast();

  // Rating states
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [ratingStatus, setRatingStatus] = useState<{ canRate: boolean; alreadyRated: boolean; userToRate: any } | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { socket, isConnected } = useSocket();
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);
  const conversationRef = useRef<Conversation | null>(selectedConversation);
  const stickToBottomRef = useRef(true);
  const forceScrollRef = useRef(false);
  const prevCountRef = useRef(0);
  const convRefreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionToastShown = useRef(false);

  const currentUserId = useMemo(() => getCurrentUserId(), []);
  const currentUserName = useMemo(() => getCurrentUserName(), []);

  useEffect(() => { conversationRef.current = selectedConversation; }, [selectedConversation]);

  useEffect(() => { setConnectionStatus(isConnected ? 'connected' : 'disconnected'); }, [isConnected]);

  // ---------- Fit exactly into the visible screen so only the chat scrolls, not the page ----------
  useLayoutEffect(() => {
    const fit = () => {
      const el = rootRef.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const vh = window.visualViewport?.height ?? window.innerHeight; // follows the mobile keyboard
      setHeight(Math.max(320, Math.floor(vh - top)));
    };
    fit();
    window.addEventListener('resize', fit);
    window.visualViewport?.addEventListener('resize', fit);
    return () => {
      window.removeEventListener('resize', fit);
      window.visualViewport?.removeEventListener('resize', fit);
    };
  }, []);

  // ---------- Fetching ----------
  const fetchConversations = useCallback(async () => {
    try {
      const token = getAuthToken();
      if (!token) return;
      const response = await fetch(`/api/messages/conversations?t=${Date.now()}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      if (response.status === 401) {
        if (!sessionToastShown.current) { sessionToastShown.current = true; errormsg('Session expired. Please sign in again.'); }
        return;
      }
      if (!response.ok) return;
      const result = await response.json();
      if (result.success) {
        setConversations(result.data || []);
        setLastUpdate(Date.now());
      }
    } catch (error) {
      console.error('Error fetching conversations:', error);
    }
  }, [errormsg]);

  // Several events in a row (send, receive, poll) trigger only one list refresh
  const scheduleConversationRefresh = useCallback(() => {
    if (convRefreshTimer.current) return;
    convRefreshTimer.current = setTimeout(() => {
      convRefreshTimer.current = null;
      fetchConversations();
    }, 300);
  }, [fetchConversations]);

  const fetchMessages = useCallback(async (conversationId: string) => {
    try {
      const token = getAuthToken();
      if (!token) return;
      const response = await fetch(`/api/messages/${conversationId}?t=${Date.now()}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      if (!response.ok) return; // keep what is on screen on a temporary error
      const result = await response.json();
      if (conversationRef.current?.id !== conversationId) return; // user already opened another chat
      if (result.success && result.data && result.data.messages) {
        const formatted: Message[] = result.data.messages.map((msg: any) => ({
          id: String(msg.id),
          text: msg.text,
          sender: msg.sender,
          senderName: msg.senderName,
          senderId: msg.senderId,
          timestamp: msg.timestamp,
          status: msg.status || 'delivered',
        }));
        setMessages(prev => mergeMessages(prev, formatted, currentUserId));
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  }, [currentUserId]);

  // ---------- Rating ----------
  const checkRatingStatus = useCallback(async (conversationId: string) => {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/ratings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ conversationId }),
      });
      if (!response.ok) {
        console.error('Rating status check failed:', await response.text());
        return false;
      }
      const result = await response.json();
      if (result.success) {
        if (conversationRef.current?.id !== conversationId) return false;
        setRatingStatus(result.data);
        if (result.data.userToRate) {
          try {
            const userResponse = await fetch(`/api/users/${result.data.userToRate}`, { headers: { Authorization: `Bearer ${token}` } });
            if (userResponse.ok) {
              const userResult = await userResponse.json();
              if (userResult.success) setRatingStatus(prev => (prev ? { ...prev, userToRate: userResult.data } : null));
            }
          } catch (userError) {
            console.error('Error fetching user details:', userError);
            const name = conversationRef.current?.participant.name || 'User';
            setRatingStatus(prev => (prev ? { ...prev, userToRate: { id: result.data.userToRate, name, business_name: name } } : null));
          }
        }
        return result.data.canRate;
      }
      return false;
    } catch (error) {
      console.error('Error checking rating status:', error);
      return false;
    }
  }, []);

  const handleRatingSubmit = async (rating: number, comment: string) => {
    if (!selectedConversation) {
      infomsg('No conversation selected');
      return false;
    }
    try {
      const token = getAuthToken();
      const me = getCurrentUserId();
      // Prefer the user the server said to rate; otherwise the other person in this chat
      const ratedUserId = ratingStatus?.userToRate?.id || selectedConversation.participant.id;
      if (!ratedUserId || sameId(ratedUserId, me)) {
        infomsg('Cannot determine user to rate. Please try again.');
        return false;
      }
      const response = await fetch('/api/ratings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ conversationId: selectedConversation.id, ratedUserId, rating, comment: comment || '' }),
      });
      const result = await response.json();
      if (response.ok && result.success) {
        setRatingStatus(prev => (prev ? { ...prev, canRate: false, alreadyRated: true } : null));
        successmsg('Thanks! Your rating was submitted.');
        return true;
      }
      errormsg(`Failed to submit rating: ${result.error || 'Please try again.'}`);
      throw new Error(result.error || 'Failed to submit rating');
    } catch (error) {
      console.error('Error submitting rating:', error);
      errormsg('Error submitting rating. Please try again.');
      throw error;
    }
  };

  // ---------- Scrolling (container only, never the page) ----------
  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
    stickToBottomRef.current = true;
    setUnseen(0);
    setShowJump(false);
  }, []);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX;
    stickToBottomRef.current = near;
    setShowJump(!near);
    if (near) setUnseen(0);
  };

  // Follow new messages only if the person is already at the bottom (or just sent one).
  // If they scrolled up to read, leave them alone and show a "new messages" button.
  useLayoutEffect(() => {
    if (messages.length === 0) { prevCountRef.current = 0; return; }
    const last = messages[messages.length - 1];
    const prevCount = prevCountRef.current;
    const mine = sameId(last.senderId, currentUserId) || last.senderName === 'You';

    if (forceScrollRef.current) {
      scrollToBottom(prevCount === 0 ? 'auto' : 'smooth');
      forceScrollRef.current = false;
    } else if (stickToBottomRef.current) {
      scrollToBottom(prevCount === 0 ? 'auto' : 'smooth');
    } else if (prevCount !== 0 && messages.length > prevCount && !mine) {
      setUnseen(u => u + (messages.length - prevCount));
    }
    prevCountRef.current = messages.length;
  }, [messages, currentUserId, scrollToBottom]);

  useEffect(() => {
    if (typingUsers.length > 0 && stickToBottomRef.current) scrollToBottom('smooth');
  }, [typingUsers.length, scrollToBottom]);

  // ---------- Typing ----------
  const stopTyping = useCallback(() => {
    if (typingTimeoutRef.current) { clearTimeout(typingTimeoutRef.current); typingTimeoutRef.current = null; }
    if (isTypingRef.current && socket && conversationRef.current) {
      socket.emit('typing_stop', { conversationId: conversationRef.current.id });
    }
    isTypingRef.current = false;
  }, [socket]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setNewMessage(value);
    if (!value.trim()) { stopTyping(); return; }
    if (!isTypingRef.current && socket && selectedConversation) {
      socket.emit('typing_start', { conversationId: selectedConversation.id });
      isTypingRef.current = true;
    }
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(stopTyping, 1500);
  };

  // Textarea grows with the text (up to a limit) and shrinks back after sending
  useEffect(() => {
    const t = textareaRef.current;
    if (!t) return;
    t.style.height = 'auto';
    t.style.height = `${Math.min(t.scrollHeight, MAX_INPUT_HEIGHT)}px`;
  }, [newMessage]);

  // ---------- Sending ----------
  const deliver = useCallback((conversationId: string, tempId: string, text: string) => {
    let done = false;
    let viaApiStarted = false;

    const markFailed = () => {
      if (done) return;
      done = true;
      setMessages(prev => prev.map(m => (m.id === tempId ? { ...m, status: 'failed' } : m)));
      errormsg('Message not sent. Tap it to retry.');
    };
    const markSent = (realId?: string) => {
      done = true;
      setMessages(prev => prev.map(m => (m.id === tempId ? { ...m, id: realId ? String(realId) : tempId, status: 'sent' } : m)));
      scheduleConversationRefresh();
    };

    const viaApi = async () => {
      viaApiStarted = true;
      try {
        const token = getAuthToken();
        const response = await fetch(`/api/messages/${conversationId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ messageText: text }), // the text is passed in, not read from the (already cleared) input
        });
        const result = await response.json().catch(() => ({}));
        if (response.ok && result.success) markSent(result.data?.id);
        else markFailed();
      } catch {
        markFailed();
      }
    };

    if (socket && isConnected) {
      const timer = setTimeout(() => { if (!done && !viaApiStarted) viaApi(); }, 5000);
      socket.emit('send_message', { conversationId, messageText: text }, (response: any) => {
        clearTimeout(timer);
        if (done || viaApiStarted) return; // never send the same message twice
        if (response?.success) markSent(response.message?.id);
        else viaApi();
      });
    } else {
      viaApi();
    }
  }, [socket, isConnected, errormsg, scheduleConversationRefresh]);

  const sendMessage = () => {
    const text = newMessage.trim();
    const conv = selectedConversation;
    if (!text || !conv) return;

    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
    const now = new Date().toISOString();
    const mySide: 'buyer' | 'seller' = conv.participant.role?.toLowerCase().includes('seller') ? 'buyer' : 'seller';

    forceScrollRef.current = true;
    setMessages(prev => [...prev, { id: tempId, text, sender: mySide, senderName: 'You', senderId: currentUserId || '', timestamp: now, status: 'sending' }]);
    setNewMessage('');
    stopTyping();
    setConversations(prev => prev.map(c => (c.id === conv.id ? { ...c, lastMessage: { text, timestamp: now, sender: mySide }, unreadCount: 0 } : c)));
    textareaRef.current?.focus();

    deliver(conv.id, tempId, text);
  };

  const retryMessage = (message: Message) => {
    if (!selectedConversation || message.status !== 'failed') return;
    setMessages(prev => prev.map(m => (m.id === message.id ? { ...m, status: 'sending' } : m)));
    deliver(selectedConversation.id, message.id, message.text);
  };

  // ---------- Conversation selection ----------
  const handleSelectConversation = (conversation: Conversation) => {
    if (conversationRef.current?.id === conversation.id) return;
    setMessages([]);
    setTypingUsers([]);
    setRatingStatus(null);
    setUnseen(0);
    setShowJump(false);
    stickToBottomRef.current = true;
    forceScrollRef.current = true;
    setSelectedConversation({ ...conversation, unreadCount: 0 });
    setConversations(prev => prev.map(c => (c.id === conversation.id ? { ...c, unreadCount: 0 } : c)));
  };

  // Keep online status / request status in the open chat up to date
  useEffect(() => {
    if (!selectedConversation) return;
    const fresh = conversations.find(c => c.id === selectedConversation.id);
    if (fresh && (fresh.participant.online !== selectedConversation.participant.online || fresh.relatedRequest.status !== selectedConversation.relatedRequest.status)) {
      setSelectedConversation(prev => (prev ? { ...prev, participant: fresh.participant, relatedRequest: fresh.relatedRequest } : prev));
    }
  }, [conversations, selectedConversation]);

  // Join the room + load messages once per chat (and again after a reconnect)
  useEffect(() => {
    const id = selectedConversation?.id;
    if (!id) return;
    if (socket && isConnected) socket.emit('join_conversation', { conversationId: id, userId: currentUserId });
    fetchMessages(id);
    return () => {
      stopTyping();
      if (socket) socket.emit('leave_conversation', { conversationId: id, userId: currentUserId });
    };
  }, [socket, isConnected, selectedConversation?.id, currentUserId, fetchMessages, stopTyping]);

  useEffect(() => {
    if (selectedConversation?.id) checkRatingStatus(selectedConversation.id);
    else setRatingStatus(null);
  }, [selectedConversation?.id, checkRatingStatus]);

  // ---------- Socket events ----------
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (data: any) => {
      const id = String(data.id || data.message_id);
      const convId = String(data.conversation_id || data.conversationId);
      const cur = conversationRef.current;

      if (cur && convId === String(cur.id)) {
        const senderId = data.sender_id ?? data.senderId;
        const mine = sameId(senderId, currentUserId);
        const text = data.text || data.message_text;
        const timestamp = data.timestamp || new Date().toISOString();
        const msg: Message = {
          id,
          text,
          sender: mine ? 'buyer' : 'seller',
          senderName: mine ? 'You' : cur.participant.name,
          senderId: String(senderId ?? ''),
          timestamp,
          status: 'delivered',
        };

        setMessages(prev => {
          if (prev.some(m => m.id === id)) return prev; // duplicate
          let base = prev;
          if (mine) {
            const i = prev.findIndex(m => isTemp(m.id) && m.text === text); // our own pending copy
            if (i >= 0) base = prev.filter((_, idx) => idx !== i);
          }
          return [...base, msg];
        });
        if (!mine) setTypingUsers([]);
        setConversations(prev => prev.map(c => (c.id === cur.id ? { ...c, lastMessage: { text, timestamp, sender: mine ? 'buyer' : 'seller' } } : c)));
      }
      scheduleConversationRefresh();
    };

    const handleUserTyping = (data: any) => {
      const cur = conversationRef.current;
      if (!cur || String(data.conversationId) !== String(cur.id) || sameId(data.userId, currentUserId)) return;
      if (data.typing) {
        setTypingUsers(prev => [...prev.filter(id => id !== data.userId), data.userId]);
        setTimeout(() => setTypingUsers(prev => prev.filter(id => id !== data.userId)), 6000); // safety: never stuck on "typing"
      } else {
        setTypingUsers(prev => prev.filter(id => id !== data.userId));
      }
    };

    socket.on('new_message', handleNewMessage);
    socket.on('user_typing', handleUserTyping);
    return () => {
      socket.off('new_message', handleNewMessage);
      socket.off('user_typing', handleUserTyping);
    };
  }, [socket, currentUserId, scheduleConversationRefresh]);

  // ---------- Background refresh ----------
  // Slow when the socket is live, faster when it is not, paused while the tab is hidden,
  // and an instant refresh when the person comes back to the tab.
  useEffect(() => {
    const id = selectedConversation?.id;
    const tick = () => {
      if (document.visibilityState !== 'visible') return;
      if (id) fetchMessages(id);
      fetchConversations();
    };
    const interval = setInterval(tick, isConnected ? POLL_LIVE_MS : POLL_FALLBACK_MS);
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('focus', tick);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('focus', tick);
    };
  }, [selectedConversation?.id, isConnected, fetchMessages, fetchConversations]);

  const handleManualRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([fetchConversations(), conversationRef.current ? fetchMessages(conversationRef.current.id) : Promise.resolve()]);
    setRefreshing(false);
  }, [fetchConversations, fetchMessages]);

  // Initial load
  useEffect(() => {
    (async () => {
      await fetchConversations();
      setLoading(false);
    })();
  }, [fetchConversations]);

  // ---------- Derived data ----------
  const filteredConversations = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return conversations
      .filter(c => c.participant.name.toLowerCase().includes(q) || c.relatedRequest.partName.toLowerCase().includes(q))
      .sort((a, b) => new Date(b.lastMessage.timestamp).getTime() - new Date(a.lastMessage.timestamp).getTime());
  }, [conversations, searchQuery]);

  const messageGroups = useMemo(() => {
    const groups: { [key: string]: Message[] } = {};
    messages.forEach(message => {
      const date = new Date(message.timestamp).toDateString();
      (groups[date] = groups[date] || []).push(message);
    });
    return groups;
  }, [messages]);

  const isCurrentUserMessage = (message: Message) => message.senderName === 'You' || sameId(message.senderId, currentUserId);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'sending': return <Clock className="w-3 h-3 text-blue-200" />;
      case 'sent': return <Check className="w-3 h-3 text-blue-200" />;
      case 'delivered': return <CheckCheck className="w-3 h-3 text-blue-200" />;
      case 'read': return <CheckCheck className="w-3 h-3 text-white" />;
      case 'failed': return <AlertCircle className="w-3 h-3 text-red-200" />;
      default: return <Clock className="w-3 h-3 text-blue-200" />;
    }
  };

  const typingIndicator = typingUsers.length > 0 && (
    <div className="flex justify-start mt-2">
      <div className="bg-white border border-gray-200 rounded-2xl rounded-tl-md px-3 py-2">
        <div className="flex space-x-1">
          <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></div>
          <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
          <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
        </div>
        <p className="text-[11px] text-gray-500 mt-1">{selectedConversation?.participant.name} is typing...</p>
      </div>
    </div>
  );

  const connectionDot = connectionStatus === 'connected' ? 'bg-green-500' : connectionStatus === 'connecting' ? 'bg-yellow-500' : 'bg-red-500';

  return (
    <div ref={rootRef} style={{ height: height ?? '100dvh' }} className="bg-gray-50 flex overflow-hidden">
      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-3 text-sm text-gray-600">Loading messages...</p>
          </div>
        </div>
      ) : (
        <>
          {/* ===== Conversations Sidebar ===== */}
          <div className={`w-full md:w-1/3 lg:w-1/4 md:min-w-[260px] bg-white border-r border-gray-200 flex flex-col min-h-0 ${selectedConversation ? 'hidden md:flex' : 'flex'}`}>
            <div className="p-3 border-b border-gray-200">
              <div className="flex items-center justify-between mb-3">
                <h1 className="text-lg font-bold text-gray-800">Messages</h1>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleManualRefresh}
                    className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
                    title={`Refresh messages (updated ${formatTime(new Date(lastUpdate).toISOString())})`}
                  >
                    <RefreshCw className={`w-4 h-4 text-gray-600 ${refreshing ? 'animate-spin' : ''}`} />
                  </button>
                  <div className="flex items-center gap-1">
                    <div className={`w-2 h-2 rounded-full ${connectionDot}`}></div>
                    <span className="text-xs text-gray-500">
                      {connectionStatus === 'connected' ? 'Live' : connectionStatus === 'connecting' ? 'Connecting' : 'Offline'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search conversations..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
              {filteredConversations.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full p-6 text-center">
                  <MessageCircle className="w-12 h-12 text-gray-300 mb-3" />
                  <p className="text-gray-500 mb-1">No conversations yet</p>
                  <p className="text-sm text-gray-400">Start a conversation from a part request</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {filteredConversations.map(conversation => {
                    const open = selectedConversation?.id === conversation.id;
                    return (
                      <div
                        key={conversation.id}
                        onClick={() => handleSelectConversation(conversation)}
                        className={`px-3 py-2.5 cursor-pointer transition-colors hover:bg-gray-50 ${open ? 'bg-blue-50 border-r-2 border-r-blue-500' : 'bg-white'}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="relative flex-shrink-0">
                            <img
                              src={conversation.participant.avatar}
                              alt={conversation.participant.name}
                              className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm"
                              onError={e => {
                                (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(conversation.participant.name)}&background=7c3aed&color=fff`;
                              }}
                            />
                            <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 border-2 border-white rounded-full ${conversation.participant.online ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="font-semibold text-gray-800 truncate text-sm">{conversation.participant.name}</h3>
                              <span className="text-[11px] text-gray-500 whitespace-nowrap">{listTime(conversation.lastMessage.timestamp)}</span>
                            </div>
                            <p className={`text-sm truncate leading-tight ${conversation.unreadCount > 0 && !open ? 'text-gray-900 font-medium' : 'text-gray-600'}`}>
                              {conversation.lastMessage.text || 'No messages yet'}
                            </p>
                            <div className="flex items-center justify-between mt-0.5">
                              <span className="text-xs text-gray-500 truncate">{conversation.relatedRequest.partName}</span>
                              {conversation.unreadCount > 0 && !open && (
                                <div className="bg-blue-500 text-white text-[11px] rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                                  {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* ===== Chat Area ===== */}
          <div className={`flex-1 min-w-0 flex flex-col min-h-0 ${selectedConversation ? 'flex' : 'hidden md:flex'}`}>
            {selectedConversation ? (
              <>
                {/* Header */}
                <div className="bg-white border-b border-gray-200 px-3 py-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <button onClick={() => setSelectedConversation(null)} className="md:hidden p-1.5 hover:bg-gray-100 rounded-lg" aria-label="Back to conversations">
                      <ArrowLeft className="w-5 h-5 text-gray-600" />
                    </button>
                    <div className="relative flex-shrink-0">
                      <img
                        src={selectedConversation.participant.avatar}
                        alt={selectedConversation.participant.name}
                        className="w-9 h-9 rounded-full object-cover border-2 border-white shadow-sm"
                        onError={e => {
                          (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(selectedConversation.participant.name)}&background=7c3aed&color=fff`;
                        }}
                      />
                      <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 border-2 border-white rounded-full ${selectedConversation.participant.online ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-semibold text-gray-800 text-sm truncate">{selectedConversation.participant.name}</h2>
                      <div className="flex items-center gap-1.5 text-xs text-gray-500 truncate">
                        <span>{selectedConversation.participant.role}</span>
                        <span className="text-gray-300">•</span>
                        <span className="truncate">{selectedConversation.participant.location}</span>
                        <span className="text-gray-300">•</span>
                        <span className={selectedConversation.participant.online ? 'text-green-500' : 'text-gray-500'}>
                          {selectedConversation.participant.online ? 'Online' : 'Offline'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    {ratingStatus?.canRate && (
                      <button
                        onClick={() => setShowRatingModal(true)}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                      >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                        </svg>
                        <span className="text-sm font-medium hidden sm:inline">Rate User</span>
                      </button>
                    )}
                    <UserRatingDisplay userId={selectedConversation.participant.id} getAuthToken={getAuthToken} />
                    <button onClick={handleManualRefresh} className="p-1.5 hover:bg-gray-100 rounded-lg" title="Refresh messages">
                      <RefreshCw className={`w-4 h-4 text-gray-600 ${refreshing ? 'animate-spin' : ''}`} />
                    </button>
                    <div className="flex items-center gap-1.5 text-xs text-gray-600">
                      <div className={`w-2 h-2 rounded-full ${connectionDot}`}></div>
                      <span className="hidden sm:inline">
                        {connectionStatus === 'connected' ? 'Real-time' : connectionStatus === 'connecting' ? 'Connecting' : 'Polling'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* What this chat is about */}
                <div className="bg-white border-b border-gray-100 px-3 py-1.5 text-xs text-gray-600 flex items-center gap-2 min-w-0">
                  <span className="font-semibold text-gray-800 truncate">{selectedConversation.relatedRequest.partName}</span>
                  {selectedConversation.relatedRequest.vehicle && (
                    <>
                      <span className="text-gray-300">•</span>
                      <span className="truncate">{selectedConversation.relatedRequest.vehicle}</span>
                    </>
                  )}
                  {selectedConversation.relatedRequest.status && (
                    <span className="ml-auto flex-shrink-0 px-2 py-0.5 rounded-full bg-gray-100 capitalize">{selectedConversation.relatedRequest.status}</span>
                  )}
                </div>

                {/* Messages */}
                <div className="relative flex-1 min-h-0">
                  <div ref={scrollRef} onScroll={handleScroll} className="h-full overflow-y-auto overscroll-contain bg-gray-50 px-3 py-2">
                    {messages.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-full text-center p-4">
                        <MessageCircle className="w-12 h-12 text-gray-300 mb-3" />
                        <h3 className="text-base font-semibold text-gray-600 mb-1">No messages yet</h3>
                        <p className="text-sm text-gray-500 max-w-sm mb-3">
                          Start the conversation by sending a message about{' '}
                          <span className="font-semibold">{selectedConversation.relatedRequest.partName}</span>
                        </p>
                        <div className="flex flex-wrap justify-center gap-2 max-w-md">
                          {QUICK_REPLIES.map(q => (
                            <button
                              key={q}
                              onClick={() => { setNewMessage(q); textareaRef.current?.focus(); }}
                              className="px-3 py-1.5 text-xs bg-white border border-gray-300 rounded-full hover:border-blue-400 hover:text-blue-600"
                            >
                              {q}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <>
                        {Object.entries(messageGroups).map(([date, dateMessages]) => (
                          <div key={date}>
                            <div className="flex items-center justify-center my-3">
                              <div className="bg-gray-200 text-gray-600 text-[11px] px-2.5 py-0.5 rounded-full">{dayLabel(dateMessages[0].timestamp)}</div>
                            </div>

                            {dateMessages.map((message, i) => {
                              const mine = isCurrentUserMessage(message);
                              const prev = dateMessages[i - 1];
                              const sameSender = prev && isCurrentUserMessage(prev) === mine;
                              return (
                                <div key={message.id} className={`flex ${mine ? 'justify-end' : 'justify-start'} ${sameSender ? 'mt-0.5' : 'mt-2'}`}>
                                  <div
                                    onClick={() => retryMessage(message)}
                                    className={`max-w-[85%] sm:max-w-[75%] px-3 py-1.5 ${
                                      mine
                                        ? `${message.status === 'failed' ? 'bg-red-500 cursor-pointer' : 'bg-blue-500'} text-white rounded-2xl rounded-tr-md`
                                        : 'bg-white text-gray-800 rounded-2xl rounded-tl-md border border-gray-200 shadow-sm'
                                    }`}
                                  >
                                    {!mine && !sameSender && (
                                      <div className="flex items-center gap-1 mb-0.5">
                                        <User className="w-3 h-3 text-gray-500" />
                                        <span className="text-xs font-medium text-gray-600">{message.senderName}</span>
                                      </div>
                                    )}
                                    <p className="text-sm leading-snug break-words whitespace-pre-wrap">{message.text}</p>
                                    <div className={`flex items-center justify-end gap-1 mt-0.5 ${mine ? 'text-blue-100' : 'text-gray-500'}`}>
                                      {message.status === 'failed' && <span className="text-[11px] mr-auto">Not sent. Tap to retry</span>}
                                      <span className="text-[10px]">{formatTime(message.timestamp)}</span>
                                      {mine && getStatusIcon(message.status)}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ))}
                        {typingIndicator}
                      </>
                    )}
                  </div>

                  {showJump && messages.length > 0 && (
                    <button
                      onClick={() => scrollToBottom('smooth')}
                      className="absolute bottom-3 right-4 flex items-center gap-1 bg-white border border-gray-300 shadow-md rounded-full px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                      {unseen > 0 ? `${unseen} new message${unseen > 1 ? 's' : ''}` : 'Latest'}
                    </button>
                  )}
                </div>

                {/* Input */}
                <div className="bg-white border-t border-gray-200 p-2">
                  <div className="flex items-end gap-2">
                    <button
                      onClick={() => infomsg('Attachments are coming soon.')}
                      className="p-2 hover:bg-gray-100 rounded-lg flex-shrink-0"
                      title="Attach file"
                      aria-label="Attach file"
                    >
                      <Paperclip className="w-5 h-5 text-gray-600" />
                    </button>

                    <textarea
                      ref={textareaRef}
                      value={newMessage}
                      onChange={handleInputChange}
                      placeholder="Type a message..."
                      rows={1}
                      className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                      style={{ minHeight: '40px', maxHeight: `${MAX_INPUT_HEIGHT}px` }}
                      onKeyDown={e => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          sendMessage();
                        }
                      }}
                    />

                    <button
                      onClick={sendMessage}
                      disabled={!newMessage.trim()}
                      className="p-2.5 bg-blue-500 text-white rounded-2xl hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex-shrink-0"
                      aria-label="Send message"
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  </div>

                  {connectionStatus !== 'connected' && (
                    <p className="mt-1 text-center text-[11px] text-gray-500">
                      {connectionStatus === 'connecting' ? 'Connecting to real-time server...' : 'Using fallback mode - messages may be delayed'}
                    </p>
                  )}
                </div>

                <RatingModal
                  isOpen={showRatingModal}
                  onClose={() => setShowRatingModal(false)}
                  userToRate={ratingStatus?.userToRate}
                  onRatingSubmit={handleRatingSubmit}
                />
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center bg-gray-100 p-6">
                <div className="text-center max-w-md">
                  <MessageCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h2 className="text-xl font-bold text-gray-700 mb-2">Your Messages</h2>
                  <p className="text-gray-500 mb-4 text-sm">
                    Select a conversation to start messaging. You can communicate with sellers about parts, negotiate prices, and arrange shipping.
                  </p>
                  <div className="bg-white rounded-lg p-3 border border-gray-200">
                    <h3 className="font-semibold text-gray-800 mb-1 text-sm">💡 Pro Tip</h3>
                    <p className="text-sm text-gray-600">
                      Messages are synced in real-time across all your devices. You'll receive email notifications for new messages.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}