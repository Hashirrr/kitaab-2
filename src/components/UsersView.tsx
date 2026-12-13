import { useState, useEffect, useMemo } from 'react';
import styles from './users.module.css';
import Pagination from './Pagination';
import DatePicker from './DatePicker';
import { FaChevronRight } from 'react-icons/fa6';
import Dropdown from './Dropdown';
import UserDetails from './UserDetails';
import { fetchUsersSummary, fetchUsersTable } from '../api/users';
import type { UserSummaryData, UserRow } from '../api/users';
import { idParam, rangeParams, useDebounced } from '../utils/serverFilters';

function formatDate(dateStr: string): string {
  try {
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
  } catch {
    return dateStr;
  }
}

const GENDER_COLORS: Record<string, string> = {
  male: '#505050',
  female: '#b5b5b5',
};

function genderColor(gender: string): string {
  return GENDER_COLORS[gender.toLowerCase()] || '#888888';
}

export default function UsersView() {
  const [summary, setSummary] = useState<UserSummaryData>({
    total_users: 0,
    gender_ratio: [],
    age_distribution: [],
  });
  const [users, setUsers] = useState<UserRow[]>([]);
  const [usersTotal, setUsersTotal] = useState(0);
  const [selectedUser, setSelectedUser] = useState<UserRow | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const limit = 10;

  // Individual column filters
  const [filters, setFilters] = useState({
    id: '',
    visitor_id: '',
    gender: 'all',
    age: '',
    email_status: 'all',
    two_factor: 'all',
    last_login: '',
  });

  const handleFilterChange = (field: keyof typeof filters, value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
    setPage(1);
  };

  const hasActiveFilters = Object.values(filters).some(
    (v) => v !== '' && v !== 'all'
  );

  // Filters are applied by the server, across all pages
  const debouncedFilters = useDebounced(filters);
  const serverFilters = useMemo(() => {
    const f = debouncedFilters;
    const params: Record<string, string | number | undefined> = {
      id: idParam(f.id),
      visitor_id: idParam(f.visitor_id),
      gender: f.gender === 'all' ? undefined : f.gender,
      email_verified: f.email_status === 'all' ? undefined : String(f.email_status === 'verified'),
      two_factor_enabled: f.two_factor === 'all' ? undefined : String(f.two_factor === 'on'),
    };
    Object.assign(params, rangeParams(f.last_login, 'last_login_at_from', 'last_login_at_to'));
    // Exact age N -> born after (today - (N+1) years) and on/before (today - N years)
    const age = idParam(f.age);
    if (age !== undefined) {
      const iso = (years: number, extraDays = 0) => {
        const d = new Date();
        d.setFullYear(d.getFullYear() - years);
        d.setDate(d.getDate() + extraDays);
        return d.toISOString().slice(0, 10);
      };
      params.dob_from = iso(age + 1, 1);
      params.dob_to = iso(age);
    }
    return params;
  }, [debouncedFilters]);

  const resetFilters = () => {
    setFilters({
      id: '',
      visitor_id: '',
      gender: 'all',
      age: '',
      email_status: 'all',
      two_factor: 'all',
      last_login: '',
    });
    setPage(1);
  };

  useEffect(() => {
    fetchUsersSummary()
      .then(setSummary)
      .catch((err) => console.error('Failed to load users summary:', err));
  }, []);

  useEffect(() => {
    let isCancelled = false;
    setFetching(true);
    fetchUsersTable(page, limit, serverFilters)
      .then((data) => {
        if (!isCancelled) {
          setUsers(data.rows || []);
          setUsersTotal(data.total || 0);
        }
      })
      .catch(console.error)
      .finally(() => {
        if (!isCancelled) {
          setLoading(false);
          setFetching(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [page, serverFilters]);

  const filteredUsers = users;

  const maxAgeCount = Math.max(...summary.age_distribution.map((a) => a.count), 1);

  return (
    <div className={styles.container}>
      {/* Overview Cards */}
      <div className={styles.cards__row}>
        {/* Empty card filling the rest of the first row */}
        <div className={`${styles.stat__card} ${styles.placeholder__card}`} aria-hidden="true" />

        {/* Total Users */}
        <div className={`${styles.stat__card} ${styles.total__card}`}>
          <div className={styles.card__header}>
            <span className={styles.card__title}>Total users</span>
            <hr className={styles.fading__line} />
          </div>
          <span className={styles.card__value}>{summary.total_users}</span>
        </div>

        {/* Gender Ratio Donut */}
        <div className={styles.stat__card}>
          <div className={styles.card__header}>
            <span className={styles.card__title}>Gender ratio</span>
            <hr className={styles.fading__line} />
          </div>
          <div className={styles.gender__wrapper}>
            <div className={styles.donut__svg__wrapper}>
              <svg viewBox="0 0 120 120" className={styles.donut__svg}>
                {summary.gender_ratio.map((g, i) => {
                  const circumference = 2 * Math.PI * 42;
                  const length = (g.percentage / 100) * circumference;
                  const offset = summary.gender_ratio
                    .slice(0, i)
                    .reduce((sum, prev) => sum + (prev.percentage / 100) * circumference, 0);
                  return (
                    <circle
                      key={g.gender}
                      cx="60"
                      cy="60"
                      r="42"
                      fill="transparent"
                      stroke={genderColor(g.gender)}
                      strokeWidth="16"
                      strokeDasharray={`${length} ${circumference}`}
                      strokeDashoffset={-offset}
                    />
                  );
                })}
              </svg>
              <div className={styles.donut__center}>
                <span className={styles.donut__center__num}>{summary.total_users}</span>
                <span className={styles.donut__center__label}>Total</span>
              </div>
            </div>
            <div className={styles.gender__legend}>
              {summary.gender_ratio.map((g) => (
                <div key={g.gender} className={styles.legend__item}>
                  <div className={styles.legend__left}>
                    <span
                      className={styles.color__dot}
                      style={{ backgroundColor: genderColor(g.gender) }}
                    />
                    <span>{g.gender}</span>
                  </div>
                  <span className={styles.legend__val}>
                    {g.count} · {g.percentage}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Age Distribution Progress */}
        <div className={styles.stat__card}>
          <div className={styles.card__header}>
            <span className={styles.card__title}>Age distribution</span>
            <hr className={styles.fading__line} />
          </div>
          <div className={styles.age__list}>
            {summary.age_distribution.map((a) => {
              const pct = Math.round((a.count / maxAgeCount) * 100);
              return (
                <div key={a.age} className={styles.age__item}>
                  <div className={styles.age__header}>
                    <span className={styles.age__label}>{a.age}</span>
                    <span className={styles.age__count}>{a.count}</span>
                  </div>
                  <div className={styles.progress__track}>
                    <div
                      className={styles.progress__fill}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* All Users Table Card */}
      <div className={styles.table__card}>
        <div className={styles.table__header}>
          <div className={styles.table__header__left}>
            <h3 className={styles.table__title}>All users</h3>
            <span className={styles.tab__count}>
              {usersTotal}
            </span>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              className={styles.clear__filters__btn}
              onClick={resetFilters}
            >
              Clear filters
            </button>
          )}
        </div>

        <hr className={styles.fading__line} />

        <div className={styles.table__wrapper}>
          {loading && !hasActiveFilters ? (
            <div className={styles.loading__state}>Loading users...</div>
          ) : filteredUsers.length === 0 && !hasActiveFilters ? (
            <div className={styles.empty__state}>Nothing to show yet</div>
          ) : (
            <>
              <table className={styles.table} style={fetching ? { opacity: 0.6 } : undefined}>
                <thead>
                  <tr>
                    <th>User ID</th>
                    <th>Visitor ID</th>
                    <th>Gender</th>
                    <th>Age</th>
                    <th>Email</th>
                    <th>2FA</th>
                    <th>Last login</th>
                    <th className={styles.action__col}></th>
                  </tr>
                  {/* Dedicated Per-Field Filters */}
                  <tr className={styles.filter__row}>
                    <th>
                      <input
                        type="text"
                        className={styles.column__filter__input}
                        placeholder="Filter user ID..."
                        value={filters.id}
                        onChange={(e) => handleFilterChange('id', e.target.value)}
                      />
                    </th>
                    <th>
                      <input
                        type="text"
                        className={styles.column__filter__input}
                        placeholder="Filter visitor ID..."
                        value={filters.visitor_id}
                        onChange={(e) => handleFilterChange('visitor_id', e.target.value)}
                      />
                    </th>
                    <th>
                      <Dropdown
                        size="sm"
                        value={filters.gender}
                        onChange={(val) => handleFilterChange('gender', val)}
                        options={[
                          { label: 'All', value: 'all' },
                          { label: 'Male', value: 'male' },
                          { label: 'Female', value: 'female' },
                        ]}
                      />
                    </th>
                    <th>
                      <input
                        type="text"
                        className={styles.column__filter__input}
                        placeholder="Age..."
                        value={filters.age}
                        onChange={(e) => handleFilterChange('age', e.target.value)}
                      />
                    </th>
                    <th>
                      <Dropdown
                        size="sm"
                        value={filters.email_status}
                        onChange={(val) => handleFilterChange('email_status', val)}
                        options={[
                          { label: 'All', value: 'all' },
                          { label: 'Verified', value: 'verified' },
                          { label: 'Unverified', value: 'unverified' },
                        ]}
                      />
                    </th>
                    <th>
                      <Dropdown
                        size="sm"
                        value={filters.two_factor}
                        onChange={(val) => handleFilterChange('two_factor', val)}
                        options={[
                          { label: 'All', value: 'all' },
                          { label: 'On', value: 'on' },
                          { label: 'Off', value: 'off' },
                        ]}
                      />
                    </th>
                    <th>
                      <DatePicker value={filters.last_login} onChange={(v) => handleFilterChange('last_login', v)} />
                    </th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={8} className={styles.empty__state}>No matching users</td>
                    </tr>
                  )}
                  {filteredUsers.map((row) => (
                    <tr key={row.id}>
                      <td className={styles.mono}>#{row.id}</td>
                      <td className={styles.mono}>#{row.visitor_id}</td>
                      <td className={styles.capitalize}>{row.gender}</td>
                      <td>{row.age}</td>
                      <td>
                        <span
                          className={
                            row.email_status === 'Verified'
                              ? styles.badge__verified
                              : styles.badge__unverified
                          }
                        >
                          {row.email_status}
                        </span>
                      </td>
                      <td>
                        <span
                          className={
                            row.two_factor === 'On'
                              ? styles.badge__2fa__on
                              : styles.badge__2fa__off
                          }
                        >
                          {row.two_factor}
                        </span>
                      </td>
                      <td className={styles.date}>{formatDate(row.last_login)}</td>
                      <td className={styles.arrow__cell}>
                        <button
                          type="button"
                          className={styles.details__btn}
                          aria-label={`View details for user ${row.id}`}
                          title="View details"
                          onClick={() => setSelectedUser(row)}
                        >
                          <FaChevronRight size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <Pagination
                currentPage={page}
                totalItems={usersTotal}
                itemsPerPage={limit}
                onPageChange={setPage}
              />
            </>
          )}
        </div>
      </div>

      {selectedUser && (
        <UserDetails user={selectedUser} onClose={() => setSelectedUser(null)} />
      )}
    </div>
  );
}
