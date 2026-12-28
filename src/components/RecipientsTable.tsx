import { useEffect, useMemo, useState } from 'react';
import Dropdown from './Dropdown';
import Pagination from './Pagination';
import tableStyles from './users.module.css';
import styles from './recommendations.module.css';
import { fetchUsersTable } from '../api/users';
import type { UsersTableResponse } from '../api/users';
import { MAX_RECIPIENTS } from '../api/recommendations';
import { idParam, useDebounced } from '../utils/serverFilters';

const LIMIT = 10;
const MAX_PAGE_SIZE = 100;
const NO_FILTERS = { id: '', gender: 'all', email_status: 'all' };

interface RecipientsTableProps {
  selected: Set<number>;
  onChange: (selected: Set<number>) => void;
  onError: (message: string) => void;
}

// The selection is kept across pages and filters.
export default function RecipientsTable({ selected, onChange, onError }: RecipientsTableProps) {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState(NO_FILTERS);
  const [selectingAll, setSelectingAll] = useState(false);
  const [result, setResult] = useState<{ request: string; data: UsersTableResponse | null; failed: boolean }>({ request: '', data: null, failed: false });

  const debounced = useDebounced(filters);
  const serverFilters = useMemo(() => ({
    id: idParam(debounced.id),
    gender: debounced.gender === 'all' ? undefined : debounced.gender,
    email_verified: debounced.email_status === 'all' ? undefined : String(debounced.email_status === 'verified'),
  }), [debounced]);

  const request = JSON.stringify([page, serverFilters]);
  const loading = result.request !== request || filters !== debounced;
  const rows = result.data?.rows ?? [];
  const total = result.data?.total ?? 0;

  useEffect(() => {
    let cancelled = false;
    fetchUsersTable(page, LIMIT, serverFilters)
      .then((data) => { if (!cancelled) setResult({ request, data, failed: false }); })
      .catch(() => { if (!cancelled) setResult({ request, data: null, failed: true }); });
    return () => { cancelled = true; };
  }, [page, serverFilters, request]);

  const setFilter = (field: keyof typeof filters, value: string) => {
    setFilters((previous) => ({ ...previous, [field]: value }));
    setPage(1);
  };

  const update = (ids: number[], on: boolean) => {
    const next = new Set(selected);
    ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
    if (next.size > MAX_RECIPIENTS) {
      onError(`You can send to at most ${MAX_RECIPIENTS} users at a time.`);
      return;
    }
    onChange(next);
  };

  // Every user that matches the filters, not only this page
  const selectAll = async () => {
    if (total > MAX_RECIPIENTS) {
      onError(`You can send to at most ${MAX_RECIPIENTS} users at a time. Use the filters to narrow the list.`);
      return;
    }
    setSelectingAll(true);
    try {
      const pages = await Promise.all(
        Array.from({ length: Math.ceil(total / MAX_PAGE_SIZE) }, (_, i) => fetchUsersTable(i + 1, MAX_PAGE_SIZE, serverFilters))
      );
      update(pages.flatMap((p) => p.rows.map((row) => Number(row.id))), true);
    } catch {
      onError('Could not select all users. Please try again.');
    } finally {
      setSelectingAll(false);
    }
  };

  const pageIds = rows.map((row) => Number(row.id));
  const selectedOnPage = pageIds.filter((id) => selected.has(id)).length;

  return (
    <div className={tableStyles.table__card}>
      <div className={tableStyles.table__header}>
        <div className={tableStyles.table__header__left}>
          <h3 className={tableStyles.table__title}>Send to</h3>
          <span className={tableStyles.tab__count}>{selected.size} selected</span>
        </div>
        <div className={styles.table__actions}>
          {selected.size > 0 && (
            <button type="button" disabled={selectingAll} className={tableStyles.clear__filters__btn} onClick={() => onChange(new Set())}>
              Clear selection
            </button>
          )}
          <button type="button" disabled={loading || selectingAll || total === 0} className={tableStyles.clear__filters__btn} onClick={selectAll}>
            {selectingAll ? 'Selecting...' : `Select all ${total}`}
          </button>
        </div>
      </div>

      <hr className={tableStyles.fading__line} />

      <div className={tableStyles.table__wrapper}>
        <table className={tableStyles.table} style={loading ? { opacity: 0.6 } : undefined}>
          <thead>
            <tr>
              <th className={styles.check__col}>
                <input
                  type="checkbox"
                  className={styles.checkbox}
                  aria-label="Select all users on this page"
                  disabled={loading || selectingAll || rows.length === 0}
                  checked={rows.length > 0 && selectedOnPage === rows.length}
                  ref={(el) => { if (el) el.indeterminate = selectedOnPage > 0 && selectedOnPage < rows.length; }}
                  onChange={(e) => update(pageIds, e.target.checked)}
                />
              </th>
              <th>User ID</th>
              <th>Gender</th>
              <th>Age</th>
              <th>Email</th>
            </tr>
            <tr className={tableStyles.filter__row}>
              <th></th>
              <th>
                <input
                  type="text"
                  value={filters.id}
                  placeholder="Filter user ID..."
                  aria-label="Filter user ID"
                  className={tableStyles.column__filter__input}
                  onChange={(e) => setFilter('id', e.target.value)}
                />
              </th>
              <th>
                <Dropdown
                  value={filters.gender}
                  onChange={(value) => setFilter('gender', value)}
                  options={[
                    { label: 'All', value: 'all' },
                    { label: 'Male', value: 'male' },
                    { label: 'Female', value: 'female' },
                  ]}
                />
              </th>
              <th></th>
              <th>
                <Dropdown
                  value={filters.email_status}
                  onChange={(value) => setFilter('email_status', value)}
                  options={[
                    { label: 'All', value: 'all' },
                    { label: 'Verified', value: 'verified' },
                    { label: 'Unverified', value: 'unverified' },
                  ]}
                />
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className={tableStyles.empty__state}>
                  {loading ? 'Loading users...' : result.failed ? 'Could not load users' : 'No matching users'}
                </td>
              </tr>
            )}
            {rows.map((row) => {
              const id = Number(row.id);
              const toggle = () => { if (!selectingAll) update([id], !selected.has(id)); };
              return (
                <tr key={row.id} className={styles.user__row} onClick={toggle}>
                  <td className={styles.check__col}>
                    <input
                      type="checkbox"
                      onChange={toggle}
                      disabled={selectingAll}
                      checked={selected.has(id)}
                      className={styles.checkbox}
                      aria-label={`Select user ${row.id}`}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </td>
                  <td className={tableStyles.mono}>#{row.id}</td>
                  <td className={tableStyles.capitalize}>{row.gender.replace(/_/g, ' ')}</td>
                  <td>{row.age}</td>
                  <td>
                    <span className={row.email_status === 'Verified' ? tableStyles.badge__verified : tableStyles.badge__unverified}>
                      {row.email_status}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <Pagination currentPage={page} totalItems={total} itemsPerPage={LIMIT} onPageChange={setPage} />
      </div>
    </div>
  );
}
