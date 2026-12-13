import { useState, useEffect, useMemo } from 'react';
import { FaChevronRight } from 'react-icons/fa6';
import styles from './table.module.css';
import Pagination from './Pagination';
import DatePicker from './DatePicker';
import Dropdown from './Dropdown';
import MessageModal from './MessageModal';
import VisitorDetails from './VisitorDetails';
import {
  fetchVisitorsTable,
  fetchMessagesTable,
  fetchEmailsTable,
} from '../api/analytics';
import type {
  VisitorItem,
  MessageItem,
  EmailItem,
} from '../api/analytics';
import { dayParams, idParam, rangeParams, useDebounced } from '../utils/serverFilters';
import type { FilterParams } from '../utils/serverFilters';

export type TableTab = 'visitors' | 'messages' | 'emails';

function formatDate(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
}

export default function AnalyticsTables() {
  const [activeTab, setActiveTab] = useState<TableTab>('visitors');

  // Visitors state
  const [visitors, setVisitors] = useState<VisitorItem[]>([]);
  const [visitorsTotal, setVisitorsTotal] = useState(0);
  const [visitorsPage, setVisitorsPage] = useState(1);
  const [visitorsLoading, setVisitorsLoading] = useState(false);

  // Messages state
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [messagesTotal, setMessagesTotal] = useState(0);
  const [messagesPage, setMessagesPage] = useState(1);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<MessageItem | null>(null);
  const [selectedVisitor, setSelectedVisitor] = useState<VisitorItem | null>(null);

  // Emails state
  const [emails, setEmails] = useState<EmailItem[]>([]);
  const [emailsTotal, setEmailsTotal] = useState(0);
  const [emailsPage, setEmailsPage] = useState(1);
  const [emailsLoading, setEmailsLoading] = useState(false);

  // Dedicated column filters for Visitors
  const [visitorFilters, setVisitorFilters] = useState({
    anonymous_id: '',
    device_type: 'all',
    timezone: '',
    number_of_visits: '',
    navigations: '',
    clicks: '',
    last_visited: '',
  });

  // Dedicated column filters for Messages
  const [messageFilters, setMessageFilters] = useState({
    from: '',
    subject: '',
    message: '',
    phone: '',
    created_at: '',
  });

  // Dedicated column filters for Emails
  const [emailFilters, setEmailFilters] = useState({
    email: '',
    created_at: '',
  });

  const limit = 10;

  const hasVisitorFilters = Object.values(visitorFilters).some((v) => v !== '' && v !== 'all');
  const hasMessageFilters = Object.values(messageFilters).some((v) => v !== '');
  const hasEmailFilters = Object.values(emailFilters).some((v) => v !== '');

  // Filters are applied by the server, across all pages
  const exact = (value: string): number | undefined => idParam(value);
  const text = (value: string): string | undefined => value.trim() || undefined;

  const debouncedVisitorFilters = useDebounced(visitorFilters);
  const debouncedMessageFilters = useDebounced(messageFilters);
  const debouncedEmailFilters = useDebounced(emailFilters);

  const visitorParams = useMemo<FilterParams>(() => {
    const f = debouncedVisitorFilters;
    const range = (key: string, value: string): FilterParams => {
      const n = exact(value);
      return n === undefined ? {} : { [`${key}_min`]: n, [`${key}_max`]: n };
    };
    return {
      anonymous_id_search: text(f.anonymous_id),
      device_type: f.device_type === 'all' ? undefined : f.device_type,
      timezone_search: text(f.timezone),
      ...range('number_of_visits', f.number_of_visits),
      ...range('navigations', f.navigations),
      ...range('clicks', f.clicks),
      ...rangeParams(f.last_visited, 'last_visited_from', 'last_visited_to'),
    };
  }, [debouncedVisitorFilters]);

  const messageParams = useMemo<FilterParams>(() => {
    const f = debouncedMessageFilters;
    const from = f.from.trim();
    return {
      // "From" shows name and email: the server matches either one
      from_search: from || undefined,
      subject_search: text(f.subject),
      message_search: text(f.message),
      phone_search: text(f.phone),
      ...dayParams(f.created_at),
    };
  }, [debouncedMessageFilters]);

  const emailParams = useMemo<FilterParams>(
    () => ({ email_search: text(debouncedEmailFilters.email), ...dayParams(debouncedEmailFilters.created_at) }),
    [debouncedEmailFilters]
  );

  // Back to page 1 whenever the filters change
  useEffect(() => setVisitorsPage(1), [visitorParams]);
  useEffect(() => setMessagesPage(1), [messageParams]);
  useEffect(() => setEmailsPage(1), [emailParams]);

  const visitorsCount = visitorsTotal;
  const messagesCount = messagesTotal;
  const emailsCount = emailsTotal;
  const filteredVisitors = visitors;
  const filteredMessages = messages;
  const filteredEmails = emails;

  const handleTabChange = (tab: TableTab) => {
    setActiveTab(tab);
    setVisitorsPage(1);
    setMessagesPage(1);
    setEmailsPage(1);
  };

  // Fetch visitors
  useEffect(() => {
    let isCancelled = false;
    setVisitorsLoading(true);
    fetchVisitorsTable(visitorsPage, limit, visitorParams)
      .then((data) => {
        if (!isCancelled) {
          setVisitors(data.rows || []);
          setVisitorsTotal(data.total || 0);
        }
      })
      .catch((err) => {
        console.error('Failed to load visitors table:', err);
      })
      .finally(() => {
        if (!isCancelled) setVisitorsLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [visitorsPage, visitorParams]);

  // Fetch messages
  useEffect(() => {
    let isCancelled = false;
    setMessagesLoading(true);
    fetchMessagesTable(messagesPage, limit, messageParams)
      .then((data) => {
        if (!isCancelled) {
          setMessages(data.rows || []);
          setMessagesTotal(data.total || 0);
        }
      })
      .catch((err) => {
        console.error('Failed to load messages table:', err);
      })
      .finally(() => {
        if (!isCancelled) setMessagesLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [messagesPage, messageParams]);

  // Fetch emails
  useEffect(() => {
    let isCancelled = false;
    setEmailsLoading(true);
    fetchEmailsTable(emailsPage, limit, emailParams)
      .then((data) => {
        if (!isCancelled) {
          setEmails(data.rows || []);
          setEmailsTotal(data.total || 0);
        }
      })
      .catch((err) => {
        console.error('Failed to load emails table:', err);
      })
      .finally(() => {
        if (!isCancelled) setEmailsLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [emailsPage, emailParams]);

  return (
    <div className={styles.tables__card}>
      {/* Tab Selectors & Clear Filters */}
      <div className={styles.tabs__header}>
        <div className={styles.tabs__group}>
          <button
            type="button"
            className={`${styles.tab__btn} ${
              activeTab === 'visitors' ? styles.tab__active : ''
            }`}
            onClick={() => handleTabChange('visitors')}
          >
            Visitors
            <span className={styles.tab__count}>
              {visitorsCount}
            </span>
          </button>
          <button
            type="button"
            className={`${styles.tab__btn} ${
              activeTab === 'messages' ? styles.tab__active : ''
            }`}
            onClick={() => handleTabChange('messages')}
          >
            Messages
            <span className={styles.tab__count}>
              {messagesCount}
            </span>
          </button>
          <button
            type="button"
            className={`${styles.tab__btn} ${
              activeTab === 'emails' ? styles.tab__active : ''
            }`}
            onClick={() => handleTabChange('emails')}
          >
            Emails
            <span className={styles.tab__count}>
              {emailsCount}
            </span>
          </button>
        </div>

        {((activeTab === 'visitors' && hasVisitorFilters) ||
          (activeTab === 'messages' && hasMessageFilters) ||
          (activeTab === 'emails' && hasEmailFilters)) && (
          <button
            type="button"
            className={styles.clear__filters__btn}
            onClick={() => {
              if (activeTab === 'visitors') {
                setVisitorFilters({
                  anonymous_id: '',
                  device_type: 'all',
                  timezone: '',
                  number_of_visits: '',
                  navigations: '',
                  clicks: '',
                  last_visited: '',
                });
              } else if (activeTab === 'messages') {
                setMessageFilters({
                  from: '',
                  subject: '',
                  message: '',
                  phone: '',
                  created_at: '',
                });
              } else {
                setEmailFilters({
                  email: '',
                  created_at: '',
                });
              }
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      <hr className={styles.fading__line} />

      {/* Table 1: Visitors */}
      {activeTab === 'visitors' && (
        <div className={styles.table__wrapper}>
          {visitorsLoading && !hasVisitorFilters ? (
            <div className={styles.loading__state}>Loading visitors...</div>
          ) : filteredVisitors.length === 0 && !hasVisitorFilters ? (
            <div className={styles.empty__state}>Nothing to show yet</div>
          ) : (
            <>
              <table className={styles.table} style={visitorsLoading ? { opacity: 0.6 } : undefined}>
                <thead>
                  <tr>
                    <th>Anonymous ID</th>
                    <th>Device</th>
                    <th>Timezone</th>
                    <th>Visits</th>
                    <th>Navigations</th>
                    <th>Clicks</th>
                    <th>Last visited</th>
                    <th className={styles.details__cell}></th>
                  </tr>
                  <tr className={styles.filter__row}>
                    <th>
                      <input
                        type="text"
                        className={styles.column__filter__input}
                        placeholder="Filter ID..."
                        value={visitorFilters.anonymous_id}
                        onChange={(e) =>
                          setVisitorFilters((prev) => ({
                            ...prev,
                            anonymous_id: e.target.value,
                          }))
                        }
                      />
                    </th>
                    <th>
                      <Dropdown
                        size="sm"
                        value={visitorFilters.device_type}
                        onChange={(val) =>
                          setVisitorFilters((prev) => ({
                            ...prev,
                            device_type: val,
                          }))
                        }
                        options={[
                          { label: 'All', value: 'all' },
                          { label: 'Desktop', value: 'desktop' },
                          { label: 'Mobile', value: 'mobile' },
                          { label: 'Tablet', value: 'tablet' },
                        ]}
                      />
                    </th>
                    <th>
                      <input
                        type="text"
                        className={styles.column__filter__input}
                        placeholder="Filter timezone..."
                        value={visitorFilters.timezone}
                        onChange={(e) =>
                          setVisitorFilters((prev) => ({
                            ...prev,
                            timezone: e.target.value,
                          }))
                        }
                      />
                    </th>
                    <th>
                      <input
                        type="text"
                        className={styles.column__filter__input}
                        placeholder="Visits..."
                        value={visitorFilters.number_of_visits}
                        onChange={(e) =>
                          setVisitorFilters((prev) => ({
                            ...prev,
                            number_of_visits: e.target.value,
                          }))
                        }
                      />
                    </th>
                    <th>
                      <input
                        type="text"
                        className={styles.column__filter__input}
                        placeholder="Navs..."
                        value={visitorFilters.navigations}
                        onChange={(e) =>
                          setVisitorFilters((prev) => ({
                            ...prev,
                            navigations: e.target.value,
                          }))
                        }
                      />
                    </th>
                    <th>
                      <input
                        type="text"
                        className={styles.column__filter__input}
                        placeholder="Clicks..."
                        value={visitorFilters.clicks}
                        onChange={(e) =>
                          setVisitorFilters((prev) => ({
                            ...prev,
                            clicks: e.target.value,
                          }))
                        }
                      />
                    </th>
                    <th>
                      <DatePicker
  value={visitorFilters.last_visited}
  onChange={(v) => setVisitorFilters((prev) => ({ ...prev, last_visited: v }))}
/>
                    </th>
                    <th className={styles.details__cell}></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredVisitors.length === 0 && (
                    <tr>
                      <td colSpan={8} className={styles.empty__state}>No matching visitors</td>
                    </tr>
                  )}
                  {filteredVisitors.map((row) => (
                    <tr key={row.id}>
                      <td className={styles.mono}>{row.anonymous_id}</td>
                      <td>
                        <span className={styles.device__badge}>
                          {row.device_type}
                        </span>
                      </td>
                      <td>{row.timezone}</td>
                      <td className={styles.num}>{row.number_of_visits}</td>
                      <td className={styles.num}>{row.navigations}</td>
                      <td className={styles.num}>{row.clicks}</td>
                      <td className={styles.date}>{formatDate(row.last_visited)}</td>
                      <td className={styles.details__cell}>
                        <button
                          type="button"
                          className={styles.details__btn}
                          aria-label={`View details for visitor ${row.anonymous_id}`}
                          title="View details"
                          onClick={() => setSelectedVisitor(row)}
                        >
                          <FaChevronRight size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination
                currentPage={visitorsPage}
                totalItems={visitorsTotal}
                itemsPerPage={limit}
                onPageChange={setVisitorsPage}
              />
            </>
          )}
        </div>
      )}

      {/* Table 2: Messages */}
      {activeTab === 'messages' && (
        <div className={styles.table__wrapper}>
          {messagesLoading && !hasMessageFilters ? (
            <div className={styles.loading__state}>Loading messages...</div>
          ) : filteredMessages.length === 0 && !hasMessageFilters ? (
            <div className={styles.empty__state}>Nothing to show yet</div>
          ) : (
            <>
              <table className={styles.table} style={messagesLoading ? { opacity: 0.6 } : undefined}>
                <thead>
                  <tr>
                    <th>From</th>
                    <th>Subject</th>
                    <th>Message</th>
                    <th>Phone</th>
                    <th>Received</th>
                    <th className={styles.details__cell}></th>
                  </tr>
                  <tr className={styles.filter__row}>
                    <th>
                      <input
                        type="text"
                        className={styles.column__filter__input}
                        placeholder="Filter name / email..."
                        value={messageFilters.from}
                        onChange={(e) =>
                          setMessageFilters((prev) => ({
                            ...prev,
                            from: e.target.value,
                          }))
                        }
                      />
                    </th>
                    <th>
                      <input
                        type="text"
                        className={styles.column__filter__input}
                        placeholder="Filter subject..."
                        value={messageFilters.subject}
                        onChange={(e) =>
                          setMessageFilters((prev) => ({
                            ...prev,
                            subject: e.target.value,
                          }))
                        }
                      />
                    </th>
                    <th>
                      <input
                        type="text"
                        className={styles.column__filter__input}
                        placeholder="Filter message..."
                        value={messageFilters.message}
                        onChange={(e) =>
                          setMessageFilters((prev) => ({
                            ...prev,
                            message: e.target.value,
                          }))
                        }
                      />
                    </th>
                    <th>
                      <input
                        type="text"
                        className={styles.column__filter__input}
                        placeholder="Filter phone..."
                        value={messageFilters.phone}
                        onChange={(e) =>
                          setMessageFilters((prev) => ({
                            ...prev,
                            phone: e.target.value,
                          }))
                        }
                      />
                    </th>
                    <th>
                      <DatePicker
  value={messageFilters.created_at}
  onChange={(v) => setMessageFilters((prev) => ({ ...prev, created_at: v }))}
/>
                    </th>
                    <th className={styles.details__cell}></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMessages.length === 0 && (
                    <tr>
                      <td colSpan={6} className={styles.empty__state}>No matching messages</td>
                    </tr>
                  )}
                  {filteredMessages.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <div className={styles.user__info}>
                          <span className={styles.user__name}>{row.name}</span>
                          <span className={styles.user__email}>{row.email}</span>
                        </div>
                      </td>
                      <td className={styles.subject}>{row.subject}</td>
                      <td className={styles.message__cell} title={row.message}>{row.message}</td>
                      <td>{row.phone || <span className={styles.dash}>—</span>}</td>
                      <td className={styles.date}>{formatDate(row.created_at)}</td>
                      <td className={styles.details__cell}>
                        <button
                          type="button"
                          className={styles.details__btn}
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
              <Pagination
                currentPage={messagesPage}
                totalItems={messagesTotal}
                itemsPerPage={limit}
                onPageChange={setMessagesPage}
              />
            </>
          )}
        </div>
      )}

      {/* Table 3: Emails */}
      {activeTab === 'emails' && (
        <div className={styles.table__wrapper}>
          {emailsLoading && !hasEmailFilters ? (
            <div className={styles.loading__state}>Loading emails...</div>
          ) : filteredEmails.length === 0 && !hasEmailFilters ? (
            <div className={styles.empty__state}>Nothing to show yet</div>
          ) : (
            <>
              <table className={styles.table} style={emailsLoading ? { opacity: 0.6 } : undefined}>
                <thead>
                  <tr>
                    <th>Email</th>
                    <th>Received</th>
                  </tr>
                  <tr className={styles.filter__row}>
                    <th>
                      <input
                        type="text"
                        className={styles.column__filter__input}
                        placeholder="Filter email..."
                        value={emailFilters.email}
                        onChange={(e) =>
                          setEmailFilters((prev) => ({
                            ...prev,
                            email: e.target.value,
                          }))
                        }
                      />
                    </th>
                    <th>
                      <DatePicker
  value={emailFilters.created_at}
  onChange={(v) => setEmailFilters((prev) => ({ ...prev, created_at: v }))}
/>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEmails.length === 0 && (
                    <tr>
                      <td colSpan={2} className={styles.empty__state}>No matching emails</td>
                    </tr>
                  )}
                  {filteredEmails.map((row) => (
                    <tr key={row.id}>
                      <td className={styles.email__cell}>{row.email}</td>
                      <td className={styles.date}>{formatDate(row.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination
                currentPage={emailsPage}
                totalItems={emailsTotal}
                itemsPerPage={limit}
                onPageChange={setEmailsPage}
              />
            </>
          )}
        </div>
      )}

      {selectedVisitor && (
        <VisitorDetails visitor={selectedVisitor} onClose={() => setSelectedVisitor(null)} />
      )}

      {selectedMessage && (
        <MessageModal message={selectedMessage} onClose={() => setSelectedMessage(null)} />
      )}
    </div>
  );
}
