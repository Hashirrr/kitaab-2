import { useEffect, useState } from 'react';
import { FaChevronRight } from 'react-icons/fa6';
import Modal from './Modal';
import MessageModal from './MessageModal';
import tableStyles from './table.module.css';
import styles from './visitordetails.module.css';
import {
  fetchVisitorUsers,
  fetchVisitorMessages,
  fetchVisitorEmails,
} from '../api/analytics';
import type {
  VisitorItem,
  VisitorUserItem,
  VisitorMessageItem,
  VisitorEmailItem,
} from '../api/analytics';

type DetailsTab = 'users' | 'messages' | 'emails';

interface VisitorDetailsProps {
  visitor: VisitorItem;
  onClose: () => void;
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function ageFromDob(dob: string | null): string {
  if (!dob) return '—';
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return '—';
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const beforeBirthday =
    now.getMonth() < birth.getMonth() ||
    (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate());
  if (beforeBirthday) age -= 1;
  return `${age} years`;
}

interface Section<T> {
  rows: T[];
  loading: boolean;
  error: boolean;
}

const initialSection = <T,>(): Section<T> => ({ rows: [], loading: true, error: false });

export default function VisitorDetails({ visitor, onClose }: VisitorDetailsProps) {
  const anonymousId = visitor.anonymous_id;
  const [activeTab, setActiveTab] = useState<DetailsTab>('users');
  const [users, setUsers] = useState<Section<VisitorUserItem>>(initialSection);
  const [messages, setMessages] = useState<Section<VisitorMessageItem>>(initialSection);
  const [emails, setEmails] = useState<Section<VisitorEmailItem>>(initialSection);
  const [selectedMessage, setSelectedMessage] = useState<VisitorMessageItem | null>(null);

  useEffect(() => {
    let isCancelled = false;

    const load = <T,>(
      request: Promise<{ details: T[] }>,
      set: (s: Section<T>) => void
    ) => {
      set(initialSection<T>());
      request
        .then((data) => {
          if (!isCancelled) set({ rows: data.details || [], loading: false, error: false });
        })
        .catch((err) => {
          console.error('Failed to load visitor details:', err);
          if (!isCancelled) set({ rows: [], loading: false, error: true });
        });
    };

    load(fetchVisitorUsers(anonymousId), setUsers);
    load(fetchVisitorMessages(anonymousId), setMessages);
    load(fetchVisitorEmails(anonymousId), setEmails);

    return () => {
      isCancelled = true;
    };
  }, [anonymousId]);

  const profile: { label: string; value: string; mono?: boolean; capitalize?: boolean }[] = [
    { label: 'Anonymous ID', value: anonymousId, mono: true },
    { label: 'Internal ID', value: String(visitor.id), mono: true },
    { label: 'Device', value: visitor.device_type, capitalize: true },
    { label: 'Timezone', value: visitor.timezone },
    { label: 'Visits', value: String(visitor.number_of_visits) },
    { label: 'Navigations', value: String(visitor.navigations) },
    { label: 'Clicks', value: String(visitor.clicks) },
    { label: 'Last visited', value: formatDate(visitor.last_visited) },
    { label: 'First seen', value: formatDate(visitor.created_at) },
  ];

  const renderState = (section: Section<unknown>, emptyText: string) => {
    if (section.loading) {
      return <div className={tableStyles.loading__state}>Loading...</div>;
    }
    if (section.error) {
      return <div className={tableStyles.empty__state}>Could not load this section</div>;
    }
    if (section.rows.length === 0) {
      return <div className={tableStyles.empty__state}>{emptyText}</div>;
    }
    return null;
  };

  return (
    <>
    <Modal title="Visitor details" size="lg" onClose={onClose}>
      <section className={styles.card}>
        <h2 className={styles.card__title}>Profile</h2>
        <dl className={styles.detail__grid}>
          {profile.map((item) => (
            <div key={item.label} className={styles.detail__row}>
              <dt>{item.label}</dt>
              <dd className={item.capitalize ? styles.capitalize : undefined}>
                {item.mono ? <code className={styles.mono}>{item.value}</code> : item.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <div className={tableStyles.tables__card}>
        <div className={tableStyles.tabs__header}>
          <div className={tableStyles.tabs__group}>
            {(
              [
                ['users', 'Users', users],
                ['messages', 'Messages', messages],
                ['emails', 'Emails', emails],
              ] as const
            ).map(([key, label, section]) => (
              <button
                key={key}
                type="button"
                className={`${tableStyles.tab__btn} ${
                  activeTab === key ? tableStyles.tab__active : ''
                }`}
                onClick={() => setActiveTab(key)}
              >
                {label}
                <span className={tableStyles.tab__count}>
                  {section.loading ? '…' : section.rows.length}
                </span>
              </button>
            ))}
          </div>
        </div>

        <hr className={tableStyles.fading__line} />

        <div className={`${tableStyles.table__wrapper} ${styles.fit__wrapper}`}>
          {activeTab === 'users' &&
            (renderState(users, 'No users linked to this visitor') ?? (
              <table className={`${tableStyles.table} ${styles.fit__table}`}>
                <colgroup>
                  <col style={{ width: '8%' }} />
                  <col style={{ width: '10%' }} />
                  <col style={{ width: '11%' }} />
                  <col style={{ width: '15%' }} />
                  <col style={{ width: '9%' }} />
                  <col style={{ width: '24%' }} />
                  <col style={{ width: '23%' }} />
                </colgroup>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Gender</th>
                    <th>Age</th>
                    <th>Email</th>
                    <th>2FA</th>
                    <th>Last login</th>
                    <th>Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {users.rows.map((row) => (
                    <tr key={row.id}>
                      <td className={tableStyles.mono}>#{row.id}</td>
                      <td className={styles.capitalize}>{row.gender || '—'}</td>
                      <td>{ageFromDob(row.dob)}</td>
                      <td>
                        <span
                          className={
                            row.email_verified ? styles.badge__on : styles.badge__off
                          }
                        >
                          {row.email_verified ? 'Verified' : 'Unverified'}
                        </span>
                      </td>
                      <td>
                        <span
                          className={
                            row.two_factor_enabled ? styles.badge__on : styles.badge__off
                          }
                        >
                          {row.two_factor_enabled ? 'On' : 'Off'}
                        </span>
                      </td>
                      <td className={tableStyles.date}>{formatDate(row.last_login_at)}</td>
                      <td className={tableStyles.date}>{formatDate(row.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}

          {activeTab === 'messages' &&
            (renderState(messages, 'No messages from this visitor') ?? (
              <table className={`${tableStyles.table} ${styles.fit__table}`}>
                <colgroup>
                  <col style={{ width: '24%' }} />
                  <col style={{ width: '20%' }} />
                  <col />
                  <col style={{ width: '14%' }} />
                  <col style={{ width: '18%' }} />
                  <col style={{ width: '56px' }} />
                </colgroup>
                <thead>
                  <tr>
                    <th>From</th>
                    <th>Subject</th>
                    <th>Message</th>
                    <th>Phone</th>
                    <th>Received</th>
                    <th className={`${tableStyles.details__cell} ${styles.fit__action}`}></th>
                  </tr>
                </thead>
                <tbody>
                  {messages.rows.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <div className={tableStyles.user__info}>
                          <span className={tableStyles.user__name}>{row.name}</span>
                          <span className={tableStyles.user__email}>{row.email}</span>
                        </div>
                      </td>
                      <td className={tableStyles.subject}>{row.subject}</td>
                      <td className={tableStyles.message__cell} title={row.message}>{row.message}</td>
                      <td>{row.phone || <span className={tableStyles.dash}>—</span>}</td>
                      <td className={tableStyles.date}>{formatDate(row.created_at)}</td>
                      <td className={`${tableStyles.details__cell} ${styles.fit__action}`}>
                        <button
                          type="button"
                          className={tableStyles.details__btn}
                          aria-label={`View message from ${row.name}`}
                          title="View message"
                          onClick={() => setSelectedMessage(row)}
                        >
                          <FaChevronRight size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}

          {activeTab === 'emails' &&
            (renderState(emails, 'No emails from this visitor') ?? (
              <table className={`${tableStyles.table} ${styles.fit__table}`}>
                <colgroup>
                  <col />
                  <col style={{ width: '30%' }} />
                </colgroup>
                <thead>
                  <tr>
                    <th>Email</th>
                    <th>Received</th>
                  </tr>
                </thead>
                <tbody>
                  {emails.rows.map((row) => (
                    <tr key={row.id}>
                      <td className={tableStyles.email__cell}>{row.email}</td>
                      <td className={tableStyles.date}>{formatDate(row.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}
        </div>
      </div>

    </Modal>

    {selectedMessage && (
      <MessageModal message={selectedMessage} onClose={() => setSelectedMessage(null)} />
    )}
    </>
  );
}
