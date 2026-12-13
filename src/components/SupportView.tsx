import * as Ably from 'ably';
import clsx from 'clsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { IoSend } from 'react-icons/io5';
import api from '../api/client';
import styles from './support.module.css';

// Chat protocol shared with the Kitaab app (no database, Ably only):
//   support:inbox          users publish "message" here so conversations can be discovered.
//   support:chat:{userId}  per-user channel: users publish "message", support publishes "reply".
// Enable "Persist all messages" for the `support` namespace in the Ably dashboard,
// otherwise Ably keeps history for only about two minutes.
const INBOX_CHANNEL = 'support:inbox';
const HISTORY_LIMIT = '100';

interface InboxPayload {
  id: string;
  ts: number;
  text: string;
  name: string;
  email: string;
  userId: number | string;
}

interface ThreadMessage {
  id: string;
  ts: number;
  text: string;
  fromSupport: boolean;
}

interface Conversation {
  userId: string;
  name: string;
  email: string;
  lastText: string;
  lastTs: number;
  unread: number;
}

type Status = 'connecting' | 'connected' | 'error';

const formatTime = (ts: number) => new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const formatDay = (ts: number) => new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric' });

export default function SupportView() {
  const [status, setStatus] = useState<Status>('connecting');
  const [conversations, setConversations] = useState<Record<string, Conversation>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [threadState, setThreadState] = useState<{ id: string | null; messages: ThreadMessage[] }>({ id: null, messages: [] });
  const [draft, setDraft] = useState('');
  const realtimeRef = useRef<Ably.Realtime | null>(null);
  const selectedRef = useRef<string | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const connectedAt = Date.now();
    const realtime = new Ably.Realtime({
      // Short-lived token from the backend. Only the configured support account gets full access.
      authCallback: (_params, callback) => {
        api.get<{ role: string; token_request: Ably.TokenRequest }>('/support/token')
          .then((response) => {
            if (response.data.role !== 'support') throw new Error('Not a support account');
            callback(null, response.data.token_request);
          })
          .catch((error) => {
            setStatus('error');
            callback(error, null);
          });
      }
    });
    realtimeRef.current = realtime;
    const inbox = realtime.channels.get(INBOX_CHANNEL, { params: { rewind: HISTORY_LIMIT } });

    const onInbox = (message: Ably.Message) => {
      if (message.name !== 'message') return;
      const data = message.data as InboxPayload;
      const userId = String(data.userId);
      const isLive = data.ts >= connectedAt;
      setConversations((previous) => {
        const existing = previous[userId];
        if (existing && existing.lastTs > data.ts) {
          return previous;
        }
        const unread = isLive && selectedRef.current !== userId ? (existing?.unread ?? 0) + 1 : (existing?.unread ?? 0);
        return { ...previous, [userId]: { userId, name: data.name, email: data.email, lastText: data.text, lastTs: data.ts, unread } };
      });
    };

    inbox.subscribe(onInbox).then(() => setStatus('connected')).catch(() => setStatus('error'));
    realtime.connection.on('failed', () => setStatus('error'));

    return () => {
      inbox.unsubscribe(onInbox);
      realtime.close();
      realtimeRef.current = null;
    };
  }, []);

  useEffect(() => {
    const realtime = realtimeRef.current;
    if (!selectedId || !realtime) return;
    const chat = realtime.channels.get(`support:chat:${selectedId}`, { params: { rewind: HISTORY_LIMIT } });
    const onMessage = (message: Ably.Message) => {
      if (message.name !== 'message' && message.name !== 'reply') return;
      const data = message.data as { id: string; text: string; ts: number };
      setThreadState((previous) => {
        const messages = previous.id === selectedId ? previous.messages : [];
        if (messages.some((item) => item.id === data.id)) return previous;
        return {
          id: selectedId,
          messages: [...messages, { id: data.id, ts: data.ts, text: data.text, fromSupport: message.name === 'reply' }].sort((a, b) => a.ts - b.ts)
        };
      });
    };
    chat.subscribe(onMessage).catch(() => setStatus('error'));
    return () => {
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
    setConversations((previous) => previous[userId] ? { ...previous, [userId]: { ...previous[userId], unread: 0 } } : previous);
  };

  const reply = async () => {
    const text = draft.trim();
    const realtime = realtimeRef.current;
    if (!text || !selectedId || !realtime) return;
    setDraft('');
    try {
      await realtime.channels.get(`support:chat:${selectedId}`).publish('reply', {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        text,
        ts: Date.now()
      });
    } catch {
      setDraft(text);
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
              <span className={styles.list__name}>{conversation.name || conversation.email}</span>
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
              <span className={styles.list__name}>{selected.name || 'User'}</span>
              <span className={styles.list__time}>{selected.email} · ID {selected.userId}</span>
            </header>
            <div className={styles.messages}>
              {thread.map((message) => (
                <div key={message.id} className={clsx(styles.message, message.fromSupport ? styles.self : styles.other)}>
                  <div className={styles.bubble}>{message.text}</div>
                  <span className={styles.message__time}>{formatTime(message.ts)}</span>
                </div>
              ))}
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
