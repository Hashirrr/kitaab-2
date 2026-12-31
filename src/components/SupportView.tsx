import * as Ably from 'ably';
import clsx from 'clsx';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { IoSend } from 'react-icons/io5';
import api from '../api/client';
import styles from './support.module.css';

// Messages are saved by the backend and delivered live over Ably. This account can only listen:
//   support:inbox          every new message from any user, used to keep the list current.
//   support:chat:{userId}  one channel per user: "message" from the user, "reply" from support.
const INBOX_CHANNEL = 'support:inbox';

interface ApiMessage {
  id: string;
  ts: number;
  text: string;
  from_support: boolean;
}

interface ApiConversation {
  user_id: number;
  last_ts: number;
  last_text: string;
}

interface ThreadMessage {
  id: string;
  ts: number;
  text: string;
  fromSupport: boolean;
  key?: string;
  pending?: boolean;
}

interface Conversation {
  userId: string;
  lastText: string;
  lastTs: number;
  unread: number;
}

type Status = 'connecting' | 'connected' | 'error';

const toThreadMessage = ({ id, ts, text, from_support }: ApiMessage): ThreadMessage => ({ id, ts, text, fromSupport: from_support });

const mergeThread = (current: ThreadMessage[], incoming: ThreadMessage[]): ThreadMessage[] => {
  const known = new Set(current.map((message) => message.id));
  const fresh = incoming.filter((message) => !known.has(message.id));
  return fresh.length ? [...current, ...fresh].sort((a, b) => a.ts - b.ts) : current;
};

// Swaps a reply that is still sending for the saved one. It is found by its temporary id, or by its text when the live copy
// arrives before the request answers. The key stays, so the bubble is not drawn a second time.
const settle = (current: ThreadMessage[], saved: ThreadMessage, pendingId?: string): ThreadMessage[] => {
  const isPending = (message: ThreadMessage) => message.pending && (pendingId ? message.id === pendingId : message.text === saved.text);
  if (current.some((message) => message.id === saved.id)) return pendingId ? current.filter((message) => !isPending(message)) : current;
  const sending = current.find(isPending);
  return sending ? mergeThread(current.filter((message) => message !== sending), [{ ...saved, key: sending.key }]) : mergeThread(current, [saved]);
};

const joinDraft = (failed: string, draft: string) => (draft ? `${failed}\n${draft}` : failed);

const formatTime = (ts: number) => new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const formatDay = (ts: number) => new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric' });
const isSameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();
const formatMessageDate = (ts: number) => {
  const date = new Date(ts);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.getFullYear() === today.getFullYear()
    ? date.toLocaleDateString([], { month: 'short', day: 'numeric' })
    : date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
};

export default function SupportView() {
  const [status, setStatus] = useState<Status>('connecting');
  const [conversations, setConversations] = useState<Record<string, Conversation>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [threadState, setThreadState] = useState<{ id: string | null; messages: ThreadMessage[] }>({ id: null, messages: [] });
  const [draft, setDraft] = useState('');
  const realtimeRef = useRef<Ably.Realtime | null>(null);
  const selectedRef = useRef<string | null>(null);
  // Replies that failed after the agent moved to another chat, given back when that chat is opened again.
  const failedRef = useRef<Record<string, string>>({});
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const realtime = new Ably.Realtime({
      // Short-lived token from the backend. Only the configured support account gets this access.
      authCallback: (_params, callback) => {
        api.get<{ role: string; token_request: Ably.TokenRequest }>('/support/token')
          .then((response) => {
            if (response.data.role !== 'support') throw new Error('Not a support account');
            callback(null, response.data.token_request);
          })
          .catch((error) => {
            if (!cancelled) setStatus('error');
            callback(error, null);
          });
      }
    });
    realtimeRef.current = realtime;
    realtime.connection.on('failed', () => { if (!cancelled) setStatus('error'); });

    const onInbox = (message: Ably.Message) => {
      if (message.name !== 'message' && message.name !== 'reply') return;
      const data = message.data as { text: string; ts: number; userId: number | string; fromSupport: boolean };
      const userId = String(data.userId);
      setConversations((previous) => {
        const existing = previous[userId];
        const unread = !data.fromSupport && selectedRef.current !== userId ? (existing?.unread ?? 0) + 1 : (existing?.unread ?? 0);
        return { ...previous, [userId]: { userId, lastText: data.text, lastTs: data.ts, unread } };
      });
    };

    const inbox = realtime.channels.get(INBOX_CHANNEL);
    Promise.all([
      inbox.subscribe(onInbox),
      api.get<ApiConversation[]>('/support/conversations').then((response) => {
        if (cancelled) return;
        setConversations((previous) => {
          const next = { ...previous };
          for (const item of response.data) {
            const userId = String(item.user_id);
            const existing = next[userId];
            if (!existing || existing.lastTs < item.last_ts) {
              next[userId] = { userId, lastText: item.last_text, lastTs: item.last_ts, unread: existing?.unread ?? 0 };
            }
          }
          return next;
        });
      })
    ])
      .then(() => { if (!cancelled) setStatus('connected'); })
      .catch(() => { if (!cancelled) setStatus('error'); });

    return () => {
      cancelled = true;
      inbox.unsubscribe(onInbox);
      realtime.close();
      realtimeRef.current = null;
    };
  }, []);

  useEffect(() => {
    const realtime = realtimeRef.current;
    if (!selectedId || !realtime) return;
    let cancelled = false;
    const chat = realtime.channels.get(`support:chat:${selectedId}`);
    const updateThread = (update: (current: ThreadMessage[]) => ThreadMessage[]) => {
      if (cancelled) return;
      setThreadState((previous) => ({ id: selectedId, messages: update(previous.id === selectedId ? previous.messages : []) }));
    };
    const onMessage = (message: Ably.Message) => {
      if (message.name !== 'message' && message.name !== 'reply') return;
      const { id, text, ts } = message.data as { id: string; text: string; ts: number };
      const incoming = { id, text, ts, fromSupport: message.name === 'reply' };
      updateThread((current) => incoming.fromSupport ? settle(current, incoming) : mergeThread(current, [incoming]));
    };
    // Listen first, then load history, so a message arriving in between is not lost (ids de-duplicate).
    chat.subscribe(onMessage).catch(() => { if (!cancelled) setStatus('error'); });
    api.get<ApiMessage[]>(`/support/conversations/${selectedId}/messages`)
      .then((response) => updateThread((current) => mergeThread(current, response.data.map(toThreadMessage))))
      .catch(() => { if (!cancelled) setStatus('error'); });
    return () => {
      cancelled = true;
      chat.unsubscribe(onMessage);
      realtime.channels.release(`support:chat:${selectedId}`);
    };
  }, [selectedId]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [threadState]);

  const thread = threadState.id === selectedId ? threadState.messages : [];
  const sorted = useMemo(() => Object.values(conversations).sort((a, b) => b.lastTs - a.lastTs), [conversations]);
  const selected = selectedId ? conversations[selectedId] : undefined;

  const select = (userId: string) => {
    selectedRef.current = userId;
    setSelectedId(userId);
    const failed = failedRef.current[userId];
    if (failed) {
      delete failedRef.current[userId];
      setDraft((current) => joinDraft(failed, current));
    }
    setConversations((previous) => previous[userId] ? { ...previous, [userId]: { ...previous[userId], unread: 0 } } : previous);
  };

  const reply = async () => {
    const text = draft.trim();
    if (!text || !selectedId) return;
    const userId = selectedId;
    const pendingId = `pending-${Date.now()}-${Math.random()}`;
    // Another chat may be open by the time the request answers, and that one must stay as it is.
    const updateThread = (update: (current: ThreadMessage[]) => ThreadMessage[]) =>
      setThreadState((previous) => previous.id === userId ? { id: userId, messages: update(previous.messages) } : previous);
    setDraft('');
    setThreadState((previous) => ({
      id: userId,
      messages: [...(previous.id === userId ? previous.messages : []), { id: pendingId, key: pendingId, text, ts: Date.now(), fromSupport: true, pending: true }]
    }));
    try {
      const { data } = await api.post<ApiMessage>(`/support/conversations/${userId}/messages`, { message: text });
      updateThread((current) => settle(current, toThreadMessage(data), pendingId));
    } catch {
      updateThread((current) => current.filter((message) => message.id !== pendingId));
      if (selectedRef.current === userId) setDraft((current) => joinDraft(text, current));
      else failedRef.current[userId] = failedRef.current[userId] ? joinDraft(failedRef.current[userId], text) : text;
    }
  };

  if (status === 'error') {
    return <div className={styles.notice}>Support chat is unavailable. This account must match SUPPORT_AGENT_EMAIL on the backend.</div>;
  }

  return (
    <div className={styles.container}>
      <aside className={styles.list}>
        {sorted.length === 0 && (
          <p className={styles.empty}>{status === 'connecting' ? 'Connecting...' : 'No conversations yet.'}</p>
        )}
        {sorted.map((conversation) => (
          <button
            type="button"
            key={conversation.userId}
            onClick={() => select(conversation.userId)}
            className={clsx(styles.list__item, { [styles.is__active]: conversation.userId === selectedId })}
          >
            <div className={styles.list__top}>
              <span className={styles.list__name}>User {conversation.userId}</span>
              <span className={styles.list__time}>{formatDay(conversation.lastTs)}</span>
            </div>
            <div className={styles.list__bottom}>
              <span className={styles.list__preview}>{conversation.lastText}</span>
              {conversation.unread > 0 && <span className={styles.badge}>{conversation.unread}</span>}
            </div>
          </button>
        ))}
      </aside>

      <section className={styles.chat}>
        {!selected ? (
          <p className={styles.empty}>Select a conversation to reply.</p>
        ) : (
          <>
            <header className={styles.chat__header}>
              <span className={styles.list__name}>User {selected.userId}</span>
            </header>
            <div className={styles.messages}>
              {thread.map((message, index) => {
                const previous = thread[index - 1];
                const showDate = !previous || !isSameDay(previous.ts, message.ts);
                return (
                  <Fragment key={message.key ?? message.id}>
                    {showDate && (
                      <div className={styles.date__divider}>
                        <span>{formatMessageDate(message.ts)}</span>
                      </div>
                    )}
                    <div className={clsx(styles.message, message.fromSupport ? styles.self : styles.other, { [styles.is__sending]: message.pending })}>
                      <div className={styles.bubble}>{message.text}</div>
                      {message.pending
                        ? <span className={styles.sending} role="status" aria-label="Sending" />
                        : <span className={styles.message__time}>{formatTime(message.ts)}</span>}
                    </div>
                  </Fragment>
                );
              })}
              <div ref={threadEndRef} />
            </div>
            <div className={styles.composer}>
              <textarea
                rows={1}
                value={draft}
                className={styles.textarea}
                placeholder="Type a reply..."
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    reply();
                  }
                }}
              />
              <button type="button" className={styles.send} onClick={reply} disabled={!draft.trim()} aria-label="Send reply">
                <IoSend size={16} />
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
