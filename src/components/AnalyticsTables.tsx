import { useState, useEffect, useMemo } from 'react';
import { FaChevronRight } from 'react-icons/fa6';
import styles from './table.module.css';
import Pagination from './Pagination';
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

  // Filters apply to the rows of the current page only
  const filteredVisitors = useMemo(() => {
    return visitors.filter((v) => {
      if (
        visitorFilters.anonymous_id.trim() &&
        !v.anonymous_id.toLowerCase().includes(visitorFilters.anonymous_id.toLowerCase())
      ) {
        return false;
      }
      if (
        visitorFilters.device_type !== 'all' &&
        v.device_type.toLowerCase() !== visitorFilters.device_type.toLowerCase()
      ) {
        return false;
      }
      if (
        visitorFilters.timezone.trim() &&
        !v.timezone.toLowerCase().includes(visitorFilters.timezone.toLowerCase())
      ) {
        return false;
      }
      if (
        visitorFilters.number_of_visits.trim() &&
        !String(v.number_of_visits).includes(visitorFilters.number_of_visits.trim())
      ) {
        return false;
      }
      if (
        visitorFilters.navigations.trim() &&
        !String(v.navigations).includes(visitorFilters.navigations.trim())
      ) {
        return false;
      }
      if (
        visitorFilters.clicks.trim() &&
        !String(v.clicks).includes(visitorFilters.clicks.trim())
      ) {
        return false;
      }
      if (
        visitorFilters.last_visited.trim() &&
        !formatDate(v.last_visited).toLowerCase().includes(visitorFilters.last_visited.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [visitors, visitorFilters]);

  const filteredMessages = useMemo(() => {
    return messages.filter((m) => {
      if (
        messageFilters.from.trim() &&
        !m.name.toLowerCase().includes(messageFilters.from.toLowerCase()) &&
        !m.email.toLowerCase().includes(messageFilters.from.toLowerCase())
      ) {
        return false;
      }
      if (
        messageFilters.subject.trim() &&
        !m.subject.toLowerCase().includes(messageFilters.subject.toLowerCase())
      ) {
        return false;
      }
      if (
        messageFilters.message.trim() &&
        !m.message.toLowerCase().includes(messageFilters.message.toLowerCase())
      ) {
        return false;
      }
      if (
        messageFilters.phone.trim() &&
        (!m.phone || !m.phone.toLowerCase().includes(messageFilters.phone.toLowerCase()))
      ) {
        return false;
      }
      if (
        messageFilters.created_at.trim() &&
        !formatDate(m.created_at).toLowerCase().includes(messageFilters.created_at.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [messages, messageFilters]);

  const filteredEmails = useMemo(() => {
    return emails.filter((e) => {
      if (
        emailFilters.email.trim() &&
        !e.email.toLowerCase().includes(emailFilters.email.toLowerCase())
      ) {
        return false;
      }
      if (
        emailFilters.created_at.trim() &&
        !formatDate(e.created_at).toLowerCase().includes(emailFilters.created_at.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [emails, emailFilters]);

  // Tab badges show the filtered count of the current page while filtering, else the server total
  const visitorsCount = hasVisitorFilters ? filteredVisitors.length : visitorsTotal;
  const messagesCount = hasMessageFilters ? filteredMessages.length : messagesTotal;
  const emailsCount = hasEmailFilters ? filteredEmails.length : emailsTotal;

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
    fetchVisitorsTable(visitorsPage, limit)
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
  }, [visitorsPage]);

  // Fetch messages
  useEffect(() => {
    let isCancelled = false;
    setMessagesLoading(true);
    fetchMessagesTable(messagesPage, limit)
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
  }, [messagesPage]);

  // Fetch emails
  useEffect(() => {
    let isCancelled = false;
    setEmailsLoading(true);
    fetchEmailsTable(emailsPage, limit)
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
  }, [emailsPage]);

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
          {visitorsLoading ? (
            <div className={styles.loading__state}>Loading visitors...</div>
          ) : filteredVisitors.length === 0 && !hasVisitorFilters ? (
            <div className={styles.empty__state}>Nothing to show yet</div>
          ) : (
            <>
              <table className={styles.table}>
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
                      <input
                        type="text"
                        className={styles.column__filter__input}
                        placeholder="Filter date..."
                        value={visitorFilters.last_visited}
                        onChange={(e) =>
                          setVisitorFilters((prev) => ({
                            ...prev,
                            last_visited: e.target.value,
                          }))
                        }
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
          {messagesLoading ? (
            <div className={styles.loading__state}>Loading messages...</div>
          ) : filteredMessages.length === 0 && !hasMessageFilters ? (
            <div className={styles.empty__state}>Nothing to show yet</div>
          ) : (
            <>
              <table className={styles.table}>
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
                      <input
                        type="text"
                        className={styles.column__filter__input}
                        placeholder="Filter date..."
                        value={messageFilters.created_at}
                        onChange={(e) =>
                          setMessageFilters((prev) => ({
                            ...prev,
                            created_at: e.target.value,
                          }))
                        }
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
          {emailsLoading ? (
            <div className={styles.loading__state}>Loading emails...</div>
          ) : filteredEmails.length === 0 && !hasEmailFilters ? (
            <div className={styles.empty__state}>Nothing to show yet</div>
          ) : (
            <>
              <table className={styles.table}>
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
                      <input
                        type="text"
                        className={styles.column__filter__input}
                        placeholder="Filter date..."
                        value={emailFilters.created_at}
                        onChange={(e) =>
                          setEmailFilters((prev) => ({
                            ...prev,
                            created_at: e.target.value,
                          }))
                        }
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
